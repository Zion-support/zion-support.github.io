"""Localize the Pages catalog, its worked examples and homepage entry points."""
import json
import re
from html import escape, unescape
from html.parser import HTMLParser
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


# The original cases include calculators and custom panels. Preserve them and
# extend the same addressable example pattern to all other catalog entries.
CONTENT = Path(__file__).resolve().parents[1] / 'content'
PRACTICE = json.loads((CONTENT / 'catalog-practice.json').read_text())
QUIZ = json.loads((CONTENT / 'catalog-quiz.json').read_text())
QUIZ_LINKS = json.loads((CONTENT / 'catalog-quiz-links.json').read_text())
QUIZ_ROOT = '/zion-app-network/practice/'
STOCK = json.loads((CONTENT / 'catalog-stock.json').read_text())
CALCULATORS = json.loads((CONTENT / 'field-calculators.json').read_text())
FIELD_CHECKS = {
    'zion-ai-site-survey-planner': 'delay', 'zion-ai-site-survey-brief': 'delay',
    'zion-ai-field-dispatch-optimizer': 'team', 'partner-marketplace': 'team',
    'depot-stock-balancer': 'stock', 'zion-ai-spare-parts-matcher': 'stock',
    'zion-performance-monitor': 'line', 'zion-ai-incident-commander': 'line',
}
DEPOT = 'depot-stock-balancer'
PROFILES = {DEPOT: 'summary', 'healthcare-ai-suite': 'health', 'partner-marketplace': 'partner'}
if set(STOCK) != set(LANGS) or any(set(row) != set(LANGS) for row in PRACTICE.values()):
    raise ValueError('Missing translation in catalog examples')


TRAVEL = json.loads((CONTENT / 'visit-distance.json').read_text())
SUPPORT = 'it-support-services'
CONSULTING_BRL = 'https://buy.stripe.com/00w6oIaW46hx2Ld7xC4ZG0e'


class AlternatePaths(HTMLParser):
    """Use each edition's own canonical locale links, including /en/ project exceptions."""

    def __init__(self, source):
        super().__init__()
        self.paths = {}
        self.feed(source)

    def handle_starttag(self, tag, attrs):
        data = dict(attrs)
        code = data.get('hreflang', '').lower().split('-')[0]
        if tag == 'link' and data.get('rel') == 'alternate' and code in LANGS:
            path = data['href'].removeprefix(ORIGIN)
            if not re.fullmatch(r'/(?:[a-z]{2}/)?[a-z0-9-]+/', path):
                raise ValueError(f'Unexpected example path: {path}')
            self.paths[code] = path


def example_languages(source, lang):
    paths = AlternatePaths(source).paths
    # Discovery's canonical PT form has no worked example. The catalog copy does.
    if paths.get('pt') == '/discovery/':
        paths['pt'] = '/pt/discovery/'
    links = ''.join(f'<a lang="{code}" hreflang="{code}" href="{paths[code]}#task-example">{name}</a>'
                    for code, name in LANGS.items() if code != lang)
    return (f'<details class="sample-locales"><summary>{escape(TRAVEL[lang]["other"])}</summary>'
            f'<div>{links}</div></details>')


def travel_card(lang):
    copy = TRAVEL[lang]
    discovery = '/discovery/' if lang == 'pt' else f'/{lang}/discovery/'
    return (f'<article class="zhg-card" id="visit-distance"><h3>{escape(copy["title"])}</h3>'
            f'<p>{escape(copy["intro"])}</p>'
            f'<a href="{route(lang, SUPPORT)}#task-example">{escape(copy["try"])}</a>'
            f'<a href="{discovery}#dq">{escape(copy["discovery"])}</a>'
            f'<details><summary>{escape(copy["plan"])}</summary><p>{escape(copy["offer"])}</p>'
            f'<a href="{CONSULTING_BRL}">{escape(copy["pay"])}</a></details></article>')


