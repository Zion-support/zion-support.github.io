"""Read-only smoke for two canonical catalog destinations.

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
)


class CatalogHTML(HTMLParser):
    def __init__(self):
        super().__init__()
        self.lang = None
        self.anchors = set()
        self.template_depth = 0

    def handle_starttag(self, tag, attrs):
        if tag == "template":
            self.template_depth += 1
        if self.template_depth:
            return
        attrs = dict(attrs)
        if tag == "html" and self.lang is None:
            self.lang = (attrs.get("lang") or "").casefold()
        if tag == "section" and attrs.get("id"):
            self.anchors.add(attrs["id"])

    def handle_endtag(self, tag):
        if tag == "template" and self.template_depth:
            self.template_depth -= 1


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
    def html(lang, body='<section id="field"></section>'):
        return f'<!doctype html><html lang="{lang}"><body>{body}</body></html>'

    def test_english_without_locale_prefix(self):
        destination = DESTINATIONS[0]
        self.assertIsNone(validate(destination, 200, destination[0], self.html("en")))

    def test_spanish_with_locale_prefix(self):
        destination = DESTINATIONS[1]
        self.assertIsNone(validate(destination, 200, destination[0], self.html("es")))

    def test_404_is_failure_even_with_expected_html(self):
        destination = DESTINATIONS[1]
        self.assertIn("HTTP 404", validate(destination, 404, destination[0], self.html("es")))

    def test_200_after_wrong_redirect_is_failure(self):
        destination = DESTINATIONS[0]
        wrong = "https://ziontechgroup.com/en/apps-network/"
        self.assertIn("final URL", validate(destination, 200, wrong, self.html("en")))

    def test_200_in_wrong_language_is_failure(self):
        destination = DESTINATIONS[1]
        self.assertIn("document lang", validate(destination, 200, destination[0], self.html("en")))

    def test_200_without_target_anchor_is_failure(self):
        destination = DESTINATIONS[1]
        hidden = '<!-- <section id="field"></section> --><template><section id="field"></section></template>'
        self.assertIn("missing section anchor", validate(destination, 200, destination[0],
                                                        self.html("es", hidden)))


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--live", action="store_true", help="check the two public URLs via GET")
    args = parser.parse_args()
    if args.live:
        raise SystemExit(live())
    unittest.main(argv=['catalog-destination-smoke'], verbosity=2)
