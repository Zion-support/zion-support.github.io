"""Run against the assembled public site: python3 scripts/tests/test_catalog_navigation.py out."""
import json
import re
import sys
from html import unescape
from pathlib import Path


def verify(root):
    cases = json.loads((Path(__file__).resolve().parents[2] / 'content/catalog-pilot-examples.json').read_text())
    locales = ('en', 'pt', 'es', 'fr', 'de')
    for locale in locales:
        prefix = '/' if locale == 'en' else f'/{locale}/'
        hub = (root / prefix.strip('/') / 'apps-network/index.html').read_text()
        home = (root / locale / 'index.html').read_text()
        planner = '/zion-app-network/' + ('' if locale == 'en' else f'home-{locale}.html') + '#visit-window'
        assert planner in home and planner in hub
        if locale == 'en':
            assert planner in (root / 'index.html').read_text()
        assert hub.count('id="catalog-query"') == 1
        groups = re.findall(r'<a href="#([a-z]+)">', hub.split('class="catalog-jump"', 1)[1].split('</nav>', 1)[0])
        assert len(set(groups)) == 7 and all(hub.count(f'<section id="{g}">') == 1 for g in groups)
        cards = re.findall(r'<div class="card" id="app-([^"]+)">\s*<h3><a href="([^"]+)">.*?'
                           r'<div class="rel">(.*?)</div>', hub, re.S)
        graph = {url: set(re.findall(r'<a href="([^"]+)">', links)) for _, url, links in cards}
        assert len(graph) == int(re.search(r'<div class="stat"><b>(\d+)</b>', hub)[1])
        for start in graph:
            seen = set()
            todo = [start]
            while todo:
                current = todo.pop()
                seen.add(current)
                todo.extend(graph[current] - seen)
            assert seen == graph.keys(), start
        visits = 0
        for slug, url, _ in cards:
            page = root / url.strip('/') / 'index.html'
            if not page.exists() and locale == 'en' and slug in {'zion-ai-observability', 'zion-ai-agent-marketplace'}:
                continue  # Independently published GitHub projects.
            source = page.read_text()
            assert re.search(f'<html[^>]*lang="{locale}(-BR)?"', source, re.I), page
            for section in re.findall(r'<section id="related">(.*?)</section>', source, re.S):
                for link in re.findall('<a class="card" href="([^"]+)">', section):
                    assert link in graph, (page, link)
            if slug in cases:
                assert unescape(source).count(cases[slug][locale]) >= 1, page
                assert f'href="/en/{slug}/"' in source or f'href="https://ziontechgroup.com/en/{slug}/"' in source
            visits += planner in source
        assert visits >= 11, (locale, visits)
        print(locale, len(cards), 'entries,', sum(map(len,graph.values())), 'links,', visits, 'planner links')


if __name__ == '__main__':
    verify(Path(sys.argv[1]))
