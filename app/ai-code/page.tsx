import type { Metadata } from 'next'
import Link from 'next/link'

const canonical = 'https://ziontechgroup.com/ai-code/'
const description = 'Use a fictional quote form to practice turning a customer-reported defect into a small change and a test your team can repeat.'

export const metadata: Metadata = {
  title: 'AI Code Assistant | Zion Tech Group',
  description,
  alternates: { canonical },
  openGraph: { title: 'AI Code Assistant', description, url: canonical },
}

export default function Page() {
  return (
    <article className="max-w-4xl mx-auto px-6 py-16 leading-relaxed text-slate-300">
      <h1 className="text-4xl font-bold text-white">Review a quote form with an AI code assistant</h1>
      <p className="my-6">Use a fictional quote form to practice turning a customer-reported defect into a small change and a test your team can repeat.</p>
      <section className="my-8">
        <h2 className="text-2xl font-semibold text-white">Write down the behavior to preserve</h2>
        <p>A service form accepts a quantity and calculates a quote. A buyer leaves the quantity blank. The form converts the blank to zero and shows a total anyway. The team agrees that a blank quantity should keep the quote in draft and prompt the buyer to enter the missing value.</p>
      </section>
      <section className="my-8">
        <h2 className="text-2xl font-semibold text-white">Review the smallest change</h2>
        <p>Ask the reviewer to trace the empty value from the input to the quote total. Check how a blank differs from an explicit zero under your own pricing rules. Keep a filled-in request as a comparison so the team can see whether the change affects ordinary orders.</p>
      </section>
      <section className="my-8">
        <h2 className="text-2xl font-semibold text-white">Check what the customer sees</h2>
        <p>Try a blank quantity, enter a valid quantity, then clear it again. Check the message, the displayed total and whether the request can be submitted at each step. Record the observed result alongside the expected one before approving the change.</p>
      </section>
      <h2 className="text-2xl font-semibold text-white">Try this with your team</h2>
      <p>Choose a change for review, or use free online Discovery to describe a workflow and see suggested resources.</p>
      <nav aria-label="Next steps" className="mt-4 flex flex-wrap gap-4">
        <Link href="/zion-ai-code-reviewer/" className="underline">Explore Zion AI Code Reviewer</Link>
        <Link href="/ai-lab/build-failure-explainer/" className="underline">Read a build failure</Link>
        <Link href="/en/discovery/#dq" className="underline">Start free online Discovery</Link>
        <Link href="/apps/" className="underline">Browse all apps and guides</Link>
      </nav>
    </article>
  )
}
