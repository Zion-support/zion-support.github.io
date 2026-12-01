import type { Metadata } from 'next'
import Link from 'next/link'

const planner = '/apps/experiment-brief.html'

export const metadata: Metadata = {
  title: 'AI pilot experiment brief | Zion Tech Group',
  description: 'Define a baseline, set a target and compare a pilot result.',
  alternates: { canonical: 'https://ziontechgroup.com/apps/experiment-brief.html' },
}

export default function Page() {
  return (
    <main className="max-w-3xl mx-auto px-6 py-16">
      <h1 className="text-4xl font-bold mb-4">AI pilot experiment brief</h1>
      <p className="mb-4">Define a baseline, set a target and compare a pilot result. Download the brief for review.</p>
      <Link href={planner} className="underline">Open the experiment planner</Link>
    </main>
  )
}