def distance_check(lang):
    copy = TRAVEL[lang]
    fields = ''.join(
        f'<label>{escape(text)}<input id="distance-{i}" type="number" step="1" min="0" '
        f'max="10000" value="{value}" inputmode="numeric" required aria-describedby="distance-error"></label>'
        for i, (text, value) in enumerate(zip(copy["fields"], (42, 25), strict=True)))
    metrics = ''.join(f'<span>{escape(text)}<strong></strong></span>' for text in copy["results"])
    return (f'<h3>{escape(copy["title"])}</h3><p>{escape(copy["example"])}</p>'
            f'<div id="distance-check" hidden><div class="distance-fields">{fields}</div>'
            f'<p id="distance-error" role="alert" hidden>{escape(copy["invalid"])}</p>'
            f'<output for="distance-0 distance-1" aria-live="polite" aria-atomic="true">{metrics}</output>'
            f'<button type="button">{escape(copy["reset"])}</button></div>'
            f'<p><a href="{route(lang, TIME_STEPS[-1])}#task-example">{escape(copy["hours"])}</a></p>'
            '<script defer src="/assets/js/visit-distance.js"></script>')


def stock_check(lang):
    copy = STOCK[lang]
    fields = ''.join(
        f'<label>{escape(label)}<input type="number" id="part-{i}" min="{int(i == 4)}" '
        f'max="999999" step="1" value="{value}" required inputmode="numeric"></label>'
        for i, (label, value) in enumerate(zip(copy['fields'], (12, 4, 2, 3, 5), strict=True)))
    messages = ' '.join(f'data-{key}="{escape(copy[key])}"'
                        for key in ('available', 'missing', 'left', 'gap', 'invalid', 'overlap'))
    return (f'<div id="spare-stock" hidden><h3>{escape(copy["title"])}</h3>'
            f'<p id="stock-hint">{escape(copy["hint"])}</p>'
            f'<div class="stock-fields" role="group" aria-describedby="stock-hint">{fields}</div>'
            f'<output for="part-0 part-1 part-2 part-3 part-4" aria-live="polite" aria-atomic="true" {messages}></output>'
            f'<button type="button">{escape(copy["reset"])}</button><p>{escape(copy["local"])}</p></div>'
            '<script defer src="/assets/js/spare-stock.js"></script>')


def practice_card(lang):
    copy = QUIZ[lang]
    visit = f'{QUIZ_ROOT}field-{lang}.html'
    return (f'<article class="zhg-card" id="practice-by-topic"><h3>{escape(copy["title"])}</h3>'
            f'<p>{escape(copy["intro"])}</p>'
            f'<a href="{visit}">{escape(copy["field"])}</a>'
            f'<a href="{QUIZ_ROOT}costs-{lang}.html">{escape(copy["costs"])}</a>'
            f'<a href="{visit}#topics">{escape(copy["all"])}</a></article>')


def stock_promo(lang):
    copy = STOCK[lang]
    return (f'<article class="zhg-card" id="parts-availability"><h3>{escape(copy["title"])}</h3>'
            f'<p>{escape(copy["intro"])}</p>'
            f'<a href="{route(lang, DEPOT)}#task-example">{escape(copy["action"])}</a>'
            f'<a href="{route(lang, "warranty-lens")}#task-example">{escape(copy["warranty"])}</a></article>')


def practice_links(source, lang):
    """Keep the example link separate from the graph of related apps."""
    label = escape(STOCK[lang]['open'])
    pattern = re.compile(CARD.pattern + r'.*?<div class="rel">.*?</div>', re.S)

    def add(m):
        name = escape(unescape(m[3]))
        return m[0] + f'<a class="catalog-sample" href="{m[2]}#task-example" aria-label="{label} · {name}">{label}</a>'

    source = re.sub(r'<a class="catalog-sample"[^>]*>[^<]*</a>', '', source)
    result, count = pattern.subn(add, source)
    if count != len(PRACTICE) + len(DATA[lang]['tasks']):
        raise ValueError(f'Catalog example coverage changed in {lang}: {count}')
    return result


