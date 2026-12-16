"""GET-only, report-only smoke check: python3 scripts/check_public_sector_routes.py."""

from collections import namedtuple
from html.parser import HTMLParser
from re import IGNORECASE, search
from urllib.error import HTTPError, URLError
from urllib.parse import urljoin
from urllib.request import HTTPRedirectHandler, Request, build_opener

ORIGIN = "https://ziontechgroup.com"
DISCOVERY = ORIGIN + "/en/discovery/#dq"
ROUTES = {
    "/solutions/healthcare/": (
        r"\bhealthcare\b",
        r"\b(?:healthcare|care delivery|clinic\w*|hospitals?|patients?|health systems?)\b",
    ),
    "/industries/financial-services/": (
        r"\bfinancial services\b",
        r"\b(?:financial institutions?|financial services|banks?|banking|insur\w*|payments?)\b",
    ),
}
BODY_LIMIT = 1_000_000
Outcome = namedtuple("Outcome", "code detail")


class NoRedirect(HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        return None


class Page(HTMLParser):
    def __init__(self, body):
        super().__init__()
        self.refresh = []
        self.main = False
        self.hidden = 0
        self.h1 = []
        self.paragraphs = []
        self.links = []
        self.current = {}
        self.feed(body)

    def handle_starttag(self, tag, attrs):
        data = {name: value or "" for name, value in attrs}
        if tag == "meta" and data.get("http-equiv", "").strip().lower() == "refresh":
            self.refresh.append(data.get("content", ""))
        if tag == "main":
            self.main = True
        if self.main and tag in {"script", "style", "template", "noscript", "nav", "footer"}:
            self.hidden += 1
        if (self.main and not self.hidden and tag in {"h1", "p", "a"}
                and "hidden" not in data and data.get("aria-hidden", "").lower() != "true"):
            self.current[tag] = (data.get("href", ""), [])

    def handle_endtag(self, tag):
        if tag in self.current:
            href, chunks = self.current.pop(tag)
            label = " ".join("".join(chunks).split())
            if tag == "h1":
                self.h1.append(label)
            elif tag == "p":
                self.paragraphs.append(label)
            else:
                self.links.append((href, label))
        if self.main and tag in {"script", "style", "template", "noscript", "nav", "footer"}:
            self.hidden = max(0, self.hidden - 1)
        if tag == "main":
            self.main = False
            self.current.clear()

    def handle_data(self, data):
        if self.main and not self.hidden:
            for _, chunks in self.current.values():
                chunks.append(data)


def classify(path, status, headers, body):
    if 300 <= status < 400:
        return Outcome("http_redirect", headers.get("Location", ""))
    if status != 200:
        return Outcome("http_error", str(status))
    if headers.get_content_type() != "text/html":
        return Outcome("wrong_content_type", headers.get_content_type())
    if len(body) > BODY_LIMIT:
        return Outcome("body_too_large", str(len(body)))
    page = Page(body.decode("utf-8", errors="replace"))
    if page.refresh or headers.get("Refresh") is not None:
        return Outcome("refresh_200", (page.refresh or [headers["Refresh"]])[0])
    title, copy = ROUTES[path]
    if (len(page.h1) != 1 or not search(title, page.h1[0], flags=IGNORECASE)
            or not any(search(copy, text, flags=IGNORECASE) for text in page.paragraphs)):
        return Outcome("generic_200", "missing sector heading or sector copy in main")
    for href, label in page.links:
        try:
            valid_url = urljoin(ORIGIN + path, href) == DISCOVERY
        except ValueError:
            continue
        if valid_url and search(r"\bfree\b", label, flags=IGNORECASE) and search(r"\bdiscovery\b", label, flags=IGNORECASE):
            return Outcome("sector_200", DISCOVERY)
    return Outcome("missing_discovery_cta", f"expected a Free Discovery link to {DISCOVERY}")


def probe(path, get):
    if path not in ROUTES:
        raise ValueError("route is not part of the public sector contract")
    request = Request(ORIGIN + path, headers={"Accept": "text/html"}, method="GET")
    try:
        with get(request, timeout=10) as response:
            return classify(path, response.status, response.headers, response.read(BODY_LIMIT + 1))
    except HTTPError as error:
        with error:
            return classify(path, error.code, error.headers, b"")
    except (URLError, OSError) as error:
        return Outcome("unreachable", str(error))


def main(get=None):
    if get is None:
        get = build_opener(NoRedirect()).open
    for path in ROUTES:
        outcome = probe(path, get)
        print(f"{path} {outcome.code}: {outcome.detail!r}")
    # Existing public failures are observations, not merge gates.
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
