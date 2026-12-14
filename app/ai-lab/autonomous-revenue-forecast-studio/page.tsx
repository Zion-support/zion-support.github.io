import type { Metadata } from 'next'
import Link from 'next/link'

export const metadata: Metadata = {
  title: 'Revenue forecast worksheet | Zion Tech Group',
  description: 'Compare confirmed orders with a weighted estimate for open quotes in one reporting period.',
  alternates: { canonical: 'https://ziontechgroup.com/ai-lab/autonomous-revenue-forecast-studio/' },
}

export default function RevenueForecastPage() {
  return (
    <main className="max-w-4xl mx-auto px-6 py-16 leading-relaxed">
      <h1 className="text-4xl font-bold mb-6">Revenue forecast worksheet</h1>
      <p className="mb-6">
        Start with confirmed orders, then weight quotes and negotiations using your own win probabilities.
        Change the fictional figures to compare two assumptions for the same sales period.
      </p>
      <a className="underline" href="/ai-lab/autonomous-revenue-forecast-studio/index.html">
        Open the interactive forecast worksheet
      </a>
      <p className="mt-6">
        <Link className="underline" href="/en/discovery/#dq">Start free online Discovery</Link>
        {' · '}
        <Link className="underline" href="/apps/">Browse the apps catalog</Link>
      </p>
    </main>
  )
}