def strip_practice(source):
    """Do not count generated example links as original related links on reruns."""
    source = re.sub(r'<!--practice:start-->.*?<!--practice:end-->', '', source, flags=re.S)
    source = re.sub(r'<p class="field-check">.*?</p>', '', source, flags=re.S)
    source = re.sub(r'<a class="practice-next".*?</a>', '', source, flags=re.S)
    source = re.sub(r'<a class="practice-question".*?</a>', '', source, flags=re.S)
    return re.sub(r'<details class="sample-locales">.*?</details>', '', source, flags=re.S)


def add_practice(source, lang, slug, entries):
    """Use the catalog's actual URLs, including localized English project paths."""
    copy = STOCK[lang]
    if slug in PRACTICE:
        if slug in DATA[lang]['tasks']:
            raise ValueError(f'Duplicate example for {slug}')
        interactive = stock_check(lang) if slug == DEPOT else ''
        if slug == SUPPORT:
            interactive = distance_check(lang)
        example = (f'<!--practice:start--><section id="task-example"><h2>{escape(DATA[lang]["example"])}</h2>'
                   f'<p>{escape(PRACTICE[slug][lang])}</p>{interactive}</section><!--practice:end-->')
        # Preserve existing tools, descriptions, forms, anchors and additional guides.
        target = next(key for key in ('<section id="what">', '<section aria-labelledby="related">',
                                       '<nav class="catalog-sequence"') if key in source)
        source = source.replace(target, example + target, 1)
        if '<section id="what">' in source:
            source = re.sub(r'<div class="badges">.*?</div>',
                            f'<a class="catalog-sample" href="#task-example">{escape(copy["open"])}</a>',
                            source, count=1, flags=re.S)
            if slug in PROFILES:
                intro = escape(copy[PROFILES[slug]])
                source = re.sub(r'(<p class="lede">|<section id="what">\s*<h2>[^<]*</h2>\s*<p class="note">)[^<]+',
                                lambda m: m[1] + intro, source)
                source = re.sub(r'<meta name="description" content="[^"]*">',
                                f'<meta name="description" content="{intro}">', source)
            source = profile_metadata(source, unescape(entries[slug][4]))
    if source.count('id="task-example"') != 1:
        raise ValueError(f'Expected one worked example in {lang}/{slug}')
    # Follow every card once before returning to the start, across categories.
    order = list(entries)
    following = order[(order.index(slug) + 1) % len(order)]
    path, name = entries[following][2:4]
    extra = ''
    if slug in FIELD_CHECKS:
        calc = CALCULATORS[lang]['links'][FIELD_CHECKS[slug]]
        extra = (f'<p class="field-check"><a href="{calc["path"]}">'
                 f'{escape(CALCULATORS[lang]["label"])} · {escape(calc["label"])}</a></p>')
    onward = (f'<a class="practice-next" href="{path}#task-example">'
              f'<span>{escape(copy["next"])}</span>{name}</a>')
    topic, key = QUIZ_LINKS[slug]
    question = (f'<a class="practice-question" href="{QUIZ_ROOT}{topic}-{lang}.html#{key}">'
                f'{escape(QUIZ[lang]["question"])} →</a>')
    onward = question + example_languages(source, lang) + onward
    return re.sub(r'(<section id="task-example">.*?)(</section>)',
                  lambda m: m[1] + extra + onward + m[2], source, count=1, flags=re.S)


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


FINDER = json.loads((CONTENT / 'project-finder.json').read_text())


def finder_path(lang):
    return f'/zion-app-network/projects-{lang}.html'


SCENARIOS = json.loads((CONTENT / 'scenario-calculators.json').read_text())


