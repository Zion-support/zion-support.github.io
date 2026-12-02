#!/usr/bin/env python3
"""Validate the local static sitemap tree used to build GitHub Pages."""
import argparse
import re
import sys
import tempfile
import unittest
from pathlib import Path
from urllib.parse import urlsplit
from xml.etree import ElementTree as ET

NS = "{http://www.sitemaps.org/schemas/sitemap/0.9}"
HOST = "ziontechgroup.com"
REQUIRED = {"sitemap-0.xml", "apps/apps-sitemap.xml"}
MAX_SIZE = 50 * 1024 * 1024
MAX_ITEMS = 50_000


def require(condition, reason):
    if not condition:
        raise ValueError(reason)


def read_xml(public, relative, tag):
    path = (public / relative).resolve()
    require(path.is_relative_to(public), f"{relative}: file escapes the public directory")
    with path.open("rb") as stream:
        content = stream.read(MAX_SIZE + 1)
    require(0 < len(content) <= MAX_SIZE, f"{relative}: empty or exceeds 50 MiB")
    xml = content.decode("utf-8-sig")
    require(not re.search(r"<!\s*(?:DOCTYPE|ENTITY)\b", xml, re.I),
            f"{relative}: DTDs and entities are forbidden")
    try:
        root = ET.fromstring(xml)
    except ET.ParseError as error:
        raise ValueError(f"{relative}: malformed XML: {error}") from error
    require(root.tag == NS + tag, f"{relative}: expected <{tag}> in the sitemap namespace")
    return root


def locations(root, tag, filename):
    nodes = list(root)
    require(0 < len(nodes) <= MAX_ITEMS, f"{filename}: expected 1–50,000 <{tag}> entries")
    for node in nodes:
        require(node.tag == NS + tag, f"{filename}: unexpected entry {node.tag}")
        loc = node.findall(NS + "loc")
        require(len(loc) == 1 and len(loc[0]) == 0 and bool(loc[0].text),
                f"{filename}: each <{tag}> needs exactly one nonempty <loc>")
        value = loc[0].text.strip()
        require(bool(value) and not re.search(r"\s", value), f"{filename}: invalid location {value!r}")
        url = urlsplit(value)
        require(url.scheme == "https" and url.netloc == HOST and bool(url.path)
                and not url.fragment, f"{filename}: expected a canonical HTTPS Zion URL: {value}")
        yield url


def check(public):
    public = public.resolve()
    index = read_xml(public, "sitemap.xml", "sitemapindex")
    counts = {}
    for url in locations(index, "sitemap", "sitemap.xml"):
        parts = url.path[1:].split("/")
        require(url.path.startswith("/") and not url.query and url.path.endswith(".xml")
                and all(p not in (".", "..") and re.fullmatch(r"[a-zA-Z0-9._-]+", p)
                        for p in parts), f"sitemap.xml: unsafe local sitemap path {url.path!r}")
        relative = "/".join(parts)
        require(relative not in counts, f"sitemap.xml: duplicate child {relative}")
        child = read_xml(public, relative, "urlset")
        counts[relative] = sum(1 for _ in locations(child, "url", relative))
    require(REQUIRED.issubset(counts), f"sitemap.xml: missing required children {sorted(REQUIRED - counts.keys())}")
    for relative, count in counts.items():
        print(f"ok: {relative} ({count} URLs)")
    print(f"ok: sitemap.xml ({len(counts)} local sitemaps)")


class ContractTests(unittest.TestCase):
    index = ['https://ziontechgroup.com/sitemap-0.xml',
             'https://ziontechgroup.com/apps/apps-sitemap.xml']

    def write(self, path, tag, values, namespace="http://www.sitemaps.org/schemas/sitemap/0.9"):
        node = "sitemap" if tag == "sitemapindex" else "url"
        body = "".join(f"<{node}><loc>{v}</loc></{node}>" for v in values)
        (self.public / path).write_text(f'<{tag} xmlns="{namespace}">{body}</{tag}>', encoding="utf-8")

    def setUp(self):
        td = tempfile.TemporaryDirectory()
        self.addCleanup(td.cleanup)
        self.public = Path(td.name)
        (self.public / "apps").mkdir()
        self.write("sitemap.xml", "sitemapindex", self.index)
        for name in REQUIRED:
            self.write(name, "urlset", ["https://ziontechgroup.com/"])

    def test_valid(self):
        check(self.public)

    def test_missing_root(self):
        (self.public / "sitemap.xml").unlink()
        with self.assertRaises(FileNotFoundError):
            check(self.public)

    def test_required_child_omitted(self):
        self.write("sitemap.xml", "sitemapindex", self.index[1:])
        with self.assertRaisesRegex(ValueError, "missing required children"):
            check(self.public)

    def test_referenced_child_absent(self):
        (self.public / "apps/apps-sitemap.xml").unlink()
        with self.assertRaises(FileNotFoundError):
            check(self.public)

    def test_malformed_child(self):
        (self.public / "sitemap-0.xml").write_text("<html", encoding="utf-8")
        with self.assertRaisesRegex(ValueError, "malformed XML"):
            check(self.public)

    def test_wrong_namespace(self):
        self.write("sitemap-0.xml", "urlset", ["https://ziontechgroup.com/"], "urn:wrong")
        with self.assertRaisesRegex(ValueError, "sitemap namespace"):
            check(self.public)

    def test_untrusted_child_reference(self):
        for bad in ["https://other.example/sitemap.xml", "https://ziontechgroup.com/../sitemap.xml",
                    "https://ziontechgroup.com/%2e%2e/sitemap.xml"]:
            with self.subTest(bad=bad):
                self.write("sitemap.xml", "sitemapindex", self.index + [bad])
                with self.assertRaises(ValueError):
                    check(self.public)

    def test_duplicate_child(self):
        self.write("sitemap.xml", "sitemapindex", self.index + self.index[:1])
        with self.assertRaisesRegex(ValueError, "duplicate child"):
            check(self.public)

    def test_invalid_url_entry(self):
        for bad in ["", "http://ziontechgroup.com/", "https://other.example/", "https://ziontechgroup.com/#fragment"]:
            with self.subTest(bad=bad):
                self.write("sitemap-0.xml", "urlset", [bad])
                with self.assertRaises(ValueError):
                    check(self.public)

    def test_dtd_rejected(self):
        sitemap = self.public / "sitemap-0.xml"
        sitemap.write_text("<!DOCTYPE urlset>\n" + sitemap.read_text(), encoding="utf-8")
        with self.assertRaisesRegex(ValueError, "DTDs"):
            check(self.public)


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--public", type=Path, default=Path("public"))
    parser.add_argument("--self-test", action="store_true")
    args = parser.parse_args()
    if args.self_test:
        return 0 if unittest.TextTestRunner().run(
            unittest.defaultTestLoader.loadTestsFromTestCase(ContractTests)).wasSuccessful() else 1
    try:
        check(args.public)
    except (OSError, ValueError) as error:
        print(f"Static sitemap validation failed: {error}", file=sys.stderr)
        return 1
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
