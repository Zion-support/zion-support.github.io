'use client';

import { useState } from 'react';

import { calculateContrast, parseHexColor } from './contrast';

const COLOR_CONTRAST_CHECKER_PAGE = () => {
  const [foreground, setForeground] = useState('#ffffff');
  const [background, setBackground] = useState('#000000');
  const foregroundColor = parseHexColor(foreground);
  const backgroundColor = parseHexColor(background);
  const result = calculateContrast(foreground, background);

  return (
    <div className="container mx-auto px-4 py-8">
      <h1 className="text-3xl font-bold text-slate-900 mb-6">Color Contrast Checker</h1>
      <p className="mb-4">
        Check opaque sRGB text color pairs against WCAG 2.2 contrast thresholds.
      </p>
      
      <div className="border rounded-lg p-6 mb-6">
        <div className="space-y-6">
          <div className="grid gap-4 md:grid-cols-2">
            <div>
              <label htmlFor="foreground-text" className="block text-sm font-medium text-slate-700 mb-2">
                Foreground Color (Text)
              </label>
              <div className="flex items-center gap-3">
                <input
                  type="color"
                  id="foreground"
                  aria-label="Foreground color picker"
                  value={foregroundColor?.hex ?? '#000000'}
                  onChange={(e) => setForeground(e.target.value)}
                  className="w-12 h-10 rounded border border-slate-300"
                />
                <input
                  type="text"
                  id="foreground-text"
                  aria-invalid={!foregroundColor}
                  aria-describedby={foregroundColor ? 'contrast-input-help' : 'contrast-error'}
                  value={foreground}
                  onChange={(e) => setForeground(e.target.value)}
                  className="flex-1 px-3 py-2 border border-slate-300 rounded-lg text-slate-900 focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  placeholder="#ffffff"
                />
                <div className="w-10 h-10 rounded-lg" style={{ backgroundColor: foregroundColor?.hex }}></div>
              </div>
            </div>
            
            <div>
              <label htmlFor="background-text" className="block text-sm font-medium text-slate-700 mb-2">
                Background Color
              </label>
              <div className="flex items-center gap-3">
                <input
                  type="color"
                  id="background"
                  aria-label="Background color picker"
                  value={backgroundColor?.hex ?? '#000000'}
                  onChange={(e) => setBackground(e.target.value)}
                  className="w-12 h-10 rounded border border-slate-300"
                />
                <input
                  type="text"
                  id="background-text"
                  aria-invalid={!backgroundColor}
                  aria-describedby={backgroundColor ? 'contrast-input-help' : 'contrast-error'}
                  value={background}
                  onChange={(e) => setBackground(e.target.value)}
                  className="flex-1 px-3 py-2 border border-slate-300 rounded-lg text-slate-900 focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  placeholder="#000000"
                />
                <div className="w-10 h-10 rounded-lg" style={{ backgroundColor: backgroundColor?.hex }}></div>
              </div>
            </div>
          </div>
          
          <p id="contrast-input-help" className="text-sm text-slate-600">Use 3- or 6-digit hex colors. Transparency and image backgrounds are not evaluated.</p>
          <div className="pt-4 border-t border-slate-200" aria-live="polite">
            {!result.valid ? (
              <p id="contrast-error" role="alert" className="text-sm text-red-600">{result.error}</p>
            ) : (
            <div className="space-y-3">
              <div className="flex items-center">
                <div className="w-10 h-10 rounded-lg mr-3" style={{ 
                  backgroundImage: `linear-gradient(to right, ${result.foreground}, ${result.background})` 
                }}></div>
                <div>
                  <p className="text-sm font-medium text-slate-900">Contrast Ratio</p>
                  <p className="text-2xl font-bold text-slate-900">{result.ratio.toFixed(2)}:1</p>
                </div>
              </div>
              
              <div className="grid gap-2 md:grid-cols-2">
                <div className={`p-3 rounded-lg text-center ${
                  result.normalAA ? 'bg-green-50 border border-green-200' : 'bg-red-50 border border-red-200'
                }`}>
                  <p className="text-xs font-medium text-slate-600">Normal Text AA</p>
                  <p className="font-semibold text-slate-900">{result.normalAA ? '✓ Pass' : '✗ Fail'}</p>
                </div>
                <div className={`p-3 rounded-lg text-center ${
                  result.normalAAA ? 'bg-green-50 border border-green-200' : 'bg-red-50 border border-red-200'
                }`}>
                  <p className="text-xs font-medium text-slate-600">Normal Text AAA</p>
                  <p className="font-semibold text-slate-900">{result.normalAAA ? '✓ Pass' : '✗ Fail'}</p>
                </div>
                <div className={`p-3 rounded-lg text-center ${
                  result.largeAA ? 'bg-green-50 border border-green-200' : 'bg-red-50 border border-red-200'
                }`}>
                  <p className="text-xs font-medium text-slate-600">Large Text AA</p>
                  <p className="font-semibold text-slate-900">{result.largeAA ? '✓ Pass' : '✗ Fail'}</p>
                </div>
                <div className={`p-3 rounded-lg text-center ${
                  result.largeAAA ? 'bg-green-50 border border-green-200' : 'bg-red-50 border border-red-200'
                }`}>
                  <p className="text-xs font-medium text-slate-600">Large Text AAA</p>
                  <p className="font-semibold text-slate-900">{result.largeAAA ? '✓ Pass' : '✗ Fail'}</p>
                </div>
              </div>
              <p className="text-xs text-slate-600">Pass/fail uses the unrounded ratio. The displayed ratio is rounded to two decimal places.</p>
            </div>
            )}
          </div>
        </div>
      </div>
      
      <div className="border rounded-lg p-6">
        <h2 className="text-lg font-semibold text-slate-900 mb-4">WCAG 2.2 Text Contrast Requirements</h2>
        <div className="space-y-2 text-sm text-slate-600">
          <p><a href="https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html" className="underline">W3C contrast guidance</a>. This color-pair check is one part of an accessibility review.</p>
          <p><strong>AA (Minimum):</strong></p>
          <ul className="list-disc list-inside space-y-1">
            <li>Normal text: 4.5:1 contrast ratio</li>
            <li>Large text (18pt+ or 14pt bold): 3:1 contrast ratio</li>
          </ul>
          <p><strong>AAA (Enhanced):</strong></p>
          <ul className="list-disc list-inside space-y-1">
            <li>Normal text: 7:1 contrast ratio</li>
            <li>Large text (18pt+ or 14pt bold): 4.5:1 contrast ratio</li>
          </ul>
        </div>
      </div>
    </div>
  );
};

export default COLOR_CONTRAST_CHECKER_PAGE;

