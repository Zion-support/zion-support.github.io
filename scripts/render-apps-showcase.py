#!/usr/bin/env python3
"""Render the maintained app showcase and language homepages; no dependencies."""
import argparse
import html
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
COPY = json.loads((ROOT / 'content/apps-showcase.json').read_text(encoding='utf-8'))
FIELD_CASE = json.loads((ROOT / 'content/field-report-case.json').read_text(encoding='utf-8'))
IT_TOOLS = json.loads((ROOT / 'content/it-planning-tools.json').read_text(encoding='utf-8'))
FORM_GUIDE = json.loads((ROOT / 'content/form-builder-guide.json').read_text(encoding='utf-8'))
EXPENSE = json.loads((ROOT / 'content/expense-review.json').read_text(encoding='utf-8'))
PLANNING = json.loads((ROOT / 'content/catalog-pilot-planner.json').read_text(encoding='utf-8'))
ORIGIN = 'https://ziontechgroup.com'
RELEASE = 'apps-showcase-2026-11-12-v1'
e = html.escape

HOME_DISCOVERY_PREVIEW = {
    "en": [
        "See a fictional example (no signup)",
        "In this example, 3 of 12 field visit reports lacked a required photo. A practical first step is to add that photo to the checklist and count how many of the next 12 reports are complete on first review.",
        "This is a sample, not a personalized result. You do not need an email address to view it."
    ],
    "pt": [
        "Ver um exemplo fictício sem cadastro",
        "Neste exemplo, 3 de 12 relatórios de visitas técnicas chegaram sem a foto exigida. Um primeiro passo é incluir essa foto no checklist e contar quantos dos próximos 12 relatórios chegam completos na primeira revisão.",
        "Este é só um exemplo, não um resultado personalizado. Você não precisa informar seu e-mail para vê-lo."
    ],
    "es": [
        "Ver un ejemplo ficticio sin registrarse",
        "En este ejemplo, a 3 de 12 informes de visitas técnicas les faltaba una foto obligatoria. Un primer paso es añadir esa foto a la lista de verificación y contar cuántos de los próximos 12 informes están completos en la primera revisión.",
        "Es un ejemplo, no un resultado personalizado. No hace falta indicar un correo electrónico para verlo."
    ],
    "fr": [
        "Voir un exemple fictif sans inscription",
        "Dans cet exemple, 3 rapports d’intervention sur 12 ne contenaient pas une photo obligatoire. Une première étape consiste à ajouter cette photo à la liste de contrôle et à compter combien des 12 prochains rapports sont complets dès la première vérification.",
        "Il s’agit d’un exemple, pas d’un résultat personnalisé. Aucune adresse e-mail n’est nécessaire pour le consulter."
    ],
    "de": [
        "Fiktives Beispiel ohne Anmeldung ansehen",
        "In diesem Beispiel fehlt bei 3 von 12 Berichten zu Vor-Ort-Einsätzen ein erforderliches Foto. Ein erster Schritt: Ergänzen Sie das Foto in der Checkliste und zählen Sie, wie viele der nächsten 12 Berichte bei der ersten Prüfung vollständig sind.",
        "Dies ist ein Beispiel, kein personalisiertes Ergebnis. Zum Ansehen ist keine E-Mail-Adresse nötig."
    ]
}


def home_discovery_preview(locale):
    title, example, note = HOME_DISCOVERY_PREVIEW[locale]
    return (f'<details id="discovery-preview"><summary>{e(title)}</summary>'
            f'<p>{e(example)}</p><p>{e(note)}</p></details>')


def add_english_home_discovery_preview(content, *, root):
    """Keep the sample owned by the renderer in the two legacy home layouts."""
    owned = r'(?m)^[ \t]*<details id="discovery-preview">[\s\S]*?</details>\n'
    assert content.count('id="discovery-preview"') <= 1, 'Duplicate homepage Discovery sample'
    base = re.sub(owned, '', content)
    assert 'id="discovery-preview"' not in base, 'Unexpected homepage Discovery sample markup'
    if root:
        start = r'<section\b[^>]*\bid="free-discovery"[^>]*>'
        end = '</section>'
        action = r'(?m)^        <div class="row"'
        indent = '        '
    else:
        start = r'<article class="card">\s*<h3>Discovery</h3>'
        end = '</article>'
        action = r'(?m)^  <div class="payrow">'
        indent = ''
    scopes = list(re.finditer(start, base))
    assert len(scopes) == 1, 'Unique English Discovery sample section'
    boundary = base.index(end, scopes[0].end())
    candidates = list(re.finditer(action, base[scopes[0].end():boundary]))
    assert len(candidates) == 1, 'Unique Discovery CTA container'
    index = scopes[0].end() + candidates[0].start()
    return base[:index] + indent + home_discovery_preview('en') + '\n' + base[index:]


def showcase(locale):
    return ('/' if locale == 'en' else f'/{locale}/') + 'apps-network-showcase/'

def home(locale):
    return '/en/' if locale == 'en' else f'/{locale}/'

def catalog(locale):
    return '/apps/' if locale == 'en' else f'/{locale}/apps/'

def discovery(locale):
    return f'/{locale}/discovery/#dq'

def operations_guide(locale):
    suffix = '' if locale == 'en' else f'-{locale}'
    return f'/apps/operations-reliability-ai-2026{suffix}.html'

def network(locale):
    return '/zion-app-network/' if locale == 'en' else f'/zion-app-network/home-{locale}.html'

def resource_routes(locale):
    suffix = '' if locale == 'en' else '-pt-br' if locale == 'pt' else f'-{locale}'
    prefix = '/' if locale == 'en' else f'/{locale}/'
    guide = lambda slug: f'/zion-app-network/{slug}{suffix}.html'
    return [guide('datacenter-service-request-guide-2026'), guide('field-visit-handoff-2026'),
            prefix+'apps/finops-scenario-estimator.html', prefix+'apps/finops-pilot-guide.html',
            guide('app-selection-evidence-scorecard-2026'), guide('equipment-lifecycle-decision-guide-2026')]

def languages(locale, is_home=False, *, is_catalog=False):
    assert not (is_home and is_catalog), 'A language selector belongs to one route family'
    route = catalog if is_catalog else home if is_home else showcase
    return ''.join(f'<a href="{route(l)}" lang="{c["lang"]}" hreflang="{c["lang"]}"'
                   + (' aria-current="page"' if l == locale else '') + f'>{c["name"]}</a>'
                   for l,c in COPY.items())

CATALOG_STYLE = '''<style id="catalog-planning-styles">
.catalog-selected,.catalog-planning{margin:2rem 0;padding:1.5rem 0;border-top:1px solid #334155}
.catalog-selected h2,.catalog-planning h2{font-size:clamp(1.5rem,3vw,2rem);line-height:1.25;color:#fff}
.catalog-selected .path{display:block;padding:1.5rem 0;border-bottom:1px solid #334155}
.catalog-selected .path-heading{display:flex;gap:1rem;align-items:center}
.catalog-selected .path-heading h3{font-size:1.2rem;margin:.5rem 0 1rem}
.catalog-selected .path-heading span{color:#c4b5fd;font-size:.875rem}
.catalog-selected .cards,.catalog-planning .catalog-guide-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,17rem),1fr));gap:1rem}
.catalog-selected .resource,.catalog-guide-card{display:flex;flex-direction:column;align-items:start;min-width:0;padding:1.25rem;border:1px solid #334155;border-radius:.75rem;background:#101c2f}
.catalog-selected .resource h4,.catalog-guide-card h3{margin:.5rem 0 .75rem;font-size:1.1875rem;line-height:1.35;color:#fff}
.catalog-selected .resource p,.catalog-planning p{font-size:1rem;line-height:1.65;color:#cbd5e1}
.catalog-selected .resource .kind{font-size:.875rem;color:#c4b5fd}
.catalog-selected .resource a,.catalog-guide-card a{margin-top:auto;padding-top:.5rem;font-size:1rem;color:#a5f3fc;text-underline-offset:.25rem}
.catalog-planning .catalog-next-links,.catalog-language-nav{display:flex;flex-wrap:wrap;gap:.75rem 1.25rem;line-height:1.6}
.catalog-language-nav a,.catalog-next-links a{font-size:1rem;color:#a5f3fc}
.catalog-language-nav [aria-current="page"]{text-decoration:underline;text-underline-offset:.3rem}
.catalog-planning a:focus-visible,.catalog-selected a:focus-visible,.catalog-language-nav a:focus-visible{outline:3px solid #a5f3fc;outline-offset:4px}
</style>'''

def app_route(locale, slug):
    return ('/' if locale == 'en' else f'/{locale}/') + slug + '/'


def handoff_link(locale):
    guide = FORM_GUIDE[locale]['handoffGuide']
    return (f'<a href="{e(guide["href"])}" hreflang="{COPY[locale]["lang"]}">'
            f'{e(guide["label"])}</a>')


