"""Read-only smoke test for the public Portuguese homepage → Discovery journey."""
from html.parser import HTMLParser
from urllib.error import HTTPError, URLError
from urllib.parse import urljoin, urlsplit
from urllib.request import HTTPRedirectHandler, Request, build_opener


ORIGIN = "https://ziontechgroup.com"
HOME = "/pt/"
DISCOVERY = "/discovery/"
ALIAS = "/pt/discovery/"
BODY_LIMIT = 1_000_000
REDIRECTS = {301, 302, 303, 307, 308}


class ProbeError(Exception):
    """The public response did not satisfy the navigation contract."""


class NoRedirect(HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        return None


class Page(HTMLParser):
    def __init__(self, body):
        super().__init__()
        self.lang = []
        self.canonical = []
        self.links = []
        self.ids = []
        self.forms = []
        self.in_questionnaire = False
        self.questions = set()
        self.heading = []
        self.current_heading = None
        self.feed(body)

    def handle_starttag(self, tag, attrs):
        data = dict(attrs)
        if tag == "html":
            self.lang.append((data.get("lang") or "").lower())
        elif tag == "link" and (data.get("rel") or "").lower() == "canonical":
            self.canonical.append(data.get("href"))
        elif tag == "a" and data.get("href"):
            self.links.append(data["href"])
        elif tag == "form":
            self.forms.append((data.get("id"), (data.get("method") or "").lower()))
            self.in_questionnaire = data.get("id") == "dq"
        elif self.in_questionnaire and tag in ("input", "select", "textarea") and data.get("name"):
            self.questions.add(data["name"])
        elif tag == "h1":
            self.current_heading = []
            self.heading.append(self.current_heading)
        if data.get("id"):
            self.ids.append(data["id"])

    def handle_endtag(self, tag):
        if tag == "h1":
            self.current_heading = None
        elif tag == "form":
            self.in_questionnaire = False

    def handle_data(self, data):
        if self.current_heading is not None:
            self.current_heading.append(data)


def check_content(path, body):
    page = Page(body)
    canonical_path = HOME if path == HOME else DISCOVERY
    if page.lang != ["pt-br"] or page.canonical != [ORIGIN + canonical_path]:
        raise ProbeError(f"{path}: expected one Portuguese document and its exact canonical")
    if len(page.heading) != 1:
        raise ProbeError(f"{path}: expected one primary heading")
    heading = " ".join("".join(page.heading[0]).casefold().split())
    if path == HOME:
        if "serviços de ti" not in heading and "zion tech group" not in heading:
            raise ProbeError(f"{path}: Portuguese homepage heading missing")
        safe_ctas = {ORIGIN + route + "#dq" for route in (DISCOVERY, ALIAS)}
        if not any(urljoin(ORIGIN + path, href) in safe_ctas for href in page.links):
            raise ProbeError(f"{path}: same-site Discovery questionnaire CTA missing")
    else:
        if not all(word in heading for word in ("discovery", "gratuit")):
            raise ProbeError(f"{path}: free Discovery heading missing")
        if page.forms != [("dq", "post")] or page.ids.count("dq") != 1:
            raise ProbeError(f"{path}: one real questionnaire form at #dq required")
        if not {"industry", "challenge"} <= page.questions:
            raise ProbeError(f"{path}: questionnaire fields missing")


def fetch_html(path, open_page):
    if path not in (HOME, DISCOVERY, ALIAS):
        raise ProbeError("Unapproved public route")
    url = ORIGIN + path
    for _ in range(2):
        request = Request(url, method="GET", headers={
            "Accept": "text/html", "Cache-Control": "no-cache",
            "User-Agent": "Zion-Public-Site-Smoke/1.0",
        })
        try:
            response = open_page(request, timeout=10)
        except HTTPError as error:
            response = error
        with response:
            status = response.status
            if status in REDIRECTS:
                location = response.headers.get("Location") or ""
                dest = urlsplit(urljoin(url, location))
                if (url != ORIGIN + ALIAS or dest.geturl() != ORIGIN + DISCOVERY):
                    raise ProbeError(f"{path}: unexpected redirect ({status})")
                url = dest.geturl()
                continue
            if status != 200:
                raise ProbeError(f"{path}: HTTP {status}")
            if response.headers.get_content_type() != "text/html":
                raise ProbeError(f"{path}: expected a text/html response")
            body = response.read(BODY_LIMIT + 1)
            if not body or len(body) > BODY_LIMIT:
                raise ProbeError(f"{path}: empty or oversized HTML")
            return body.decode("utf-8")
    raise ProbeError(f"{path}: redirect limit")


def probe(open_page=None):
    open_page = open_page or build_opener(NoRedirect()).open
    for path in (HOME, DISCOVERY, ALIAS):
        check_content(path, fetch_html(path, open_page))
        print(f"PASS {path}: HTTP 200 and Portuguese content contract")


if __name__ == "__main__":
    try:
        probe()
    except (ProbeError, URLError, TimeoutError, UnicodeError, ValueError) as error:
        raise SystemExit(f"Public Portuguese Discovery smoke failed: {error}") from None
