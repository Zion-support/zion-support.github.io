import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Industry Solutions | Zion Tech Group',
  description: 'Industry-specific AI, IT, and Micro-SaaS solutions for enterprise.',
};

export default function pageLayout({ children }: { children: React.ReactNode }) {
  return children;
}
