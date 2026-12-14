export const metadata = {
  title: 'Free AI Discovery | Zion Tech Group',
  description: 'Free online AI discovery to map your opportunity. No commitment, tailored recommendations from Zion Tech Group.',
};

export default function Page() {
  return (
    <div className="min-h-screen bg-slate-950">
      <section className="relative overflow-hidden border-b border-slate-800/60">
        <div className="absolute inset-0 bg-gradient-to-br from-emerald-900/10 via-slate-950 to-teal-900/10" />
        <div className="relative container-page py-16 lg:py-20">
          <div className="max-w-3xl">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-300 text-xs font-medium mb-4">
              🎯 Free online discovery — no commitment
            </span>
            <h1 className="text-4xl lg:text-5xl font-bold text-white mb-4 leading-tight">
              Free <span className="bg-gradient-to-r from-emerald-400 to-teal-400 bg-clip-text text-transparent">AI discovery</span> for your business
            </h1>
            <p className="text-slate-400 text-lg leading-relaxed mb-8">
              Answer seven questions about your process and goals. Review suggested guides, tools and
              services as soon as you submit the free online questionnaire.
            </p>
            <div className="flex flex-wrap gap-3">
              <a href="/en/discovery/#dq" className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-medium transition-all shadow-lg shadow-emerald-500/20">
                Start free online Discovery
              </a>
              <a href="/ai-apps-directory" className="px-5 py-2.5 rounded-xl border border-slate-700 hover:border-emerald-500/40 text-slate-300 hover:text-white text-sm transition-all">
                Browse AI tools
              </a>
            </div>
          </div>
        </div>
      </section>

      <section className="container-page py-10">
        <h2 className="text-2xl font-bold text-white mb-6">What you get</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {[
            { title: 'Industry and goal', desc: 'Choose the industry and business process you want to improve.' },
            { title: 'Deployment preferences', desc: 'Record where you would like a future pilot to run.' },
            { title: 'Immediate results', desc: 'See suggested resources on screen after submitting the questionnaire.' },
            { title: 'Resource matching', desc: 'Review up to four relevant guides, tools or services.' },
            { title: 'Next step', desc: 'Choose a resource to help scope a pilot.' },
            { title: 'Email copy', desc: 'The form requests a copy for your address and the Zion commercial team.' },
          ].map((item) => (
            <div key={item.title} className="rounded-xl border border-slate-800/80 bg-slate-900/60 p-5 text-slate-300">
              <h3 className="text-white font-semibold mb-1">{item.title}</h3>
              <p className="text-sm text-slate-400 leading-relaxed">{item.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Trust signals — fact-only, no unverified capacity claims */}
      <section className="container-page py-8 border-y border-slate-800/60">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <p className="text-sm text-slate-400">
            Start online for free. You can review your recommendations on screen and continue by email.
          </p>
          <div className="flex flex-wrap gap-3 text-xs text-slate-500">
            <span className="px-3 py-1 rounded-full bg-slate-900/60 border border-slate-800/60">IT &amp; AI teams</span>
            <span className="px-3 py-1 rounded-full bg-slate-900/60 border border-slate-800/60">Digital services</span>
            <span className="px-3 py-1 rounded-full bg-slate-900/60 border border-slate-800/60">GEO-ready content</span>
          </div>
        </div>
      </section>

      <section className="container-page py-10">
        <h2 className="text-2xl font-bold text-white mb-4">Discovery workflow</h2>
        <ol className="list-decimal pl-6 text-slate-300 space-y-2">
          <li>Fill the online questionnaire.</li>
          <li>We analyze your process, data, and goals.</li>
          <li>You receive a tailored recommendation.</li>
          <li>The form requests email copies for you and commercial@ziontechgroup.com.</li>
        </ol>
        <div className="mt-8 flex flex-wrap gap-3">
          <a href="/en/discovery/#dq" className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-medium transition-all shadow-lg shadow-emerald-500/20">
            Start free online Discovery
          </a>
          <a href="/ai-apps-directory" className="px-5 py-2.5 rounded-xl border border-slate-700 hover:border-emerald-500/40 text-slate-300 hover:text-white text-sm transition-all">
            Explore AI apps
          </a>
        </div>
      </section>
    </div>
  );
}
