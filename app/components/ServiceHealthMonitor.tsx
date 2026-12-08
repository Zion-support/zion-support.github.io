import Link from 'next/link';

const EXAMPLE_SERVICES = [
  'AI Services API',
  'Cloud Platform',
  'Security Gateway',
  'Data Pipeline',
  'Automation Engine',
];

const SERVICE_HEALTH_MONITOR = () => {
  return (
    <section className="py-16 bg-slate-950">
      <div className="container-page">
        <h2 className="section-heading text-center">Service monitoring preview</h2>
        <p className="section-subheading text-center">
          Example services are shown below. No live monitoring data is connected to this preview.
        </p>
        <ul className="max-w-2xl mx-auto mt-8 space-y-3">
          {EXAMPLE_SERVICES.map((name) => (
            <li
              key={name}
              className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between bg-slate-900/60 rounded-lg p-4 border border-slate-700/50"
            >
              <div className="flex items-center gap-3">
                <span aria-hidden="true" className="w-3 h-3 rounded-full bg-slate-500" />
                <span className="text-white font-medium">{name}</span>
              </div>
              <span className="self-start text-xs px-2 py-1 rounded-full bg-slate-800 text-slate-300">
                No live data
              </span>
            </li>
          ))}
        </ul>
        <div className="max-w-2xl mx-auto mt-8 text-center">
          <p className="text-slate-300 mb-5">
            Use free online Discovery to outline the services, alert thresholds and response
            contacts your team needs.
          </p>
          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            <Link
              href="/en/discovery/"
              className="px-6 py-3 rounded-full bg-purple-600 text-white font-semibold hover:bg-purple-500 transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-purple-400"
            >
              Start free online Discovery
            </Link>
            <Link
              href="/apps/"
              className="px-6 py-3 rounded-full border border-slate-600 text-slate-200 hover:bg-slate-800 transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-purple-400"
            >
              Explore operations tools
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
};

export default SERVICE_HEALTH_MONITOR;
