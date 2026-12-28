"""Offline contract for the canonical PT Discovery context, using tracked source."""
import importlib.util
import re
import tempfile
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SPEC = importlib.util.spec_from_file_location(
    'connect_catalog', ROOT / 'scripts/connect-app-catalog.py')
CONNECT = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(CONNECT)
NAV = CONNECT.nav_ui
LANGS = ('en', 'pt', 'es', 'fr', 'de')
PT_TARGETS = (
    '/zion-app-network/practice/ai-pt.html#guide-industry-suites-showcase',
    '/pt/apps-network/#work',
    '/zion-app-network/projects-pt.html#p-discovery',
    '/pt/apps-network/#app-discovery',
)


def source(name):
    return (ROOT / name).read_bytes()


def hrefs(markup):
    links = CONNECT.Links()
    links.feed(markup.decode('utf-8'))
    return links.hrefs


def decorate_alias(locale, raw):
    """Reproduce the real catalog's existing Discovery navigation operations."""
    prefix = '' if locale == 'en' else locale + '/'
    hub = '/' + prefix + 'apps-network/'
    hub_source = source('public/' + prefix + 'apps-network/index.html').decode('utf-8')
    entries = CONNECT.catalog_copy(
        CONNECT.connect_related_cards(NAV.prepare_hub(hub_source, locale)))
    clean = NAV.strip_practice(CONNECT.secure_destinations(
        CONNECT.MANAGED.sub('', raw.decode('utf-8'))))
    clean = re.sub(r'<nav class="catalog-sequence".*?</nav>', '', clean, flags=re.S)
    catalog = CONNECT.COPY[locale][2]
    clean = CONNECT.localize_detail(clean, locale, hub, 'discovery', entries, catalog)
    clean = NAV.category_navigation(clean, locale, 'discovery', entries)
    return NAV.detail(clean, locale, 'discovery', catalog, entries).encode('utf-8'), entries


class DiscoveryContextTest(unittest.TestCase):
    def setUp(self):
        self.root = Path(self.enterContext(tempfile.TemporaryDirectory()))
        self.canonical = self.root / 'discovery/index.html'
        self.alias = self.root / 'pt/discovery/index.html'
        self.canonical.parent.mkdir(parents=True)
        self.alias.parent.mkdir(parents=True)
        self.raw = source('public/discovery/index.html')
        self.alias_source = source('public/pt/discovery/index.html')
        self.assertEqual(self.raw, self.alias_source)
        self.assertEqual(self.raw, source('discovery/index.html'))
        self.decorated_alias, self.entries = decorate_alias('pt', self.alias_source)
        self.canonical.write_bytes(self.raw)
        self.alias.write_bytes(self.decorated_alias)

    def repair(self):
        CONNECT.connect_pt_discovery_context(
            self.root, self.entries, CONNECT.COPY['pt'][2])

    def test_exact_four_links_and_no_other_changes(self):
        self.assertFalse(any(href in hrefs(self.raw) for href in PT_TARGETS))
        self.repair()
        after = self.canonical.read_bytes()
        for target in PT_TARGETS:
            self.assertEqual(hrefs(after).count(target), 1)
            self.assertEqual(hrefs(self.decorated_alias).count(target), 1)
        start = CONNECT.PT_DISCOVERY_CONTEXT_START.encode()
        end = CONNECT.PT_DISCOVERY_CONTEXT_END.encode() + b'\n'
        self.assertEqual(after.count(start), 1)
        self.assertEqual(after.count(end), 1)
        removed = re.sub(re.escape(start) + rb'.*?' + re.escape(end), b'', after, flags=re.S)
        self.assertEqual(removed, self.raw)
        for tag in ('form', 'script'):
            pattern = rb'<' + tag.encode() + rb'\b[^>]*>.*?</' + tag.encode() + rb'>'
            self.assertEqual(re.findall(pattern, self.raw, re.S), re.findall(pattern, after, re.S))
        self.assertEqual(self.alias.read_bytes(), self.decorated_alias)
        self.repair()
        self.assertEqual(self.canonical.read_bytes(), after)
        self.assertEqual(source('public/discovery/index.html'), self.raw)
        self.assertEqual(source('public/pt/discovery/index.html'), self.raw)
        self.assertEqual(source('discovery/index.html'), self.raw)

    def test_five_language_contexts_keep_exact_links(self):
        for locale in LANGS:
            with self.subTest(locale=locale):
                filename = 'public/' + locale + '/discovery/index.html'
                if locale == 'pt':
                    filename = 'public/pt/discovery/index.html'
                raw = source(filename)
                rendered, entries = decorate_alias(locale, raw)
                hub = NAV.route(locale, 'apps-network')
                group = entries['discovery'][0]
                topic, key = NAV.QUIZ_LINKS['discovery']
                expected = (
                    f'{NAV.QUIZ_ROOT}{topic}-{locale}.html#{key}', f'{hub}#{group}',
                    f'{NAV.finder_path(locale)}#p-discovery', f'{hub}#app-discovery',
                )
                for href in expected:
                    self.assertEqual(hrefs(rendered).count(href), 1)
                lang = b'pt-BR' if locale == 'pt' else locale.encode()
                self.assertIn(b'<html lang="' + lang + b'"', rendered)
                self.assertEqual(re.findall(rb'<form\b[^>]*>.*?</form>', raw, re.S),
                                 re.findall(rb'<form\b[^>]*>.*?</form>', rendered, re.S))
                raw_runtime = re.findall(rb'<script(?: [^>]*)?>.*?</script>', raw, re.S)
                generated_runtime = re.findall(rb'<script(?: [^>]*)?>.*?</script>', rendered, re.S)
                self.assertTrue(all(script in generated_runtime for script in raw_runtime))
        self.repair()
        self.assertEqual(self.alias.read_bytes(), self.decorated_alias)

    def test_missing_or_duplicate_alias_target_fails_closed(self):
        target = PT_TARGETS[0].encode()
        for markup in (self.decorated_alias.replace(target, b'/missing'), self.decorated_alias.replace(
                b'</body>', b'<a href="' + target + b'">Duplicate</a></body>')):
            self.alias.write_bytes(markup)
            with self.assertRaisesRegex(ValueError, 'context must be unique'):
                self.repair()
            self.assertEqual(self.canonical.read_bytes(), self.raw)

    def test_existing_context_or_incomplete_markers_fail_closed(self):
        for markup in (
            self.raw.replace(b'</body>', b'<a href="' + PT_TARGETS[0].encode() + b'">Already linked</a></body>'),
            self.raw + CONNECT.PT_DISCOVERY_CONTEXT_START.encode(),
            self.raw.replace(b'<form id="dq"', CONNECT.PT_DISCOVERY_CONTEXT_START.encode() + b'<form id="dq"')
                    .replace(b'</form>', b'</form>' + CONNECT.PT_DISCOVERY_CONTEXT_END.encode(), 1),
            self.raw.replace(b'aria-labelledby="discovery-practical-guides"', b'aria-labelledby="missing"'),
        ):
            self.canonical.write_bytes(markup)
            with self.assertRaises(ValueError):
                self.repair()
            self.assertEqual(self.canonical.read_bytes(), markup)

    def test_canonical_catalog_switch_requires_reconciliation(self):
        group, category, _, title, description = self.entries['discovery']
        self.entries['discovery'] = group, category, '/discovery/', title, description
        with self.assertRaisesRegex(ValueError, 'catalog route changed'):
            self.repair()
        self.assertEqual(self.canonical.read_bytes(), self.raw)


if __name__ == '__main__':
    unittest.main()
