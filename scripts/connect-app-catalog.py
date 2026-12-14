"""Connect the published catalog cards and their same-language detail pages."""

import argparse
import html
import json
import re
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urlsplit

import catalog_navigation as nav_ui


COPY = {
    "en": ("Link to this entry", "Related apps", "View this catalog entry"),
    "pt": ("Link para esta entrada", "Apps relacionados", "Ver esta ficha no catálogo"),
    "es": ("Enlace a esta entrada", "Aplicaciones relacionadas", "Ver la ficha en el catálogo"),
    "fr": ("Lien vers cette fiche", "Applications associées", "Voir cette fiche dans le catalogue"),
    "de": ("Link zu diesem Eintrag", "Verwandte Apps", "Diesen Katalogeintrag ansehen"),
}
# These are the cards from the maintained hub renderers. Match only the heading,
# leaving summaries, JSON-LD, product links and the existing related links intact.
HEADING = re.compile(r'(<div class="card">\s*<h3>)(<a href="([^"]+)">([^<]+)</a>)(</h3>)')
MANAGED = re.compile(r'<!--catalog-neighbors:start-->.*?<!--catalog-neighbors:end-->', re.S)
STYLES = '<link rel="stylesheet" href="/assets/css/catalog-entries.css">'
SCRIPT = '<script src="/assets/js/catalog-entries.js" defer></script>'


class Links(HTMLParser):
    def __init__(self):
        super().__init__()
        self.destinations = set()
        self.redirect = False

    def handle_starttag(self, tag, attrs):
        data = dict(attrs)
        if tag == 'a' and data.get('href'):
            url = urlsplit(data['href'])
            if url.netloc in ('', 'ziontechgroup.com'):
                self.destinations.add(url.path)
        if tag == 'meta' and (data.get('http-equiv') or '').lower() == 'refresh':
            self.redirect = True


# The legacy English paths are GitHub project redirects to HTTP custom domains.
# The first-party English guides are served under the language directory.
ENGLISH_GUIDES = ("zion-edge-ai-platform", "zion-project-master", *sorted(nav_ui.GUIDES))


def secure_destinations(source):
    for slug in ENGLISH_GUIDES:
        source = source.replace(f'"/{slug}/"', f'"/en/{slug}/"')
        source = source.replace(f'https://ziontechgroup.com/{slug}/', f'https://ziontechgroup.com/en/{slug}/')
    return source


def add_planning_cases(root):
    data = Path(__file__).resolve().parents[1] / "content/catalog-planning-guides.json"
    scenarios = json.loads(data.read_text())
    next_apps = {
        "zion-edge-ai-platform": ("sla-calculator", "ai-governance-checklist"),
        "zion-project-master": ("ai-form-builder", "roi-calc"),
    }
    for slug, paths in next_apps.items():
        for locale in COPY.keys() - {"en"}:
            copy = scenarios[slug][locale]
            page = root / locale / slug / "index.html"
            original = page.read_text()
            section = re.sub(r'<!--catalog-case:start-->.*?<!--catalog-case:end-->', '', original, flags=re.S)
            if section.count('</main>') != 1:
                raise ValueError(f'Missing planning page content: {page}')
            links = ''.join(f'<li><a href="/{locale}/{path}/">{html.escape(label)}</a></li>'
                            for path, label in zip(paths, copy["actions"], strict=True))
            paragraphs = ''.join(f'<p>{html.escape(copy[key])}</p>' for key in ('intro', 'method', 'decision'))
            block = ('<!--catalog-case:start--><section aria-labelledby="planning-case">'
                     f'<h2 id="planning-case">{html.escape(copy["title"])}</h2>{paragraphs}'
                     f'<ul>{links}</ul></section><!--catalog-case:end-->')
            section = section.replace('</main>', block + '</main>')
            if section != original:
                page.write_text(section)


def connect_related_cards(source):
    """Add return paths along curated links until the catalog can be traversed both ways."""
    pattern = re.compile(r'(<div class="card">\s*<h3><a href="([^"]+)">([^<]*)</a></h3>\s*'
                         r'<p>[^<]*</p>\s*<div class="rel">)(.*?)(</div>)', re.S)
    cards = list(pattern.finditer(source))
    if not cards or len(cards) != source.count('<div class="card">'):
        raise ValueError('Missing catalog card or related links')
    names = {m[2]: m[3] for m in cards}
    outgoing = {m[2]: re.findall(r'<a href="([^"]+)">', m[4]) for m in cards}
    graph = {page: set(neighbors) for page, neighbors in outgoing.items()}
    additions = {}

    def reachable(start):
        seen = {start}
        stack = [start]
        while stack:
            neighbors = graph[stack.pop()] - seen
            seen.update(neighbors)
            stack.extend(neighbors)
        return seen

    for page, neighbors in outgoing.items():
        for neighbor in neighbors:
            if page not in reachable(neighbor):
                graph[neighbor].add(page)
                additions.setdefault(neighbor, []).append(page)
    if len(reachable(cards[0][2])) != len(cards):
        raise ValueError('Catalog contains disconnected groups')
    for card in reversed(cards):
        extra = ''.join(f'<a href="{dest}">{names[dest]}</a>' for dest in additions.get(card[2], ()))
        end = card.end(4)
        source = source[:end] + extra + source[end:]
    count = sum(map(len, outgoing.values())) + sum(map(len, additions.values()))
    stats = list(re.finditer(r'<div class="stat"><b>(\d+)</b>', source))
    if len(stats) != 4:
        raise ValueError('Expected catalog entry, link, category and language counts')
    start, end = stats[1].span(1)
    return source[:start] + str(count) + source[end:]


