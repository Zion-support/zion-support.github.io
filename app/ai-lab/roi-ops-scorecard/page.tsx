import type { Metadata } from 'next'
import Link from 'next/link'

export const metadata: Metadata = {
  title: 'Pilot ROI scorecard | Zion AI Lab',
  description: 'Compare service request handling time, ongoing costs and the payback period of an AI pilot.',
  alternates: { canonical: 'https://ziontechgroup.com/ai-lab/roi-ops-scorecard/' },
}

export default function Page() {
  return (
    <article className="mx-auto max-w-4xl px-6 py-16 leading-relaxed">
      <h1 className="mb-6 text-4xl font-bold">Pilot ROI scorecard</h1>
      <p>Estimate staff hours recovered, monthly value after operating costs and the time to recover setup costs. Use comparable requests before and after the pilot, including human review time.</p>
      <p className="my-6"><Link className="underline" href="/ai-lab/roi-ops-scorecard/index.html">Open the interactive scorecard</Link></p>
      <nav className="flex flex-wrap gap-4" aria-label="Related resources">
        <Link href="/ai-form-builder/">Plan an intake form</Link>
        <Link href="/en/discovery/#dq">Free online Discovery</Link>
      </nav>
    </article>
  )
}