def form_guide_card(locale, location):
    copy = FORM_GUIDE[locale]
    route = app_route(locale, 'ai-form-builder')
    lang = COPY[locale]['lang']
    if location == 'home':
        element, attrs, heading = 'article', ' class="zhg-card"', 'h3'
    elif location == 'catalog':
        element, attrs, heading = 'article', ' class="catalog-guide-card"', 'h3'
    else:
        element, attrs, heading = 'section', ' aria-labelledby="plan-request-form"', 'h2'
    rolls_link = ''
    repeat_link = ''
    if location in ('home', 'catalog'):
        rolls_link = f'<p><a href="{route}#label-rolls">{e(copy["labelRolls"]["link"])}</a></p>'
        repeat_link = f'<p><a href="{route}#repeat-order">{e(copy["repeatOrder"]["link"])}</a></p>'
        repeat_link += f'<p><a href="{route}#shipping-check">{e(copy["shippingCheck"]["link"])}</a></p>'
    receipt_link = ''
    if location == 'home' and (receipt := copy.get('partsReceipt')):
        receipt_link = f'<p><a href="{route}#{e(receipt["anchor"])}">{e(receipt["link"])}</a></p>'
    anchor = ' id="plan-request-form"' if location == 'paths' else ''
    return (f'<{element}{attrs}><{heading}{anchor}>{e(copy["heading"])}</{heading}>'
            f'<p>{e(copy["promotion"])}</p>'
            f'<a data-form-builder="{location}" href="{route}" hreflang="{lang}">{e(copy["open"])}</a>{receipt_link}{rolls_link}{repeat_link}'
            f'<p>{handoff_link(locale)}</p></{element}>')


def add_form_guide_to_home(content, locale, *, card=None):
    pattern = r'<!--zion-network-home:start-->[\s\S]*?<!--zion-network-home:end-->'
    if card is None:
        card = form_guide_card(locale, 'home')

    def extend(match):
        section = match[0]
        old = r'<article\b[^>]*>(?:(?!</article>)[\s\S])*?data-form-builder="home"[^>]*>[\s\S]*?</article>'
        matches = list(re.finditer(old, section))
        assert len(matches) <= 1, f'Expected at most one homepage form guide card: {locale}'
        if matches:
            return re.sub(old, lambda _: card, section, count=1)
        grid_end = re.search(r'</div>\s*<div class="zhg-actions"', section)
        assert grid_end, f'Expected homepage guide grid: {locale}'
        return section[:grid_end.start()] + card + '\n' + section[grid_end.start():]

    result, count = re.subn(pattern, extend, content)
    assert count == 1, f'Expected one homepage guide section: {locale}'
    assert protected_parts(result) == protected_parts(content)
    return result


def add_form_guide_to_paths(content, locale):
    block = '<!--form-builder-guide:start-->' + form_guide_card(locale, 'paths') + '<!--form-builder-guide:end-->'
    content = re.sub(r'<!--form-builder-guide:start-->[\s\S]*?<!--form-builder-guide:end-->\n?', '', content)
    assert content.count('</main>') == 1, f'Expected one Discovery guide landmark: {locale}'
    return content.replace('</main>', block + '\n</main>', 1)


def expense_promotion(locale):
    c = EXPENSE[locale]
    return (f'<section class="process" aria-labelledby="expense-review-title">'
            f'<h2 id="expense-review-title">{e(c["home"])}</h2><p>{e(c["intro"])}</p>'
            f'<p><a href="{app_route(locale, "ai-expense-tracker-pro")}" '
            f'hreflang="{COPY[locale]["lang"]}">{e(c["open"])}</a></p></section>')


def localized_planner(locale):
    prefix = '' if locale == 'pt' else f'/{locale}'
    return f'<a href="{prefix}/automation-pilot-planner/">{e(PLANNING[locale]["action"])}</a>'


def render_expense_review(locale):
    c, labels = EXPENSE[locale], COPY[locale]
    route = app_route(locale, 'ai-expense-tracker-pro')
    editions = [(v['lang'], app_route(code, 'ai-expense-tracker-pro'), v['name']) for code, v in COPY.items()]
    alternates = '\n'.join(f'<link rel="alternate" hreflang="{lang}" href="{ORIGIN}{url}">' for lang, url, _ in editions)
    switcher = ''.join(f'<a href="{url}" hreflang="{lang}" lang="{lang}"'
                       + (' aria-current="page"' if url == route else '') + f'>{name}</a>' for lang, url, name in editions)
    cases = '\n'.join(f'<details><summary>{e(question)}</summary><p>{e(action)}</p></details>' for question, action in c['cases'])
    planner = localized_planner(locale)
    return f'''<!doctype html>
<html lang="{labels['lang']}">
<head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>AI Expense Tracker Pro | {e(c['home'])} | Zion Tech Group</title>
<meta name="description" content="{e(c['intro'])}">
<link rel="canonical" href="{ORIGIN}{route}">
{alternates}
<link rel="alternate" hreflang="x-default" href="{ORIGIN}/ai-expense-tracker-pro/">
<link rel="stylesheet" href="/assets/css/apps-showcase.css">
<style>.expense-review details {{border-top:1px solid #475569;padding:.8rem 0}} .expense-review summary {{cursor:pointer;font-weight:650}} .expense-review li {{margin:.5rem 0}} .expense-review summary:focus-visible {{outline:3px solid #a5f3fc;outline-offset:4px}}</style>
</head>
<body class="zion-showcase expense-review">
<a class="skip" href="#main">{e(labels['skip'])}</a><header class="wrap">
<div class="top"><a class="brand" href="{home(locale)}">ZION<span>TECH GROUP</span></a>
<nav aria-label="Zion Tech Group"><a href="{catalog(locale)}">{e(labels['catalogTitle'])}</a><a href="{discovery(locale)}">{e(labels['discovery'])}</a></nav></div>
<nav class="languages" aria-label="{e(labels['languages'])}">{switcher}</nav></header>
<main id="main" class="wrap" tabindex="-1"><section class="hero"><h1>AI Expense Tracker Pro</h1><p class="intro">{e(c['intro'])}</p></section>
<section class="process" aria-labelledby="sample-review"><h2 id="sample-review">{e(c['title'])}</h2><p>{e(c['policy'])}</p>{cases}</section>
<section class="process" aria-labelledby="pilot"><h2 id="pilot">{e(c['pilot'])}</h2>
<ul><li>{e(c['fields'])}</li><li>{e(c['owners'])}</li><li>{e(c['measure'])}</li></ul><p>{e(c['discover'])}</p>
<a class="button" href="{discovery(locale)}">{e(labels['discovery'])}</a></section></main>
<footer class="wrap"><nav aria-label="{e(c['related'])}"><a href="{app_route(locale, 'ai-form-builder')}">{e(c['form'])}</a>
<a href="{app_route(locale, 'roi-calc')}">{e(c['roi'])}</a><a href="{catalog(locale)}discovery-app-paths.html">{e(labels['nextStepGuide'])}</a>{planner}</nav></footer>
</body></html>
'''


def render_form_guide(locale):
    copy, labels = FORM_GUIDE[locale], COPY[locale]
    lang = labels['lang']
    route = app_route(locale, 'ai-form-builder')
    alternates = '\n'.join(
        f'<link rel="alternate" hreflang="{v["lang"]}" href="{ORIGIN+app_route(l, "ai-form-builder")}">'
        for l, v in COPY.items()
    )
    options = ''.join(
        f'<a href="{app_route(l, "ai-form-builder")}" lang="{v["lang"]}" hreflang="{v["lang"]}"'
        + (' aria-current="page"' if l == locale else '') + f'>{e(v["name"])}</a>'
        for l, v in COPY.items()
    )
    cases = '\n'.join(f'<details><summary>{e(title)}</summary><p>{e(description)}</p></details>'
                      for title, description in copy['scenarios'])
    rolls = copy['labelRolls']
    repeat = copy['repeatOrder']
    shipping = copy['shippingCheck']
    receipt_section = ''
    if receipt := copy.get('partsReceipt'):
        receipt_section = f'''<section class="process" aria-labelledby="{e(receipt['anchor'])}">
<h2 id="{e(receipt['anchor'])}">{e(receipt['title'])}</h2>
<p>{e(receipt['example'])}</p>
<p>{e(receipt['next'])} <a href="{discovery(locale)}">{e(labels['discovery'])}</a>.</p>
</section>
'''
    steps = ''.join(f'<li>{e(step)}</li>' for step in copy['steps'])
    related = localized_planner(locale)
    related += f'<a href="{app_route(locale, "ai-expense-tracker-pro")}">{e(EXPENSE[locale]["home"])}</a>'
    return f'''<!doctype html>
<html lang="{lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{e(copy['title'])} | Zion Tech Group</title>
<meta name="description" content="{e(copy['intro'])}">
<link rel="canonical" href="{ORIGIN+route}">
{alternates}
<link rel="alternate" hreflang="x-default" href="{ORIGIN}/ai-form-builder/">
<link rel="stylesheet" href="/assets/css/apps-showcase.css">
<style>
.form-guide details {{ padding: .9rem 0; border-top: 1px solid #475569; }}
.form-guide summary {{ cursor: pointer; font-weight: 650; }}
.form-guide li {{ margin-block: .6rem; }}
.form-guide a:focus-visible, .form-guide summary:focus-visible {{ outline: 3px solid #a5f3fc; outline-offset: 4px; }}
</style>
</head>
<body class="zion-showcase form-guide">
<a class="skip" href="#main">{e(labels['skip'])}</a>
<header class="wrap">
<div class="top"><a class="brand" href="{home(locale)}">ZION<span>TECH GROUP</span></a>
<nav aria-label="{e(labels['network'])}"><a href="{catalog(locale)}">{e(labels['catalogTitle'])}</a>
<a href="{discovery(locale)}">{e(labels['discovery'])}</a></nav></div>
<nav class="languages" aria-label="{e(labels['languages'])}">{options}</nav>
</header>
<main id="main" class="wrap" tabindex="-1">
<section class="hero"><h1>{e(copy['title'])}</h1><p class="intro">{e(copy['intro'])}</p></section>
<section class="process" aria-labelledby="examples"><h2 id="examples">{e(copy['examples'])}</h2>
{cases}</section>
<section class="process" aria-labelledby="shipping-check">
<h2 id="shipping-check" style="scroll-margin-top:6rem">{e(shipping['title'])}</h2>
<p>{e(shipping['case'])}</p>
<details><summary>{e(shipping['question'])}</summary>
<p>{e(shipping['answer'])}</p>
<blockquote>{e(shipping['email'])}</blockquote></details>
<a href="{discovery(locale)}">{e(shipping['next'])}</a></section>
<section class="process" aria-labelledby="label-rolls">
<h2 id="label-rolls" style="scroll-margin-top:6rem">{e(rolls['title'])}</h2>
<p>{e(rolls['intro'])}</p>
<details><summary>{e(rolls['known'])}</summary><p>{e(rolls['answer'])}</p></details>
<details><summary>{e(rolls['unknown'])}</summary><p>{e(rolls['clarify'])}</p></details>
<a href="{discovery(locale)}">{e(rolls['try'])}</a></section>
<section class="process" aria-labelledby="repeat-order">
<h2 id="repeat-order" style="scroll-margin-top:6rem">{e(repeat['title'])}</h2>
<p>{e(repeat['example'])}</p>
<ol><li>{e(repeat['question'])}</li><li>{e(repeat['approval'])}</li></ol>
<a href="{discovery(locale)}">{e(repeat['try'])}</a></section>
{receipt_section}<section class="process" aria-labelledby="visit-report"><h2 id="visit-report">{e(copy['reportTitle'])}</h2>
<p>{e(copy['reportExample'])}</p></section>
<section class="process" aria-labelledby="late-availability"><h2 id="late-availability">{e(copy['lateAvailabilityTitle'])}</h2>
<p>{e(copy['lateAvailabilityExample'])}</p></section>
<section class="process" aria-labelledby="pilot"><h2 id="pilot">{e(copy['pilot'])}</h2><ol>{steps}</ol>
<p>{e(copy['discovery'])}</p><a class="button" href="{discovery(locale)}">{e(labels['discovery'])}</a></section>
</main>
<footer class="wrap"><nav aria-label="{e(copy['related'])}">
<a href="{catalog(locale)}discovery-app-paths.html#plan-request-form">{e(copy['paths'])}</a>
<a href="{catalog(locale)}field-ticket-types.html">{e(copy['fieldTickets'])}</a>
<a href="{catalog(locale)}ai-it-ops-command-center.html">{e(copy['ops'])}</a>{handoff_link(locale)}{related}</nav></footer>
</body></html>
'''


