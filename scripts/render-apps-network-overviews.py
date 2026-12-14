#!/usr/bin/env python3
"""Render the maintained multilingual product overviews."""
import argparse
from html import escape
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / "content/apps-network-localized-overviews.json"
SITE = "https://ziontechgroup.com"


def render(slug, locale, apps, ui, details, companions):
    title, intro, *steps = apps[slug][locale]
    copy = ui[locale]
    path = f"/{locale}/{slug}/"
    english = f"/{slug}/"
    catalog = f"/{locale}/apps-network/"
    localized = {data["lang"]: (f"/{key}/{slug}/", data["name"]) for key, data in ui.items()}
    languages = {"en": (english, "English"), **localized}
    alternates = {lang: target[0] for lang, target in localized.items()}
    metadata = "".join(f'<link rel="alternate" hreflang="{lang}" href="{SITE}{href}">\n'
                       for lang, href in alternates.items())
    links = []
    for lang, (href, label) in languages.items():
        current = ' aria-current="page"' if href == path else ""
        links.append(f'<a href="{href}" lang="{lang}" hreflang="{lang}"{current}>{label}</a>')
    related = "".join(
        f'<li><a href="/{locale}/{other}/">{escape(values[locale][0])}</a></li>\n'
        for other, values in apps.items() if other != slug
    )
    related += "".join(
        f'<li><a href="/{locale}/{item["slug"]}/">{escape(item["labels"][locale])}</a></li>\n'
        for item in companions.get(slug, ())
    )
    detail = details[slug][locale]
    features = "\n".join(
        f"<dt><strong>{escape(name)}</strong></dt>\n<dd>{escape(description)}</dd>"
        for name, description in detail["items"]
    )
    items = "\n".join(f"<li>{escape(step)}</li>" for step in steps)
    return f"""<!doctype html>
<html lang="{copy['lang']}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{escape(title)} | Zion Tech Group</title>
<meta name="description" content="{escape(intro)}">
<link rel="canonical" href="{SITE}{path}">
{metadata}<link rel="stylesheet" href="/assets/css/apps-network-overview.css">
</head>
<body>
<header><div class="wrap">
<a href="{catalog}">{copy['catalog']}</a>
<nav aria-label="{copy['languages']}">{''.join(links)}</nav>
</div></header>
<main class="wrap">
<h1>{escape(title)}</h1>
<p class="lead">{escape(intro)}</p>
<div class="actions">
<a class="button" href="/{locale}/discovery/">{escape(copy['action'])}</a>
<a href="{english}" hreflang="en">{escape(copy['english'])}</a>
</div>
<section aria-labelledby="product">
<h2 id="product">{escape(detail['heading'])}</h2>
<dl>
{features}
</dl>
</section>
<section aria-labelledby="practice">
<h2 id="practice">{copy['practice']}</h2>
<ol>
{items}
</ol>
</section>
<section aria-labelledby="related">
<h2 id="related">{copy['related']}</h2>
<ul>
{related}</ul>
</section>
</main>
<footer><div class="wrap"><a href="/{locale}/">Zion Tech Group</a></div></footer>
</body>
</html>
"""


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--check", action="store_true")
    args = parser.parse_args()
    model = json.loads(DATA.read_text())
    apps, ui = model["apps"], model["ui"]
    details, companions = model["details"], model["related"]
    for items in companions.values():
        for item in items:
            if set(item["labels"]) != set(ui):
                raise SystemExit(f"Incomplete companion link translations for {item['slug']}")
    for slug, locales in apps.items():
        if set(locales) != set(ui) or any(len(values) != 5 for values in locales.values()):
            raise SystemExit(f"Incomplete translations for {slug}")
        if set(details.get(slug, {})) != set(ui):
            raise SystemExit(f"Incomplete product details for {slug}")
        for locale in ui:
            path = ROOT / "public" / locale / slug / "index.html"
            html = render(slug, locale, apps, ui, details, companions)
            if args.check:
                if not path.is_file() or path.read_text() != html:
                    raise SystemExit(f"Stale overview: {path.relative_to(ROOT)}")
            else:
                path.parent.mkdir(parents=True, exist_ok=True)
                path.write_text(html)
    print(f"Verified {len(apps) * len(ui)} product overviews." if args.check
          else f"Rendered {len(apps) * len(ui)} product overviews.")


if __name__ == "__main__":
    main()
