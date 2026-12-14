"""Localize the Pages catalog, its worked examples and homepage entry points."""
import json
import re
from html import escape, unescape
from pathlib import Path

ORIGIN = 'https://ziontechgroup.com'
DATA = json.loads((Path(__file__).resolve().parents[1] / 'content/catalog-tasks.json').read_text())
LANGS = {'en': 'English', 'pt': 'Português', 'es': 'Español', 'fr': 'Français', 'de': 'Deutsch'}
FIELD = ('zion-ai-site-survey-brief', 'zion-ai-spare-parts-matcher', 'zion-ai-rma-tracker')
# Extra planning entries leave the historical root redirects and sibling projects intact.
GUIDES = ('zion-ai-observability', 'zion-ai-agent-marketplace', 'finops-estimator')
# GitHub Pages serves independent projects at these root paths. Keep the actual
# project accessible from its English profile and place the profile under /en/.
PROJECTS = (
    'ai-tender-scout', 'cloud-cost-estimator', 'depot-stock-balancer',
    'finops-autopilot', 'licitacao-radar', 'llm-gateway',
    'model-observatory', 'ops-runbook-ai', 'prompt-shield',
    'secrets-sentinel', 'warranty-lens', 'zion-ai-chatbot-builder',
    'zion-ai-field-dispatch-optimizer', 'zion-ai-incident-commander', 'zion-ai-rma-tracker',
    'zion-ai-site-survey-brief', 'zion-ai-site-survey-planner', 'zion-ai-sla-breach-sentinel',
    'zion-ai-spare-parts-matcher', 'zion-ai-trade-compliance-checker', 'zion-ai-warranty-lifecycle',
    'zion-ai-warranty-tracker', 'zion-chatbot-builder',
)
STYLE = '<link rel="stylesheet" href="/assets/css/catalog-entries.css">'
CARD = re.compile(r'<div class="card" id="app-([a-z0-9-]+)">\s*<h3><a href="([^"]+)">([^<]+)</a>')


def route(lang, slug):
    return ('/' if lang == 'en' and slug not in GUIDES and slug not in PROJECTS else f'/{lang}/') + slug + '/'


TIME_STEPS = ('zion-ai-site-survey-planner', 'zion-ai-field-dispatch-optimizer', 'zion-ai-hours-tracker')
TIME = json.loads((Path(__file__).resolve().parents[1] / 'content/field-time.json').read_text())
for language in LANGS:
    DATA[language]['tasks'].update(zip(TIME_STEPS, TIME[language]['cases'], strict=True))


def collection_link(lang, css=''):
    suffix = '' if lang == 'en' else '-' + lang
    target = '/zion-app-network/app-network-batch49-sept26' + suffix + '.html'
    attr = f' class="{css}"' if css else ''
    return f'<a{attr} href="{target}">{escape(TIME[lang]["collection"])}</a>'


def time_links(lang, current=None):
    steps = []
    for slug, text in zip(TIME_STEPS, TIME[lang]['actions'], strict=True):
        item = (f'<span aria-current="step">{escape(text)}</span>' if current == slug else
                f'<a href="{route(lang, slug)}#task-example">{escape(text)}</a>')
        steps.append(f'<li>{item}</li>')
    return '<ol>' + ''.join(steps) + '</ol>'


def time_example(lang, slug):
    copy = TIME[lang]
    check = ''
    if slug == TIME_STEPS[-1]:
        fields = ''.join(
            f'<label>{escape(name)}<input type="number" id="record-{i}" inputmode="numeric" '
            f'min="{int(i == 0)}" max="1440" required step="1" value="{value}"></label>'
            for i, (name, value) in enumerate(zip(copy["fields"], (90, 20, 55, 15), strict=True)))
        messages = ' '.join(f'data-{key}="{escape(text)}"' for key, text in zip(
            ('total', 'missing', 'excess', 'balanced', 'invalid'), copy['results'], strict=True))
        check = (f'<div id="time-check" hidden><div class="time-fields">{fields}</div>'
                 f'<output for="record-0 record-1 record-2 record-3" aria-live="polite" aria-atomic="true" {messages}></output>'
                 f'<button type="button">{escape(copy["reset"])}</button></div>'
                 f'<p>{escape(copy["note"])}</p><script defer src="/assets/js/field-time.js"></script>')
    return (f'<div class="catalog-path"><h3>{escape(copy["heading"])}</h3>'
            + check + time_links(lang, slug) + collection_link(lang) + '</div>')


