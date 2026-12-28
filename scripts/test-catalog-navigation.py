"""Offline read-only acceptance test: python3 scripts/test-catalog-navigation.py out"""
import json
import sys
from collections import Counter
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urlsplit

from catalog_navigation import QUIZ_LINKS, PROJECTS, PRACTICE, STOCK, TRAVEL, SUPPORT, CONSULTING_BRL, FIELD_CHECKS, CALCULATORS
from html import unescape

ROOT = Path(sys.argv[1])
LANG = {'en': 'en', 'pt': 'pt-BR', 'es': 'es', 'fr': 'fr', 'de': 'de'}
COPY = json.loads((Path(__file__).resolve().parents[1] / 'content/catalog-tasks.json').read_text())


class Page(HTMLParser):
    def __init__(self, url, lang):
        super().__init__()
        self.url = url
        self.ids = Counter()
        self.links = set()
        self.link_counts = Counter()
        self.alternates = set()
        self.example_links = []
        self.in_examples = False
        self.checks = 0
        self.cards = {}
        self.entry = None
        self.related = set()
        self.path_relative_resources = []
        target = ROOT / url.strip('/')
        self.source = (target / 'index.html' if url.endswith('/') else target).read_text()
        self.feed(self.source)
        assert self.lang == LANG[lang], (url, self.lang)
        assert '/undefined/' not in self.source, url

    def handle_starttag(self, tag, attrs):
        data = dict(attrs)
        for key in ('href', 'src', 'action', 'poster'):
            address = data.get(key)
            if address and not address.startswith(('/', '#', '?')) and not urlsplit(address).scheme:
                self.path_relative_resources.append(address)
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
        if tag == 'details' and data.get('class') == 'sample-locales':
            self.in_examples = True
        if tag == 'a' and 'href' in data:
            if self.in_examples:
                self.example_links.append((data.get('lang'), data.get('hreflang'), data['href']))
            link = urlsplit(data['href'])
            if link.netloc not in ('', 'ziontechgroup.com'):
                return
            self.links.add((link.path, link.fragment))
            self.link_counts[(link.path, link.fragment)] += 1
            if self.entry:
                self.cards[self.entry] = link.path
                self.entry = None
            if data.get('class') == 'card':
                self.related.add(link.path)

    def handle_endtag(self, tag):
        if tag == 'details':
            self.in_examples = False


hubs = {key: Page(('/' if key == 'en' else f'/{key}/') + 'apps-network/', key) for key in LANG}

# The generated catalog alias keeps its worked example; the separate Portuguese
# questionnaire gets the same four contextual routes without that extra content.
for locale, hub in hubs.items():
    quiz, fragment = QUIZ_LINKS['discovery']
    paths = [hubs[locale].cards['discovery']]
    if locale == 'pt':
        paths.append('/discovery/')
    expected_context = (
        (f'/zion-app-network/practice/{quiz}-{locale}.html', fragment),
        (hub.url, 'work'),
        (f'/zion-app-network/projects-{locale}.html', 'p-discovery'),
        (hub.url, 'app-discovery'),
    )
    for path in paths:
        page = Page(path, locale)
        assert page.ids['dq'] == 1, path
        for link in expected_context:
            assert page.link_counts[link] == 1, (path, link, page.link_counts[link])

english_alias = Page('/en/apps-network/', 'en')
assert english_alias.source == hubs['en'].source, 'English catalog alias must mirror the rendered canonical page'
assert '<link rel="canonical" href="https://ziontechgroup.com/apps-network/">' in english_alias.source
assert '<link rel="alternate" hreflang="en" href="https://ziontechgroup.com/apps-network/">' in english_alias.source
assert len(english_alias.cards) == 70 and all(english_alias.ids[f'app-{slug}'] == 1 for slug in english_alias.cards)
assert not english_alias.path_relative_resources, english_alias.path_relative_resources

