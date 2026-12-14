"""Offline read-only acceptance test: python3 scripts/test-catalog-navigation.py out"""
import json
import sys
from collections import Counter
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urlsplit

ROOT = Path(sys.argv[1])
LANG = {'en': 'en', 'pt': 'pt-BR', 'es': 'es', 'fr': 'fr', 'de': 'de'}
COPY = json.loads((Path(__file__).resolve().parents[1] / 'content/catalog-tasks.json').read_text())


class Page(HTMLParser):
    def __init__(self, url, lang):
        super().__init__()
        self.url = url
        self.ids = Counter()
        self.links = set()
        self.alternates = set()
        self.checks = 0
        self.cards = {}
        self.entry = None
        self.related = set()
        self.source = (ROOT / url.strip('/') / 'index.html').read_text()
        self.feed(self.source)
        assert self.lang == LANG[lang], (url, self.lang)
        assert '/undefined/' not in self.source, url

    def handle_starttag(self, tag, attrs):
        data = dict(attrs)
        key = data.get('id', '')
        if key:
            self.ids[key] += 1
        if tag == 'html':
            self.lang = data.get('lang')
        if tag == 'meta':
            assert data.get('http-equiv', '').lower() != 'refresh', self.url
        if tag == 'div' and data.get('class') == 'card' and key.startswith('app-'):
            self.entry = key[4:]
        if tag == 'link' and data.get('rel') == 'alternate' and data.get('hreflang'):
            self.alternates.add(urlsplit(data['href']).path)
        if tag == 'input' and data.get('type') == 'checkbox':
            self.checks += 1
        if tag == 'a' and 'href' in data:
            link = urlsplit(data['href'])
            if link.netloc not in ('', 'ziontechgroup.com'):
                return
            self.links.add((link.path, link.fragment))
            if self.entry:
                self.cards[self.entry] = link.path
                self.entry = None
            if data.get('class') == 'card':
                self.related.add(link.path)


hubs = {key: Page(('/' if key == 'en' else f'/{key}/') + 'apps-network/', key) for key in LANG}
examples = 0
for lang, hub in hubs.items():
    assert len(hub.cards) == len(set(hub.cards.values())) == 70, hub.url
    assert hub.cards.keys() == hubs['en'].cards.keys(), lang
    assert hub.ids['catalog-find'] == 1 and hub.ids['catalog-query'] == 1, lang
    assert COPY[lang]['tasks'].keys() == COPY['en']['tasks'].keys(), lang
    paths = set(hub.cards.values())
    for slug, url in hub.cards.items():
        page = Page(url, lang)
        assert hub.ids['app-' + slug] == 1 and (hub.url, 'app-' + slug) in page.links, url
        destinations = {path for path, _ in page.links}
        # Discovery uses its canonical Portuguese URL in the language menu.
        if slug == 'discovery' and '/discovery/' in destinations:
            destinations.add('/pt/discovery/')
        expected = {h.cards[slug] for h in hubs.values()}
        assert expected <= destinations, url
        if slug == 'discovery':
            expected = (expected - {'/pt/discovery/'}) | {'/discovery/'}
        assert page.alternates == expected, (url, page.alternates ^ expected)
        if slug == 'stack-audit':
            assert page.checks == 10 and 'name="viewport"' in page.source, url
        assert destinations & (paths - {url, hub.cards['discovery']}), url
        assert not (page.related - paths), (url, page.related - paths)
        if slug in COPY[lang]['tasks']:
            assert page.ids['task-example'] == 1, url
            examples += 1
    for home in [f'/{lang}/'] + (['/'] if lang == 'en' else []):
        page = Page(home, lang)
        assert page.ids['field-service-path'] == 1 and (hub.url, 'field') in page.links, home
        for slug in ['zion-ai-site-survey-brief', 'zion-ai-spare-parts-matcher', 'zion-ai-rma-tracker']:
            assert (hub.cards[slug], 'task-example') in page.links, home

print(f'PASS: 6 homepages, 5 catalogs, {sum(len(h.cards) for h in hubs.values())} localized entries, {examples} worked examples')
