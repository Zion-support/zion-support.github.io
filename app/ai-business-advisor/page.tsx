import type { Metadata } from 'next'
import Link from 'next/link'

const title = 'AI Business Advisor | Zion Tech Group'
const description = 'Plan a pilot for handling incomplete quote requests. Work through a fictional example, estimate the time at stake and choose a measure of success.'
const canonical = 'https://ziontechgroup.com/ai-business-advisor/'

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical },
  openGraph: { title, description, url: canonical, siteName: 'Zion Tech Group', type: 'website' },
  twitter: { card: 'summary_large_image', title, description },
}

export default function Page() {
  return (
    <article className="max-w-4xl mx-auto px-6 py-16 leading-relaxed">
      <section className="hero" aria-labelledby="title">
        <h1 id="title">AI Business Advisor</h1>
        <p className="intro">How much time does your team spend chasing missing details before it can quote? Use this example to decide whether an intake pilot is worth testing.</p>
        <Link className="button" href="/en/discovery/#dq">Start free online Discovery</Link>
      </section>
      <section className="resources" aria-labelledby="example">
        <h2 id="example">Work through a sample request</h2>
        <p>A buyer asks for a packaging line that can handle 20 cases per minute. Sales has the target speed. Engineering still needs the case dimensions and the number of format changes per shift.</p>
        <details open><summary>What should the pilot produce?</summary>
          <p>Start with three fields: throughput, case dimensions and format changes. The intake form can carry across the stated speed, flag the two missing fields and draft one reply for a salesperson to review. Engineering decides when the brief is ready.</p>
          <p><Link href="/ai-form-builder/">Plan the intake form</Link></p>
        </details>
        <details><summary>How much time is available to save?</summary>
          <p>Suppose 12 requests per week each take 15 minutes of clarification. That is three hours per week. Measure actual clarification and review time on a small sample before assigning a value to the pilot.</p>
          <p><Link href="/en/roi-calc/">Compare your own cost assumptions</Link></p>
        </details>
        <details><summary>How will you decide whether to keep it?</summary>
          <p>Compare the share of briefs engineering accepts on first review, the median minutes sales spends per request and the number of incorrect fields. Review rejected briefs before expanding to another product line.</p>
        </details>
      </section>
      <section className="discovery" aria-labelledby="next">
        <div><h2 id="next">Bring one workflow to Discovery</h2><p>Describe one process using a fictional or anonymized example. The free online questionnaire shows recommendations and requests an email summary for you and Zion Commercial.</p></div>
        <div className="actions"><Link className="button" href="/en/discovery/#dq">Open the questionnaire</Link><Link href="/plans/">View consulting prices and payment options</Link></div>
      </section>
    </article>
  )
}
