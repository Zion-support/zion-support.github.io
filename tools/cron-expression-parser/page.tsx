'use client';

import { useState, useMemo } from 'react';

import { describeCronField, getNextRuns, humanizeCron, parseCron, PREVIEW_DAYS } from './cron';

const COPY_FEEDBACK_MS = 2000;

const PRESETS = [
  { label: 'Every minute', cron: '* * * * *' },
  { label: 'Every 5 min', cron: '*/5 * * * *' },
  { label: 'Hourly', cron: '0 * * * *' },
  { label: 'Daily at midnight', cron: '0 0 * * *' },
  { label: 'Daily at 9am', cron: '0 9 * * *' },
  { label: 'Weekdays at 9am', cron: '0 9 * * 1-5' },
  { label: 'Weekly (Sun)', cron: '0 0 * * 0' },
  { label: 'Monthly (1st)', cron: '0 0 1 * *' },
  { label: 'Yearly (Jan 1)', cron: '0 0 1 1 *' },
  { label: 'Every 15 min (work hrs)', cron: '*/15 9-17 * * 1-5' },
];

const CRON_EXPRESSION_PARSER_PAGE = () => {
  const [cronExpr, setCronExpr] = useState('0 9 * * 1-5');
  const [copied, setCopied] = useState(false);

  const validation = useMemo(() => parseCron(cronExpr), [cronExpr]);
  const humanized = useMemo(() => validation.valid ? humanizeCron(validation) : '', [validation]);
  const nextRuns = useMemo(() => {
    if (!validation.valid) {
      return [];
    }
    return getNextRuns(validation.fields, new Date()).map(date => date.toLocaleString());
  }, [validation]);
  const fieldBreakdown = useMemo(() => {
    if (!validation.valid) {
      return [];
    }
    return validation.fields.map(field => ({
      field: field.spec.label,
      value: field.expression,
      desc: describeCronField(field),
    }));
  }, [validation]);

  const copyCron = () => {
    navigator.clipboard.writeText(cronExpr);
    setCopied(true);
    setTimeout(() => setCopied(false), COPY_FEEDBACK_MS);
  };

  return (
    <div className="container mx-auto px-4 py-8">
      <h1 className="text-3xl font-bold text-slate-900 mb-6">Cron Expression Parser</h1>
      <p className="mb-6 text-slate-600">
        Parse, validate, and understand cron schedule expressions. See human-readable descriptions, field breakdowns, and upcoming run times.
      </p>
      <p className="mb-6 text-sm text-slate-600">
        Numeric five-field syntax only. This preview uses your browser’s local time zone and shows up to six matches in the next {PREVIEW_DAYS} days; it does not create a schedule.
      </p>

      <div className="border rounded-lg p-6 mb-6 space-y-6">
        {/* Input */}
        <div>
          <label htmlFor="cron-expression" className="block text-sm font-medium text-slate-700 mb-2">Cron Expression</label>
          <div className="flex gap-3">
            <input
              id="cron-expression"
              type="text"
              value={cronExpr}
              onChange={(e) => setCronExpr(e.target.value)}
              placeholder="* * * * *"
              className="flex-1 px-4 py-3 border border-slate-300 rounded-lg font-mono text-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            />
            <button
              onClick={copyCron}
              className="px-4 py-2 bg-slate-100 text-slate-700 rounded-lg hover:bg-slate-200 font-medium transition-colors"
            >
              {copied ? '✓ Copied' : 'Copy'}
            </button>
          </div>
          {validation.valid ? (
            <div className="mt-3 p-3 bg-green-50 border border-green-200 rounded-lg">
              <span className="text-green-700 font-medium">✓ Valid — </span>
              <span className="text-green-800">{humanized}</span>
            </div>
          ) : (
            <div className="mt-3 p-3 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm">
              ✗ {validation.error}
            </div>
          )}
        </div>

        {/* Presets */}
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-2">Presets</label>
          <div className="flex flex-wrap gap-2">
            {PRESETS.map((p) => (
              <button
                key={p.cron}
                onClick={() => setCronExpr(p.cron)}
                className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
                  cronExpr === p.cron
                    ? 'bg-blue-600 text-white'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>

        {/* Field Breakdown */}
        {validation.valid && (
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">Field Breakdown</label>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-slate-200">
                    <th className="text-left py-2 px-3 text-slate-500 font-medium">Field</th>
                    <th className="text-left py-2 px-3 text-slate-500 font-medium">Value</th>
                    <th className="text-left py-2 px-3 text-slate-500 font-medium">Meaning</th>
                  </tr>
                </thead>
                <tbody>
                  {fieldBreakdown.map((f) => (
                    <tr key={f.field} className="border-b border-slate-100">
                      <td className="py-2 px-3 font-medium text-slate-700">{f.field}</td>
                      <td className="py-2 px-3 font-mono text-slate-900 bg-slate-50 rounded">{f.value}</td>
                      <td className="py-2 px-3 text-slate-600">{f.desc}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {validation.valid && nextRuns.length === 0 && (
          <p className="text-sm text-slate-600">No matching time found within the next {PREVIEW_DAYS} days.</p>
        )}

        {/* Next Runs */}
        {validation.valid && nextRuns.length > 0 && (
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">Next Scheduled Runs</label>
            <ol className="space-y-1">
              {nextRuns.map((run, i) => (
                <li key={i} className="flex items-center gap-3 text-sm">
                  <span className="w-5 h-5 bg-blue-100 text-blue-700 rounded-full flex items-center justify-center text-xs font-bold">
                    {i + 1}
                  </span>
                  <span className="text-slate-700 font-mono">{run}</span>
                </li>
              ))}
            </ol>
          </div>
        )}
      </div>

      {/* Reference */}
      <div className="border rounded-lg p-6 bg-slate-50">
        <h2 className="text-lg font-semibold text-slate-900 mb-3">Cron Format Reference</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm text-slate-600">
          <div>
            <h3 className="font-medium text-slate-700 mb-1">Format</h3>
            <code className="bg-white px-2 py-1 rounded border">minute hour day month weekday</code>
            <p className="mt-2">Five fields separated by spaces. Each field can be:</p>
            <ul className="list-disc ml-5 mt-1 space-y-0.5">
              <li><code>*</code> — any value</li>
              <li><code>*/n</code> — every n units</li>
              <li><code>1,3,5</code> — specific values</li>
              <li><code>1-5</code> — range</li>
              <li><code>1-5/2</code> — range with step</li>
            </ul>
          </div>
          <div>
            <h3 className="font-medium text-slate-700 mb-1">Special Notes</h3>
            <ul className="list-disc ml-5 space-y-0.5">
              <li>Day of week: 0 or 7 = Sunday</li>
              <li>Month: 1 = January through 12 = December</li>
              <li>Day of month: 1–31</li>
              <li>Hour: 0–23 (24-hour format)</li>
              <li>Minute: 0–59</li>
              <li>When both day fields are restricted, either may match. A day field beginning with * requires both to match.</li>
              <li>Steps restart at the beginning of each field’s range; they are not elapsed-time intervals.</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
};

CRON_EXPRESSION_PARSER_PAGE.displayName = 'CronExpressionParserPage';
export default CRON_EXPRESSION_PARSER_PAGE;
