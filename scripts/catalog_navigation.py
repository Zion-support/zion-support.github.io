"""Localize the Pages catalog, its worked examples and homepage entry points."""
import json
import re
from html import escape, unescape
from pathlib import Path

ORIGIN = 'https://ziontechgroup.com'
DATA = json.loads((Path(__file__).resolve().parents[1] / 'content/catalog-tasks.json').read_text())
LANGS = {'en': 'English', 'pt': 'Português', 'es': 'Español', 'fr': 'Français', 'de': 'Deutsch'}
GROUPS = ('money', 'ops', 'govern', 'work', 'ai', 'field', 'hub')
FIELD = ('zion-ai-site-survey-brief', 'zion-ai-spare-parts-matcher', 'zion-ai-rma-tracker')
# These root paths are redirects or belong to separate projects. Keep them intact.
GUIDES = frozenset(DATA['en']['tasks']).difference(FIELD)
LOCAL_EN = GUIDES | {'zion-project-master', 'zion-edge-ai-platform', 'discovery'}
STYLE = '<link rel="stylesheet" href="/assets/css/catalog-entries.css">'
CARD = re.compile(r'<div class="card" id="app-([a-z0-9-]+)">\s*<h3><a href="([^"]+)">([^<]+)</a>')


def route(lang, slug):
    return ('/' if lang == 'en' and slug not in LOCAL_EN else f'/{lang}/') + slug + '/'


def languages(lang, slug):
    links = []
    for key, label in LANGS.items():
        current = ' aria-current="page"' if lang == key else ''
        links.append(f'<a href="{route(key, slug)}" hreflang="{key}" lang="{key}"{current}>{label}</a>')
    return f'<nav class="catalog-languages" aria-label="{DATA[lang]["language"]}">' + ''.join(links) + '</nav>'


def english_guide(slug, title):
    intro = escape(DATA['en']['tasks'][slug][0])
    alternates = ''.join(f'<link rel="alternate" hreflang="{key}" href="{ORIGIN}{route(key, slug)}">'
                         for key in LANGS)
    canonical = ORIGIN + route('en', slug)
    return f"""<!doctype html>
<html lang="en"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>{title} planning guide · Zion Tech Group</title>
<meta name="description" content="{intro}">
<link rel="canonical" href="{canonical}">
{alternates}<link rel="alternate" hreflang="x-default" href="{canonical}">
<link rel="stylesheet" href="/assets/css/apps-network-overview.css">{STYLE}
</head><body data-catalog-guide="{slug}">
<header><div class="wrap"><a href="/en/">Zion Tech Group</a>{languages('en', slug)}</div></header>
<main class="wrap"><p>Zion Apps Network · Planning guide</p>
<h1>{title}</h1><p class="lead">{intro}</p>
<section id="catalog-example"><h2>Worked example</h2><p>{escape(DATA['en']['tasks'][slug][1])}</p></section>
<p><a class="button" href="/en/discovery/#dq">Describe your project in free online Discovery</a></p>
</main></body></html>
"""


def field_path(lang, current=None):
    copy = DATA[lang]
    items = []
    for slug, label in zip(FIELD, copy['steps'], strict=True):
        item = (f'<span aria-current="step">{label}</span>' if slug == current else
                f'<a href="{route(lang, slug)}#catalog-example">{label}</a>')
        items.append(f'<li>{item}</li>')
    intro = '' if current else f'<p>{copy["intro"]}</p>'
    return (f'<div class="catalog-path" id="field-service-path"><h3>{copy["title"]}</h3>{intro}'
            f'<ol>{"".join(items)}</ol><a href="{route(lang, "apps-network")}#field">{copy["browse"]}</a></div>')


def with_css(source):
    return source if STYLE in source else source.replace('</head>', STYLE + '</head>', 1)


def promote(root, lang):
    for file in [root / lang / 'index.html'] + ([root / 'index.html'] if lang == 'en' else []):
        source = file.read_text()
        block = field_path(lang)
        marker = '<div class="zhg-grid">'
        if 'id="field-service-path"' in source:
            source = re.sub(r'<div class="catalog-path" id="field-service-path">.*?</div>', lambda _: block, source)
        elif marker in source:
            source = source.replace(marker, block + '\n' + marker, 1)
        else:
            raise ValueError(f'Missing homepage planning section: {file}')
        file.write_text(with_css(source))


def finder(lang):
    c = DATA[lang]
    links = ''.join(f'<a href="#{key}">{escape(label)}</a>'
                    for key, label in zip(GROUPS, c['groups'], strict=True))
    return (f'<div id="catalog-finder"><div id="catalog-search" role="search" hidden>'
            f'<label for="catalog-query">{escape(c["find"])}</label>'
            f'<div><input type="search" id="catalog-query" maxlength="100" autocomplete="off" '
            f'placeholder="{escape(c["hint"])}" aria-controls="catalog-results">'
            f'<button type="button">{c["clear"]}</button></div>'
            f'<p id="catalog-results" role="status" data-count="{c["count"]}" data-none="{escape(c["none"])}"></p>'
            f'</div><nav aria-label="{escape(c["topics"])}">{links}</nav></div>')


