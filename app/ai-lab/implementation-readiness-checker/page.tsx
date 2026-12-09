import type { Metadata } from 'next'
import Link from 'next/link'

export const metadata: Metadata = {
  title: 'Implementation readiness checker | Zion Tech Group',
  description: 'Check the owner, baseline, sample, reviewer and recovery step for one pilot.',
  alternates: { canonical: 'https://ziontechgroup.com/apps/pilot-delivery-plan.html' },
}

export default function Page() {
  return (
    <main className="max-w-3xl mx-auto px-6 py-16">
      <h1 className="text-4xl font-bold mb-4">Implementation readiness checker</h1>
      <p className="mb-4">Check the owner, baseline, sample, reviewer and recovery step for one pilot.</p>
      <Link href="/apps/pilot-delivery-plan.html#readiness" className="underline">Open the implementation readiness checker</Link>
    </main>
  )
}
