"""Run the sitemap/feed generator in an isolated output and parse both XML files."""
import json
import os
from pathlib import Path
import shutil
import subprocess
import tempfile
import unittest
import xml.etree.ElementTree as ET

GENERATOR = Path(__file__).with_name('generate-sitemap-feed.cjs')
SERVICE_SLUG = 'automation-food-&-beverage'
BLOG_SLUG = 'operations-&-planning'
SITE = 'https://zion.example'


class SitemapFeedXmlTest(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        root = Path(self.temp.name)
        self.out = root / 'out'
        blog = self.out / 'blog' / BLOG_SLUG
        blog.mkdir(parents=True)
        (root / 'public').mkdir()
        (self.out / 'index.html').write_text('<h1>Home</h1>', encoding='utf-8')
        (blog / 'index.html').write_text('<h1>Operations &amp; Planning</h1>', encoding='utf-8')
        (self.out / 'service-index.json').write_text(json.dumps({'services': [
            {'id': SERVICE_SLUG, 'title': 'Automation & Catering', 'category': 'data', 'popular': True},
            {'id': 'ordinary-service', 'title': 'Ordinary service', 'category': 'Operations <verified> & controls'},
        ]}), encoding='utf-8')
        node = shutil.which('node')
        assert node, 'Node.js required'
        subprocess.run([node, str(GENERATOR)], cwd=root, env={
            'HOME': str(root), 'LANG': 'C.UTF-8', 'SITE_URL': SITE,
        }, check=True, timeout=15, capture_output=True, text=True)

    def test_sitemap_urls_preserve_characters(self):
        root = ET.parse(self.out / 'sitemap.xml').getroot()
        links = {e.text for e in root.findall('.//{*}loc')}
        self.assertEqual(links, {SITE + '/', f'{SITE}/services/{SERVICE_SLUG}/',
                                 f'{SITE}/services/ordinary-service/', f'{SITE}/blog/{BLOG_SLUG}/'})

    def test_rss_urls_and_categories_preserve_characters(self):
        root = ET.parse(self.out / 'feed.xml').getroot()
        items = {x.findtext('link'): x for x in root.findall('./channel/item')}
        for kind, slug in (('services', SERVICE_SLUG), ('blog', BLOG_SLUG)):
            url = f'{SITE}/{kind}/{slug}/'
            self.assertEqual(items[url].findtext('guid'), url)
            self.assertEqual(items[url].find('guid').get('isPermaLink'), 'true')
        self.assertEqual(items[f'{SITE}/services/{SERVICE_SLUG}/'].findtext('category'), 'Data & Analytics')
        self.assertEqual(items[f'{SITE}/services/ordinary-service/'].findtext('category'),
                         'Operations <verified> & controls')


if __name__ == '__main__':
    unittest.main()