def scenario_card(lang):
    copy = SCENARIOS[lang]
    resources = (
        ('cpu', 'ai-infrastructure-monitor'),
        ('capacity', 'ai-capacity-planner'),
        ('carbon', 'website-carbon-estimator'),
        ('risk', 'vendor-risk-scorecard'),
    )
    links = ''.join(f'<a href="/zion-app-network/lab/{lang}/{slug}.html">{escape(copy[key])}</a>'
                    for key, slug in resources)
    return (f'<article class="zhg-card" id="scenario-calculators"><h3>{escape(copy["title"])}</h3>'
            f'<p>{escape(copy["intro"])}</p>{links}'
            f'<a href="{finder_path(lang)}?labs=1#search">{escape(copy["all"])}</a></article>')


MONTHLY = json.loads((CONTENT / 'monthly-comparisons.json').read_text())


def monthly_card(lang):
    copy = MONTHLY[lang]
    suffix = '' if lang == 'en' else lang + '/'
    network = '/zion-app-network/' + ('' if lang == 'en' else f'home-{lang}.html')
    return (f'<article class="zhg-card" id="monthly-comparisons"><h3>{escape(copy["title"])}</h3>'
            f'<p>{escape(copy["intro"])}</p><p>{escape(copy["note"])}</p>'
            f'<a href="/returns-optimization-ai/{suffix}#task-example">{escape(copy["returns"])}</a>'
            f'<a href="/ai-compliance-guardian/{suffix}#task-example">{escape(copy["controls"])}</a>'
            f'<a href="{network}#resources">{escape(copy["related"])}</a></article>')


def finder_card(lang):
    copy = FINDER[lang]
    finder = finder_path(lang)
    example = route(lang, 'cloud-cost-estimator') + '#task-example'
    return (f'<article class="zhg-card" id="project-finder"><h3>{escape(copy["title"])}</h3>'
            f'<p>{escape(copy["intro"])}</p>'
            f'<a href="{example}">{escape(copy["example"])}</a>'
            f'<a href="{finder}#case-3">{escape(copy["guide"])}</a>'
            f'<a href="{finder}">{escape(copy["find"])}</a></article>')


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
    # Return to the exact card, including profiles whose English page lives under /en/.
    source = re.sub(r'<p class="catalog-return" data-finder>.*?</p>', '', source, flags=re.S)
    back = (f'<p class="catalog-return" data-finder><a href="{finder_path(lang)}#p-{slug}">'
            f'{escape(FINDER[lang]["back"])}</a></p>')
    return source.replace(closing, nav + back + closing, 1)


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
        card = calculators_promo(lang)
        if 'id="field-calculators"' in source:
            source = re.sub(r'<article class="zhg-card" id="field-calculators">.*?</article>',
                            lambda _: card, source, count=1, flags=re.S)
        else:
            source = source.replace('<div class="zhg-grid">', '<div class="zhg-grid">\n  ' + card, 1)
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
        source = re.sub(r'<article class="zhg-card" id="parts-availability">.*?</article>', '', source, flags=re.S)
        source = source.replace(marker, marker + stock_promo(lang), 1)
        source = re.sub(r'<article class="zhg-card" id="visit-distance">.*?</article>', '', source, flags=re.S)
        source = source.replace(marker, marker + travel_card(lang), 1)
        source = re.sub(r'<article class="zhg-card" id="practice-by-topic">.*?</article>', '', source, flags=re.S)
        source = source.replace(marker, marker + practice_card(lang), 1)
        source = re.sub(r'<article class="zhg-card" id="project-finder">.*?</article>', '', source, flags=re.S)
        source = source.replace(marker, marker + finder_card(lang), 1)
        source = re.sub(r'<article class="zhg-card" id="scenario-calculators">.*?</article>', '', source, flags=re.S)
        source = source.replace(marker, marker + scenario_card(lang), 1)
        source = re.sub(r'<article class="zhg-card" id="monthly-comparisons">.*?</article>', '', source, flags=re.S)
        source = source.replace(marker, marker + monthly_card(lang), 1)
        file.write_text(with_css(source))


