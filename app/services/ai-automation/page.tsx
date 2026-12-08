import Link from "next/link";

export const metadata = {
  title: "AI Automation - Zion Tech Group",
  description: "Plan one workflow with free online Discovery or start a scoped AI automation project.",
  alternates: {
    canonical: "https://ziontechgroup.com/services/ai-automation/",
  },
};

export default function ServicePage() {
  return (
    <main className="min-h-screen bg-slate-950 px-4 py-12 text-white">
      <div className="mx-auto max-w-4xl">
        <h1 className="mb-6 text-4xl font-bold">AI Automation</h1>
        <p className="mb-8 text-lg text-gray-300">
          Automate recurring work such as incident triage, document intake and
          status updates. Zion agrees the workflow, who approves actions and
          how to measure the pilot before implementation.
        </p>

        <div className="mb-8 grid gap-6 md:grid-cols-2">
          <section className="rounded-xl bg-slate-900 p-6">
            <h2 className="mb-3 text-2xl font-semibold">Free online Discovery</h2>
            <p className="mb-4 text-gray-300">
              Answer a short questionnaire and get recommendations for the
              workflow you want to improve.
            </p>
            <Link className="font-semibold text-purple-300 underline" href="/discovery/">
              Start free Discovery
            </Link>
          </section>

          <section className="rounded-xl border border-purple-500 bg-slate-900 p-6">
            <h2 className="mb-3 text-2xl font-semibold">Starter · $2,500 USD</h2>
            <p className="mb-4 text-gray-300">
              One automation and 30 days of support. Choose Starter when you
              have a written scope, systems list and success metric.
            </p>
            <a className="font-semibold text-purple-300 underline" href="https://buy.stripe.com/7sY00k7JScFV99Bf044ZG06">
              Pay $2,500 USD
            </a>
          </section>
        </div>

        <nav aria-label="Related options" className="flex flex-wrap gap-x-5 gap-y-2">
          <Link className="text-purple-300 underline" href="/plans/">See all plans</Link>
          <Link className="text-purple-300 underline" href="/field-services/">Field Services</Link>
          <Link className="text-purple-300 underline" href="/contact/">Contact Zion</Link>
        </nav>
      </div>
    </main>
  );
}