def catalog_guides(locale):
    c = COPY[locale]
    cards = ''.join(
        f'<article class="catalog-guide-card"><h3>{e(title)}</h3><p>{e(description)}</p>'
        f'<a data-catalog-guide="{slug}" href="{catalog(locale)}{slug}.html" hreflang="{c["lang"]}">{e(c["open"])}</a></article>'
        for slug,title,description in c['planningGuides']
    )
    alternatives = (
        f'<p><a href="/discovery/#dq" hreflang="pt-BR">{e(c["portugueseDiscovery"])}</a></p>'
        if locale == 'en' else ''
    )
    return f'''<section class="catalog-planning" id="catalog-planning-guides" aria-labelledby="catalog-planning-title">
<h2 id="catalog-planning-title">{e(c['catalogGuidesTitle'])}</h2><p>{e(c['catalogGuidesIntro'])}</p>
<div class="catalog-guide-grid">{cards}{form_guide_card(locale, "catalog")}</div>
<h3>{e(c['catalogNextTitle'])}</h3><nav class="catalog-next-links" aria-label="{e(c['catalogNextTitle'])}">
<a href="{catalog(locale)}discovery-app-paths.html" hreflang="{c['lang']}">{e(c['nextStepGuide'])}</a>
<a href="{operations_guide(locale)}" hreflang="{c['lang']}">{e(c['operationsGuide'])}</a>
<a href="/apps/content-hub.html" hreflang="en">{e(c['contentHub'])}</a>
<a href="{discovery(locale)}" hreflang="{c['lang']}">{e(c['discovery'])}</a></nav>{alternatives}
</section>'''

def multi_site_promotion(locale):
    c = COPY[locale]
    return f'''<!--multi-site-planning:start--><aside class="wrap" aria-labelledby="multi-site-planning-title" style="max-width:1120px;margin:2rem auto;padding:1.5rem;border:1px solid #475569;border-radius:1rem;background:#0f172a;color:#e2e8f0">
<h2 id="multi-site-planning-title">{e(c['multiSiteTitle'])}</h2><p style="font-size:1rem;line-height:1.65">{e(c['multiSiteIntro'])}</p>
<p><a href="{catalog(locale)}multi-site-it-support-planning.html" hreflang="{c['lang']}" style="color:#a5f3fc;text-decoration:underline;text-underline-offset:.25rem">{e(c['multiSiteLink'])}</a></p></aside><!--multi-site-planning:end-->'''

def insert_multi_site(content, locale):
    pattern = r'<!--multi-site-planning:start-->[\s\S]*?<!--multi-site-planning:end-->'
    assert len(re.findall(pattern, content)) <= 1, 'Unique multi-site planning promotion'
    block = multi_site_promotion(locale)
    if re.search(pattern, content):
        after = re.sub(pattern, lambda _: block, content)
    else:
        closing = '</main>' if '</main>' in content else '</body>'
        assert closing in content, 'Page landmark for planning guide'
        after = content.replace(closing, block + '\n' + closing, 1)
    assert protected_parts(after) == protected_parts(content), 'Planning promotion preserves page behavior'
    return after

def planning_tools(locale):
    """Keep the original language at each standalone app's root."""
    copy = IT_TOOLS[locale]
    groups = (('ai-infrastructure-monitor', 'sla-forecast-guardian'),
              ('ai-capacity-planner', 'managed-it-health-check'),
              ('website-carbon-estimator', 'zion-context-window-planner'))
    cards = []
    for slugs, (title, *labels) in zip(groups, copy['groups'], strict=True):
        links = []
        for slug, label in zip(slugs, labels, strict=True):
            original = 'pt' if slug == 'managed-it-health-check' else 'en'
            suffix = '' if locale == original else locale + '/'
            links.append(f'<a href="/{slug}/{suffix}" hreflang="{COPY[locale]["lang"]}">{e(label)}</a>')
        cards.append(f'<div class="zhg-card"><strong>{e(title)}</strong>{"".join(links)}</div>')
    return (f'<section id="it-planning-tools" aria-labelledby="it-planning-title">'
            f'<h3 id="it-planning-title">{e(copy["title"])}</h3>'
            f'<p class="zhg-intro">{e(copy["intro"])}</p>'
            f'<div class="it-options">{"".join(cards)}</div></section>')


def field_report_case(locale):
    copy = FIELD_CASE[locale]
    lang = COPY[locale]['lang']
    base = '/zion-app-network/'
    steps = []
    for slug, label in zip(('classifier', 'search', 'summarizer'), copy['steps'], strict=True):
        href = f'{base}brief/{locale}/ai-document-{slug}.html#task-example'
        steps.append(f'<li><a href="{href}" hreflang="{lang}">{e(label)}</a></li>')
    return (f'<section id="field-report-case" aria-labelledby="field-report-title">'
            f'<div><h3 id="field-report-title">{e(copy["title"])}</h3>'
            f'<p>{e(copy["intro"])}</p></div>'
            f'<ol>{"".join(steps)}</ol>'
            f'<a href="{base}cases-{locale}.html" hreflang="{lang}">{e(copy["all"])} →</a>'
            '</section>')


def connect_readiness_self_assessment(source, locale):
    """Append the local self-assessment to the existing pilot card, without replacing its links."""
    copy = {
        'en': ("Take the AI readiness self-assessment", "This does not start a Discovery or contact Zion."),
        'pt': ("Fazer a autoavaliação de prontidão para IA", "A autoavaliação não inicia o Discovery nem contata a Zion."),
        'es': ("Hacer la autoevaluación de preparación para la IA", "La autoevaluación no inicia un Discovery ni contacta con Zion."),
        'fr': ("Faire l’autoévaluation de préparation à l’IA", "L’autoévaluation ne lance pas de Discovery et ne contacte pas Zion."),
        'de': ("Selbsteinschätzung zur KI-Bereitschaft starten", "Die Selbsteinschätzung startet keine Discovery und nimmt keinen Kontakt zu Zion auf."),
    }
    language = COPY[locale]['lang']
    target = '/ai-readiness-assessment/' + ('' if locale == 'en' else f'index-{language.lower()}.html')
    label, note = copy[locale]
    addition = (
        f'<p data-home-readiness><a href="{target}" hreflang="{language}">{e(label)}</a>. '
        f'{e(note)}</p>'
    )
    pattern = r'<article\b[^>]*>(?:(?!</article>)[\s\S])*?data-home-guide="discovery-first-win-guide"[^>]*>(?:(?!</article>)[\s\S])*?</article>'

    def append(match):
        card = re.sub(r'<p data-home-readiness>[\s\S]*?</p>', '', match[0])
        return card[:-len('</article>')] + addition + '</article>'

    result, count = re.subn(pattern, append, source)
    assert count == 1 and protected_parts(result) == protected_parts(source), f'Homepage readiness card: {locale}'
    return result


