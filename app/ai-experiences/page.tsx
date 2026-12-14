import type { Metadata } from 'next'
import Link from 'next/link'

const description = 'Explore practical AI workflows for service intake, field handoffs and human review.'
const canonical = 'https://ziontechgroup.com/ai-experiences/'

export const metadata: Metadata = {
  title: 'AI Experiences for Service Teams | Zion Tech Group',
  description,
  alternates: { canonical },
  openGraph: { title: 'AI Experiences for Service Teams', description, url: canonical },
}

export default function Page() {
  return (
    <article className="max-w-4xl mx-auto px-6 py-16 leading-relaxed text-slate-300">
      <h1 className="text-4xl font-bold text-white">AI experiences for service teams</h1>
      <p className="my-6">Follow a fictional installation request from the first email to the final handover.</p>
      <ol className="list-decimal pl-6 space-y-4">
        <li>A buyer needs help racking six devices. Record the requested date and ask for the duration and access requirements. <Link href="/ai-form-builder/" className="underline">Design the intake brief.</Link></li>
        <li>Once the buyer confirms a half-day visit, distinguish the lead technician’s tasks from the helper’s work. Identify who provides tools and who can authorize the order. <Link href="/apps/field-ticket-types.html" className="underline">Compare field ticket types.</Link></li>
        <li>If a device label differs from the order at handover, record both references and assign someone to reconcile them. <Link href="/apps/discovery-app-paths.html" className="underline">Explore more worked examples.</Link></li>
      </ol>
      <h2 className="mt-10 mb-4 text-2xl font-semibold text-white">Try one of your own workflows</h2>
      <p>Describe your goal and constraints in the free online questionnaire to review your results. Use fictitious data for an example.</p>
      <nav aria-label="Next steps" className="mt-5 flex flex-wrap gap-6 underline">
        <Link href="/en/discovery/#dq">Start free online Discovery</Link>
        <Link href="/en/plans/">Compare plans and prices</Link>
        <Link href="/apps/">Browse the apps catalog</Link>
      </nav>
    </article>
  )
}
