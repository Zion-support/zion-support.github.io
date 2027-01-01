"""Keep the existing Portuguese premium pages nonbinding and the official plans intact."""
import importlib.util
from html.parser import HTMLParser
from pathlib import Path
import re
import shutil
import tempfile
import unittest

ROOT = Path(__file__).resolve().parents[2]
PUBLIC = ROOT / 'public'
PAGES = (
    'services/index.html',
    'services/premium/index.html',
    'services/ai-agent-swarm/index.html',
    'services/generative-ai-implementation/index.html',
    'services/ai-strategy-roadmap/index.html',
    'services/managed-security-operations/index.html',
    'services/penetration-testing/index.html',
    'services/compliance-automation/index.html',
    'services/cloud-migration-enterprise/index.html',
    'services/devops-mlops-pipeline/index.html',
    'services/data-engineering-analytics/index.html',
    'services/digital-transformation-program/index.html',
    'services/api-integration-enterprise/index.html',
    'services/ai-customer-support/index.html',
)
OFFICIAL_PLANS = {
    'plans/index.html': {
        'https://buy.stripe.com/00w6oIaW46hx2Ld7xC4ZG0e',
        'https://buy.stripe.com/4gM14ofck0Xd1H94lq4ZG08',
        'https://buy.stripe.com/bJe3cw1luaxNadF19e4ZR28',
        'https://buy.stripe.com/eVqcN6fck5dtfxZdW04ZR26',
        'https://buy.stripe.com/aFacN6e8geO399B3hm4ZR27',
        'https://buy.stripe.com/14AeVe4xGgWbclN6ty4ZR29',
    },
    'en/plans/index.html': {
        'https://buy.stripe.com/4gM14ofck0Xd1H94lq4ZG08',
        'https://buy.stripe.com/eVqcN6fck5dtfxZdW04ZR26',
        'https://buy.stripe.com/14AeVe4xGgWbclN6ty4ZR29',
    },
}


class Page(HTMLParser):
    def __init__(self, html):
        super().__init__(convert_charrefs=True)
        self.tags = []
        self.feed(html)

    def handle_starttag(self, tag, attrs):
        self.tags.append((tag, dict(attrs)))

    def find(self, tag):
        return [attrs for name, attrs in self.tags if name == tag]


def verify_page(test, route, html):
    page = Page(html)
    hrefs = [a.get('href', '') for a in page.find('a')]
    test.assertEqual([a.get('lang') for a in page.find('html')], ['pt-BR'])
    test.assertEqual([a.get('href') for a in page.find('link') if a.get('rel') == 'canonical'],
                     ['https://ziontechgroup.com/' + route.removesuffix('index.html')])
    test.assertNotIn('of_demo_PREMIUM', html)
    test.assertNotIn('buy.stripe.com', html)
    test.assertFalse(page.find('form'))
    test.assertTrue(any(h.startswith('/contact/') for h in hrefs))
    if route == 'services/index.html':
        test.assertIn('/plans/', hrefs)
        test.assertIn('/discovery/', hrefs)
        test.assertIn('Consulting — $499', html)
        test.assertIn('Starter — $2.500', html)
        test.assertIn('Growth — $8.000/mês', html)
        test.assertEqual(len(re.findall(r' — Sob orçamento</a>', html)), 12)
    else:
        test.assertEqual(hrefs.count('/discovery/'), 12 if route == 'services/premium/index.html' else 1)
        test.assertIn('Sob orçamento', html)
        test.assertNotRegex(html, r'\$[\d.]+')
        test.assertNotIn('Pagamento via Stripe', html)
        test.assertNotIn('Adquirir —', html)


class PremiumCommercialContractTests(unittest.TestCase):
    def test_source_routes(self):
        for route in PAGES:
            with self.subTest(route=route):
                verify_page(self, route, (PUBLIC / route).read_text(encoding='utf-8'))

    def test_existing_plan_links_are_preserved(self):
        for route, expected in OFFICIAL_PLANS.items():
            with self.subTest(route=route):
                html = (PUBLIC / route).read_text(encoding='utf-8')
                actual = {a.get('href') for a in Page(html).find('a')
                          if a.get('href', '').startswith('https://buy.stripe.com/')}
                self.assertEqual(actual, expected)
                self.assertNotIn('of_demo_PREMIUM', html)

    def test_export_selected_family_preserves_source_bytes_and_contract(self):
        spec = importlib.util.spec_from_file_location('public_export', ROOT / 'scripts/export-public-pages.py')
        exporter = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(exporter)
        with tempfile.TemporaryDirectory() as td:
            src = Path(td) / 'src'
            dst = Path(td) / 'out'
            for route in (*PAGES, *OFFICIAL_PLANS):
                target = src / route
                target.parent.mkdir(parents=True, exist_ok=True)
                shutil.copyfile(PUBLIC / route, target)
            copied, omitted = exporter.export(src, dst)
            self.assertEqual((copied, omitted), (len(PAGES) + len(OFFICIAL_PLANS), 0))
            for route in (*PAGES, *OFFICIAL_PLANS):
                self.assertEqual((dst / route).read_bytes(), (PUBLIC / route).read_bytes())
            for route in PAGES:
                verify_page(self, route, (dst / route).read_text(encoding='utf-8'))

    def test_demo_price_and_wrong_discovery_are_rejected(self):
        route = 'services/api-integration-enterprise/index.html'
        html = (PUBLIC / route).read_text(encoding='utf-8')
        for bad in (
            html.replace('href="/discovery/"', 'href="https://buy.stripe.com/of_demo_PREMIUM_API_INTEGRATION"'),
            html.replace('href="/discovery/"', 'href="/plans/"'),
            html.replace('Sob orçamento', '$10.000', 1),
        ):
            with self.assertRaises(AssertionError):
                verify_page(self, route, bad)


if __name__ == '__main__':
    unittest.main()
