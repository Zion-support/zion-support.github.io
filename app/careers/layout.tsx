import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Careers | Zion Tech Group',
  description: 'Join Zion Tech Group and build the future of enterprise technology.',
};

export default function pageLayout({ children }: { children: React.ReactNode }) {
  return children;
}
