#!/usr/bin/env python3
"""Report related-app edge drift in an existing Pages artifact (#72654).

Run: python3 scripts/audit-apps-network-edges.py out/
This audit reads only the five catalog files. Divergence is reported, not gated.
"""
import argparse
import json
import re
from pathlib import Path
from urllib.parse import urlsplit

LOCALES = ("en", "pt", "es", "fr", "de")
CARD = re.compile(r'<div class="card" id="app-([a-z0-9-]+)">')
RELATED = re.compile(r'<div class="rel">(.*?)</div>', re.S)
HREF = re.compile(r'<a\b[^>]*\bhref="([^"]+)"')


def pair_target(href, locale):
    url = urlsplit(href)
    segments = url.path.removeprefix("/").removesuffix("/").split("/")
    if url.scheme or url.netloc or url.query or url.fragment or not url.path.startswith("/"):
        raise ValueError(f"invalid relative catalog route {href!r}")
    if len(segments) == 2 and segments[0] == locale:
        segments = segments[1:]
    elif locale != "en" or len(segments) != 1:
        raise ValueError(f"unexpected locale in {href!r}")
    if len(segments) != 1 or not re.fullmatch(r"[a-z0-9-]+", segments[0]):
        raise ValueError(f"invalid app slug in {href!r}")
    return segments[0]


def catalog(html, locale):
    cards = list(CARD.finditer(html))
    if not cards:
        raise ValueError(f"{locale}: missing assembled catalog cards")
    slugs = {card[1] for card in cards}
    if len(slugs) != len(cards):
        raise ValueError(f"{locale}: duplicate catalog card IDs")
    edges, issues = set(), []
    for index, card in enumerate(cards):
        end = cards[index + 1].start() if index + 1 < len(cards) else len(html)
        related = RELATED.search(html, card.end(), end)
        if related is None:
            raise ValueError(f"{locale}: missing related section for {card[1]}")
        for href in HREF.findall(related[1]):
            try:
                target = pair_target(href, locale)
            except ValueError as exc:
                issues.append(f"{card[1]}: {exc}")
                continue
            if target not in slugs:
                issues.append(f"{card[1]}: no catalog card for {target}")
            edges.add((card[1], target))
    return slugs, edges, issues


def report(catalogs):
    # EN is only a comparison reference, not an authority on the intended graph.
    baseline = catalogs["en"][1]
    output = {}
    for locale, (cards, edges, issues) in catalogs.items():
        output[locale] = {
            "cards": len(cards),
            "unique_directed_edges": len(edges),
            "only_in_this_locale_vs_en": sorted(edges - baseline),
            "only_in_en_vs_this_locale": sorted(baseline - edges),
            "invalid_links": issues,
        }
    return {"reference": "en (comparison only)", "locales": output}


def self_test():
    def sample(locale, neighbor):
        prefix = "" if locale == "en" else f"/{locale}"
        return "".join(
            f'<div class="card" id="app-{slug}"><h3><a href="{prefix}/{slug}/">Card</a></h3>'
            '<p>Fixture</p><div class="rel">'
            + (f'<a href="{prefix}/{neighbor}/">Related</a>' if slug == "discovery" else "")
            + '</div></div>'
            for slug in ("discovery", "agent-brief", "stack-audit")
        )
    clean = {locale: catalog(sample(locale, "agent-brief"), locale) for locale in LOCALES}
    assert all(not row["only_in_this_locale_vs_en"] and not row["only_in_en_vs_this_locale"]
               for row in report(clean)["locales"].values())
    clean["es"] = catalog(sample("es", "stack-audit"), "es")
    es = report(clean)["locales"]["es"]
    assert es["unique_directed_edges"] == len(clean["en"][1]) == 1
    assert not es["invalid_links"]
    assert es["only_in_en_vs_this_locale"] == [("discovery", "agent-brief")]
    assert es["only_in_this_locale_vs_en"] == [("discovery", "stack-audit")]
    print("PASS: five equivalent locales and a valid edge swap at constant count")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("out", nargs="?", type=Path, help="existing assembled Pages artifact")
    parser.add_argument("--self-test", action="store_true")
    args = parser.parse_args()
    if args.self_test == (args.out is not None):
        parser.error("supply either an assembled artifact directory or --self-test")
    if args.self_test:
        self_test()
        return
    try:
        catalogs = {}
        for locale in LOCALES:
            folder = args.out if locale == "en" else args.out / locale
            page = folder / "apps-network" / "index.html"
            catalogs[locale] = catalog(page.read_text(encoding="utf-8"), locale)
    except (OSError, ValueError) as exc:
        parser.exit(2, f"Cannot audit artifact: {exc}\n")
    print(json.dumps(report(catalogs), ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
