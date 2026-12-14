import type { Metadata } from 'next'
import Link from 'next/link'

export const metadata: Metadata = {
  title: 'Rollout blueprint | Zion Tech Group',
  description: 'Build a rollout brief with a scope, decision owner, acceptance measure, pause trigger and recovery step.',
  alternates: { canonical: 'https://ziontechgroup.com/apps/pilot-delivery-plan.html' },
}

export default function Page() {
  return (
    <main className="max-w-3xl mx-auto px-6 py-16">
      <h1 className="text-4xl font-bold mb-4">Rollout blueprint</h1>
      <p className="mb-4">Build a rollout brief with a scope, decision owner, acceptance measure, pause trigger and recovery step.</p>
      <Link href="/apps/pilot-delivery-plan.html#rollout" className="underline">Open the rollout blueprint</Link>
    </main>
  )
}
