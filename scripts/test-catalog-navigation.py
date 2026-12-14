"""Offline read-only acceptance test: python3 scripts/test-catalog-navigation.py out"""
import json
import sys
from collections import Counter
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urlsplit

from catalog_navigation import PROJECTS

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
        target = ROOT / url.strip('/')
        self.source = (target / 'index.html' if url.endswith('/') else target).read_text()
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
app_sitemap = (ROOT / 'apps-network-sitemap.xml').read_text()
assert len(PROJECTS) == 23 and set(PROJECTS) <= hubs['en'].cards.keys()
examples = 0
time_steps = ['zion-ai-site-survey-planner', 'zion-ai-field-dispatch-optimizer', 'zion-ai-hours-tracker']
assert (ROOT / 'assets/js/field-time.js').is_file()
assert Page('/services-hub/', 'en').ids['what-it-is'] == 1
for lang, hub in hubs.items():
    assert len(hub.cards) == len(set(hub.cards.values())) == 70, hub.url
    assert hub.cards.keys() == hubs['en'].cards.keys(), lang
    assert hub.ids['catalog-find'] == 1 and hub.ids['catalog-query'] == 1, lang
    assert COPY[lang]['tasks'].keys() == COPY['en']['tasks'].keys(), lang
    paths = set(hub.cards.values())
    planner = ('/' if lang == 'pt' else f'/{lang}/') + 'automation-pilot-planner/'
    prefix = '/' if lang == 'en' else f'/{lang}/'
    collection = '/zion-app-network/app-network-batch49-sept26' + ('' if lang == 'en' else '-' + lang) + '.html'
    assert (collection, '') in hub.links, hub.url
    if lang != 'en':
        forward = (ROOT / lang / 'technician-scheduler-ai/index.html').read_text()
        dest = f'/technician-scheduler-ai/{lang}/'
        assert f'content="0; url={dest}"' in forward and f'<a href="{dest}">' in forward
        assert f'rel="canonical" href="https://ziontechgroup.com{dest}"' in forward
    assert (planner, '') in hub.links, hub.url
    app_list = Page(prefix + 'apps/', lang)
    assert app_list.ids['pilot-planner-start'] == 1 and (planner, '') in app_list.links, app_list.url
    mapper = planner.replace('automation-pilot-planner', 'ai-opportunity-mapper')
    steps = '/apps/discovery-to-action' + ('' if lang == 'pt' else '-' + lang) + '.html'
    assert (mapper, '') in app_list.links, lang
    journey = [planner, mapper, steps]
    sitemap = (ROOT / 'apps/apps-sitemap.xml').read_text()
    for url in journey:
        # HTML guides use a filename while the tools use directory routes.
        page = Page(url, lang)
        assert f'<loc>https://ziontechgroup.com{url}</loc>' in sitemap, url
        assert {u for u, _ in page.links} >= set(journey) - {url}, url
        assert (hub.url, '') in page.links, url
        assert len(page.alternates) == len(LANG) and url in page.alternates, url
        assert (f'/{lang}/discovery/', 'dq') in page.links, url
    assert (ROOT / 'assets/js/opportunity-map.js').is_file()
    direct = {}
    for slug, url in hub.cards.items():
        page = Page(url, lang)
        if lang == 'en' and slug in PROJECTS:
            assert url == f'/en/{slug}/', url
            assert (f'/{slug}/', '') in page.links and page.source.count('data-original-project') == 1, url
            canonical = 'https://ziontechgroup.com' + url
            assert f'rel="canonical" href="{canonical}"' in page.source, url
            assert f'<loc>{canonical}</loc>' in app_sitemap, url
        assert hub.ids['app-' + slug] == 1 and (hub.url, 'app-' + slug) in page.links, url
        destinations = {path for path, _ in page.links}
        direct[url] = (destinations & paths) - {url}
        if slug in ('ai-ticket-sentinel', 'zion-ai-help-desk', 'zion-ai-field-dispatch-optimizer',
                    'ai-customer-support-pro', 'zion-ai-site-survey-brief', 'zion-ai-rma-tracker'):
            assert planner in destinations, url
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
        assert page.source.count('class="catalog-sequence"') == 1, url
        if slug in time_steps:
            assert (collection, '') in page.links, url
            for other in time_steps:
                if other != slug:
                    assert (hub.cards[other], 'task-example') in page.links, url
            assert page.ids['time-check'] == int(slug == time_steps[-1]), url
        if slug in COPY[lang]['tasks'] or slug in time_steps:
            assert page.ids['task-example'] == 1, url
            examples += 1
    # No hub shortcuts or language switches. Start on every detail page.
    for start in paths:
        seen = {start}
        stack = [start]
        while stack:
            following = direct[stack.pop()] - seen
            seen.update(following)
            stack.extend(following)
        assert seen == paths, (start, sorted(paths - seen))
    print(lang, sum(map(len, direct.values())), 'same-language links, all entries reachable')
    for home in [f'/{lang}/'] + (['/'] if lang == 'en' else []):
        page = Page(home, lang)
        assert page.ids['pilot-planner-start'] == 1 and (planner, '') in page.links, home
        assert (mapper, '') in page.links, home
        assert (collection, '') in page.links, home
        assert page.ids['visit-time-record'] == 1, home
        assert all((hub.cards[slug], 'task-example') in page.links for slug in time_steps), home
        assert page.ids['field-service-path'] == 1 and (hub.url, 'field') in page.links, home
        for slug in ['zion-ai-site-survey-brief', 'zion-ai-spare-parts-matcher', 'zion-ai-rma-tracker']:
            assert (hub.cards[slug], 'task-example') in page.links, home

print(f'PASS: 6 homepages, 5 catalogs, {sum(len(h.cards) for h in hubs.values())} localized entries, {examples} worked examples')