def seo_content_optimizer_link(locale):
    """Offer an optional basic on-page check without changing existing tools."""
    copy = {
        'en': (
            "Check a draft for basic on-page SEO",
            "See how often a target keyword appears and review a few basic page signals.",
        ),
        'pt': (
            "Revisar o SEO básico de um rascunho",
            "Veja quantas vezes a palavra-chave aparece e confira alguns sinais básicos da página.",
        ),
        'es': (
            "Revisar el SEO básico de un borrador",
            "Vea cuántas veces aparece una palabra clave y revise algunas señales básicas de la página.",
        ),
        'fr': (
            "Vérifier les bases du SEO d’un brouillon",
            "Comptez les occurrences d’un mot-clé et vérifiez quelques signaux de base de la page.",
        ),
        'de': (
            "Einen Entwurf auf grundlegende SEO-Signale prüfen",
            "Prüfen Sie, wie oft das Ziel-Keyword vorkommt, und sehen Sie sich einige grundlegende Seitensignale an.",
        ),
    }
    language = COPY[locale]['lang']
    suffix = '' if locale == 'en' else locale + '/'
    label, note = copy[locale]
    return (
        f'<p data-home-seo-optimizer><a href="/seo-content-optimizer/{suffix}" hreflang="{language}">'
        f'{e(label)}</a>. {e(note)}</p>'
    )


def cloud_budget_review_link(locale):
    """Link to a fixed fictional review, not a simulator or monitoring service."""
    labels = {
        'en': 'Review a fictional cloud budget (USD)',
        'pt': 'Revisar um orçamento fictício de nuvem (USD)',
        'es': 'Revisar un presupuesto ficticio de la nube (USD)',
        'fr': 'Examiner un budget cloud fictif (USD)',
        'de': 'Ein fiktives Cloud-Budget prüfen (USD)',
    }
    language = COPY[locale]['lang']
    suffix = '' if locale == 'en' else locale + '/'
    return (
        f'<p data-home-cloud-budget-review><a href="/cloud-budget-guard/{suffix}" hreflang="{language}">'
        f'{e(labels[locale])}</a></p>'
    )


def connect_smart_dispatch_example(source, locale):
    """Add a read-only example to the existing field-ticket guide card."""
    copy = {
        'en': ("Fictional example.", "See why the nearest technician may not qualify"),
        'pt': ("Exemplo fictício.", "Veja por que o técnico mais próximo pode não ter a qualificação necessária"),
        'es': ("Ejemplo ficticio.", "Vea por qué la persona técnica más cercana puede no cumplir los requisitos"),
        'fr': ("Exemple fictif.", "Voyez pourquoi le technicien le plus proche peut ne pas avoir la qualification requise"),
        'de': ("Fiktives Beispiel.", "Warum die nächstgelegene Fachkraft nicht immer qualifiziert ist"),
    }
    intro, label = copy[locale]
    language = COPY[locale]['lang']
    suffix = '' if locale == 'en' else f'index-{language.lower()}.html'
    target = f'/smart-dispatch-optimizer/{suffix}#dispatch-example'
    addition = (
        f'<p data-home-smart-dispatch>{e(intro)} '
        f'<a href="{target}" hreflang="{language}">{e(label)}</a></p>'
    )
    pattern = r'<article\b[^>]*>(?:(?!</article>)[\s\S])*?data-home-guide="field-ticket-types"[^>]*>(?:(?!</article>)[\s\S])*?</article>'

    def append(match):
        card = re.sub(r'<p data-home-smart-dispatch>[\s\S]*?</p>', '', match[0])
        return card[:-len('</article>')] + addition + '</article>'

    result, count = re.subn(pattern, append, source)
    assert count == 1 and protected_parts(result) == protected_parts(source), f'Homepage field-ticket card: {locale}'
    return result


def connect_rma_example(source, locale):
    """Link the fictional return checklist from the existing asset-return card."""
    labels = {
        'en': "Fictional example: delivery isn’t acceptance",
        'pt': "Exemplo fictício: entrega não é aceite",
        'es': "Ejemplo ficticio: entrega no significa aceptación",
        'fr': "Exemple fictif : la livraison ne vaut pas acceptation",
        'de': "Fiktives Beispiel: Zustellung ist keine Annahme",
    }
    language = COPY[locale]['lang']
    suffix = '' if locale == 'en' else f'index-{language.lower()}.html'
    addition = (
        f'<p data-home-rma-example><a href="/zion-ai-rma-tracker/{suffix}#rma-example" '
        f'hreflang="{language}">{e(labels[locale])}</a></p>'
    )
    pattern = r'<article\b[^>]*>(?:(?!</article>)[\s\S])*?data-home-guide="asset-return-verification"[^>]*>(?:(?!</article>)[\s\S])*?</article>'

    def append(match):
        card = re.sub(r'<p data-home-rma-example>[\s\S]*?</p>', '', match[0])
        return card[:-len('</article>')] + addition + '</article>'

    result, count = re.subn(pattern, append, source)
    assert count == 1 and protected_parts(result) == protected_parts(source), f'Homepage asset-return card: {locale}'
    return result


def connect_site_survey_checklist(source, locale):
    """Link the fictional Site Survey Planner checklist from the field evidence card."""
    labels = {
        'en': 'See the fictional replacement-part visit checklist',
        'pt': 'Veja o checklist fictício para uma visita de substituição de peça',
        'es': 'Consulte la lista de verificación ficticia para una visita de sustitución de pieza',
        'fr': 'Consultez la liste de contrôle fictive pour une visite de remplacement de pièce',
        'de': 'Sehen Sie die fiktive Checkliste für den Austausch eines Ersatzteils',
    }
    language = COPY[locale]['lang']
    suffix = '' if locale == 'en' else f'index-{language.lower()}.html'
    addition = (
        f'<p data-home-site-survey-checklist><a href="/zion-ai-site-survey-planner/{suffix}#visit-checklist" '
        f'hreflang="{language}">{e(labels[locale])}</a></p>'
    )
    pattern = (
        r'<article\b[^>]*>(?:(?!</article>)[\s\S])*?data-home-guide="field-service-evidence-guide"[^>]*>'
        r'(?:(?!</article>)[\s\S])*?</article>'
    )

    def append(match):
        card = re.sub(r'<p data-home-site-survey-checklist>[\s\S]*?</p>', '', match[0])
        return card[:-len('</article>')] + addition + '</article>'

    result, count = re.subn(pattern, append, source)
    assert count == 1 and result.count('data-home-site-survey-checklist') == 1, f'Homepage field evidence card: {locale}'
    assert protected_parts(result) == protected_parts(source), f'Homepage field evidence controls: {locale}'
    return result


def connect_illustrative_workload(source, locale):
    """Add the localized workload example after the established IT operations guide."""
    copy = {
        'en': ("Try the illustrative workload calculator", "Example: compare ticket-handling hours with available team hours."),
        'pt': ("Testar a calculadora de carga de trabalho", "Exemplo: compare as horas de atendimento aos chamados com as horas disponíveis da equipe."),
        'es': ("Probar la calculadora de carga de trabajo", "Ejemplo: compare las horas de atención de tickets con las horas disponibles del equipo."),
        'fr': ("Essayer le calculateur de charge de travail", "Exemple : comparez les heures de traitement des tickets aux heures disponibles de l’équipe."),
        'de': ("Den Rechner zur Arbeitslast ausprobieren", "Beispiel: Vergleichen Sie den Zeitaufwand für Tickets mit den verfügbaren Teamstunden."),
    }
    language = COPY[locale]['lang']
    suffix = '' if locale == 'en' else f'index-{language.lower()}.html'
    label, note = copy[locale]
    addition = (
        f'<p data-home-illustrative-workload><a href="/sla-risk-forecaster/{suffix}#workload-calculator" '
        f'hreflang="{language}">{e(label)}</a>. {e(note)}</p>'
    )
    marker = r'<p data-home-illustrative-workload>[^<]*<a\b[^>]*>[^<]*</a>[^<]*</p>'
    base, removed = re.subn(marker, '', source)
    assert removed <= 1 and 'data-home-illustrative-workload' not in base, f'Homepage workload ownership: {locale}'
    pattern = (
        r'<article\b[^>]*>(?:(?!</article>)[\s\S])*?data-home-guide="ai-it-ops-command-center"[^>]*>'
        r'(?:(?!</article>)[\s\S])*?(?=</article>)'
    )
    def append(match):
        prefix, marker, following = match[0].partition('<p data-home-rollout-evidence>')
        return prefix + addition + marker + following

    result, count = re.subn(pattern, append, base)
    assert count == 1 and protected_parts(result) == protected_parts(source), f'Homepage operations card: {locale}'
    return result


def connect_rollout_evidence_example(source, locale):
    """Link the static, fictional release evidence example after the workload calculator."""
    labels = {
        'en': 'Fictional example: incomplete observation is not approval',
        'pt': 'Exemplo fictício: observação incompleta não é aprovação',
        'es': 'Ejemplo ficticio: una observación incompleta no es una aprobación',
        'fr': 'Exemple fictif : une observation incomplète ne vaut pas approbation',
        'de': 'Fiktives Beispiel: Eine unvollständige Beobachtung ist keine Freigabe',
    }
    language = COPY[locale]['lang']
    suffix = '' if locale == 'en' else f'index-{language.lower()}.html'
    addition = (
        f'<p data-home-rollout-evidence><a href="/deployment-guardian-ai/{suffix}#rollout-example" '
        f'hreflang="{language}">{e(labels[locale])}</a></p>'
    )
    marker = r'<p data-home-rollout-evidence><a\b[^>]*>[^<]*</a></p>'
    card = (
        r'<article\b[^>]*>(?:(?!</article>)[\s\S])*?data-home-guide="ai-it-ops-command-center"[^>]*>'
        r'(?:(?!</article>)[\s\S])*?(?=</article>)'
    )

    def append(match):
        base, removed = re.subn(marker, '', match[0])
        assert removed <= 1 and 'data-home-rollout-evidence' not in base, f'Homepage rollout ownership: {locale}'
        return base + addition

    result, count = re.subn(card, append, source)
    assert count == 1 and result.count('data-home-rollout-evidence') == 1, f'Homepage rollout card: {locale}'
    assert protected_parts(result) == protected_parts(source), f'Homepage rollout controls: {locale}'
    return result


