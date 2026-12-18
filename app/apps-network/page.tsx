import Link from 'next/link';
import type { Metadata } from 'next';
import {
  APPS_NETWORK_HUB,
  appsNetworkCatalog,
  appsNetworkBySlug,
  homepageFeaturedApps,
  type AppsNetworkApp,
} from '../data/appsNetwork';

export const metadata: Metadata = {
  title: 'Zion Apps Network — Hub & Interlinks',
  description:
    'Explore the Zion Apps Network: path calculators, product apps, and cross-links across the GitHub apps constellation on ziontechgroup.com.',
  alternates: { canonical: 'https://ziontechgroup.com/apps-network/' },
};

const GROUPS: { key: AppsNetworkApp['group']; label: string; href: string }[] = [
  { key: 'money', label: 'Money & FinOps', href: '/apps-network/#money' },
  { key: 'ops', label: 'Ops & incidents', href: '/apps-network/#ops' },
  { key: 'govern', label: 'Governance & bids', href: '/apps-network/#govern' },
  { key: 'ai', label: 'AI product apps', href: '/apps-network/#ai' },
  { key: 'field', label: 'Field & support', href: '/apps-network/#field' },
  { key: 'work', label: 'Worksheets & briefs', href: '/apps-network/#work' },
];

const localizedHubs = [
  { language: 'pt-BR', label: 'Português', href: '/pt/apps-network/' },
  { language: 'es', label: 'Español', href: '/es/apps-network/' },
  { language: 'fr', label: 'Français', href: '/fr/apps-network/' },
  { language: 'de', label: 'Deutsch', href: '/de/apps-network/' },
];

type AppCardData = Omit<AppsNetworkApp, 'related'> & { readonly related?: readonly string[] };

const APP_CARD = ({ app }: { app: AppCardData }) => {
  const related = (app.related ?? appsNetworkBySlug[app.slug]?.related ?? [])
    .map((slug) => appsNetworkCatalog.find((a) => a.slug === slug))
    .filter(Boolean)
    .slice(0, 3) as AppsNetworkApp[];

  return (
    <article className="rounded-xl border border-slate-800 bg-slate-900/50 p-5 hover:border-purple-500/40 transition-colors">
      <p className="text-[10px] uppercase tracking-widest text-purple-300/80 font-semibold mb-2">{app.group}</p>
      <h3 className="text-lg font-semibold text-white mb-2">
        <Link href={app.href} className="hover:text-purple-300 transition-colors">
          {app.name}
        </Link>
      </h3>
      <p className="text-sm text-slate-400 leading-relaxed mb-3">{app.description}</p>
      <div className="flex flex-wrap gap-2 text-xs">
        <Link href={app.href} className="text-purple-300 hover:text-pink-300 font-medium">
          Open →
        </Link>
        {related.map((r) => (
          <Link key={r.slug} href={r.href} className="text-slate-500 hover:text-slate-300">
            {r.name}
          </Link>
        ))}
      </div>
    </article>
  );
};

