'use client';

import { useState } from 'react';
import { jsonToTypeScript } from './infer';

export default function jsonToTypescriptConverterPage() {
  const [jsonInput, setJsonInput] = useState('');
  const [tsOutput, setTsOutput] = useState('');
  const [isConverting, setIsConverting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copyStatus, setCopyStatus] = useState('');

  const handleConvert = () => {
    setError(null);
    setCopyStatus('');
    setIsConverting(true);
    try {
      const output = jsonToTypeScript(jsonInput);
      setTsOutput(output);
    } catch (error) {
      setError(error instanceof Error ? error.message : 'Unable to convert JSON input');
      setTsOutput('');
    } finally {
      setIsConverting(false);
    }
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(tsOutput);
      setCopyStatus('Copied to clipboard.');
    } catch {
      setCopyStatus('Unable to copy. Select and copy the output manually.');
    }
  };

  return (
    <div className="container mx-auto px-4 py-8">
      <h1 className="text-3xl font-bold text-slate-900 mb-6">JSON to TypeScript Converter</h1>
      <p className="mb-4">Infer TypeScript types from a JSON sample in your browser. All fields stay required; review the result before use.</p>
      <div className="border rounded-lg p-6 mb-6">
        <div className="mb-4">
          <label htmlFor="json-input" className="block text-sm font-medium text-slate-700 mb-2">
            JSON Input
          </label>
          <textarea
            id="json-input"
            value={jsonInput}
            onChange={(event) => {
              setJsonInput(event.target.value);
              setTsOutput('');
              setError(null);
              setCopyStatus('');
            }}
            className="w-full p-3 border border-slate-300 rounded-lg bg-slate-50 text-slate-900 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 h-48 resize-y"
            placeholder='Paste your JSON here...'
          />
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={handleConvert}
            disabled={isConverting || !jsonInput.trim()}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700 transition-colors disabled:opacity-50"
          >
            {isConverting ? 'Converting...' : 'Convert to TypeScript'}
          </button>
        </div>
        {error && (
          <p className="mt-3 text-sm text-red-600">{error}</p>
        )}
      </div>
      {tsOutput && (
        <div className="border rounded-lg p-6">
          <div className="mb-3 flex justify-between items-start">
            <h2 className="text-lg font-semibold text-slate-900">TypeScript Output</h2>
            <button
              onClick={handleCopy}
              className="px-3 py-1 bg-slate-200 text-slate-800 rounded hover:bg-slate-300 text-xs"
            >
              Copy
            </button>
          </div>
          <p role="status" className="mb-2 text-sm text-slate-700">{copyStatus}</p>
          <pre className="bg-slate-50 p-4 rounded overflow-auto text-slate-900">{tsOutput}</pre>
        </div>
      )}
      {!tsOutput && !error && !jsonInput && (
        <p className="text-slate-500">Paste a JSON sample to generate a type. Empty arrays use unknown[]; mixed arrays preserve the observed types.</p>
      )}
    </div>
  );
}