def category_navigation(source, lang, slug, entries):
    """Use the actual published order and routes, including English aliases."""
    group, title = entries[slug][:2]
    peers = [key for key, row in entries.items() if row[0] == group]
    index = peers.index(slug)
    label, previous, following, browse = map(escape, TIME[lang]['nav'])

    def neighbor(offset, caption):
        path, name = entries[peers[(index + offset) % len(peers)]][2:4]
        return f'<a href="{path}"><span>{caption}</span>{name}</a>'

    catalog = route(lang, 'apps-network')
    nav = (f'<nav class="catalog-sequence" aria-label="{label}">'
           + neighbor(-1, previous)
           + f'<a href="{catalog}#{group}"><span>{browse} · {index + 1}/{len(peers)}</span>{title}</a>'
           + neighbor(1, following) + '</nav>')
    if lang == 'en' and slug in PROJECTS:
        project = (f'<p class="catalog-return" data-original-project>'
                   f'<a href="/{slug}/">Open the standalone project · {entries[slug][3]}</a></p>')
        nav = project + nav
    closing = '</main>' if '</main>' in source else '</body>'
    return source.replace(closing, nav + closing, 1)


def languages(lang, slug):
    links = []
    for key, label in LANGS.items():
        current = ' aria-current="page"' if lang == key else ''
        links.append(f'<a href="{route(key, slug)}" hreflang="{key}" lang="{key}"{current}>{label}</a>')
    return f'<nav class="catalog-languages" aria-label="{DATA[lang]["language"]}">' + ''.join(links) + '</nav>'


def field_path(lang, current=None):
    copy = DATA[lang]
    items = []
    for slug, label in zip(FIELD, copy['steps'], strict=True):
        item = (f'<span aria-current="step">{label}</span>' if slug == current else
                f'<a href="{route(lang, slug)}#task-example">{label}</a>')
        items.append(f'<li>{item}</li>')
    intro = '' if current else f'<p>{copy["intro"]}</p>'
    return (f'<div class="catalog-path" id="field-service-path"><h3>{copy["title"]}</h3>{intro}'
            f'<ol>{"".join(items)}</ol><a href="{route(lang, "apps-network")}#field">{copy["browse"]}</a></div>')


def with_css(source):
    return source if STYLE in source else source.replace('</head>', STYLE + '</head>', 1)


PLANNING = json.loads((Path(__file__).resolve().parents[1] / 'content/catalog-pilot-planner.json').read_text())


def planner_link(lang, style=''):
    url = '/automation-pilot-planner/' if lang == 'pt' else f'/{lang}/automation-pilot-planner/'
    locale = 'pt-BR' if lang == 'pt' else lang
    css = f' class="{style}"' if style else ''
    return f'<a{css} href="{url}" hreflang="{locale}">{escape(PLANNING[lang]["action"])}</a>'


def promote(root, lang):
    copy = PLANNING[lang]
    map_url = '/ai-opportunity-mapper/' if lang == 'pt' else f'/{lang}/ai-opportunity-mapper/'
    planner = planner_link(lang) + f' <a href="{map_url}">{escape(copy["map"])}</a>'
    catalog = root / route(lang, 'apps').strip('/') / 'index.html'
    content = catalog.read_text()
    if 'id="pilot-planner-start"' not in content:
        marker = ('<article class="card"><h2>AI pilot experiment brief</h2>' if lang == 'en'
                  else '<p><a href="/apps/experiment-brief.html"')
        if content.count(marker) != 1:
            raise ValueError(f'Missing experiment brief in {catalog}')
        promo = (f'<aside id="pilot-planner-start" class="catalog-path"><h3>{escape(copy["title"])}</h3>'
                 f'<p>{escape(copy["intro"])}</p>{planner}</aside>')
        content = content.replace(marker, promo + '\n' + marker, 1)
        catalog.write_text(with_css(content))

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
        if 'id="pilot-planner-start"' not in source:
            promo = (f'<article class="zhg-card" id="pilot-planner-start"><h3>{escape(copy["title"])}</h3>'
                     f'<p>{escape(copy["intro"])}</p>{planner}</article>')
            if source.count(marker) != 1:
                raise ValueError(f'Missing homepage planning grid: {file}')
            source = source.replace(marker, marker + '\n  ' + promo, 1)
        if 'id="visit-time-record"' not in source:
            time = TIME[lang]
            card = (f'<article class="zhg-card" id="visit-time-record"><h3>{escape(time["title"])}</h3>'
                    f'<p>{escape(time["summary"])}</p>{time_links(lang)}{collection_link(lang)}</article>')
            source = source.replace(marker, marker + '\n  ' + card, 1)
        file.write_text(with_css(source))


