'use client';

import React from 'react';

const BASE_URL = 'https://ziontechgroup.com';

type ArticleProps = {
  description: string;
  authorType?: 'Person' | 'Organization';
};

type SlugArticleProps = ArticleProps & {
  headline: string;
  datePublished: string;
  slug: string;
  author?: string;
};

type CanonicalArticleProps = ArticleProps & {
  title: string;
  canonical: string;
  datePublished?: string;
  publishedAt?: string;
  publishDate?: string;
  updatedAt?: string;
  authorName?: string;
  publisherName?: string;
};

type LinkedArticleProps = ArticleProps & {
  title: string;
  url: string;
  datePublished: string;
  authorName?: string;
  publisherName?: string;
};

type ArticleStructuredDataProps =
  | SlugArticleProps
  | CanonicalArticleProps
  | LinkedArticleProps;

export default function ArticleStructuredData(props: ArticleStructuredDataProps) {
  const organization = 'Zion Tech Group';
  const { description } = props;
  const headline = 'headline' in props ? props.headline : props.title;
  const datePublished = 'canonical' in props
    ? props.datePublished ?? props.publishedAt ?? props.publishDate
    : props.datePublished;
  const dateModified = 'canonical' in props
    ? props.updatedAt ?? datePublished
    : datePublished;
  const author = 'slug' in props ? props.author ?? organization : props.authorName ?? organization;
  const publisher = 'slug' in props ? author : props.publisherName ?? organization;
  const authorType = props.authorType ?? 'Organization';
  let articleUrl: string;
  if ('slug' in props) {
    articleUrl = `${BASE_URL}/blog/${props.slug}`;
  } else {
    const canonical = 'canonical' in props ? props.canonical : props.url;
    articleUrl = new URL(canonical, BASE_URL).href;
  }

  const structuredData = {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline,
    description,
    datePublished,
    dateModified,
    author: {
      '@type': authorType,
      name: author,
      ...(authorType === 'Organization' ? { url: BASE_URL } : {}),
    },
    publisher: {
      '@type': 'Organization',
      name: publisher,
      logo: {
        '@type': 'ImageObject',
        url: `${BASE_URL}/icon.svg`,
      },
    },
    mainEntityOfPage: {
      '@type': 'WebPage',
      '@id': articleUrl,
    },
  };

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData).replace(/</g, '\\u003c') }}
    />
  );
}
