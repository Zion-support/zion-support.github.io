"""Translation, navigation and publication checks for the maintained showcase."""
import importlib.util
import json
import unittest
from html.parser import HTMLParser
from pathlib import Path

ROOT=Path(__file__).resolve().parents[1]
spec=importlib.util.spec_from_file_location('showcase',ROOT/'scripts/render-apps-showcase.py')
m=importlib.util.module_from_spec(spec);spec.loader.exec_module(m)

class Page(HTMLParser):
    def __init__(self, text):
        super().__init__()
        self.tags = []
        self.section_stack = []
        self.section_tags = {}
        self.feed(text)

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        entry = (tag, attrs)
        self.tags.append(entry)
        if tag == 'section':
            self.section_stack.append(attrs.get('id') or attrs.get('aria-labelledby'))
        for section in self.section_stack:
            if section:
                self.section_tags.setdefault(section, []).append(entry)

    def handle_endtag(self, tag):
        if tag == 'section' and self.section_stack:
            self.section_stack.pop()

    def find(self, tag, *, section=None):
        tags = self.tags if section is None else self.section_tags.get(section, [])
        return [attrs for name, attrs in tags if name == tag]

class Showcase(unittest.TestCase):
    def test_field_report_case(self):
        generated = m.files()
        self.assertEqual(set(m.COPY), set(m.FIELD_CASE))
        self.assertEqual(len({copy['title'] for copy in m.FIELD_CASE.values()}), 5)
        for code, translation in m.COPY.items():
            paths = ['public' + m.home(code) + 'index.html']
            if code == 'en':
                paths.append('public/index.html')
            for path in paths:
                html = generated[path]
                self.assertEqual(html.count('id="field-report-case"'), 1)
                self.assertEqual(html.count('/*report:start*/'), 1)
                links = Page(html).find('a', section='field-report-case')
                prefix = '/zion-app-network/'
                expected = [f'{prefix}brief/{code}/ai-document-{key}.html#task-example'
                            for key in ('classifier', 'search', 'summarizer')]
                self.assertEqual([link['href'] for link in links], expected + [f'{prefix}cases-{code}.html'])
                self.assertTrue(all(link['hreflang'] == translation['lang'] for link in links))
                self.assertEqual(m.connect_planning_tools(html, code), html)

    def test_planning_tools_and_model_cost_link_use_each_homepage_language(self):
        files = m.files()
        slugs = ('ai-infrastructure-monitor', 'sla-forecast-guardian', 'ai-capacity-planner',
                 'managed-it-health-check', 'website-carbon-estimator', 'zion-context-window-planner',
                 'ai-model-cost-calculator')
        for locale in m.COPY:
            paths = ['public' + m.home(locale) + 'index.html']
            if locale == 'en':
                paths.append('public/index.html')
            for path in paths:
                source = files[path]
                self.assertEqual(source.count('id="it-planning-tools"'), 1)
                self.assertEqual(source.count('<div class="zhg-grid">'), 1)
                self.assertEqual(m.connect_planning_tools(source, locale), source)
                promo = source.split('<!--it-tools:start-->')[1].split('<!--it-tools:end-->')[0]
                links = Page(promo).find('a')
                self.assertEqual(len(links), len(slugs) + 2)
                for slug, link in zip(slugs, links[:-2], strict=True):
                    if slug == 'ai-model-cost-calculator':
                        suffix = {'en': '', 'pt': '?lang=pt-br', 'es': '?lang=es',
                                  'fr': '?lang=fr', 'de': '?lang=de'}[locale]
                    else:
                        default = 'pt' if slug == 'managed-it-health-check' else 'en'
                        suffix = '' if locale == default else locale + '/'
                    self.assertEqual(link['href'], '/' + slug + '/' + suffix)
                    self.assertEqual(link['hreflang'], m.COPY[locale]['lang'])

    def test_illustrative_workload_appears_after_the_existing_operations_guide_only_on_homepages(self):
        routes = {'en': '', 'pt': 'index-pt-br.html', 'es': 'index-es.html',
                  'fr': 'index-fr.html', 'de': 'index-de.html'}
        examples = {'en': 'Example:', 'pt': 'Exemplo:', 'es': 'Ejemplo:',
                    'fr': 'Exemple :', 'de': 'Beispiel:'}
        files = m.files()
        homes = {'public' + m.home(code) + 'index.html': code for code in routes}
        homes['public/index.html'] = 'en'
        for path, source in files.items():
            if path not in homes:
                self.assertNotIn('data-home-illustrative-workload', source, path)
        for path, locale in homes.items():
            with self.subTest(path=path):
                source = (ROOT / path).read_text()
                self.assertEqual(source, files[path])
                original, marker, tail = source.partition('<p data-home-illustrative-workload>')
                self.assertTrue(marker)
                self.assertEqual(source.count(marker), 1)
                block, closing, following = tail.partition('</p>')
                self.assertTrue(closing)
                self.assertTrue(following.startswith('<p data-home-rollout-evidence>'))
                self.assertIn(examples[locale], block)
                card_prefix = original.rsplit('<article', 1)[1]
                lang = m.COPY[locale]['lang']
                self.assertEqual(Page(card_prefix).find('a'), [{
                    'data-home-guide': 'ai-it-ops-command-center',
                    'href': m.catalog(locale) + 'ai-it-ops-command-center.html',
                    'hreflang': lang,
                }])
                self.assertEqual(Page(block).find('a'), [{
                    'href': '/sla-risk-forecaster/' + routes[locale] + '#workload-calculator',
                    'hreflang': lang,
                }])
                without = original + following
                self.assertEqual(m.connect_illustrative_workload(without, locale), source)
                self.assertEqual(m.connect_illustrative_workload(source, locale), source)
                self.assertEqual(m.protected_parts(without), m.protected_parts(source))
                with self.assertRaisesRegex(AssertionError, 'Homepage workload ownership'):
                    m.connect_illustrative_workload(original + (marker + block + closing) * 2 + following,
                                                    locale)

    def test_rollout_example_follows_existing_operations_and_workload_links(self):
        routes = {'en': '', 'pt': 'index-pt-br.html', 'es': 'index-es.html',
                  'fr': 'index-fr.html', 'de': 'index-de.html'}
        files = m.files()
        homes = {'public' + m.home(code) + 'index.html': code for code in routes}
        homes['public/index.html'] = 'en'
        marker = '<p data-home-rollout-evidence>'
        for path, output in files.items():
            if path not in homes:
                self.assertNotIn(marker, output, path)
        for path, locale in homes.items():
            with self.subTest(path=path):
                source = (ROOT / path).read_text()
                self.assertEqual(files[path], source)
                prefix, found, tail = source.partition(marker)
                self.assertEqual(found, marker)
                self.assertEqual(source.count(marker), 1)
                block, closing, following = tail.partition('</p>')
                self.assertTrue(closing)
                self.assertTrue(following.startswith('</article>'))
                card_start = prefix.rsplit('<article', 1)[1]
                lang = m.COPY[locale]['lang']
                self.assertEqual(Page(card_start).find('a'), [{
                    'data-home-guide': 'ai-it-ops-command-center',
                    'href': m.catalog(locale) + 'ai-it-ops-command-center.html',
                    'hreflang': lang,
                }, {
                    'href': '/sla-risk-forecaster/' + routes[locale] + '#workload-calculator',
                    'hreflang': lang,
                }])
                self.assertEqual(Page(block).find('a'), [{
                    'href': '/deployment-guardian-ai/' + routes[locale] + '#rollout-example',
                    'hreflang': lang,
                }])
                without = prefix + following
                self.assertEqual(m.connect_rollout_evidence_example(without, locale), source)
                self.assertEqual(m.connect_rollout_evidence_example(source, locale), source)
                self.assertEqual(m.protected_parts(without), m.protected_parts(source))
                with self.assertRaisesRegex(AssertionError, 'Homepage rollout ownership'):
                    m.connect_rollout_evidence_example(prefix + (marker + block + closing) * 2 + following,
                                                      locale)

    def test_procurement_scope_example_extends_only_the_smart_hands_card(self):
        routes = {'en': '', 'pt': 'index-pt-br.html', 'es': 'index-es.html',
                  'fr': 'index-fr.html', 'de': 'index-de.html'}
        files = m.files()
        homes = {'public' + m.home(code) + 'index.html': code for code in routes}
        homes['public/index.html'] = 'en'
        marker = '<p data-home-procurement-scope>'
        for path, output in files.items():
            if path not in homes:
                self.assertNotIn(marker, output, path)
        for path, locale in homes.items():
            with self.subTest(path=path):
                source = (ROOT / path).read_text()
                self.assertEqual(files[path], source)
                prefix, found, tail = source.partition(marker)
                self.assertEqual(found, marker)
                self.assertEqual(source.count(marker), 1)
                block, closing, following = tail.partition('</p>')
                self.assertTrue(closing)
                self.assertTrue(following.startswith('</article>'))
                card_start = prefix.rsplit('<article', 1)[1]
                lang = m.COPY[locale]['lang']
                self.assertIn('data-home-guide="field-services-smart-hands-playbook"', card_start)
                before_qualification = card_start.split('<p data-home-supplier-qualification>', 1)[0]
                if locale != 'en':
                    guide_suffix = 'pt-br' if locale == 'pt' else locale
                    self.assertEqual(Page(before_qualification).find('a')[-1]['href'],
                                     f'/zion-app-network/field-quote-readiness-2026-{guide_suffix}.html')
                anchor = {'href': '/ai-procurement-copilot/' + routes[locale] + '#scope-example',
                          'hreflang': lang}
                self.assertEqual(Page(block).find('a'), [anchor])
                without = prefix + following
                self.assertEqual(m.connect_procurement_scope_example(without, locale), source)
                self.assertEqual(m.connect_procurement_scope_example(source, locale), source)
                self.assertEqual(m.protected_parts(without), m.protected_parts(source))
                self.assertEqual(Page(source).find('a'), [
                    *Page(prefix).find('a'), anchor, *Page(following).find('a')
                ])
                with self.assertRaisesRegex(AssertionError, 'Homepage procurement ownership'):
                    m.connect_procurement_scope_example(prefix + (marker + block + closing) * 2 + following,
                                                        locale)

    def test_supplier_qualification_is_the_first_step_of_the_existing_home_quote_example(self):
        routes = {'en': '', 'pt': 'index-pt-br.html', 'es': 'index-es.html',
                  'fr': 'index-fr.html', 'de': 'index-de.html'}
        files = m.files()
        homes = {'public' + m.home(code) + 'index.html': code for code in routes}
        homes['public/index.html'] = 'en'
        marker = '<p data-home-supplier-qualification>'
        for path, source in files.items():
            if path not in homes:
                self.assertNotIn(marker, source, path)
                continue
            with self.subTest(path=path):
                locale = homes[path]
                self.assertEqual(source.count(marker), 1)
                self.assertEqual(source, (ROOT / path).read_text())
                prefix, _, tail = source.partition(marker)
                block, closing, following = tail.partition('</p>')
                self.assertTrue(closing)
                self.assertTrue(following.startswith('<p data-home-procurement-scope>'))
                card_start = prefix.rsplit('<article', 1)[1]
                self.assertIn('data-home-guide="field-services-smart-hands-playbook"', card_start)
                lang = m.COPY[locale]['lang']
                supplier = {'href': '/vendor-onboarding-copilot/' + routes[locale] + '#onboarding-example',
                            'hreflang': lang}
                quote = {'href': '/ai-procurement-copilot/' + routes[locale] + '#scope-example',
                         'hreflang': lang}
                self.assertEqual(Page(block).find('a'), [supplier])
                self.assertEqual(Page(following).find('a')[0], quote)
                without = prefix + following
                self.assertEqual(m.connect_supplier_qualification_example(without, locale), source)
                self.assertEqual(m.connect_supplier_qualification_example(source, locale), source)
                self.assertEqual(m.protected_parts(without), m.protected_parts(source))
                self.assertEqual(Page(source).find('a'), [
                    *Page(prefix).find('a'), supplier, *Page(following).find('a')
                ])
                self.assertEqual(Page(without).find('a').count(quote), 1)
                with self.assertRaisesRegex(AssertionError, 'Homepage supplier ownership'):
                    m.connect_supplier_qualification_example(
                        prefix + (marker + block + closing) * 2 + following, locale)
                with self.assertRaisesRegex(AssertionError, 'Homepage supplier quote anchor'):
                    m.connect_supplier_qualification_example(without.replace(
                        '<p data-home-procurement-scope>', '<p data-unknown>'), locale)

    def test_homepage_seo_and_cloud_budget_follow_model_cost_without_replacing_tools(self):
        routes = {'en': '', 'pt': 'pt/', 'es': 'es/', 'fr': 'fr/', 'de': 'de/'}
        files = m.files()
        paths = {'public' + m.home(code) + 'index.html': code for code in routes}
        paths['public/index.html'] = 'en'
        for path, locale in paths.items():
            source = files[path]
            promo = source.split('<!--it-tools:start-->')[1].split('<!--it-tools:end-->')[0]
            self.assertEqual(source.count('data-home-seo-optimizer'), 1)
            self.assertEqual(source.count('/seo-content-optimizer/'), 1)
            links = Page(promo).find('a')
            self.assertEqual(source.count('data-home-cloud-budget-review'), 1)
            self.assertEqual(source.count('/cloud-budget-guard/'), 1)
            self.assertTrue(links[-3]['href'].startswith('/ai-model-cost-calculator/'))
            self.assertEqual(links[-2], {
                'href': '/seo-content-optimizer/' + routes[locale],
                'hreflang': m.COPY[locale]['lang'],
            })
            self.assertEqual(links[-1], {
                'href': '/cloud-budget-guard/' + routes[locale],
                'hreflang': m.COPY[locale]['lang'],
            })
            self.assertEqual(m.connect_planning_tools(source, locale), source)

    def test_readiness_is_a_local_self_assessment_after_existing_pilot_links(self):
        routes = {'en': '', 'pt': 'index-pt-br.html', 'es': 'index-es.html',
                  'fr': 'index-fr.html', 'de': 'index-de.html'}
        files = m.files()
        for locale, suffix in routes.items():
            paths = ['public' + m.home(locale) + 'index.html']
            if locale == 'en':
                paths.append('public/index.html')
            for path in paths:
                source = files[path]
                start = source.index('data-home-guide="discovery-first-win-guide"')
                end = source.index('</article>', start)
                self.assertEqual(source.count('data-home-readiness'), 1)
                self.assertIn('data-home-readiness', source[start:end])
                self.assertEqual(source.count('/ai-readiness-assessment/'), 1)
                self.assertEqual(
                    Page(source[start:end]).find('a')[-1]['href'],
                    '/ai-readiness-assessment/' + suffix,
                )
                self.assertEqual(Page(source[start:end]).find('a')[-1]['hreflang'], m.COPY[locale]['lang'])
                self.assertEqual(m.connect_readiness_self_assessment(source, locale), source)

    def test_homepage_smart_dispatch_fictional_example_follows_existing_field_ticket_link(self):
        routes = {'en': '', 'pt': 'index-pt-br.html', 'es': 'index-es.html',
                  'fr': 'index-fr.html', 'de': 'index-de.html'}
        files = m.files()
        paths = {'public' + m.home(code) + 'index.html': code for code in routes}
        paths['public/index.html'] = 'en'
        for path, locale in paths.items():
            source = files[path]
            start = source.index('data-home-guide="field-ticket-types"')
            end = source.index('</article>', start)
            self.assertEqual(source.count('data-home-smart-dispatch'), 1)
            self.assertEqual(source.count('/smart-dispatch-optimizer/'), 1)
            self.assertIn('data-home-smart-dispatch', source[start:end])
            self.assertEqual(Page(source[start:end]).find('a')[-1], {
                'href': '/smart-dispatch-optimizer/' + routes[locale] + '#dispatch-example',
                'hreflang': m.COPY[locale]['lang'],
            })
            self.assertEqual(m.connect_smart_dispatch_example(source, locale), source)

    def test_homepage_rma_example_after_existing_asset_return_links(self):
        routes = {'en': '', 'pt': 'index-pt-br.html', 'es': 'index-es.html',
                  'fr': 'index-fr.html', 'de': 'index-de.html'}
        files = m.files()
        paths = {'public' + m.home(code) + 'index.html': code for code in routes}
        paths['public/index.html'] = 'en'
        for path, locale in paths.items():
            source = files[path]
            start = source.index('data-home-guide="asset-return-verification"')
            end = source.index('</article>', start)
            self.assertEqual(source.count('data-home-rma-example'), 1)
            self.assertEqual(source.count('#rma-example'), 1)
            card = source[start:end]
            self.assertIn('#rental-kit', card)
            self.assertIn('data-home-rma-example', card)
            self.assertEqual(Page(card).find('a')[-1], {
                'href': '/zion-ai-rma-tracker/' + routes[locale] + '#rma-example',
                'hreflang': m.COPY[locale]['lang'],
            })
            self.assertEqual(m.connect_rma_example(source, locale), source)

    def test_homepage_site_survey_checklist_is_a_secondary_local_field_evidence_link(self):
        routes = {'en': '', 'pt': 'index-pt-br.html', 'es': 'index-es.html',
                  'fr': 'index-fr.html', 'de': 'index-de.html'}
        files = m.files()
        paths = {'public' + m.home(code) + 'index.html': code for code in routes}
        paths['public/index.html'] = 'en'
        for path, locale in paths.items():
            with self.subTest(path=path):
                source = files[path]
                start = source.index('data-home-guide="field-service-evidence-guide"')
                end = source.index('</article>', start)
                self.assertEqual(source.count('data-home-site-survey-checklist'), 1)
                self.assertEqual(source.count('/zion-ai-site-survey-planner/'), 1)
                card = source[start:end]
                self.assertIn('data-home-site-survey-checklist', card)
                self.assertEqual(Page('<a ' + card).find('a'), [
                    {'data-home-guide': 'field-service-evidence-guide',
                     'href': m.catalog(locale) + 'field-service-evidence-guide.html',
                     'hreflang': m.COPY[locale]['lang']},
                    {'href': '/zion-ai-site-survey-planner/' + routes[locale] + '#visit-checklist',
                     'hreflang': m.COPY[locale]['lang']},
                ])
                self.assertEqual(m.connect_site_survey_checklist(source, locale), source)
                with self.assertRaises(AssertionError):
                    m.connect_site_survey_checklist(
                        source.replace('data-home-guide="field-service-evidence-guide"', ''), locale
                    )

    def test_complete_copy_and_distinct_translations(self):
        self.assertEqual(set(m.COPY),{'en','pt','es','fr','de'})
        for locale,c in m.COPY.items():
            self.assertEqual(set(c),set(m.COPY['en']))
            self.assertEqual(len(c['cards']),6)
            self.assertEqual(len(c['steps']),3)
            self.assertEqual(len(c['groups']),3)
            self.assertEqual(len(c['planningGuides']),6)
            self.assertEqual([card[0] for card in c['planningGuides']], [card[0] for card in m.COPY['en']['planningGuides']])
            self.assertTrue(all(len(card)==3 and all(card) for card in c['cards']))
            self.assertTrue(all(len(card)==3 and all(card) for card in c['planningGuides']))
            if locale!='en':
                for key in ['title','intro','homeTitle','homeIntro','scope','discoveryBody','fieldNote']:
                    self.assertNotEqual(c[key],m.COPY['en'][key])
                for key in ['catalogTitle','catalogIntro','catalogGuidesTitle','catalogGuidesIntro','localizedDiscoveryLanguage']:
                    self.assertNotEqual(c[key],m.COPY['en'][key])

    def test_pages_have_real_content_and_reciprocal_language_metadata(self):
        for locale,c in m.COPY.items():
            for is_home in (False,True):
                s=m.render(locale,is_home);p=Page(s)
                self.assertEqual(p.find('html')[0]['lang'],c['lang'])
                self.assertEqual(len(p.find('h1')),1);self.assertEqual(len(p.find('main')),1)
                self.assertEqual(len(p.find('article', section='resources')), len(c['cards']))
                resource_links = [a['href'] for a in p.find('a', section='resources')]
                self.assertEqual(resource_links, m.resource_routes(locale))
                if is_home and locale == 'pt':
                    self.assertEqual(
                        [a['href'] for a in p.find('a', section='aceite-storage')],
                        [
                            '/cases/#substituicao-bateria-storage',
                            '/cases/#atendimento-presencial-storage',
                            '/pt/apps/field-service-evidence-guide.html', '/pt/ai-form-builder/',
                            '/cases/#falha-de-disco-em-servidor',
                            '/pt/ai-form-builder/#visit-report',  # Disk replacement report
                            '/pt/ai-form-builder/#visit-report',  # Field-to-workshop handoff
                            m.discovery('pt'),
                        ],
                    )
                    plans = 'planos-de-automacao'
                    self.assertEqual(len(p.find('h3', section=plans)), 3)
                    checkout_links = [a['href'] for a in p.find('a', section=plans)
                                      if a['href'].startswith('https://buy.stripe.com/')]
                    self.assertEqual(len(checkout_links), 3)
                    self.assertEqual(len(set(checkout_links)), 3)
                self.assertFalse(any(a.get('http-equiv','').lower()=='refresh' for a in p.find('meta')))
                ids=[a['id'] for _,a in p.tags if 'id' in a];self.assertEqual(len(ids),len(set(ids)))
                for a in p.find('a'):
                    if a['href'].startswith('#'):self.assertIn(a['href'][1:],ids)
                route=m.home if is_home else m.showcase
                alt={a['hreflang']:a['href'] for a in p.find('link') if a.get('rel')=='alternate'}
                self.assertEqual(len(alt),6)
                for l,v in m.COPY.items():self.assertEqual(alt[v['lang']],m.ORIGIN+route(l))
                self.assertIn(m.network(locale),[a['href'] for a in p.find('a')])

    def test_home_form_update_preserves_adjacent_owned_cards(self):
        before = '<article data-owned="before"><h3>Other promotion</h3></article>'
        after = '<article data-batch113-promo="insurance"><h3>Insurance promotion</h3></article>'
        for locale in m.COPY:
            fresh = m.form_guide_card(locale, 'home')
            stale = fresh.replace('<h3>', '<h3>Old: ', 1)
            for separator in ('', '\n'):
                source = '<!--zion-network-home:start--><div>' + before + stale + separator + after + '</div><div class="zhg-actions"></div><!--zion-network-home:end-->'
                expected = source.replace(stale, fresh)
                result = m.add_form_guide_to_home(source, locale)
                self.assertEqual(result, expected)
                self.assertEqual(m.add_form_guide_to_home(result, locale), result)
                self.assertEqual(result.count('data-form-builder="home"'), 1)

    def test_home_form_insertion_is_unique_and_duplicates_fail_closed(self):
        for locale in m.COPY:
            fresh = m.form_guide_card(locale, 'home')
            source = '<!--zion-network-home:start--><div><article data-owned="other">Other</article></div><div class="zhg-actions"></div><!--zion-network-home:end-->'
            result = m.add_form_guide_to_home(source, locale)
            self.assertEqual(result.count('data-form-builder="home"'), 1)
            self.assertIn('<article data-owned="other">Other</article>', result)
            self.assertEqual(m.add_form_guide_to_home(result, locale), result)
            with self.assertRaises(AssertionError):
                m.add_form_guide_to_home(result.replace(fresh, fresh + fresh), locale)

    def test_generated_sources_are_current_and_promotions_unique(self):
        for path,s in m.files().items():self.assertEqual((ROOT/path).read_text(),s,path)
        for path in ['public/index.html','public/en/index.html','public/apps/index.html']:
            s=(ROOT/path).read_text();self.assertEqual(s.count('id="zion-apps-showcase"'),1)
            self.assertEqual(s.count('id="zion-apps-showcase-title"'),1)

    def test_home_discovery_preview_is_native_local_and_regenerated(self):
        self.assertEqual(set(m.HOME_DISCOVERY_PREVIEW), set(m.COPY))
        outputs = m.files()
        for route, locale in [('/', 'en')] + [(m.home(loc), loc) for loc in m.COPY]:
            with self.subTest(route=route):
                path = 'public' + route + 'index.html'
                current = (ROOT / path).read_text()
                block = m.home_discovery_preview(locale)
                self.assertEqual(current.count(block), 1)
                self.assertEqual(outputs[path], current)
                self.assertEqual(Page(current).find('html')[0]['lang'], m.COPY[locale]['lang'])
                self.assertEqual([tag for tag, _ in Page(block).tags],
                                 ['details', 'summary', 'p', 'p'])
                self.assertTrue(any(a.get('href') == m.discovery(locale)
                                    for a in Page(current).find('a')))
                if locale == 'en':
                    indentation = '        ' if route == '/' else ''
                    without = current.replace(indentation + block + '\n', '')
                    rebuilt = m.add_english_home_discovery_preview(without, root=route == '/')
                    self.assertEqual(rebuilt, current)
                    self.assertEqual(m.add_english_home_discovery_preview(rebuilt, root=route == '/'),
                                     current)
                    with self.assertRaises(AssertionError):
                        m.add_english_home_discovery_preview(
                            current.replace(block, block + block), root=route == '/')
                else:
                    self.assertEqual(m.compose_home(locale, current.replace(block, '')), current)
        for locale in m.COPY:
            self.assertNotIn('id="discovery-preview"', m.render(locale))
            self.assertNotIn('id="discovery-preview"', m.render(locale, is_catalog=True))

    def test_all_selected_resources_have_matching_locale(self):
        for l in m.COPY:
            suffix='' if l=='en' else '-pt-br' if l=='pt' else '-'+l
            for path in m.resource_routes(l):
                if '/zion-app-network/' in path:self.assertTrue(path.endswith(suffix+'.html'))
                else:self.assertTrue(path.startswith('/apps/' if l=='en' else '/'+l+'/apps/'))

    def test_catalog_language_navigation_preserves_resource_and_local_discovery(self):
        for locale,c in m.COPY.items():
            text=m.render(locale,is_catalog=True);page=Page(text)
            links=page.find('a')
            self.assertTrue(any(a.get('href')==m.discovery(locale) and a.get('hreflang')==c['lang'] for a in links))
            guide_links=[a for a in links if 'data-catalog-guide' in a]
            self.assertEqual(len(guide_links),6)
            self.assertEqual({a['href'] for a in guide_links},{m.catalog(locale)+slug+'.html' for slug,_,_ in c['planningGuides']})
            self.assertIn(m.operations_guide(locale),[a['href'] for a in links])
            self.assertIn(m.catalog(locale)+'discovery-app-paths.html',[a['href'] for a in links])
            self.assertIn('/apps/content-hub.html',[a['href'] for a in links])
            self.assertTrue(all(m.catalog(l) in [a['href'] for a in links] for l in m.COPY))
            self.assertEqual(len(page.find('article')),13)

    def test_form_builder_family_has_reciprocal_local_links(self):
        self.assertEqual(set(m.FORM_GUIDE), set(m.COPY))
        files = m.files()
        sitemap = files['public/apps/apps-sitemap.xml']
        for locale, labels in m.COPY.items():
            route = m.app_route(locale, 'ai-form-builder')
            lang = labels['lang']
            page = Page(files['public' + route + 'index.html'])
            self.assertEqual(page.find('html')[0]['lang'], lang)
            scenarios = m.FORM_GUIDE[locale]['scenarios']
            self.assertGreaterEqual(len(scenarios), 3)
            self.assertEqual(len(page.find('details', section='examples')), len(scenarios))
            for title, description in scenarios:
                self.assertIn(f'<summary>{m.e(title)}</summary><p>{m.e(description)}</p>',
                              files['public' + route + 'index.html'])
            self.assertIn('visit-report', [h.get('id') for h in page.find('h2')])
            self.assertEqual(len(page.find('h1')), 1)
            self.assertEqual(len(page.find('main')), 1)
            self.assertFalse(page.find('form'))
            self.assertIn(m.ORIGIN + route, sitemap)
            required_alternates = {
                v['lang']: m.ORIGIN + m.app_route(l, 'ai-form-builder') for l, v in m.COPY.items()
            }
            required_alternates['x-default'] = m.ORIGIN + '/ai-form-builder/'
            self.assertEqual(
                {a['hreflang']: a['href'] for a in page.find('link') if a['rel'] == 'alternate'},
                required_alternates,
            )
            self.assertEqual([a['href'] for a in page.find('link') if a['rel'] == 'canonical'],
                             [m.ORIGIN + route])
            hrefs = {a['href'] for a in page.find('a')}
            catalog = m.catalog(locale)
            field_ticket_guide = catalog + 'field-ticket-types.html'
            self.assertIn(field_ticket_guide, hrefs)
            self.assertTrue((ROOT / ('public' + field_ticket_guide)).is_file())
            self.assertIn(catalog, hrefs)
            self.assertIn(catalog + 'discovery-app-paths.html#plan-request-form', hrefs)
            self.assertIn(m.discovery(locale), hrefs)
            self.assertIn(catalog + 'ai-it-ops-command-center.html', hrefs)
            for page_path, location in [
                (m.home(locale) + 'index.html', 'home'),
                (catalog + 'index.html', 'catalog'),
                (catalog + 'discovery-app-paths.html', 'paths'),
            ]:
                source = Page(files['public' + page_path])
                matching = [a for a in source.find('a') if a.get('data-form-builder') == location]
                self.assertEqual([(a['href'], a['hreflang']) for a in matching], [(route, lang)])
                if location == 'paths':
                    self.assertIn('plan-request-form', [a.get('id') for a in source.find('h2')])
        self.assertEqual(files['public/index.html'].count('data-form-builder="home"'), 1)

    def test_homepage_composition_preserves_owned_extensions_and_is_idempotent(self):
        for locale in ('pt','es','fr','de'):
            source=(ROOT/('public'+m.home(locale)+'index.html')).read_text()
            composed=m.compose_home(locale,source)
            self.assertEqual(composed,source)
            self.assertEqual(m.compose_home(locale,composed),composed)
            self.assertEqual(m.protected_parts(composed),m.protected_parts(source))
            self.assertEqual(composed.count('<!--zion-network-home:start-->'),1)
            self.assertEqual(composed.count('id="app-paths-home"'),1)
            for marker in ('<!--zion-network-home:start-->','id="zion-home-guides-styles"','data-home-language-selector'):
                with self.assertRaises(AssertionError):m.compose_home(locale,source.replace(marker,''))
            with self.assertRaises(AssertionError):
                m.compose_home(locale,source.replace('</body>','<script>window.keep=true;</script></body>'))

    def test_english_catalog_retains_legacy_links_and_is_idempotent(self):
        source=(ROOT/'public/apps/index.html').read_text()
        self.assertEqual(m.english_catalog(source),source)
        links=[a['href'] for a in Page(source).find('a')]
        for path in ('/prompt-library/','/ai-governance-checklist/','/roi-calc/','/ai-tender-scout/','/partners/'):
            self.assertIn(path,links)
        self.assertIn('/en/discovery/#dq',links)
        self.assertIn('/discovery/#dq',links)

if __name__=='__main__':unittest.main()