def prepare_hub(source, lang):
    planner = planner_link(lang, 'btn alt')
    if planner not in source:
        marker = '<div class="cta-row">'
        if marker not in source:
            raise ValueError(f'Missing catalog actions: {lang}')
        source = source.replace(marker, marker + '\n        ' + planner, 1)
    journey = collection_link(lang, 'btn alt')
    if journey not in source:
        source = source.replace(planner, planner + '\n        ' + journey, 1)
    copy = DATA[lang]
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


def stack_checks(copy):
    checklist = copy['checklist']
    if len(checklist['items']) != 10:
        raise ValueError('Expected ten localized workflow checks')
    items = ''.join(f'<label><input type="checkbox"> <span>{escape(text)}</span></label>'
                    for text in checklist['items'])
    return (f'<fieldset class="stack-checks"><legend>{escape(checklist["heading"])}</legend>'
            f'<p>{escape(checklist["instruction"])}</p>{items}</fieldset>')


def worked_example(source, lang, slug):
    copy = DATA[lang]
    intro, case = map(escape, copy['tasks'][slug])
    extra = field_path(lang, slug) if slug in FIELD else ''
    if slug in TIME_STEPS:
        extra = time_example(lang, slug)
    if slug == 'stack-audit':
        extra = stack_checks(copy)
    if slug == 'finops-estimator':
        url = route(lang, 'apps') + 'finops-scenario-estimator.html'
        extra = f'<p><a href="{url}">{copy["estimate"]}</a></p>'
    section = f'<section id="task-example"><h2>{copy["example"]}</h2><p>{case}</p>{extra}</section>'
    if 'id="task-example"' in source:
        return re.sub(r'<section id="task-example">.*?</section>', lambda _: section, source, flags=re.S)
    if '<!--stack-checklist-->' in source:
        return source.replace('<!--stack-checklist-->', section)
    if '<section id="what">' not in source:
        anchor = '<section aria-labelledby="related">' if '<section aria-labelledby="related">' in source else '<section><h2>Review the results'
        return source.replace(anchor, section + anchor, 1)
    # These static profiles repeated the same category boilerplate for every app.
    source = re.sub(r'<p class="lede">[^<]*</p>', lambda _: f'<p class="lede">{intro}</p>', source, count=1)
    source = re.sub(r'<meta name="description" content="[^"]*">', lambda _: f'<meta name="description" content="{intro}">', source)
    source = re.sub(r'<div class="badges">.*?</div>', f'<p class="note">{copy["guide"]}</p>', source, flags=re.S)
    # Keep the insertion point used by the existing pilot renderer.
    source = re.sub(r'<section id="what">.*?(?=<section id="related">)',
                    lambda _: '<section id="what">' + section + '</section>', source, flags=re.S)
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


def detail(source, lang, slug, catalog):
    for key in LANGS:
        old = ('/' if key == 'en' else f'/{key}/') + 'undefined/'
        source = source.replace(f'href="{ORIGIN}{old}"', f'href="{ORIGIN}{route(key, slug)}"')
    # Four overview families originally exposed only the non-English alternates.
    if lang != 'en' and slug in ('zion-ai-lead-scoring', 'zion-ai-observability', 'services-hub', 'zion-ai-agent-marketplace'):
        if '<link rel="alternate" hreflang="en"' not in source:
            prefix = '' if slug == 'services-hub' else 'en/'
            url = f'{ORIGIN}/{prefix}{slug}/'
            source = source.replace('</head>', f'<link rel="alternate" hreflang="en" href="{url}">\n</head>', 1)
    if slug in DATA[lang]['tasks']:
        source = worked_example(source, lang, slug)
    hub = route(lang, 'apps-network')
    target = hub + '#app-' + slug
    if lang == 'en' and slug in ('stack-audit', 'services-hub', 'zion-ai-chatbot-builder'):
        if 'class="catalog-languages"' not in source:
            source = source.replace('<h1', languages(lang, slug) + '<h1', 1)
    # Reinsert the standalone return after any rebuilt neighbor list on repeat runs.
    back = f'<p class="catalog-return"><a href="{target}">{catalog}</a></p>'
    source = source.replace(back, '')
    # Reuse the existing hub button. Pages with unrelated layouts get one return link.
    if f'href="{target}"' not in source:
        source = re.sub(rf'href="{re.escape(hub)}">[^<]+</a>',
                        f'href="{target}">{catalog}</a>', source, count=1)
    if f'href="{target}"' not in source:
        closing = '</main>' if '</main>' in source else '</body>'
        source = source.replace(closing, back + closing, 1)
    return with_css(source)
