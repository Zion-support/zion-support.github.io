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
        self.hrefs = []
        self.redirect = False

    def handle_starttag(self, tag, attrs):
        data = dict(attrs)
        if tag == 'a' and data.get('href'):
            self.hrefs.append(data['href'])
            url = urlsplit(data['href'])
            if url.netloc in ('', 'ziontechgroup.com'):
                self.destinations.add(url.path)
        if tag == 'meta' and (data.get('http-equiv') or '').lower() == 'refresh':
            self.redirect = True


# The legacy English paths are GitHub project redirects to HTTP custom domains.
# The first-party English guides are served under the language directory.
PILOTS = json.loads((Path(__file__).resolve().parents[1] / "content/catalog-pilot-examples.json").read_text())
ENGLISH_GUIDES = ("zion-edge-ai-platform", "zion-project-master", *PILOTS, *nav_ui.GUIDES, *nav_ui.PROJECTS)
LANGUAGES = {
    "en": ("en", "English", "Pilot example"),
    "pt": ("pt-BR", "Português", "Exemplo de piloto"),
    "es": ("es", "Español", "Ejemplo de prueba piloto"),
    "fr": ("fr", "Français", "Exemple de projet pilote"),
    "de": ("de", "Deutsch", "Pilotbeispiel"),
}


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


# Catalog entries are already translated. Reuse that copy instead of the English
# fallback embedded in some of the older related-app cards.
RELATED_SECTION = re.compile(r'<section id="related">.*?</section>', re.S)
RELATED_CARD = re.compile(
    r'<a class="card" href="/(?:[a-z]{2}/)?([a-z0-9-]+)/">\s*'
    r'<div class="g">[^<]*</div>\s*<h3>[^<]*</h3>\s*<p>[^<]*</p>\s*</a>'
)
VISIT = {
    "en": "Check the visit window",
    "pt": "Simular a janela da visita",
    "es": "Calcular el tiempo de la visita",
    "fr": "Simuler la durée de la visite",
    "de": "Zeitbedarf für den Einsatz prüfen",
}
RELATED_HINT = {
    "en": "Select a related resource or return to this entry in the catalog.",
    "pt": "Escolha um recurso relacionado ou volte à ficha no catálogo.",
    "es": "Elige un recurso relacionado o vuelve a la ficha del catálogo.",
    "fr": "Choisissez une ressource associée ou revenez à la fiche du catalogue.",
    "de": "Wählen Sie ein passendes Werkzeug oder kehren Sie zum Katalogeintrag zurück.",
}


def catalog_copy(source):
    """Index category, localized URL, title and description from the seven groups."""
    entries = {}
    for group, label, body in re.findall(
            r'<section id="([a-z]+)">\s*<h2>([^<]+)</h2>(.*?)</section>', source, re.S):
        for path, name, description in re.findall(
                r'<div class="card">\s*<h3><a href="([^"]+)">([^<]+)</a></h3>\s*<p>([^<]+)</p>', body):
            slug = path.strip('/').split('/')[-1]
            entries[slug] = (group, label, path, name, description)
    return entries


def write_english_guide(page, slug, name, siblings, names):
    """Keep legacy service aliases intact and give the catalog a dedicated English guide."""
    marker = '<!--catalog-pilot-guide-->'
    if page.exists() and marker not in page.read_text():
        return
    if slug in PILOTS and set(PILOTS[slug]) != set(LANGUAGES):
        raise ValueError(f'Incomplete pilot translations for {slug}')
    origin = 'https://ziontechgroup.com'
    route = f'/en/{slug}/'
    alternates = ''.join(
        f'<link rel="alternate" hreflang="{lang}" href="{origin}/{code}/{slug}/">'
        for code, (lang, _, _) in LANGUAGES.items()
    )
    languages = ''.join(
        f'<a href="/{code}/{slug}/" hreflang="{lang}" lang="{lang}"'
        + (' aria-current="page"' if code == 'en' else '') + f'>{label}</a>'
        for code, (lang, label, _) in LANGUAGES.items()
    )
    links = ''.join(f'<li><a href="{p}">{names[p]}</a></li>'
                    for p in dict.fromkeys(siblings) if p in names and p != route)
    if not links:
        raise ValueError(f'No related catalog entries for {slug}')
    example = html.escape(PILOTS[slug]['en'] if slug in PILOTS else nav_ui.DATA['en']['tasks'][slug][0])
    page.parent.mkdir(exist_ok=True, parents=True)
    page.write_text(f"""<!doctype html>
<html lang="en"><head>{marker}
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>{name} planning guide | Zion Tech Group</title>
<meta name="description" content="{example}">
<link rel="canonical" href="{origin}{route}">{alternates}
<link rel="alternate" hreflang="x-default" href="{origin}{route}">
<link rel="stylesheet" href="/assets/css/apps-network-overview.css">
</head><body>
<header><div class="wrap"><a href="/en/">Zion Tech Group</a>
<nav aria-label="Language">{languages}</nav></div></header>
<main class="wrap"><h1>{name} planning guide</h1>
<section><h2>Pilot example</h2><p class="lead">{example}</p></section>
<section><h2>Review the results</h2><p>Compare your trial with a manual review of the same cases.
Record disagreements, choose who will resolve them and set a threshold for a second trial.</p></section>
<section><h2>Related apps</h2><ul>{links}</ul></section>
<div class="actions"><a class="button" href="/en/discovery/#dq">Start free online Discovery</a>
<a href="/apps-network/#app-{slug}">View this catalog entry</a></div>
</main></body></html>
""")