export default function appsNetworkPage() {
  return (
    <main className="min-h-screen bg-slate-950 text-slate-100">
      <section className="relative overflow-hidden border-b border-purple-500/20 bg-gradient-to-b from-slate-950 via-purple-950/25 to-slate-950">
        <div className="mx-auto max-w-5xl px-4 pb-16 pt-24 sm:px-6 lg:px-8">
          <p className="mb-3 text-xs font-semibold uppercase tracking-widest text-purple-400">
            Zion Apps Network
          </p>
          <h1 className="text-4xl font-bold tracking-tight text-white sm:text-5xl">
            One hub. Every app linked both ways.
          </h1>
          <p className="mt-5 max-w-2xl text-lg leading-relaxed text-slate-300">
            Path calculators on this domain, product apps from the GitHub constellation, and
            commercial routes — cross-linked so discovery works from homepage, hub, or any tool.
          </p>
          <nav aria-label="Apps Network languages" className="mt-6 flex flex-wrap gap-4 text-sm">
            {localizedHubs.map(({ language, label, href }) => (
              <Link key={language} href={href} hrefLang={language} lang={language} className="text-purple-200 underline">
                {label}
              </Link>
            ))}
          </nav>
          <div className="mt-8 flex flex-wrap gap-3">
            {APPS_NETWORK_HUB.hubs.map((h) => (
              <Link
                key={h.href}
                href={h.href}
                className="rounded-full border border-purple-500/40 bg-purple-500/10 px-4 py-2 text-sm font-medium text-purple-200 hover:bg-purple-500/20 transition-colors"
              >
                {h.name}
              </Link>
            ))}
            <Link
              href="/en/discovery/#dq"
              className="rounded-full bg-gradient-to-r from-purple-600 to-pink-500 px-4 py-2 text-sm font-semibold text-white"
            >
              Start free Discovery
            </Link>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-5xl px-4 py-14 sm:px-6 lg:px-8">
        <h2 className="text-2xl font-bold text-white mb-3">Browse by job-to-be-done</h2>
        <p className="text-slate-400 text-sm mb-8">Every app interlinks its siblings — no dead ends.</p>
        <div className="space-y-10">
          {GROUPS.map((g) => {
            const apps = appsNetworkCatalog.filter((a) => a.group === g.key);
            if (apps.length === 0) {
              return null;
            }
            return (
              <div key={g.key} id={g.key} className="scroll-mt-24">
                <h3 className="text-lg font-semibold text-white mb-3 flex items-center gap-2">
                  {g.label}
                  <span className="text-xs text-slate-500 font-normal">{apps.length} apps</span>
                </h3>
                <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {apps.map((app) => (
                    <Link
                      key={app.slug}
                      href={app.href}
                      className="rounded-xl border border-slate-800 bg-slate-900/40 p-4 hover:border-purple-500/30 hover:bg-slate-800/60 transition-colors"
                    >
                      <h4 className="text-sm font-semibold text-white hover:text-purple-300 transition-colors">{app.name}</h4>
                      <p className="text-xs text-slate-500 mt-1 leading-relaxed line-clamp-2">{app.description}</p>
                    </Link>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <section className="border-t border-slate-800 bg-slate-950/80">
        <div className="mx-auto max-w-5xl px-4 py-14 sm:px-6 lg:px-8">
          <h2 className="text-2xl font-bold text-white mb-3">Featured apps</h2>
          <p className="text-slate-400 text-sm mb-8">
            Homepage highlights with related links so you never dead-end inside the network.
          </p>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {homepageFeaturedApps.map((app) => (
              <APP_CARD key={app.slug} app={app} />
            ))}
          </div>
        </div>
      </section>

{/* ── Free AI/IT Discovery — always online, always free ── */}
      <section className="border-t border-slate-800">
        <div className="mx-auto max-w-5xl px-4 py-14 sm:px-6 lg:px-8">
          <div className="rounded-2xl border border-emerald-500/20 bg-gradient-to-br from-emerald-950/40 to-slate-900 p-6 sm:p-8">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div>
                <h2 className="text-2xl font-bold text-white mb-2">Free AI/IT Discovery — always online, always free</h2>
                <p className="text-slate-400 text-sm leading-relaxed">
                  No commitment, no sales call required. Start with a free online discovery that maps your
                  AI opportunity, runs 7 quick checks, and shares a clear recommendation in minutes.
                </p>
              </div>
              <Link href="/en/discovery/#dq" className="inline-flex items-center gap-2 rounded-full bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-500 transition">
                Start free discovery →
              </Link>
            </div>
            <div className="mt-5 grid sm:grid-cols-3 gap-4 text-sm">
              {[
                { label: 'What you get', value: 'use-case map + 7 risk checks' },
                { label: 'How long', value: 'minutes, online' },
                { label: 'Cost', value: 'free, no credit card' },
              ].map(f => (
                <div key={f.label} className="rounded-xl border border-slate-800 bg-slate-900/50 p-4">
                  <dt className="text-[10px] uppercase tracking-widest text-slate-500">{f.label}</dt>
                  <dd className="text-white font-semibold mt-1">{f.value}</dd>
                </div>
              ))}
            </div>
            <div className="mt-5 flex flex-wrap gap-3">
              <Link href="/en/discovery/#dq" className="rounded-full border border-emerald-500/40 bg-emerald-500/10 px-4 py-2 text-sm font-medium text-emerald-300 hover:bg-emerald-500/20 transition">
                Take the free discovery now
              </Link>
              <Link href="/apps/discovery-app-paths.html" className="text-slate-400 hover:text-white">
                Find apps for your Discovery results
              </Link>
            </div>
          </div>
        </div>
      </section>

      <section className="border-t border-slate-800">
        <div className="mx-auto max-w-5xl px-4 py-14 sm:px-6 lg:px-8">
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {appsNetworkCatalog.map((app) => (
              <APP_CARD key={app.slug} app={app} />
            ))}
          </div>
          <div className="mt-10 rounded-xl border border-purple-500/30 bg-gradient-to-br from-purple-950/40 to-slate-900 p-6">
            <h3 className="text-xl font-semibold text-white">Need these capabilities in production?</h3>
            <p className="text-slate-400 text-sm mt-2 max-w-2xl">
              Start with a free online Discovery to map one workflow and identify your next steps.
              Review Consulting, Starter, or Growth if you want help implementing the recommendations.
            </p>
            <div className="mt-4 flex flex-wrap gap-3">
              <Link href="/en/discovery/#dq" className="text-purple-300 font-semibold hover:text-pink-300">
                Start free Discovery →
              </Link>
              <Link href="/en/plans/" className="text-slate-400 hover:text-white">
                Official plans
              </Link>
              <Link href="/apps/playbook/" className="text-slate-400 hover:text-white">
                Which tool first?
              </Link>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