def connect_procurement_scope_example(source, locale):
    """Append a fictional scope example to the established service request card."""
    labels = {
        'en': 'Fictional example: compare quotes for the same scope',
        'pt': 'Exemplo fictício: compare propostas com o mesmo escopo',
        'es': 'Ejemplo ficticio: compare ofertas con el mismo alcance',
        'fr': 'Exemple fictif : comparez des devis à périmètre identique',
        'de': 'Fiktives Beispiel: Angebote mit demselben Leistungsumfang vergleichen',
    }
    language = COPY[locale]['lang']
    suffix = '' if locale == 'en' else f'index-{language.lower()}.html'
    addition = (
        f'<p data-home-procurement-scope><a href="/ai-procurement-copilot/{suffix}#scope-example" '
        f'hreflang="{language}">{e(labels[locale])}</a></p>'
    )
    marker = r'<p data-home-procurement-scope><a\b[^>]*>[^<]*</a></p>'
    card = (
        r'<article\b[^>]*>(?:(?!</article>)[\s\S])*?data-home-guide="field-services-smart-hands-playbook"[^>]*>'
        r'(?:(?!</article>)[\s\S])*?(?=</article>)'
    )

    def append(match):
        base, removed = re.subn(marker, '', match[0])
        assert removed <= 1 and 'data-home-procurement-scope' not in base, f'Homepage procurement ownership: {locale}'
        return base + addition

    result, count = re.subn(card, append, source)
    assert count == 1 and result.count('data-home-procurement-scope') == 1, f'Homepage procurement card: {locale}'
    assert protected_parts(result) == protected_parts(source), f'Homepage procurement controls: {locale}'
    return result


def connect_supplier_qualification_example(source, locale):
    """Support the existing quote-scope link with the fictional evidence step."""
    copy = {
        'en': ('The supplier covers the site, but does the sample quote include testing?',
               'Check the supplier evidence'),
        'pt': ('O fornecedor atende à unidade, mas a proposta fictícia inclui testes?',
               'Confira as evidências do fornecedor'),
        'es': ('El proveedor cubre la zona, pero ¿la oferta ficticia incluye las pruebas?',
               'Revisa las evidencias del proveedor'),
        'fr': ('Le fournisseur couvre le site, mais le devis fictif inclut-il les essais ?',
               'Vérifiez les justificatifs du fournisseur'),
        'de': ('Der Anbieter deckt den Standort ab. Sind die Tests im fiktiven Angebot enthalten?',
               'Prüfen Sie die Nachweise des Anbieters'),
    }
    question, label = copy[locale]
    language = COPY[locale]['lang']
    suffix = '' if locale == 'en' else f'index-{language.lower()}.html'
    addition = (
        f'<p data-home-supplier-qualification>{e(question)} '
        f'<a href="/vendor-onboarding-copilot/{suffix}#onboarding-example" '
        f'hreflang="{language}">{e(label)}</a>.</p>'
    )
    marker = r'<p data-home-supplier-qualification>[^<]*<a\b[^>]*>[^<]*</a>\.</p>'
    card = (
        r'<article\b[^>]*>(?:(?!</article>)[\s\S])*?data-home-guide="field-services-smart-hands-playbook"[^>]*>'
        r'(?:(?!</article>)[\s\S])*?(?=</article>)'
    )
    quote = '<p data-home-procurement-scope>'

    def insert(match):
        base, removed = re.subn(marker, '', match[0])
        assert removed <= 1 and 'data-home-supplier-qualification' not in base, f'Homepage supplier ownership: {locale}'
        assert base.count(quote) == 1, f'Homepage supplier quote anchor: {locale}'
        return base.replace(quote, addition + quote, 1)

    result, count = re.subn(card, insert, source)
    assert count == 1 and result.count('data-home-supplier-qualification') == 1, f'Homepage supplier card: {locale}'
    assert protected_parts(result) == protected_parts(source), f'Homepage supplier controls: {locale}'
    return result


def connect_planning_tools(source, locale):
    # Own only this section inside the shared home promotion. Leave separately
    # maintained shortcuts, cards, scripts and forms intact when regenerating.
    section = r'<!--it-tools:start-->[\s\S]*?<!--it-tools:end-->'
    styles = r'/\*it-tools:start\*/[\s\S]*?/\*it-tools:end\*/'
    css = ('/*it-tools:start*/#it-planning-tools{scroll-margin-top:6rem;margin:1.5rem 0 2rem}'
           '#it-planning-title{font-size:clamp(1.35rem,2.5vw,1.8rem);line-height:1.25;'
           'letter-spacing:-.018em;color:#f8fafc;margin:0 0 .6rem}'
           '#it-planning-tools .it-options{display:grid;gap:1rem;'
           'grid-template-columns:repeat(auto-fit,minmax(min(100%,17rem),1fr))}'
           '#it-planning-tools strong{font-size:1.05rem;color:#fff;margin-bottom:.4rem}'
           '#it-planning-tools .zhg-card{padding:1rem 1.2rem;border-top:2px solid #67e8f9}'
           '#it-planning-tools a{display:flex;align-items:center;line-height:1.4;'
           'min-height:44px;margin:0;padding:.45rem 0;color:#a5f3fc;font-weight:550}'
           '#it-planning-tools a+a{border-top:1px solid #334155}/*it-tools:end*/')
    case = r'<!--field-report:start-->[\s\S]*?<!--field-report:end-->'
    assert len(re.findall(case, source)) <= 1
    source = re.sub(case, '', source)
    css += ('/*report:start*/#field-report-case{scroll-margin-top:6rem;display:grid;'
            'grid-template-columns:1.35fr 1fr;gap:.3rem 2rem;border:1px solid #435478;'
            'border-radius:1rem;padding:clamp(1rem,3vw,1.6rem);margin:0 0 1.6rem;'
            'background:linear-gradient(120deg,#122942,#201b39);color:#e5edf9;overflow-wrap:anywhere}'
            '#field-report-case h3{font-size:clamp(1.25rem,2.4vw,1.65rem);line-height:1.24;'
            'color:#fff;margin:0 0 .65rem}#field-report-case p{margin:0;line-height:1.6;color:#d1dcef}'
            '#field-report-case ol{grid-area:1/2/3/3;margin:auto 0;padding-left:1.55rem;list-style:decimal}'
            '#field-report-case li::marker{color:#c4b5fd;font-weight:700}'
            '#field-report-case a{display:flex;align-items:center;min-height:44px;line-height:1.45;'
            'color:#a5f3fc;font-size:1rem;text-underline-offset:.2em;padding:.45rem 0;font-weight:600}'
            '#field-report-case a:focus-visible{outline:3px solid #fde68a;outline-offset:3px}'
            '#field-report-case li+li{border-top:1px solid #465479}'
            '@media(max-width:740px){#field-report-case{grid-template-columns:minmax(0,1fr)}'
            '#field-report-case ol{grid-area:auto}}/*report:end*/')
    source = re.sub(r'/\*report:start\*/[\s\S]*?/\*report:end\*/', '', source)
    assert len(re.findall(section, source)) <= 1 and len(re.findall(styles, source)) <= 1
    base = re.sub(styles, '', re.sub(section, '', source))
    style = '<style id="zion-home-guides-styles">'
    assert base.count(style) == 1 and 'id="it-planning-tools"' not in base
    base = base.replace(style, style + css, 1)
    anchor = r'(<!--zion-network-home:start-->[\s\S]*?<nav class="zhg-actions"[^>]*>[\s\S]*?</nav>)'
    language = COPY[locale]['lang']
    suffix = '' if locale == 'en' else f'?lang={language.lower()}'
    model_cost = (
        f'<p><a href="/ai-model-cost-calculator/{suffix}" hreflang="{language}">'
        f'{e(IT_TOOLS[locale]["modelCost"])}</a></p>'
    )
    block = ('<!--it-tools:start-->' + planning_tools(locale) + model_cost + seo_content_optimizer_link(locale)
             + cloud_budget_review_link(locale) + '<!--it-tools:end-->')
    block += '<!--field-report:start-->' + field_report_case(locale) + '<!--field-report:end-->'
    result, count = re.subn(anchor, lambda match: match[0] + block, base)
    assert count == 1 and protected_parts(result) == protected_parts(source)
    result = connect_smart_dispatch_example(connect_readiness_self_assessment(result, locale), locale)
    result = connect_rma_example(result, locale)
    result = connect_illustrative_workload(connect_site_survey_checklist(result, locale), locale)
    result = connect_rollout_evidence_example(result, locale)
    result = connect_procurement_scope_example(result, locale)
    return connect_supplier_qualification_example(result, locale)


def scope_change_promotion(locale):
    c = COPY[locale]
    copy = c['scopeChangePromotion']
    route = resource_routes(locale)[1] + '#scope-change-example'
    return (
        f'<p class="scope-change-promotion">{e(copy["body"])} '
        f'<a href="{e(route)}" hreflang="{c["lang"]}" '
        f'style="color:#c4b5fd">{e(copy["label"])}</a></p>'
    )


def logistics_handoff_promotion(locale):
    c = COPY[locale]
    copy = c['logisticsHandoffPromotion']
    suffix = '' if locale == 'en' else '-pt-br' if locale == 'pt' else '-' + locale
    route = f'/zion-app-network/app/network-industry-planning{suffix}.html#logistics-shift-handoff'
    return (
        f'<p class="logistics-handoff-promotion">{e(copy["body"])} '
        f'<a href="{e(route)}" hreflang="{c["lang"]}" '
        f'style="color:#c4b5fd">{e(copy["label"])}</a></p>'
    )


