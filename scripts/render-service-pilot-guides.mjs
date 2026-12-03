import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('../', import.meta.url))
const guides = JSON.parse(fs.readFileSync(path.join(root, 'content/service-pilot-guides.json'), 'utf8'))
const tools = Object.fromEntries([
  ['zion-ai-chatbot-playground', 'Support conversation playground'],
  ['zion-ai-code-sandbox', 'JSON Pointer code sandbox'],
  ['zion-ai-site-evolution-simulator', 'Site conversion simulator'],
])
const base = 'https://ziontechgroup.com'
const index = 'apps/pilot-guides'
const check = process.argv.includes('--check')

function escape(value) {
  return value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;')
}

function link(route, label) {
  return `<a href="/${route}/">${escape(label)}</a>`
}

function writePage(route, title, summary, content) {
  const output = path.join(root, 'public', route, 'index.html')
  const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escape(title)} | Zion Tech Group</title>
<meta name="description" content="${escape(summary)}">
<link rel="canonical" href="${base}/${route}/">
<link rel="stylesheet" href="/assets/css/apps-showcase.css">
</head>
<body class="zion-showcase">
<a class="skip" href="#main">Skip to content</a>
<header class="wrap"><div class="top"><a class="brand" href="/en/">ZION<span>TECH GROUP</span></a>
<nav aria-label="Main navigation"><a href="/apps/">Apps and guides</a><a href="/en/discovery/#dq">Free online Discovery</a></nav></div></header>
<main class="wrap" id="main" tabindex="-1">
<section class="hero"><h1>${escape(title)}</h1><p class="intro">${escape(summary)}</p></section>
${content}
</main>
<footer class="wrap"><nav aria-label="Related resources"><a href="/ai-experiences/">Service team example</a><a href="/apps/">Apps catalog</a><a href="/en/plans/">Plans and prices</a></nav></footer>
</body></html>
`
  if (check) {
    if (fs.readFileSync(output, 'utf8') !== html) {
      throw new Error(`Regenerate ${route}`)
    }
  } else {
    fs.mkdirSync(path.dirname(output), { recursive: true })
    fs.writeFileSync(output, html)
  }
}

for (const [route, guide] of Object.entries(guides)) {
  const related = guides[guide.related]
  if (!related) {
    throw new Error(`Unresolved related guide: ${guide.related}`)
  }
  writePage(route, guide.name, guide.summary, `<section class="process">
<h2>${escape(guide.title)}</h2><p>${escape(guide.example)}</p><p>${escape(guide.review)}</p><p>${escape(guide.outcome)}</p>
</section><section class="process"><h2>Try the workflow</h2>
<p>Describe a similar case with fictional data in the free online questionnaire. Use the results to select a pilot and a measure of success.</p>
<a class="button" href="/en/discovery/#dq">Start free online Discovery</a>
<nav aria-label="More guides">${link(guide.related, related.name)} · ${link(index, 'All pilot guides and tools')}</nav></section>`)
}

function list(entries) {
  return '<ul>' + Object.entries(entries).map(([route, title]) => '<li>' + link(route, title) + '</li>').join('\n') + '</ul>'
}

const workedExamples = Object.fromEntries([
  ['ai-code', 'AI Code Assistant — review a quote form'],
  ...Object.entries(guides).map(([route, guide]) => [route, guide.name + ' — ' + guide.title]),
])

writePage(index, 'Pilot guides and interactive tools',
  'Try a browser-based exercise or choose a worked example to plan a pilot with your team.',
  `<section class="process"><h2>Interactive tools</h2>${list(tools)}</section>
<section class="process"><h2>Worked examples</h2>${list(workedExamples)}</section>`)

const exercises = [
  {
    route: 'zion-ai-chatbot-playground',
    summary: 'Try a scripted service-desk conversation. Select a request and see how the next question changes as details arrive.',
    controls: `<label for="request">Request type</label><select id="request"><option value="visit">Book a site visit</option><option value="part">Request a replacement part</option></select>
<label for="evidence">Information the customer has supplied</label><select id="evidence"><option value="none">Only the initial request</option><option value="partial">One identifying detail</option><option value="complete">All requested details</option></select>
<button type="submit">Show the next reply</button>`,
    script: 'support-dialogue',
    help: 'This local exercise uses predefined replies. Select a different request or level of detail to compare the questions.',
  },
  {
    route: 'zion-ai-code-sandbox',
    summary: 'Test a JSON Pointer against sample data and see exactly which value the path selects.',
    controls: `<label for="sample">JSON input</label><textarea id="sample" rows="6" spellcheck="false">{"ticket":{"devices":[{"type":"switch","count":3}],"approved":false}}</textarea>
<label for="pointer">JSON Pointer</label><input id="pointer" type="text" spellcheck="false" value="/ticket/devices/0/count">
<button type="submit">Evaluate pointer</button>`,
    script: 'json-pointer',
    help: 'Use a slash before each key or array index. Enter an empty path to select the whole document. The input stays in this browser tab.',
  },
  {
    route: 'zion-ai-site-evolution-simulator',
    summary: 'Estimate how many more questionnaire submissions a change could produce if your assumed completion rate is correct.',
    controls: `<label for="starts">Questionnaire starts per month</label><input id="starts" type="number" min="0" max="1000000000" step="1" value="200" required>
<label for="current">Current completion rate (%)</label><input id="current" type="number" min="0" max="100" step="any" value="30" required>
<label for="proposed">Proposed completion rate (%)</label><input id="proposed" type="number" min="0" max="100" step="any" value="36" required>
<button type="submit">Compare scenarios</button>`,
    script: 'site-conversion',
    help: 'Try changing a step in your intake flow, then compare the assumed rate with the completion rate you actually observe. This model holds monthly starts constant.',
  },
]

for (const { route, summary, controls, script, help } of exercises) {
  writePage(route, tools[route], summary, `<link rel="stylesheet" href="/assets/css/pilot-exercises.css">
<section class="process"><h2>Try it</h2><p>${escape(help)}</p>
<form class="pilot-exercise" id="exercise"><fieldset disabled><legend>Inputs</legend>${controls}</fieldset></form>
<noscript>Enable JavaScript to run the exercise in this tab.</noscript>
<output id="result" form="exercise" aria-live="polite"></output></section>
<nav aria-label="Continue exploring">${link(index, 'All pilot guides and tools')} · <a href="/en/discovery/#dq">Start free online Discovery</a></nav>
<script type="module" src="/assets/js/pilot-exercises/${script}.mjs"></script>`)
}
