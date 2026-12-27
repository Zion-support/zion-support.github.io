"""Report local HTML links to explicitly unavailable Pages documents.

Run on the assembled artifact: python3 scripts/audit-pages-unavailable-links.py out
Run built-in fixture verification with --self-test. No network or page writes.
"""
import argparse
import json
import posixpath
import re
from collections import defaultdict
from html.parser import HTMLParser
from pathlib import Path
import unicodedata
from urllib.parse import unquote, urljoin, urlsplit

DOMAIN = "ziontechgroup.com"
ORIGIN = f"https://{DOMAIN}"
VOID = frozenset("area base br col embed hr img input link meta param source track wbr".split())
NON_RENDERED = frozenset({"head", "script", "style", "template", "noscript", "title"})
FALLBACK = (
    "this page is temporarily unavailable. "
    "explore our ai & it services and free tools."
)
HIDDEN_STYLE = re.compile(r"(?:^|;)\s*(?:display\s*:\s*none|visibility\s*:\s*hidden)(?:\s*!important)?\s*(?:;|$)", re.I)


def normalized(text):
    return " ".join(unicodedata.normalize("NFKC", text).casefold().split())


class Page(HTMLParser):
    def __init__(self):
        super().__init__()
        self.stack = []
        self.links = set()
        self.paragraphs = []
        self.base = None
        self.marked = False

    @property
    def suppressed(self):
        return bool(self.stack and self.stack[-1][1])

    def handle_starttag(self, tag, pairs):
        attrs = dict(pairs)
        if tag == "base" and self.base is None and attrs.get("href"):
            self.base = attrs["href"]
        masked = (self.suppressed or tag in NON_RENDERED or "hidden" in attrs
                  or bool(HIDDEN_STYLE.search(attrs.get("style") or "")))
        if not masked:
            if tag in {"html", "body", "main"} and attrs.get("data-zion-page-status") == "unavailable":
                self.marked = True
            if tag == "a" and attrs.get("href"):
                self.links.add(attrs["href"])
        if tag not in VOID:
            self.stack.append((tag, masked, [] if tag == "p" and not masked else None))

    def handle_startendtag(self, tag, attrs):
        self.handle_starttag(tag, attrs)
        if tag not in VOID:
            self.handle_endtag(tag)

    def handle_endtag(self, tag):
        for index in range(len(self.stack) - 1, -1, -1):
            if self.stack[index][0] == tag:
                for _, _, paragraph in self.stack[index:]:
                    if paragraph is not None:
                        self.paragraphs.append(normalized("".join(paragraph)))
                del self.stack[index:]
                break

    def handle_data(self, data):
        if not self.suppressed:
            for _, _, paragraph in self.stack:
                if paragraph is not None:
                    paragraph.append(data)

    @property
    def evidence(self):
        if self.marked:
            return "explicit status marker"
        if FALLBACK in self.paragraphs:
            return "exact visible fallback paragraph"
        return None


def normalized_href(href, current, base=None):
    try:
        full = urlsplit(urljoin(urljoin(ORIGIN + current, base or ""), href))
        if full.scheme not in {"http", "https"} or full.hostname != DOMAIN:
            return None
        if full.username or full.password or full.port not in {None, 80, 443}:
            return None
        path = unquote(full.path)
        if "\\" in path or any(ord(c) < 32 or ord(c) == 127 for c in path):
            return None
        # Canonicalize index file aliases and trailing slash; ignore query/fragment.
        cleaned = "/" + posixpath.normpath("/" + path.lstrip("/")).strip("/")
        if cleaned.endswith("/index.html"):
            cleaned = cleaned[:-len("/index.html")] or "/"
        return cleaned
    except ValueError:
        return None


def scan(root):
    return audit_documents(iter_documents(root))


def iter_documents(root):
    for path in sorted(root.rglob("*.html")):
        if path.is_symlink() or not path.is_file() or not path.resolve().is_relative_to(root):
            continue
        yield "/" + path.relative_to(root).as_posix(), path.read_text(encoding="utf-8-sig", errors="replace")


