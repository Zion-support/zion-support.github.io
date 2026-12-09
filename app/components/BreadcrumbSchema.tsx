'use client';
import { escapeJsonLd } from '@/utils/serialize-json-ld';


export default function BreadcrumbSchema({ path, title }: { path: string; title: string }) {
  const url = `https://ziontechgroup.com${path}`;
  const schema = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      {
        '@type': 'ListItem',
        position: 1,
        name: 'Home',
        item: 'https://ziontechgroup.com',
      },
      {
        '@type': 'ListItem',
        position: 2,
        name: 'Services',
        item: 'https://ziontechgroup.com/services/',
      },
      {
        '@type': 'ListItem',
        position: 3,
        name: title,
        item: url,
      },
    ],
  };

  return (
    <script
      type="application/ld+json">{escapeJsonLd(JSON.stringify(schema))}</script>
  );
}