def localize_detail(source, locale, hub, slug, entries, catalog):
    """Keep each related link, label and return destination in the reader's language."""
    if slug in PILOTS and locale != 'en':
        example = html.escape(PILOTS[slug][locale])
        case = (f'<section id="catalog-example"><h2>{LANGUAGES[locale][2]}</h2>'
                f'<p class="note">{example}</p></section>')
        source = re.sub(r'<section id="catalog-example">.*?</section>', '', source, flags=re.S)
        anchor = '<section id="what">' if '<section id="what">' in source else '<section aria-labelledby="practice">'
        source = source.replace(anchor, case + anchor, 1)

    if slug not in entries or not RELATED_SECTION.search(source):
        return source

    def render_card(match):
        entry = entries.get(match[1])
        if not entry:
            return match[0]
        _, label, path, name, description = entry
        return (f'<a class="card" href="{path}">\n  <div class="g">{label}</div>\n'
                f'  <h3>{name}</h3>\n  <p>{description}</p>\n</a>')

    def render_related(match):
        block = RELATED_CARD.sub(render_card, match[0])
        return re.sub(r'<p class="note">[^<]+</p>\s*<div class="grid">',
                      f'<p class="note">{RELATED_HINT[locale]}</p>\n      <div class="grid">', block)

    source = RELATED_SECTION.sub(render_related, source)
    source = source.replace('>Começar Discovery gratuita</a>', '>Começar o Discovery gratuito</a>')
    source = source.replace('>Empezar Discovery gratuito</a>', '>Empezar el Discovery gratuito</a>')
    back = f'<a class="btn alt" href="{hub}#app-{slug}">{catalog}</a>'
    source = re.sub(r'<a class="btn alt" href="' + re.escape(hub) + r'">[^<]+</a>', lambda _: back, source)
    group, _, _, _, description = entries[slug]
    if group == 'field':
        # Field entry pages share the same summary as their catalog cards.
        source = re.sub(r'<p class="lede">[^<]+</p>', lambda _: f'<p class="lede">{description}</p>', source, count=1)
        source = re.sub(r'(<section id="what">\s*<h2>[^<]+</h2>\s*)<p class="note">[^<]+</p>',
                        lambda m: m[1] + f'<p class="note">{description}</p>', source)
        home = '' if locale == 'en' else f'home-{locale}.html'
        link = f'<a class="btn alt" href="/zion-app-network/{home}#visit-window">{VISIT[locale]}</a>'
        if '#visit-window"' not in source:
            source = source.replace('<div class="cta-row">', '<div class="cta-row">\n        ' + link, 1)
    return source


def mirror_english_catalog_alias(root):
    """Keep the legacy English URL on the exact rendered canonical catalog."""
    primary = root / 'apps-network' / 'index.html'
    alias = root / 'en' / 'apps-network' / 'index.html'
    alias.parent.mkdir(parents=True, exist_ok=True)
    alias.write_bytes(primary.read_bytes())


PT_DISCOVERY_CONTEXT_START = '<!--pt-discovery-context:start-->'
PT_DISCOVERY_CONTEXT_END = '<!--pt-discovery-context:end-->'


