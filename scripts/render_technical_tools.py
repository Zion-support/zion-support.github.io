"""Restore the eight advertised translations of two independent English apps."""
import argparse
from html import escape as esc
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
ORIGIN = 'https://ziontechgroup.com'
LOCALES = {'en': 'English', 'pt': 'Português', 'es': 'Español', 'fr': 'Français', 'de': 'Deutsch'}
APPS = {'sql': 'sql-query-explainer', 'obs': 'zion-agent-observability'}
COPY = json.loads((ROOT / 'content/technical-tools.json').read_text())
QUERY = """SELECT site_id, COUNT(*) AS visits
FROM service_visits
WHERE status = 'done'
GROUP BY site_id
ORDER BY visits DESC, site_id
LIMIT 10;"""


def tag(code):
    return 'pt-BR' if code == 'pt' else code


def route(code, name):
    return ('' if code == 'en' else '/' + code) + '/' + APPS[name] + '/'


def component(name, data, reset):
    c = list(map(esc, data[name]))
    if name == 'sql':
        assert len(data['rules']) == 15
        rules = ''.join(f'<li>{esc(hint)}</li>' for hint in data['rules'])
        return f"""
<section class="panel" id="sql" hidden>
<label for="q">{c[3]}</label>
<textarea id="q" rows="6" maxlength="20000" aria-describedby="limits" spellcheck="false" autocomplete="off"></textarea>
<div class="buttons"><button id="explain" type="button">{c[4]}</button>
<button class="btn alt" type="button" id="example">{c[5]}</button>
<button class="btn alt" type="button" id="clear">{reset}</button></div>
<ul id="out" aria-live="polite" aria-atomic="true" data-empty="{c[6]}" data-unknown="{c[7]}"></ul>
<template id="rules"><ul>{rules}</ul></template></section>
<noscript><p>{c[10]}</p></noscript>
<section class="card"><h2>{c[8]}</h2><pre id="demo">{esc(QUERY)}</pre><p>{c[9]}</p></section>"""
    assert len(data['groups']) == 5 and all(len(g) == 5 for g in data['groups'])
    groups = []
    for title, *items in data['groups']:
        questions = ''.join(f'<label><input type="checkbox" autocomplete="off"><span>{esc(q)}</span></label>' for q in items)
        groups.append(f'<fieldset><legend>{esc(title)}</legend>{questions}</fieldset>')
    return f"""
<p>{c[7]}</p><noscript><p>{c[6]}</p></noscript>
<div id="checks">{''.join(groups)}</div>
<section class="panel" id="score" hidden><h2>{c[3]}</h2>
<progress max="20" value="0" aria-label="{c[3]}"></progress>
<output aria-live="polite" data-next="{c[4]}" data-done="{c[5]}"></output>
<button type="button" id="clear">{reset}</button></section>"""


def render(code, name):
    data = COPY[code]
    title, intro, limits = map(esc, data[name][:3])
    skip, menu, catalog, discovery, resources, schedule, back, reset, source = map(esc, data['nav'])
    other = 'obs' if name == 'sql' else 'sql'
    alternates, links = [], []
    for key, label in LOCALES.items():
        link = route(key, name)
        active = ' aria-current="page"' if key == code else ''
        alternates.append(f'<link rel="alternate" hreflang="{tag(key)}" href="{ORIGIN}{link}">')
        links.append(f'<a lang="{tag(key)}" hreflang="{tag(key)}" href="{link}"{active}>{label}</a>')
    return f"""<!doctype html>
<html lang="{tag(code)}"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>{title} | Zion Tech Group</title><meta name="description" content="{intro}">
<link rel="canonical" href="{ORIGIN}{route(code,name)}">
{chr(10).join(alternates)}
<link rel="alternate" hreflang="x-default" href="{ORIGIN}{route('en',name)}">
<link rel="stylesheet" href="/assets/css/discovery.css">
<link rel="stylesheet" href="/assets/css/technical-tools.css">
<script src="/assets/js/technical-tools.js" defer></script>
</head><body>
<a class="skip" href="#main">{skip}</a>
<header><nav><a href="/{code}/"><strong>Zion Tech Group</strong></a><a href="/{code}/apps-network/">{catalog}</a>
<a href="{'' if code=='pt' else '/'+code}/discovery/#dq">{discovery}</a></nav>
<nav class="languages" aria-label="{menu}">{''.join(links)}</nav></header>
<main id="main" tabindex="-1"><h1>{title}</h1><p>{intro}</p><p id="limits">{limits}</p>
{component(name, data, reset)}
</main><footer><h2>{resources}</h2><nav>
<a href="{route(code,other)}">{esc(data[other][0])}</a>
<a href="/technician-scheduler-ai/{code}/">{schedule}</a>
<a href="/zion-app-network/projects-{code}.html#p-{APPS[name]}">{back}</a>
<a href="https://github.com/Zion-support/{APPS[name]}" hreflang="en">{source}</a></nav></footer>
</body></html>
"""


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--check', action='store_true')
    check = parser.parse_args().check
    assert set(COPY) == set(LOCALES) - {'en'}
    for code in COPY:
        for name in APPS:
            target = ROOT / 'public' / route(code, name).strip('/') / 'index.html'
            html = render(code, name)
            if check:
                if target.read_text() != html:
                    raise SystemExit(f'Outdated page: {target}')
            else:
                target.parent.mkdir(exist_ok=True, parents=True)
                target.write_text(html)
    print('Eight localized tool pages checked' if check else 'Eight localized tool pages rendered')