def render(locale, is_home=False, *, is_catalog=False):
    assert not (is_home and is_catalog), 'A page belongs to one route family'
    c = COPY[locale]
    title, intro = ((c['catalogTitle'], c['catalogIntro']) if is_catalog else
                    (c['homeTitle'], c['homeIntro']) if is_home else (c['title'], c['intro']))
    local_discovery = True
    discovery_url = discovery(locale) if local_discovery else '/discovery/'
    discovery_lang = c['lang'] if local_discovery else 'pt-BR'
    discovery_note = c['localizedDiscoveryLanguage'] if local_discovery else c['discoveryLanguage']
    discovery_body = c['discoveryBody']
    if is_home and locale == 'pt':
        discovery_body = (
            'Descreva o processo que deseja melhorar. Veja na tela até quatro recomendações de '
            'ferramentas, guias ou serviços da Zion. O formulário também solicita o envio de um '
            'resumo do seu cenário a você e ao Comercial.'
        )
        discovery_note = 'Você pode continuar a avaliação em português, por e-mail.'
    route = catalog if is_catalog else home if is_home else showcase
    canonical = ORIGIN + route(locale)
    alternates = ''.join(f'<link rel="alternate" hreflang="{v["lang"]}" href="{ORIGIN+route(l)}">' for l,v in COPY.items())
    cards = ''
    routes = resource_routes(locale)
    for group in range(3):
        cards += f'<section class="path" aria-labelledby="path-{group}"><div class="path-heading"><span aria-hidden="true">0{group+1}</span><h3 id="path-{group}">{e(c["groups"][group])}</h3></div><div class="cards">'
        for i in range(group*2, group*2+2):
            name, description, kind = c['cards'][i]
            cards += f'<article class="resource"><p class="kind">{e(kind)}</p><h4>{e(name)}</h4><p>{e(description)}</p><a href="{routes[i]}" hreflang="{c["lang"]}">{e(c["open"])} <span aria-hidden="true">↗</span></a></article>'
        cards += '</div></section>'
    steps = ''.join(f'<li><span aria-hidden="true">0{i+1}</span><p>{e(s)}</p></li>' for i,s in enumerate(c['steps']))
    backlog_guide = ''
    if locale == 'en' and not (is_home or is_catalog):
        backlog_guide = (
            '<p><a href="/ai-lab/autonomous-backlog-prioritizer/">Prioritize an operations backlog</a> '
            'when several ideas compete for the same team. Compare impact and effort, '
            'then choose a ready item for a pilot.</p>'
        )
    next_step = catalog_guides(locale) if is_catalog else multi_site_promotion(locale)
    expense_review_example = expense_promotion(locale) if is_home else ''
    scope_change_example = scope_change_promotion(locale) if is_home else ''
    logistics_handoff_example = logistics_handoff_promotion(locale) if is_home else ''
    logistics_example = f'''<section class="process" aria-labelledby="triagem-logistica-title">
  <h2 id="triagem-logistica-title">Organize chamados de manutenção na intralogística</h2>
  <p>Em um exemplo de locação de empilhadeiras, registre equipamento, local, sintoma e impacto na operação antes de encaminhar o chamado. Compare o tempo de triagem e a quantidade de pedidos de informações antes de testar uma automação.</p>
  <p><a href="/pt/logistics-ai-suite/#triagem-assistencia" hreflang="pt-BR">Veja o exemplo de triagem de assistência</a> · <a href="{discovery_url}" hreflang="{discovery_lang}">Comece o Discovery online gratuito</a></p>
  <p>Um transportador parou e o chamado chegou sem o código do equipamento ou a mensagem de alarme? <a href="/pt/logistics-ai-suite/#triagem-transportadores" hreflang="pt-BR">Veja como completar o primeiro relato de assistência</a>.</p>
  <p>Se você recebe pedidos de frete por e-mail, comece com uma rota e meça o tempo gasto pedindo dados que faltam. <a href="/pt/logistics-ai-suite/#freight-quote-triage" hreflang="pt-BR">Veja o exemplo de triagem de cotações de frete</a>.</p>
</section>
''' if is_home and locale == 'pt' else ''
    storage_case = '''<section class="process" aria-labelledby="aceite-storage">
  <h2 id="aceite-storage">Como foi encerrado um atendimento de storage</h2>
  <p>Em um <a href="/cases/#substituicao-bateria-storage">caso documentado de substituição de bateria de storage</a>, a Zion coordenou o envio do componente e combinou a janela de atendimento. Depois da intervenção, o cliente confirmou por escrito a conclusão da substituição e da validação.</p>
  <p>Em um atendimento de campo, um técnico da Zion acompanhou a intervenção em um sistema de armazenamento empresarial junto com um engenheiro do fabricante. Depois do trabalho, o técnico verificou o estado do sistema, comunicou o resultado satisfatório ao cliente e recebeu seu aceite para encerrar o chamado.</p>
  <p>Em outro <a href="/cases/#atendimento-presencial-storage">chamado de storage em data center</a>, a equipe de TI confirmou a resolução e dispensou uma segunda visita. Para preparar um atendimento semelhante, use o <a href="/pt/apps/field-service-evidence-guide.html">guia de evidências de campo</a> para definir o que verificar e quem dará o aceite. Se quiser organizar esse registro em um formulário, comece pelo <a href="/pt/ai-form-builder/">AI Form Builder</a>.</p>
  <p id="relatorio-visita-disco">Quem recebe o relatório depois da visita? Neste <a href="/cases/#falha-de-disco-em-servidor">atendimento por falha de disco em servidor</a>, o Service Desk comunicou a conclusão da visita e enviou o relatório à equipe de TI no dia seguinte. No <a href="/pt/ai-form-builder/#visit-report">exemplo do AI Form Builder</a>, você pode planejar os campos de destinatário e data de entrega do relatório.</p>
  <p id="da-visita-a-oficina">Quando um reparo iniciado em campo continua na oficina, registre a leitura feita no local, o teste que falta e quem receberá o equipamento. Use o <a href="/pt/ai-form-builder/#visit-report">modelo de relatório de visita</a> para preparar essa passagem de serviço.</p>
  <p>Para organizar o encerramento dos seus chamados, <a href="/pt/discovery/#dq">descreva no Discovery online gratuito</a> o que precisa ficar registrado depois do teste e quem pode dar o aceite.</p>
</section>
<section class="process" aria-labelledby="instalacao-unidade-fita">
  <h2 id="instalacao-unidade-fita">Instalação de uma unidade de fita em campo</h2>
  <p>Em um atendimento a um ambiente de TI, o técnico confirmou à equipe de suporte que a instalação da unidade de fita havia sido concluída com sucesso. A equipe comunicou o resultado por escrito. No mesmo local, uma segunda intervenção dependia de uma janela para desligar equipamentos e continuou aberta em outro chamado.</p>
  <p id="preparar-segunda-visita">O <a href="/zion-app-network/field-service-completion-pack-2026-pt-br.html#dois-chamados">exemplo de relatório para dois chamados</a> mostra como registrar a instalação concluída e quem precisa confirmar a janela da segunda intervenção. Antes de agendar a segunda visita, use o <a href="/pt/apps/field-service-evidence-guide.html">guia de evidências de campo</a> para registrar o equipamento que precisa parar, quem autoriza o desligamento e quem confirma o acesso da equipe.</p>
  <p>Para acompanhar o prazo de um atendimento, veja <a href="/zion-app-network/field-service-completion-pack-2026-pt-br.html#tempos-do-incidente">como medir a reação e o restabelecimento</a>. O exemplo mostra onde registrar a chegada da peça e o teste que confirmou a recuperação.</p>
  <p>Se o técnico atender mais de um chamado, <a href="/cases/#dois-chamados-na-mesma-visita">veja como a equipe documentou o resultado de cada um na mesma visita</a>.</p>
</section>
''' if is_home and locale == 'pt' else ''
    service_plans = '''
<section class="path" aria-labelledby="planos-de-automacao">
  <h2 id="planos-de-automacao">Do chamado de campo à primeira automação</h2>
  <p id="triagem-de-telefonia">Um ramal ficou mudo. O defeito afeta um ponto ou a sala inteira? Use o <a href="/pt/ai-form-builder/#examples">exemplo de triagem de telefonia do AI Form Builder</a> para definir as perguntas antes da visita. O guia também mostra o que pedir ao operador de uma codificadora quando o lote sai legível e a validade, incompleta.</p>
  <p>Se uma visita termina com fotos dispersas e um chamado ainda aberto, comece pelo <a href="/pt/apps/field-service-evidence-guide.html">guia de evidências de campo</a>. O <a href="/pt/ai-form-builder/">AI Form Builder</a> ajuda a definir o que o técnico registra e quem aceita a entrega.</p>
  <p id="diagnostico-e-troca-de-disco">Em um atendimento documentado em duas visitas, a primeira serviu para diagnosticar o equipamento. Na segunda, o técnico substituiu o disco e a equipe comunicou a conclusão do serviço. Para acompanhar um chamado assim, registre na ordem de serviço o diagnóstico, a peça trocada e o resultado. Quando o faturamento depender do aceite, vincule a ordem de serviço, o aceite e a ordem de compra antes de emitir a nota fiscal. Você pode <a href="/pt/discovery/#dq" hreflang="pt-BR">explorar esse fluxo no Discovery gratuito</a>.</p>
  <div class="cards">
    <div class="resource"><h3>Consulting</h3><p id="consultoria-devolucao-locacao">Em três sessões, escolha um processo, defina como medir o resultado e planeje um piloto. Na devolução de um instrumento alugado, confira a série no equipamento e no certificado de calibração e registre quem pode liberá-lo. Use o <a href="/zion-app-network/asset-return-verification-guide-pt-br.html">guia de devolução de ativos</a>. Se as séries divergirem, <a href="/pt/ai-form-builder/#visit-report">veja como registrar a pendência antes de entregar o certificado</a>. Para revisões anuais, <a href="/pt/ai-form-builder/#examples">veja a ficha de dois instrumentos do mesmo modelo</a>.</p><a href="https://buy.stripe.com/00w6oIaW46hx2Ld7xC4ZG0e">Pagar R$ 499 pelo Consulting</a></div>
    <div class="resource"><h3>Starter</h3><p>Implementação de uma automação para um processo definido, com 30 dias de suporte. Para testar o fluxo de acesso, <a href="/pt/ai-form-builder/#pilot">defina quem registra a liberação da portaria e o horário da saída do técnico</a>. <a href="/pt/ai-form-builder/#late-availability">Confira se há necessidade de uma segunda visita</a> e <a href="/pt/ai-form-builder/#visit-report">quais registros permitem faturar a visita concluída</a>.</p><a href="https://buy.stripe.com/bJe3cw1luaxNadF19e4ZR28">Pagar R$ 2.500 pelo Starter</a></div>
    <div class="resource"><h3 id="reincidencia-em-campo">Growth</h3><p>Operação contínua, com escopo e níveis de serviço definidos com a equipe. Para acompanhar a assistência técnica, meça quantas ordens encerradas geram outro chamado pelo mesmo sintoma no mesmo equipamento em até 30 dias. Use o <a href="/pt/apps/discovery-first-win-guide.html">guia de medição do piloto</a> para escolher o período de comparação.</p><a href="https://buy.stripe.com/aFacN6e8geO399B3hm4ZR27">Assinar o Growth por R$ 8.000 por mês</a></div>
  </div>
  <p><a href="/plans/#qual-plano">Comparar escopos e opções de pagamento em reais ou dólares</a></p>
</section>''' if is_home and locale == 'pt' else ''
    planner_labels = {
        'en': 'Plan an AI pilot and compare the result with its target',
        'pt': 'Planejar um piloto de IA e comparar o resultado com a meta (em inglês)',
        'es': 'Planificar un piloto de IA y comparar el resultado con el objetivo (en inglés)',
        'fr': 'Préparer un pilote d’IA et comparer le résultat à l’objectif (en anglais)',
        'de': 'Ein KI-Pilotprojekt planen und das Ergebnis mit dem Ziel vergleichen (auf Englisch)',
    }
    planner_link = (
        f'<p><a href="/apps/experiment-brief.html" hreflang="en">{e(planner_labels[locale])}</a></p>\n'
        if is_catalog else ''
    )
    catalog_style = CATALOG_STYLE if is_catalog else ''
    resources_class = 'resources catalog-selected' if is_catalog else 'resources'
    schema = json.dumps({'@context':'https://schema.org','@type':'CollectionPage','name':title,'description':intro,'url':canonical,'inLanguage':c['lang']},ensure_ascii=False).replace('<','\\u003c')
    pt_home = is_home and locale == 'pt'
    default_directory_links = f'<a href="{showcase(locale)}">{e(c["network"])}</a><a href="{network(locale)}">{e(c["directory"])}</a>'
    pt_catalog = '<a href="/pt/apps-network/" hreflang="pt-BR">Catálogo de apps</a>'
    header_directory_links = pt_catalog if pt_home else default_directory_links
    footer_directory_links = (
        pt_catalog + '<a href="/pt/apps/" hreflang="pt-BR">Ferramentas e guias</a><a href="/pt/apps-network-showcase/" hreflang="pt-BR">Vitrine de soluções</a>'
        '<a href="/zion-app-network/home-pt.html" hreflang="pt-BR">Diretório da rede de apps</a>'
        if pt_home else default_directory_links
    )
    hero_actions = (
        '<a class="button" href="/pt/discovery/#dq" hreflang="pt-BR">Começar o Discovery gratuito <span aria-hidden="true">→</span></a>'
        '<a class="button secondary" href="/pt/apps-network/" hreflang="pt-BR">Ver o catálogo de apps</a>'
        if pt_home else
        f'<a class="button" href="#resources">{e(c["tools"])} <span aria-hidden="true">↓</span></a>'
        f'<a href="{network(locale)}">{e(c["directory"])} <span aria-hidden="true">↗</span></a>'
    )
    return f'''<!doctype html>
<html lang="{c['lang']}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>{e(title)} | Zion Tech Group</title><meta name="description" content="{e(intro)}">
<link rel="canonical" href="{canonical}">{alternates}<link rel="alternate" hreflang="x-default" href="{ORIGIN+route('en')}">
<meta property="og:title" content="{e(title)}"><meta property="og:description" content="{e(intro)}"><meta property="og:url" content="{canonical}"><meta property="og:type" content="website">
<link rel="stylesheet" href="/assets/css/apps-showcase.css"><script type="application/ld+json">{schema}</script>{catalog_style}</head>
<body class="zion-showcase" data-apps-showcase="{RELEASE}">
<a class="skip" href="#main">{e(c['skip'])}</a>
<header class="wrap"><div class="top"><a class="brand" href="{home(locale)}">ZION<span>TECH GROUP</span></a><nav aria-label="{e(c['network'])}"><a href="{home(locale)}">{e(c['home'])}</a>{header_directory_links}<a class="button secondary" href="{discovery_url}" hreflang="{discovery_lang}">{e(c['discovery'])}</a></nav></div><nav class="languages" aria-label="{e(c['languages'])}">{languages(locale,is_home,is_catalog=is_catalog)}</nav></header>
<main id="main" class="wrap" tabindex="-1"><section class="hero"><p class="eyebrow">{e(c['eyebrow'])}</p><h1>{e(title)}</h1><p class="intro">{e(intro)}</p><div class="actions">{hero_actions}</div></section>
<section id="resources" class="{resources_class}" aria-labelledby="resources-title"><p class="eyebrow">{e(c['network'])}</p><h2 id="resources-title">{e(c['featured'])}</h2>{cards}</section>
{scope_change_example}{logistics_handoff_example}{next_step}<section class="process" aria-labelledby="process-title"><h2 id="process-title">{e(c['stepsTitle'])}</h2><ol>{steps}</ol>{backlog_guide}<p class="scope">{e(c['scope'])}</p></section>
{expense_review_example}{logistics_example}{storage_case}<section class="discovery" aria-labelledby="discovery-title"><div><p class="eyebrow">Zion Tech Group</p><h2 id="discovery-title">{e(c['discovery'])}</h2><p>{e(discovery_body)}</p><p class="note">{e(discovery_note)}</p>{home_discovery_preview(locale) if is_home else ''}</div><div class="actions"><a class="button" href="{discovery_url}" hreflang="{discovery_lang}">{e(c['discovery'])} <span aria-hidden="true">↗</span></a><a href="mailto:commercial@ziontechgroup.com">{e(c['contact'])}</a></div></section>{service_plans}
{planner_link}<p class="field-note">{e(c['fieldNote'])}</p></main>
<footer class="wrap"><a class="brand" href="{home(locale)}">ZION<span>TECH GROUP</span></a><nav aria-label="{e(c['network'])}">{footer_directory_links}<a href="https://github.com/Zion-support/zion-app-network">{e(c['source'])}</a></nav><span>© 2026 Zion Tech Group</span></footer>
</body></html>
'''