def connect_pt_discovery_context(root, entries, catalog):
    """Give the canonical questionnaire the catalog alias's four contextual links."""
    group, category, path, _, _ = entries['discovery']
    # If the catalog is switched to the canonical route, revisit this separate
    # export step instead of combining both navigation strategies.
    if path != '/pt/discovery/':
        raise ValueError('Portuguese Discovery catalog route changed')
    hub = nav_ui.route('pt', 'apps-network')
    topic, key = nav_ui.QUIZ_LINKS['discovery']
    links = (
        (f'{nav_ui.QUIZ_ROOT}{topic}-pt.html#{key}', nav_ui.QUIZ['pt']['question']),
        (f'{hub}#{group}', f'{nav_ui.TIME["pt"]["nav"][3]} · {html.unescape(category)}'),
        (f'{nav_ui.finder_path("pt")}#p-discovery', nav_ui.FINDER['pt']['back']),
        (f'{hub}#app-discovery', catalog),
    )
    alias = Links()
    alias.feed((root / path.strip('/') / 'index.html').read_text(encoding='utf-8'))
    if any(alias.hrefs.count(href) != 1 for href, _ in links):
        raise ValueError('Portuguese Discovery catalog context must be unique in its alias')

    canonical = root / 'discovery/index.html'
    original = canonical.read_bytes().decode('utf-8')
    starts = original.count(PT_DISCOVERY_CONTEXT_START)
    ends = original.count(PT_DISCOVERY_CONTEXT_END)
    if starts != ends or starts > 1:
        raise ValueError('Ambiguous Portuguese Discovery context markers')
    items = ''.join(f'<li><a href="{html.escape(href, quote=True)}" hreflang="pt-BR">'
                    f'{html.escape(label)}</a></li>' for href, label in links)
    block = (PT_DISCOVERY_CONTEXT_START
             + '<nav aria-label="Recursos da rede de apps Zion"><ul>'
             + items + '</ul></nav>' + PT_DISCOVERY_CONTEXT_END + '\n')
    clean = original
    if starts:
        # Remove only the exact generated bytes. Never consume other user or
        # questionnaire content between corrupted/misplaced markers.
        if original.count(block) != 1:
            raise ValueError('Malformed Portuguese Discovery context')
        clean = original.replace(block, '', 1)
    existing = Links()
    existing.feed(clean)
    if any(href in existing.hrefs for href, _ in links):
        raise ValueError('Portuguese Discovery context already exists outside managed block')
    target = '<section aria-labelledby="discovery-practical-guides">'
    if clean.count(target) != 1:
        raise ValueError('Expected one Portuguese Discovery practical guide section')
    end = clean.index('</section>', clean.index(target))
    rendered = clean[:end] + block + clean[end:]
    if rendered != original:
        canonical.write_bytes(rendered.encode('utf-8'))


def connect(root):
    # Build these profiles from the already filtered public export. The project
    # roots stay untouched and retain their own independent Pages deployments.
    for slug in nav_ui.PROJECTS:
        target = root / 'en' / slug / 'index.html'
        if target.exists() and 'data-original-project' not in target.read_text():
            raise ValueError(f'An English edition already owns {target}')
        target.parent.mkdir(exist_ok=True, parents=True)
        target.write_text((root / slug / 'index.html').read_text())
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
        entries = catalog_copy(source)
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
            if locale == 'en' and (slug in PILOTS or slug in nav_ui.GUIDES):
                write_english_guide(page, slug, names[path], siblings, names)
            if not page.is_file():
                continue
            original = page.read_text()
            clean = nav_ui.strip_practice(secure_destinations(MANAGED.sub('', original)))
            clean = re.sub(r'<nav class="catalog-sequence".*?</nav>', '', clean, flags=re.S)
            clean = localize_detail(clean, locale, hub, slug, entries, catalog)
            links = Links()
            links.feed(clean)
            if links.redirect:
                continue
            # Carry the curated hub graph through to the detail pages. Existing links
            # count only when they reach the actual local destination for this edition.
            missing = [p for p in dict.fromkeys(siblings)
                       if p != path and p in names and p not in links.destinations]
            items = [f'<a href="{html.escape(p, quote=True)}">{names[p]}</a>' for p in missing]
            if slug in ('ai-ticket-sentinel', 'zion-ai-help-desk', 'zion-ai-field-dispatch-optimizer',
                        'ai-customer-support-pro', 'zion-ai-site-survey-brief', 'zion-ai-rma-tracker'):
                items.append(nav_ui.planner_link(locale))
            clean = nav_ui.category_navigation(clean, locale, slug, entries)
            if not items:
                clean = nav_ui.detail(clean, locale, slug, catalog, entries)
                if clean != original:
                    updated += 1
                    page.write_text(clean)
                continue
            nav = (f'<!--catalog-neighbors:start--><nav class="catalog-neighbors" aria-label="{related}">'
                   f'<strong>{related}</strong><ul>' + ''.join(f'<li>{item}</li>' for item in items)
                   + '</ul></nav><!--catalog-neighbors:end-->')
            closing = next((mark for mark in ('<section id="cta">', '</main>', '</body>') if mark in clean), None)
            if not closing:
                raise ValueError(f'Missing navigation insertion point for {path}')
            rendered = clean.replace(closing, nav + closing, 1)
            rendered = nav_ui.detail(rendered, locale, slug, catalog, entries)
            if rendered != original:
                page.write_text(rendered)
                updated += 1
        if locale == 'pt':
            connect_pt_discovery_context(root, entries, catalog)
        if STYLES not in source:
            source = source.replace('</head>', STYLES + '</head>', 1)
        if SCRIPT not in source:
            source = source.replace('</body>', SCRIPT + '</body>', 1)
        hub_file.write_text(nav_ui.practice_links(nav_ui.local_metadata(source), locale))
    # Mirror after navigation and fragments are generated; both paths serve HTML
    # directly, so old query strings and fragment URLs need no redirect handling.
    mirror_english_catalog_alias(root)
    sitemap = root / "apps-network-sitemap.xml"
    if sitemap.is_file():
        sitemap.write_text(secure_destinations(sitemap.read_text()))
    print(f'{len(baseline)} entries across {len(COPY)} languages; {updated} detail pages updated.')


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('output', type=Path)
    connect(parser.parse_args().output)
