import type { Metadata } from 'next';
import { redirect } from 'next/navigation';

export const metadata: Metadata = {
  title: 'AI Services Pricing',
  description: 'AI service pricing and calculators from Zion Tech Group.',
};

export default function Page() {
  redirect('/pricing-calculator/');
}
