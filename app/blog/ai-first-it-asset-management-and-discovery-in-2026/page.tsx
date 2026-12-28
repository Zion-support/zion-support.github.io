import Link from 'next/link';

export const metadata = {
  title: 'AI-First IT Asset Management and Discovery in 2026',
  description: 'Use IT asset discovery, normalization, and lifecycle automation to reduce shadow IT and improve compliance.',
};

export default function Page() {
  return (
    <main className="min-h-screen bg-slate-950 py-20">
      <div className="container-page">
        <nav className="mb-6 text-sm text-slate-400">
          <Link href="/" className="hover:text-purple-400 transition">Home</Link>
          <span className="mx-2">/</span>
          <Link href="/blog/" className="hover:text-purple-400 transition">Blog</Link>
          <span className="mx-2">/</span>
          <span className="text-slate-300">AI-First IT Asset Management and Discovery</span>
        </nav>
        <h1 className="text-3xl md:text-4xl font-bold text-white mb-4">AI-First IT Asset Management and Discovery in 2026</h1>
        <p className="text-slate-300 leading-relaxed mb-8">Practical discovery, normalization, and lifecycle automation for IT operations.</p>
        <div className="glass-card prose prose-invert max-w-none">
          <p>AI-assisted asset discovery and lifecycle patterns for IT teams.</p>
          <ul>
            <li>Discovery, normalization, and ownership tracking</li>
            <li>Lifecycle automation and cost visibility</li>
          </ul>
          <p>
            Use the free online Discovery questionnaire to outline an asset inventory or ownership problem
            and see suggested resources. Explore the Apps Network to find tools for the next step.
          </p>
        </div>
        <div className="mt-10 flex flex-col sm:flex-row gap-3">
          <Link href="/en/discovery/" className="btn-primary">Start free online Discovery</Link>
          <Link href="/apps-network-showcase/" className="btn-secondary">Explore the Apps Network</Link>
          <Link href="/contact/" className="btn-secondary">Contact us</Link>
        </div>
      </div>
    </main>
  );
}