def audit_documents(documents):
    pages = {}
    ambiguous = set()
    for src, markup in documents:
        public_route = src[:-len("index.html")] if src.endswith("/index.html") else src
        route_key = normalized_href(public_route, "/")
        if route_key is None:
            continue
        page = Page()
        page.feed(markup)
        page.close()
        if route_key in pages:
            ambiguous.add(route_key)
        pages[route_key] = (public_route, page.base, page.links, page.evidence)
    for key in ambiguous:
        del pages[key]
    if "/" not in pages:
        raise ValueError("Artifact does not contain a root index.html")
    stub = {key: evidence for key, (_, _, _, evidence) in pages.items() if evidence}
    incoming = defaultdict(set)
    for key, (route, base, links, _) in pages.items():
        for href in links:
            target = normalized_href(href, route, base)
            if target in stub and target != key:
                incoming[target].add(route)
    linked = [{"target": pages[key][0], "evidence": stub[key],
               "referrer_count": len(sources), "sample_referrers": sorted(sources)[:10]}
              for key, sources in sorted(incoming.items())]
    return {"reports_only": True, "unique_html_routes_scanned": len(pages),
            "ambiguous_routes_excluded": len(ambiguous),
            "unavailable_pages": len(stub), "linked_unavailable_pages": len(linked),
            "referring_page_pairs": sum(len(x) for x in incoming.values()), "findings": linked}


def self_test():
    import unittest

    class TestAudit(unittest.TestCase):
        def parse(self, markup):
            p = Page()
            p.feed(markup)
            p.close()
            return p

        def test_exact_visible_signature(self):
            page = self.parse("<p> THIS page is temporarily unavailable.\n"
                              "Explore our AI &amp; <b>IT</b> services and free tools.</p>")
            self.assertEqual(page.evidence, "exact visible fallback paragraph")

        def test_negative_cases(self):
            for markup in (
                f"<script>{FALLBACK}</script>",
                f'<p hidden>{FALLBACK}</p>',
                f'<div style="display: none !important"><p>{FALLBACK}</p></div>',
                f"<article><p>Illustrative support copy: {FALLBACK}</p></article>",
                '<div data-zion-page-status="unavailable">Component only</div>',
                "<meta name='description' content='This page is temporarily unavailable.'>",
                "<p>Maintenance may make an API temporarily unavailable.</p>",
            ):
                with self.subTest(markup=markup):
                    self.assertIsNone(self.parse(markup).evidence)

        def test_marked_localized_page(self):
            page = self.parse('<main data-zion-page-status="unavailable">Página indisponível</main>')
            self.assertEqual(page.evidence, "explicit status marker")

        def test_routes(self):
            for raw in ("../stub/", "/stub/index.html?case=none#summary",
                        "https://ziontechgroup.com/stub", "//ziontechgroup.com/stub/"):
                self.assertEqual(normalized_href(raw, "/inside/"), "/stub")
            self.assertIsNone(normalized_href("https://outside.example/stub/", "/"))
            self.assertIsNone(normalized_href("../stub/", "/", "https://outside.example/inside/"))
            self.assertIsNone(normalized_href("/stub%00", "/"))

        def test_scoped_artifact_report(self):
            source = ("<a href='/stub/'>broken</a><a href='/stub/index.html?example#x'>same</a>"
                      "<a href='/healthy/'>healthy</a><a href='https://outside.example/stub/'>offsite</a>"
                      "<template><a href='/unlinked/'>hidden</a></template>")
            result = audit_documents([
                ("/index.html", source),
                ("/inside/index.html", "<a href='../stub/'>broken</a>"),
                ("/stub/index.html", f"<p>{FALLBACK}</p>"),
                ("/healthy/index.html", "<p>Comparison that works.</p>"),
                ("/unlinked/index.html", '<body data-zion-page-status="unavailable">x</body>'),
            ])
            self.assertEqual(result["unavailable_pages"], 2)
            self.assertEqual(result["linked_unavailable_pages"], 1)
            self.assertEqual(result["referring_page_pairs"], 2)
            self.assertEqual(result["findings"][0]["target"], "/stub/")
            self.assertEqual(result["findings"][0]["sample_referrers"], ["/", "/inside/"])

    suite = unittest.defaultTestLoader.loadTestsFromTestCase(TestAudit)
    raise SystemExit(0 if unittest.TextTestRunner(verbosity=2).run(suite).wasSuccessful() else 1)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("artifact", nargs="?", type=Path)
    parser.add_argument("--self-test", action="store_true")
    args = parser.parse_args()
    if args.self_test:
        self_test()
    if args.artifact is None or not args.artifact.is_dir():
        parser.error("supply the assembled Pages artifact directory")
    print(json.dumps(scan(args.artifact.resolve()), ensure_ascii=True, indent=2))


if __name__ == "__main__":
    main()
