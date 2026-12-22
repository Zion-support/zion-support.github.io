import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { appsNetworkBySlug, appsNetworkCatalog, relatedApps } from '../app/data/appsNetwork';

const site = 'https://ziontechgroup.com';
const matcherSlug = 'zion-ai-spare-parts-matcher';
const matcher = appsNetworkBySlug[matcherSlug];
const homeEditions = [
  { home: '/', prefix: '', language: 'en', cardTitle: /spare parts matcher/i },
  { home: '/en/', prefix: '', language: 'en', cardTitle: /spare parts matcher/i },
  { home: '/pt/', prefix: '/pt', language: 'pt-BR', cardTitle: /peças/iu },
  { home: '/es/', prefix: '/es', language: 'es', cardTitle: /repuestos/iu },
  { home: '/fr/', prefix: '/fr', language: 'fr', cardTitle: /pièces/iu },
  { home: '/de/', prefix: '/de', language: 'de', cardTitle: /ersatzteil/iu },
];

function readPublishedMarkup(route: string): Document {
  const asset = join(__dirname, '..', 'public', route.slice(1), 'index.html');
  return new DOMParser().parseFromString(readFileSync(asset, 'utf8'), 'text/html');
}

test.each(homeEditions)('$home connects field support to the same-language spare-parts app', ({
  home, prefix, language, cardTitle,
}) => {
  const catalogRoute = `${prefix}/apps-network/`;
  const promotion = readPublishedMarkup(home);
  expect(promotion.documentElement.lang).toBe(language);
  const links = promotion.querySelectorAll(`a[href="${catalogRoute}#field"]`);
  expect(Array.from(links).some((link) => Boolean(link.textContent?.trim()))).toBe(true);

  const catalog = readPublishedMarkup(catalogRoute);
  expect(catalog.documentElement.lang).toBe(language);
  const field = catalog.querySelectorAll('section#field');
  expect(field).toHaveLength(1);
  expect(matcher.group).toBe('field');
  const target = `${prefix}${matcher.href}`;
  const cardLinks = field[0].querySelectorAll(`h3 > a[href="${target}"]`);
  expect(cardLinks).toHaveLength(1);
  expect(cardLinks[0].textContent?.trim()).toMatch(cardTitle);

  const destination = readPublishedMarkup(target);
  expect(destination.documentElement.lang).toBe(language);
  expect(destination.querySelector('link[rel="canonical"]')?.getAttribute('href')).toBe(site + target);
  expect(destination.querySelector('h1')?.textContent?.trim()).toBeTruthy();
  expect(destination.querySelector('meta[http-equiv="refresh" i]')).toBeNull();
});

test('keeps the intended dispatch and warranty links first on the spare-parts app', () => {
  expect(relatedApps(matcherSlug, 2).map(({ slug }) => slug)).toEqual([
    'zion-ai-field-dispatch-optimizer',
    'warranty-lens',
  ]);
});

test('fills a longer related-app list without repeating the selected app or its links', () => {
  const preferred = relatedApps(matcherSlug);
  const withFallback = relatedApps(matcherSlug, 5);
  expect(preferred).toHaveLength(4);
  expect(withFallback).toHaveLength(5);
  expect(withFallback.slice(0, 4)).toEqual(preferred);
  expect(new Set(withFallback.map(({ slug }) => slug)).size).toBe(5);
  expect(withFallback.some(({ slug }) => slug === matcherSlug)).toBe(false);
  expect(withFallback.every((app) => appsNetworkBySlug[app.slug] === app)).toBe(true);
});

test('uses the beginning of the catalog when a saved app is no longer in the index', () => {
  expect(relatedApps('missing-ci-fixture-app', 3)).toEqual(appsNetworkCatalog.slice(0, 3));
});