def promotion(locale):
    c=COPY[locale]
    return f'''<!-- {RELEASE}:start -->
<section id="zion-apps-showcase" class="wrap" style="max-width:1200px;margin:2rem auto;padding:2rem 1.25rem;border:1px solid #475569;border-radius:1rem;background:#0f172a;color:#e2e8f0" aria-labelledby="zion-apps-showcase-title"><p style="color:#67e8f9">{e(c['eyebrow'])}</p><h2 id="zion-apps-showcase-title">{e(c['promo'])}</h2><p>{e(c['promoBody'])}</p><p><a href="{showcase(locale)}" style="color:#c4b5fd">{e(c['network'])} →</a> · <a href="{network(locale)}" style="color:#c4b5fd">{e(c['directory'])}</a></p><p>{e(FORM_GUIDE[locale]['promotion'])} {handoff_link(locale)}</p><nav aria-label="{e(c['languages'])}" style="display:flex;flex-wrap:wrap;gap:1rem">{languages(locale)}</nav></section>
<!-- {RELEASE}:end -->'''

def protected_parts(content):
    return re.findall(r'<script\b[^>]*>[\s\S]*?</script\s*>|<form\b[^>]*>[\s\S]*?</form\s*>', content, re.I)

def localize_home_discovery(content, locale):
    """Update the questionnaire destination without changing forms or scripts."""
    c = COPY[locale]
    def link(match):
        tag = match.group(0)
        route = r'href="/(?:en/|pt/|es/|fr/|de/)?discovery/(?:#dq)?"'
        if not re.search(route, tag):
            return tag
        tag = re.sub(route, f'href="{discovery(locale)}"', tag)
        if re.search(r'\bhreflang="[^"]*"', tag):
            tag = re.sub(r'\bhreflang="[^"]*"', f'hreflang="{c["lang"]}"', tag)
        else:
            tag = tag[:-1] + f' hreflang="{c["lang"]}">'
        if 'title=' in tag:
            tag = re.sub(r'\btitle="[^"]*"', f'title="{e(c["localizedDiscoveryTitle"])}"', tag)
        return tag
    after = re.sub(r'<a\b[^>]*>', link, content)
    after = after.replace(e(c['discoveryLanguage']), e(c['localizedDiscoveryLanguage']))
    labels = {
        'en': 'Free online Discovery (Portuguese)',
        'es': 'Discovery gratuito en línea (en portugués)',
        'fr': 'Discovery gratuit en ligne (en portugais)',
        'de': 'Kostenlose Online-Discovery (Portugiesisch)',
    }
    if locale in labels:
        after = after.replace(e(labels[locale]), e(c['discovery']))
    if locale == 'en':
        after = after.replace('It opens in Portuguese.', 'Available in English, Portuguese, Spanish, French and German.')
        after = after.replace('Start with a free online Discovery questionnaire in Portuguese.',
                              'Start with a free online Discovery questionnaire in your preferred language.')
    assert protected_parts(after) == protected_parts(content), 'Homepage forms/scripts changed'
    return after