app_sitemap = (ROOT / 'apps-network-sitemap.xml').read_text()
assert len(PROJECTS) == 23 and set(PROJECTS) <= hubs['en'].cards.keys()
examples = 0
time_steps = ['zion-ai-site-survey-planner', 'zion-ai-field-dispatch-optimizer', 'zion-ai-hours-tracker']
assert (ROOT / 'assets/js/field-time.js').is_file()
assert (ROOT / 'assets/js/spare-stock.js').is_file()
assert set(PRACTICE).isdisjoint(COPY['en']['tasks'])
assert all(len(set(case.values())) == len(LANG) and all(case.values()) for case in PRACTICE.values())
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
    finder = f'/zion-app-network/projects-{lang}.html'
    assert (finder, '') in hub.links, lang
    practice = f'/zion-app-network/collections-{lang}.html'
    assert (practice, '') in hub.links, hub.url
    field_quiz = f'/zion-app-network/practice/field-{lang}.html'
    assert (field_quiz, 'topics') in hub.links, hub.url
    assert set(QUIZ_LINKS) == set(hub.cards), hub.url
    network = '/zion-app-network/' + ('' if lang == 'en' else f'home-{lang}.html')
    assert (network, 'field-calculators') in hub.links, hub.url
    assert set(FIELD_CHECKS).issubset(hub.cards)
    assert set(CALCULATORS[lang]['links']) == set(FIELD_CHECKS.values())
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
    order = list(hub.cards.values())
    assert len(order) == hub.source.count('class="catalog-sample"')
    assert set(hub.cards) == set(PRACTICE) | set(COPY[lang]['tasks']) | set(time_steps)
    for index, (slug, url) in enumerate(hub.cards.items()):
        page = Page(url, lang)
        assert (finder, 'p-' + slug) in page.links and page.source.count('data-finder>') == 1, url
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
        assert page.ids['task-example'] == 1 and (url, 'task-example') in hub.links, url
        assert f'class="catalog-sample" href="{url}#task-example"' in hub.source
        assert page.source.count('class="sample-locales"') == 1, url
        # Each catalog target is checked for exactly one task-example above.
        # Form canonicals and unrelated links cannot substitute for an example.
        switches = {(code, code, other.cards[slug] + '#task-example')
                    for code, other in hubs.items() if code != lang}
        assert len(page.example_links) == len(switches), url
        assert set(page.example_links) == switches, (url, switches ^ set(page.example_links))
        assert page.ids['distance-check'] == int(slug == SUPPORT)
        if slug == SUPPORT:
            assert all(page.ids[f'distance-{i}'] == 1 for i in range(2))
            assert TRAVEL[lang]['example'] in unescape(page.source)
            assert (hub.cards[time_steps[-1]], 'task-example') in page.links
        topic, case = QUIZ_LINKS[slug]
        assert (f'/zion-app-network/practice/{topic}-{lang}.html', case) in page.links, url
        assert page.source.count('class="practice-question"') == 1, url
        if slug in PRACTICE:
            assert PRACTICE[slug][lang] in unescape(page.source), url
        next_url = order[(index + 1) % len(order)]
        assert f'class="practice-next" href="{next_url}#task-example"' in page.source, url
        assert page.source.count('class="practice-next"') == 1
        if slug in FIELD_CHECKS:
            check = CALCULATORS[lang]['links'][FIELD_CHECKS[slug]]
            assert page.source.count('class="field-check"') == 1 and (check['path'], '') in page.links, url
        assert page.ids['spare-stock'] == int(slug == 'depot-stock-balancer')
        if slug == 'depot-stock-balancer':
            assert all(page.ids[f'part-{n}'] == 1 for n in range(5))
            assert STOCK[lang]['available'] in unescape(page.source)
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
        assert page.ids['project-finder'] == 1 and (finder, '') in page.links, home
        assert (finder, 'case-3') in page.links and (hub.cards['cloud-cost-estimator'], 'task-example') in page.links, home
        assert page.ids['pilot-planner-start'] == 1 and (planner, '') in page.links, home
        assert (mapper, '') in page.links, home
        suffix = {'en': '', 'pt': '-pt-br'}.get(lang, f'-{lang}')
        cost_example = f'/zion-app-network/app-to-pilot-paths-2026{suffix}.html#pilot-unit-cost-example'
        pilot_card = page.source.split('id="pilot-planner-start"', 1)[1].split('</article>', 1)[0]
        assert page.source.count('data-pilot-cost-example') == 1, home
        assert f'<a href="{cost_example}" hreflang="{LANG[lang]}" data-pilot-cost-example>' in pilot_card, home
        assert (collection, '') in page.links, home
        assert page.ids['visit-distance'] == 1 and TRAVEL[lang]['title'] in unescape(page.source)
        assert (hub.cards[SUPPORT], 'task-example') in page.links
        assert (('/discovery/' if lang == 'pt' else f'/{lang}/discovery/'), 'dq') in page.links
        assert CONSULTING_BRL in page.source
        assert TRAVEL[lang]["plan"] in unescape(page.source)
        assert page.ids['visit-time-record'] == 1, home
        assert page.ids['practice-by-topic'] == 1, home
        assert (field_quiz, '') in page.links and (field_quiz, 'topics') in page.links, home
        assert (f'/zion-app-network/practice/costs-{lang}.html', '') in page.links, home
        assert page.ids['field-calculators'] == 1 and ('', 'field-calculators') in page.links, home
        assert (CALCULATORS[lang]['links']['stock']['path'], 'returns') in page.links, home
        assert CALCULATORS[lang]['returns']['intro'] in unescape(page.source), home
        for stem in ('batch67-sept27', 'batch55-sept27', 'batch73-oct03', 'batch59-sept27'):
            assert (collection.replace('batch49-sept26', stem), '') in page.links, home
        assert page.ids['incident-to-visit'] == 1 and (practice, '') in page.links, home
        for stem in ('batch50-sept26', 'batch91-oct05'):
            assert (collection.replace('batch49-sept26', stem), '') in page.links, home
        assert page.ids['parts-availability'] == 1 and STOCK[lang]['title'] in unescape(page.source)
        for slug in ('depot-stock-balancer', 'warranty-lens'):
            assert (hub.cards[slug], 'task-example') in page.links, home
        assert all((hub.cards[slug], 'task-example') in page.links for slug in time_steps), home
        assert page.ids['field-service-path'] == 1 and (hub.url, 'field') in page.links, home
        for slug in ['zion-ai-site-survey-brief', 'zion-ai-spare-parts-matcher', 'zion-ai-rma-tracker']:
            assert (hub.cards[slug], 'task-example') in page.links, home

print(f'PASS: 6 homepages, 5 catalogs, {sum(len(h.cards) for h in hubs.values())} localized entries, {examples} worked examples')
