import { describe, expect, it } from '@jest/globals';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server.node';
import DiscoveryPage, { metadata as discoveryMetadata } from '../app/discovery/page';
import { generateOrgJsonLd } from '../app/lib/metadata';
import { siteConfig } from '../app/lib/siteConfig';

function renderDiscoveryPage() {
  const markup = renderToStaticMarkup(createElement(DiscoveryPage));
  return new DOMParser().parseFromString(markup, 'text/html');
}

describe('organization structured data', () => {
  it('identifies the configured organization and canonical site', () => {
    const organization = generateOrgJsonLd();

    expect(organization).toMatchObject({
      '@context': 'https://schema.org',
      '@type': 'Organization',
      name: siteConfig.name,
      url: siteConfig.url,
    });
    expect(new URL(organization.url).protocol).toBe('https:');
  });

  it('provides distinct, absolute HTTPS identity links', () => {
    const { sameAs } = generateOrgJsonLd();

    expect(sameAs.length).toBeGreaterThan(0);
    expect(new Set(sameAs).size).toBe(sameAs.length);
    for (const href of sameAs) {
      expect(new URL(href).protocol).toBe('https:');
    }
  });
});

describe('free Discovery landing page', () => {
  it('identifies the free offer in page metadata and the rendered heading', () => {
    const root = renderDiscoveryPage();

    expect(discoveryMetadata.title).toMatch(/free AI discovery/i);
    expect(root.querySelectorAll('h1')).toHaveLength(1);
    expect(root.querySelector('h1')?.textContent).toMatch(/free AI discovery/i);
  });

  it('sends every start CTA to the questionnaire and links to the apps directory', () => {
    const root = renderDiscoveryPage();
    const startLinks = Array.from(root.querySelectorAll('a')).filter((link) =>
      /start free online discovery/i.test(link.textContent ?? ''),
    );

    expect(startLinks.length).toBeGreaterThan(0);
    for (const link of startLinks) {
      expect(link.getAttribute('href')).toBe('/en/discovery/#dq');
    }
    expect(root.querySelector('a[href="/ai-apps-directory"]')).not.toBeNull();
  });
});
