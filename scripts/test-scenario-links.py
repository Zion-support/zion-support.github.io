"""Check all six homepage entries and the five localized catalog links."""
import shutil
from pathlib import Path
from tempfile import TemporaryDirectory

import catalog_navigation as nav

PUBLIC = Path(__file__).resolve().parents[1] / 'public'

with TemporaryDirectory() as tmp:
    root = Path(tmp)
    for lang in nav.LANGS:
        prefix = '' if lang == 'en' else lang
        homes = [Path(lang) / 'index.html']
        if lang == 'en':
            homes.append(Path('index.html'))
        for path in [*homes, Path(prefix) / 'apps/index.html']:
            (root / path).parent.mkdir(parents=True, exist_ok=True)
            shutil.copyfile(PUBLIC / path, root / path)
        listing = f'/zion-app-network/projects-{lang}.html?labs=1#search'
        hub = (PUBLIC / prefix / 'apps-network/index.html').read_text()
        for _ in range(2):
            nav.promote(root, lang)
            hub = nav.prepare_hub(hub, lang)
        assert hub.count(listing) == 1, lang
        for home in homes:
            text = (root / home).read_text()
            assert text.count('id="scenario-calculators"') == 1
            assert text.count(listing) == 1
            assert text.count(f'/zion-app-network/lab/{lang}/') == 4
            assert text.count('id="project-finder"') == 1
            assert text.count('id="field-calculators"') == 1
            card = text.split('id="visit-distance">', 1)[1].split('</article>', 1)[0]
            for slug in (nav.SUPPORT, nav.TIME_STEPS[-1]):
                assert card.count(f'href="{nav.route(lang, slug)}#task-example"') == 1, path
            assert card.count(nav.CONSULTING_BRL) == 1, path
            assert all(km in card for km in ('42 km', '25 km', '34 km', '84 km')), path
print('Six homepages and five catalogs verified after two passes.')