def calculators_promo(lang):
    item = CALCULATORS[lang]
    links = ''.join(f'<a href="{link["path"]}">{escape(link["label"])}</a>'
                    for link in item["links"].values())
    returns = item['returns']
    stock = item['links']['stock']['path']
    return (f'<article class="zhg-card" id="field-calculators"><h3>{escape(item["title"])}</h3>'
            f'<p>{escape(item["intro"])}</p>{links}'
            f'<p>{escape(returns["intro"])}</p>'
            f'<a href="{stock}#returns">{escape(returns["label"])}</a></article>')


def prepare_hub(source, lang):
    planner = planner_link(lang, 'btn alt')
    if planner not in source:
        marker = '<div class="cta-row">'
        if marker not in source:
            raise ValueError(f'Missing catalog actions: {lang}')
        source = source.replace(marker, marker + '\n        ' + planner, 1)
    finder = f'<a class="btn alt" href="{finder_path(lang)}">{escape(FINDER[lang]["find"])}</a>'
    if finder not in source:
        source = source.replace(planner, planner + '\n        ' + finder, 1)
    labs = (f'<a class="btn alt" href="{finder_path(lang)}?labs=1#search">'
            f'{escape(SCENARIOS[lang]["all"])}</a>')
    if labs not in source:
        source = source.replace(finder, finder + '\n        ' + labs, 1)
    journey = collection_link(lang, 'btn alt')
    if journey not in source:
        source = source.replace(planner, planner + '\n        ' + journey, 1)
    exercises = {
        'en': 'Explore 60 app exercises', 'pt': 'Explorar 60 exercícios com apps',
        'es': 'Explorar 60 ejercicios con aplicaciones', 'fr': 'Explorer 60 exercices avec les applications',
        'de': '60 Übungen zu den Apps ansehen',
    }
    practice = (f'<a class="btn alt" href="/zion-app-network/collections-{lang}.html">'
                f'{escape(exercises[lang])}</a>')
    if practice not in source:
        source = source.replace(journey, journey + '\n        ' + practice, 1)
    topics = (f'<a class="btn alt" href="{QUIZ_ROOT}field-{lang}.html#topics">'
              f'{escape(QUIZ[lang]["all"])}</a>')
    if topics not in source:
        source = source.replace(practice, practice + '\n        ' + topics, 1)
    network = '' if lang == 'en' else 'home-' + lang + '.html'
    calculators = (f'<a class="btn alt" href="/zion-app-network/{network}#field-calculators">'
                   f'{escape(CALCULATORS[lang]["label"])}</a>')
    if calculators not in source:
        source = source.replace(practice, practice + '\n        ' + calculators, 1)
    copy = DATA[lang]
    for slug, (title, _) in copy['tools'].items():
        url = re.escape(route(lang, slug))
        source = re.sub(rf'(<a href="{url}">)[^<]+(</a>)', lambda m: m[1] + escape(title) + m[2], source)
    summaries = {k: v[0] for k, v in copy['tasks'].items()}
    summaries.update({k: v[1] for k, v in copy['tools'].items()})
    summaries.update({slug: STOCK[lang][key] for slug, key in PROFILES.items()})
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
    return profile_metadata(source, unescape(intro))


def profile_metadata(source, intro):
    # A planning example is a web page, not an offer for a free software license.
    def profile(m):
        data = json.loads(m[2])
        if data.get('@type') != 'SoftwareApplication':
            return m[0]
        data.update({'@type': 'WebPage', 'description': intro})
        for key in ('offers', 'applicationCategory', 'operatingSystem'):
            data.pop(key, None)
        return m[1] + json.dumps(data, ensure_ascii=False, separators=(',', ':')).replace('<', '\\u003c') + m[3]
    return re.sub(r'(<script type="application/ld\+json">)(.*?)(</script>)', profile, source, flags=re.S)


def detail(source, lang, slug, catalog, entries):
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
    source = add_practice(source, lang, slug, entries)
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