def compose_home(locale, existing):
    """Render maintained six-card content around separately owned homepage blocks.

    The homepage promotion, its scoped styles and its language navigation have
    their own editing surface. Missing/duplicate ownership markers are errors;
    regeneration must never erase those additions or protected page behavior.
    """
    existing = localize_home_discovery(existing, locale)
    patterns = {
        'styles': r'<style id="zion-home-guides-styles">[\s\S]*?</style>',
        'navigation': r'<nav class="home-language-nav"[^>]*data-home-language-selector[^>]*>[\s\S]*?</nav>',
        'promotion': r'<!--zion-network-home:start-->[\s\S]*?<!--zion-network-home:end-->',
    }
    existing = connect_planning_tools(add_form_guide_to_home(existing, locale), locale)
    parts = {}
    for name, pattern in patterns.items():
        matches = re.findall(pattern, existing)
        assert len(matches) == 1, f'Exactly one owned homepage {name}: {locale}'
        parts[name] = matches[0]
    assert 'id="app-paths-home"' in parts['promotion'], f'Homepage planning anchor: {locale}'
    content = render(locale, True)
    content = content.replace('</head>', parts['styles'] + '\n</head>', 1)
    content, count = re.subn(r'<nav class="languages"[\s\S]*?</nav>', lambda _: parts['navigation'], content, count=1)
    assert count == 1, f'Homepage language navigation: {locale}'
    content = content.replace('<section id="resources"', parts['promotion'] + '\n<section id="resources"', 1)
    assert protected_parts(content) == protected_parts(existing), f'Homepage forms/scripts changed: {locale}'
    return content

def english_catalog(content):
    """Add the same curated resources while retaining the English legacy index."""
    marker = r'<!--catalog-planning:start-->[\s\S]*?<!--catalog-planning:end-->'
    assert len(re.findall(marker, content)) <= 1, 'Duplicate catalog promotion'
    base = re.sub(marker + r'\n?', '', content)
    base = re.sub(r'<style id="catalog-planning-styles">[\s\S]*?</style>\n?', '', base)
    base = base.replace('href="/discovery/"', 'href="/en/discovery/#dq" hreflang="en"')
    rendered = render('en', is_catalog=True)
    selected = rendered[rendered.index('<section id="resources"'):rendered.index('<section class="process"')]
    block = ('<!--catalog-planning:start--><nav class="catalog-language-nav" aria-label="Catalog language">'
             + languages('en', is_catalog=True) + '</nav>\n' + selected + '<!--catalog-planning:end-->\n')
    assert base.count('<nav class="sub">') == 1, 'Preserved English category navigation'
    base = base.replace('<nav class="sub">', block + '<nav class="sub">', 1)
    base = base.replace('</head>', CATALOG_STYLE + '\n</head>', 1)
    assert protected_parts(base) == protected_parts(content), 'Catalog forms/scripts changed'
    return base

def files():
    result={}
    for locale in COPY:
        result['public'+showcase(locale)+'index.html']=render(locale)
        if locale != 'en':
            home_path='public'+home(locale)+'index.html'
            result[home_path]=compose_home(locale,(ROOT/home_path).read_text())
            # Preserve the published catalog route family in canonical, alternate,
            # Open Graph and structured metadata; the showcase is a separate page.
            result[f'public/{locale}/apps/index.html']=render(locale,is_catalog=True)
    # Keep the historical root path in sync with the deployable English source.
    result['apps-network-showcase/index.html']=render('en')
    for path in ('public/index.html','public/en/index.html','public/apps/index.html'):
        content=(ROOT/path).read_text()
        content=english_catalog(content) if path=='public/apps/index.html' else localize_home_discovery(content,'en')
        if path=='public/en/index.html':
            alternates=''.join(f'<link rel="alternate" hreflang="{v["lang"]}" href="{ORIGIN+home(l)}">' for l,v in COPY.items())
            alternates+=f'<link rel="alternate" hreflang="x-default" href="{ORIGIN+home("en")}">'
            pattern=r'<link\b(?=[^>]*\brel=[\"\x27]alternate[\"\x27])[^>]*>'
            matches=list(re.finditer(pattern,content,re.I))
            if matches:
                first=matches[0].start()
                content=re.sub(pattern,lambda match: alternates if match.start()==first else '',content,flags=re.I)
            else:
                content=content.replace('</head>',alternates+'</head>',1)
        promotion_block = promotion('en')
        pattern=r'<!-- '+RELEASE+r':start -->.*?<!-- '+RELEASE+r':end -->'
        if re.search(pattern,content,re.S):
            content=re.sub(pattern,lambda _:promotion_block,content,flags=re.S)
        else:
            closing='</main>' if '</main>' in content else '</body>'
            assert closing in content, path
            content=content.replace(closing,promotion_block+'\n'+closing,1)
        if path != 'public/apps/index.html':
            scope_pattern = r'<!--scope-change-home:start-->[\s\S]*?<!--scope-change-home:end-->'
            scope_block = (
                '<!--scope-change-home:start--><div class="wrap" '
                'style="max-width:1200px;margin:1rem auto;padding:0 1.25rem">'
                + scope_change_promotion('en') + '</div><!--scope-change-home:end-->'
            )
            assert len(re.findall(scope_pattern, content)) <= 1, 'Unique homepage scope-change promotion'
            assert content.count(promotion_block) == 1, 'Preserved canonical English promotion'
            if re.search(scope_pattern, content):
                content = re.sub(scope_pattern, lambda _: scope_block, content)
            else:
                content = content.replace(promotion_block, promotion_block + '\n' + scope_block, 1)
            handoff_pattern = r'<!--logistics-handoff-home:start-->[\s\S]*?<!--logistics-handoff-home:end-->'
            handoff_block = (
                '<!--logistics-handoff-home:start--><div class="wrap" '
                'style="max-width:1200px;margin:1rem auto;padding:0 1.25rem">'
                + logistics_handoff_promotion('en') + '</div><!--logistics-handoff-home:end-->'
            )
            assert len(re.findall(handoff_pattern, content)) <= 1, 'Unique homepage logistics handoff promotion'
            if re.search(handoff_pattern, content):
                content = re.sub(handoff_pattern, lambda _: handoff_block, content)
            else:
                content = content.replace(scope_block, scope_block + '\n' + handoff_block, 1)
            card = None
            if path == 'public/index.html':
                card = (ROOT / 'content/industrial-quote-intake.html').read_text(encoding='utf-8').strip()
            content = insert_multi_site(add_form_guide_to_home(content, 'en', card=card), 'en')
            content = connect_planning_tools(content, "en")
            content = add_english_home_discovery_preview(content, root=path == 'public/index.html')
        if path == 'public/en/index.html' and 'id="expense-review-title"' not in content:
            content = content.replace('</main>', expense_promotion('en') + '\n</main>', 1)
        result[path]=content
    for locale in COPY:
        map_path='public'+catalog(locale)+'discovery-app-paths.html'
        result[map_path]=add_form_guide_to_paths(insert_multi_site((ROOT/map_path).read_text(),locale), locale)
        result['public'+app_route(locale, 'ai-expense-tracker-pro')+'index.html']=render_expense_review(locale)
        result['public'+app_route(locale, 'ai-form-builder')+'index.html']=render_form_guide(locale)
    sitemap=(ROOT/'public/sitemap-0.xml').read_text()
    for locale in COPY:
        for route in (home(locale),showcase(locale)):
            url=ORIGIN+route
            if f'<loc>{url}</loc>' not in sitemap:
                sitemap=sitemap.replace('</urlset>',f'<url><loc>{url}</loc><lastmod>2026-11-12</lastmod></url>\n</urlset>')
    result['public/sitemap-0.xml']=sitemap
    apps_sitemap_path = 'public/apps/apps-sitemap.xml'
    apps_sitemap = (ROOT/apps_sitemap_path).read_text()
    for locale in COPY:
        for slug in ('ai-form-builder', 'ai-expense-tracker-pro'):
            url = ORIGIN + app_route(locale, slug)
            if f'<loc>{url}</loc>' not in apps_sitemap:
                apps_sitemap = apps_sitemap.replace('</urlset>', f'  <url><loc>{url}</loc></url>\n</urlset>')
    result[apps_sitemap_path] = apps_sitemap
    return result

if __name__=='__main__':
    parser=argparse.ArgumentParser();parser.add_argument('--check',action='store_true');args=parser.parse_args()
    for path,content in files().items():
        p=ROOT/path
        if args.check:
            assert p.exists() and p.read_text()==content, f'Regenerate {path}'
        else:
            p.parent.mkdir(parents=True,exist_ok=True);p.write_text(content)
    print('Showcase: 5 languages, 4 restored homepages, 4 catalog entries, 3 promotions and root mirror verified.')
