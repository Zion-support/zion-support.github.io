import type { Metadata } from 'next'
import Link from 'next/link'
import guides from '../../content/service-pilot-guides.json'

type Route = keyof typeof guides

export function pilotMetadata(route: Route): Metadata {
  const guide = guides[route]
  const canonical = `https://ziontechgroup.com/${route}/`
  return {
    title: `${guide.name} | Zion Tech Group`,
    description: guide.summary,
    alternates: { canonical },
    openGraph: { title: guide.name, description: guide.summary, url: canonical },
  }
}

export function PilotGuide({ route }: { route: Route }) {
  const guide = guides[route]
  const related = guides[guide.related as Route]
  return (
    <article className="mx-auto max-w-4xl space-y-6 px-6 py-16 leading-relaxed">
      <h1 className="text-4xl font-bold">{guide.name}</h1>
      <p>{guide.summary}</p>
      <section className="space-y-4">
        <h2 className="text-2xl font-semibold">{guide.title}</h2>
        <p>{guide.example}</p><p>{guide.review}</p><p>{guide.outcome}</p>
      </section>
      <nav aria-label="Continue exploring" className="flex flex-wrap gap-5 underline">
        <Link href={`/${guide.related}/`}>{related.name}</Link>
        <Link href="/apps/pilot-guides/">Browse pilot guides and tools</Link>
        <Link href="/en/discovery/#dq">Start free online Discovery</Link>
      </nav>
    </article>
  )
}
