import type { Metadata } from 'next'
import Link from 'next/link'

export const metadata: Metadata = {
  title: 'Account retention playbook | Zion AI Lab',
  description: 'Choose a next step based on the customer’s last reply, outstanding service work and time since the last contact.',
  alternates: { canonical: 'https://ziontechgroup.com/ai-lab/autonomous-retention-playbook/' },
}

export default function Page() {
  return (
    <article className="max-w-4xl mx-auto px-6 py-16 leading-relaxed">
      <h1 className="text-4xl font-bold mb-6">Account retention playbook</h1>
      <p className="mb-6">
        Start with the latest customer reply and the service record. An open ticket needs
        a service owner. A completed visit needs evidence of acceptance. A closed account
        may be ready for a follow-up after you check the contact history.
      </p>
      <a className="underline" href="/ai-lab/autonomous-retention-playbook/index.html">
        Review an account
      </a>
      <h2 className="text-2xl font-semibold mt-10 mb-4">What to bring</h2>
      <ul className="list-disc pl-6 mb-6">
        <li>The most recent reply, delivery failure or request to stop contact.</li>
        <li>The open request or the customer’s acceptance of completed work.</li>
        <li>The timing of the last outbound message across account owners.</li>
      </ul>
      <nav aria-label="Related resources" className="flex flex-wrap gap-4">
        <Link className="underline" href="/apps/field-service-evidence-guide.html">Field-service acceptance guide</Link>
        <Link className="underline" href="/en/discovery/#dq">Free online Discovery</Link>
        <Link className="underline" href="/apps/">Apps network</Link>
      </nav>
    </article>
  )
}
