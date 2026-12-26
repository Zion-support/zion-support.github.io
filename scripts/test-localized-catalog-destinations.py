"""Read-only smoke for all five canonical catalog destinations.

Run: python3 scripts/test-localized-catalog-destinations.py
Probe the public site: python3 scripts/test-localized-catalog-destinations.py --live
"""
import argparse
from html.parser import HTMLParser
from urllib.error import HTTPError
from urllib.request import urlopen
import unittest

DESTINATIONS = (
    ("https://ziontechgroup.com/apps-network/", "en", "field"),
    ("https://ziontechgroup.com/es/apps-network/", "es", "field"),
    ("https://ziontechgroup.com/pt/apps-network/", "pt-br", "field"),
    ("https://ziontechgroup.com/fr/apps-network/", "fr", "field"),
    ("https://ziontechgroup.com/de/apps-network/", "de", "field"),
)


class CatalogHTML(HTMLParser):
    def __init__(self):
        super().__init__()
        self.lang = None
        self.anchors = set()
        self.canonical_urls = []
        self.in_head = False
        self.template_depth = 0

    def handle_starttag(self, tag, attrs):
        if tag == "template":
            self.template_depth += 1
        if self.template_depth:
            return
        attrs = dict(attrs)
        if tag == "html" and self.lang is None:
            self.lang = (attrs.get("lang") or "").casefold()
        if tag == "head":
            self.in_head = True
        if tag == "link" and self.in_head:
            rel = (attrs.get("rel") or "").casefold().split()
            if "canonical" in rel:
                self.canonical_urls.append(attrs.get("href"))
        if tag == "section" and attrs.get("id"):
            self.anchors.add(attrs["id"])

    def handle_endtag(self, tag):
        if tag == "template" and self.template_depth:
            self.template_depth -= 1
        if tag == "head" and not self.template_depth:
            self.in_head = False


def validate(destination, status, final_url, html):
    expected_url, expected_lang, anchor = destination
    if status != 200:
        return f"HTTP {status}, expected 200"
    if final_url != expected_url:
        return f"final URL {final_url!r}, expected {expected_url!r}"
    document = CatalogHTML()
    document.feed(html)
    document.close()
    if document.lang != expected_lang:
        return f"document lang {document.lang!r}, expected {expected_lang!r}"
    if document.canonical_urls != [expected_url]:
        return f"canonical link {document.canonical_urls!r}, expected one {expected_url!r}"
    if anchor not in document.anchors:
        return f"missing section anchor #{anchor}"
    return None


def live():
    failures = 0
    for destination in DESTINATIONS:
        url = destination[0]
        try:
            # A URL fragment is checked in the body, not sent to the server.
            with urlopen(url, timeout=15) as response:
                error = validate(destination, response.status, response.geturl(),
                                 response.read().decode("utf-8"))
        except HTTPError as exc:
            error = validate(destination, exc.code, exc.geturl(), "")
        except (OSError, UnicodeError) as exc:
            error = f"response unavailable: {exc}"
        print(f"{url}#{destination[2]}: {error or 'PASS'}")
        failures += bool(error)
    return bool(failures)


class CatalogDestinationTests(unittest.TestCase):
    @staticmethod
    def html(lang, canonical_url, body='<section id="field"></section>', links=None):
        if links is None:
            links = f'<link rel="canonical" href="{canonical_url}">'
        return f'<!doctype html><html lang="{lang}"><head>{links}</head><body>{body}</body></html>'

    def test_all_five_canonical_destinations(self):
        fixtures = (
            ("https://ziontechgroup.com/apps-network/", "en"),
            ("https://ziontechgroup.com/es/apps-network/", "es"),
            ("https://ziontechgroup.com/pt/apps-network/", "pt-BR"),
            ("https://ziontechgroup.com/fr/apps-network/", "fr"),
            ("https://ziontechgroup.com/de/apps-network/", "de"),
        )
        self.assertEqual([x[0] for x in DESTINATIONS], [x[0] for x in fixtures])
        for destination, (url, lang) in zip(DESTINATIONS, fixtures):
            with self.subTest(lang=lang):
                self.assertIsNone(validate(destination, 200, url, self.html(lang, url)))

    def test_404_is_failure_even_with_expected_html(self):
        destination = DESTINATIONS[1]
        self.assertIn("HTTP 404", validate(destination, 404, destination[0], self.html("es", destination[0])))

    def test_200_after_wrong_redirect_is_failure(self):
        destination = DESTINATIONS[0]
        wrong = "https://ziontechgroup.com/en/apps-network/"
        self.assertIn("final URL", validate(destination, 200, wrong, self.html("en", destination[0])))

    def test_200_in_wrong_language_is_failure(self):
        destination = DESTINATIONS[1]
        self.assertIn("document lang", validate(destination, 200, destination[0], self.html("en", destination[0])))

    def test_200_with_wrong_or_missing_canonical_link_is_failure(self):
        destination = DESTINATIONS[2]
        wrong = "https://ziontechgroup.com/apps-network/"
        for html in (self.html("pt-BR", wrong), self.html("pt-BR", destination[0], links="")):
            with self.subTest(html=html):
                self.assertIn("canonical link", validate(destination, 200, destination[0], html))

    def test_200_without_target_anchor_is_failure(self):
        destination = DESTINATIONS[1]
        hidden = '<!-- <section id="field"></section> --><template><section id="field"></section></template>'
        self.assertIn("missing section anchor", validate(destination, 200, destination[0],
                                                        self.html("es", destination[0], hidden)))


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--live", action="store_true", help="check the five public URLs via GET")
    args = parser.parse_args()
    if args.live:
        raise SystemExit(live())
    unittest.main(argv=['catalog-destination-smoke'], verbosity=2)