def prepare_hub(source, lang):
    copy = DATA[lang]
    for group, title in zip(GROUPS, copy['groups'], strict=True):
        pattern = rf'(<section id="{group}">\s*<h2>)[^<]+(</h2>\s*<p class="sub">)(\d+)[^<]*(</p>)'
        source = re.sub(pattern, lambda m: m[1] + escape(title) + m[2] + copy['count'] + ' · ' + m[3] + m[4], source)
    source = re.sub(r'<!--catalog-finder:start-->.*?<!--catalog-finder:end-->', '', source, flags=re.S)
    source = source.replace('<section id="money">', '<!--catalog-finder:start-->' + finder(lang) +
                            '<!--catalog-finder:end--><section id="money">', 1)
    for slug, (title, _) in copy['tools'].items():
        url = re.escape(route(lang, slug))
        source = re.sub(rf'(<a href="{url}">)[^<]+(</a>)', lambda m: m[1] + escape(title) + m[2], source)
    summaries = {k: v[0] for k, v in copy['tasks'].items()}
    summaries.update({k: v[1] for k, v in copy['tools'].items()})
    for slug, intro in summaries.items():
        pattern = rf'(<h3><a href="{re.escape(route(lang, slug))}">[^<]+</a></h3>\s*<p>)[^<]*(</p>)'
        source = re.sub(pattern, lambda m: m[1] + escape(intro) + m[2], source)
    return source


def local_metadata(source):
    """Use the actual localized card labels and destinations in structured data."""
    cards = CARD.findall(source)

    def update(m):
        data = json.loads(m[2])
        if data.get('@type') != 'CollectionPage':
            return m[0]
        data['hasPart'] = [{'@type': 'WebPage', 'name': unescape(name), 'url': ORIGIN + url}
                           for _, url, name in cards]
        return m[1] + json.dumps(data, ensure_ascii=False, separators=(',', ':')).replace('<', '\\u003c') + m[3]

    return re.sub(r'(<script type="application/ld\+json">)(.*?)(</script>)', update, source, flags=re.S)


def local_links(source, lang, slug, rows, summaries):
    """Repair broken selectors and localize related cards, leaving language choices intact."""
    for key in LANGS:
        old = ('/' if key == 'en' else f'/{key}/') + 'undefined/'
        source = source.replace(f'href="{ORIGIN}{old}"', f'href="{ORIGIN}{route(key, slug)}"')

    def card(m):
        key = m[2]
        if key not in rows:
            return m[0]
        item = m[1] + rows[key][0] + m[3]
        item = re.sub(r'<h3>[^<]*</h3>', lambda _: f'<h3>{rows[key][1]}</h3>', item)
        if key in summaries:
            item = re.sub(r'<p>[^<]*</p>', lambda _: f'<p>{summaries[key]}</p>', item)
        return item

    source = re.sub(r'(<a class="card" href=")/(?:[a-z]{2}/)?([a-z0-9-]+)/(".*?</a>)', card, source, flags=re.S)
    source = re.sub(r'(<section id="related">\s*<h2>[^<]+</h2>)\s*<p class="note">[^<]*</p>', r'\1', source)
    return source.replace('>Começar Discovery gratuita<', '>Começar o Discovery gratuito<').replace(
        '>Empezar Discovery gratuito<', '>Empezar el Discovery gratuito<')


def worked_example(source, lang, slug):
    copy = DATA[lang]
    intro, case = map(escape, copy['tasks'][slug])
    extra = field_path(lang, slug) if slug in FIELD else ''
    if slug == 'finops-estimator':
        url = route(lang, 'apps') + 'finops-scenario-estimator.html'
        extra = f'<p><a href="{url}">{copy["estimate"]}</a></p>'
    section = f'<section id="catalog-example"><h2>{copy["example"]}</h2><p>{case}</p>{extra}</section>'
    if 'id="catalog-example"' in source:
        return re.sub(r'<section id="catalog-example">.*?</section>', lambda _: section, source, flags=re.S)
    if '<section id="what">' not in source:
        return source.replace('<section aria-labelledby="related">', section + '<section aria-labelledby="related">', 1)
    # These static profiles repeated the same category boilerplate for every app.
    source = re.sub(r'<p class="lede">[^<]*</p>', lambda _: f'<p class="lede">{intro}</p>', source, count=1)
    source = re.sub(r'<meta name="description" content="[^"]*">', lambda _: f'<meta name="description" content="{intro}">', source)
    source = re.sub(r'<div class="badges">.*?</div>', f'<p class="note">{copy["guide"]}</p>', source, flags=re.S)
    source = re.sub(r'<section id="what">.*?(?=<section id="related">)', lambda _: section, source, flags=re.S)
    # A planning example is a web page, not an offer for a free software license.
    def profile(m):
        data = json.loads(m[2])
        if data.get('@type') != 'SoftwareApplication':
            return m[0]
        data.update({'@type': 'WebPage', 'description': unescape(intro)})
        for key in ('offers', 'applicationCategory', 'operatingSystem'):
            data.pop(key, None)
        return m[1] + json.dumps(data, ensure_ascii=False, separators=(',', ':')).replace('<', '\\u003c') + m[3]
    return re.sub(r'(<script type="application/ld\+json">)(.*?)(</script>)', profile, source, flags=re.S)


def detail(source, lang, slug):
    if slug in DATA[lang]['tasks']:
        source = worked_example(source, lang, slug)
    hub = route(lang, 'apps-network')
    target = hub + '#app-' + slug
    if lang == 'en' and slug in ('stack-audit', 'services-hub', 'zion-ai-chatbot-builder'):
        if 'class="catalog-languages"' not in source:
            source = source.replace('<h1', languages(lang, slug) + '<h1', 1)
    # Reuse the existing hub button. Pages with unrelated layouts get one return link.
    if f'href="{target}"' not in source:
        source = re.sub(rf'href="{re.escape(hub)}">[^<]+</a>',
                        f'href="{target}">{DATA[lang]["entry"]}</a>', source, count=1)
    if f'href="{target}"' not in source:
        closing = '</main>' if '</main>' in source else '</body>'
        back = f'<p class="catalog-return"><a href="{target}">{DATA[lang]["entry"]}</a></p>'
        source = source.replace(closing, back + closing, 1)
    return with_css(source)