def connect(root):
    add_planning_cases(root)
    baseline = None
    updated = 0
    for locale, (permalink, related, catalog) in COPY.items():
        prefix = '/' if locale == 'en' else f'/{locale}/'
        hub = prefix + 'apps-network/'
        hub_file = root / hub.strip('/') / 'index.html'
        source = secure_destinations(hub_file.read_text())
        # Normalize our presentation before rebuilding it on a repeated run.
        source = re.sub(r'<a class="catalog-permalink"[^>]*>[^<]*</a>', '', source)
        source = re.sub(r'(<div class="card") id="app-[a-z0-9-]+"', r'\1', source)
        nav_ui.promote(root, locale)
        source = connect_related_cards(nav_ui.prepare_hub(source, locale))
        matches = list(HEADING.finditer(source))
        rows = {}
        for match in matches:
            path = html.unescape(match[3])
            slug = path.rstrip('/').rsplit('/', 1)[-1]
            if not re.fullmatch(r'/(?:[a-z]{2}/)?[a-z0-9-]+/', path) or not path.startswith(prefix) or slug in rows:
                raise ValueError(f'Invalid or duplicate catalog entry: {locale} {path}')
            rows[slug] = (path, match[4])
        if len(matches) != source.count('<div class="card">') or not rows or (baseline is not None and rows.keys() != baseline):
            raise ValueError(f'Catalog entries differ across languages: {locale}')
        baseline = set(rows)
        names = dict(rows.values())
        summaries = {}
        for match in matches:
            summary = re.match(r'\s*<p>([^<]+)</p>', source[match.end():])
            if summary:
                summaries[match[3].rstrip('/').rsplit('/', 1)[-1]] = summary[1]
        # A common Discovery CTA alone does not connect two app detail pages.
        app_paths = {url for slug, (url, _) in rows.items() if slug != "discovery"}
        for match in reversed(matches):
            path = html.unescape(match[3])
            slug = path.rstrip('/').rsplit('/', 1)[-1]
            anchor = 'app-' + slug
            label = html.escape(f'{permalink} · {html.unescape(match[4])}', quote=True)
            link = f'<a class="catalog-permalink" href="#{anchor}" aria-label="{label}">#</a>'
            start, end = match.span()
            # Use the curated siblings of this card in their published order.
            card = re.match(r'\s*<p>[^<]*</p>\s*<div class="rel">(.*?)</div>', source[end:], re.S)
            siblings = [html.unescape(x) for x in re.findall(r'<a href="([^"]+)">', card[1])] if card else []
            heading = match[1].replace('class="card"', f'class="card" id="{anchor}"') + match[2] + link + match[5]
            source = source[:start] + heading + source[end:]
            page = root / path.strip('/') / 'index.html'
            original = page.read_text() if page.is_file() else ''
            if locale == 'en' and slug in nav_ui.GUIDES and (not original or f'data-catalog-guide="{slug}"' in original):
                page.parent.mkdir(parents=True, exist_ok=True)
                clean = nav_ui.english_guide(slug, match[4])
            elif not original:
                raise ValueError(f'Missing catalog page: {path}')
            else:
                clean = secure_destinations(MANAGED.sub('', original))
            clean = nav_ui.local_links(clean, locale, slug, rows, summaries)
            links = Links()
            links.feed(clean)
            if links.redirect:
                raise ValueError(f'Catalog detail redirects: {path}')
            if links.destinations & (app_paths - {path}):
                clean = nav_ui.detail(clean, locale, slug)
                if clean != original:
                    updated += 1
                    page.write_text(clean)
                continue
            options = [(p, names[p]) for p in dict.fromkeys(siblings) if p in names and p != path]
            if not options:
                raise ValueError(f"No related apps for {path}")
            items = [f'<a href="{html.escape(p, quote=True)}">{name}</a>' for p, name in options[:3]]
            items.append(f'<a href="{hub}#{anchor}">{catalog}</a>')
            nav = (f'<!--catalog-neighbors:start--><nav class="catalog-neighbors" aria-label="{related}">'
                   f'<strong>{related}</strong><ul>' + ''.join(f'<li>{item}</li>' for item in items)
                   + '</ul></nav><!--catalog-neighbors:end-->')
            closing = '</main>' if '</main>' in clean else '</body>'
            if closing not in clean:
                continue
            rendered = clean.replace(closing, nav + closing, 1)
            rendered = nav_ui.detail(rendered, locale, slug)
            if rendered != original:
                page.write_text(rendered)
                updated += 1
        if STYLES not in source:
            source = source.replace('</head>', STYLES + '</head>', 1)
        if SCRIPT not in source:
            source = source.replace('</body>', SCRIPT + '</body>', 1)
        hub_file.write_text(nav_ui.local_metadata(source))
    sitemap = root / "apps-network-sitemap.xml"
    if sitemap.is_file():
        sitemap.write_text(secure_destinations(sitemap.read_text()))
    print(f'{len(baseline)} entries across {len(COPY)} languages; {updated} detail pages updated.')


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('output', type=Path)
    connect(parser.parse_args().output)
