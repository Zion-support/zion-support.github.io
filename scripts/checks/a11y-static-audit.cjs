#!/usr/bin/env node
/**
 * Accessibility audit for the committed static mirror (public/).
 *
 * The full Next.js build is intentionally not run here: the 125k-file tree
 * needs >16GB heap and OOMs (exit 134) on GitHub-hosted 15GB runners. The
 * audit instead loads the same static HTML that GitHub Pages serves and runs
 * axe-core through Playwright, so the check stays useful without the build.
 *
 * Env:
 *   A11Y_BASE_URL  Base URL of the static server (default http://localhost:3000)
 *   A11Y_PAGES     Comma-separated paths to audit (default key pages)
 */
const fs = require('fs');
const { chromium } = require('playwright');

const BASE_URL = process.env.A11Y_BASE_URL || 'http://localhost:3000';
const PAGES = (process.env.A11Y_PAGES || '/,/about/,/services/,/solutions/,/contact/,/blog/,/pricing/')
  .split(',')
  .map((p) => p.trim())
  .filter(Boolean);

function writeOutcomeEvidence(outcomes, auditFailed, failureStage) {
  try {
    const versioned = {
      schemaVersion: 1,
      provenance: { revision: process.env.GITHUB_SHA || null, runId: process.env.GITHUB_RUN_ID || null, runAttempt: process.env.GITHUB_RUN_ATTEMPT || null },
      measuredAt: new Date().toISOString(),
      source: 'static-mirror-axe',
      baseUrl: BASE_URL,
      status: auditFailed ? 'error' : 'complete',
      failureStage,
      expectedRoutes: PAGES,
      outcomes: PAGES.map(route => outcomes.find(outcome => outcome.route === route) || { route, status: 'not-run' })
    };
    fs.mkdirSync('a11y-results', { recursive: true });
    fs.writeFileSync('a11y-results/axe-outcomes-v1.json', JSON.stringify(versioned, null, 2));
  } catch (error) {
    if (auditFailed) { console.error('Could not write accessibility outcome evidence after audit failure:', error); }
    else { throw new Error('Could not write accessibility outcome evidence', { cause: error }); }
  }
}

async function main() {
  let browser;
  let auditFailed = false;
  const outcomes = [];
  let activeRoute = null;
  let failureStage = null;
  let stage = 'setup';
  try {
    const mod = require('@axe-core/playwright');
    const AXE_BUILDER = mod.default || mod.AxeBuilder || mod;

    try {
      browser = await chromium.launch({ args: ['--no-sandbox'] });
    } catch (err) {
      console.warn('Bundled chromium unavailable, falling back to system Chrome:', err.message);
      browser = await chromium.launch({ channel: 'chrome', args: ['--no-sandbox'] });
    }
    const context = await browser.newContext();
    const page = await context.newPage();

    let total = 0;
    const rows = [];
    const details = [];

    for (const path of PAGES) {
      activeRoute = path;
      stage = 'navigation';
      const response = await page.goto(BASE_URL + path, { waitUntil: 'domcontentloaded', timeout: 60000 });
      if (!response || !response.ok()) { throw new Error('Audit navigation did not return a successful HTTP response'); }
      if (new URL(page.url()).href !== new URL(BASE_URL + path).href) { throw new Error('Audit navigation reached an unexpected route'); }
      stage = 'analysis';
      const results = await new AXE_BUILDER({ page }).analyze();
      total += results.violations.length;
      outcomes.push({ route: path, status: 'complete', violations: results.violations.length });
      activeRoute = null;
      rows.push(`| \`${path}\` | ${results.violations.length} |`);
      for (const violation of results.violations) {
        details.push({
          page: path,
          id: violation.id,
          impact: violation.impact || 'unknown',
          nodes: violation.nodes.length,
          help: violation.help,
        });
      }
      process.stdout.write(`Audited ${BASE_URL}${path}: ${results.violations.length} violation(s)\n`);
    }

    stage = 'report';
    fs.mkdirSync('a11y-results', { recursive: true });
    fs.writeFileSync(
      'a11y-results/axe-report.json',
      JSON.stringify({ baseUrl: BASE_URL, total, pages: PAGES.length, violations: details }, null, 2),
    );

    if (process.env.GITHUB_OUTPUT) {
      fs.appendFileSync(process.env.GITHUB_OUTPUT, `total=${total}\n`);
    }

    if (process.env.GITHUB_STEP_SUMMARY) {
      const summary = [
        '## Accessibility Audit Results',
        '',
        '| Page | Violations |',
        '|------|------------|',
        ...rows,
        '',
        total === 0
          ? 'All audited pages passed accessibility checks.'
          : `**${total} total violation(s)** found across audited pages.`,
        '',
      ].join('\n');
      fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, summary);
    }

    process.stdout.write(`Total: ${total} violation(s) across ${PAGES.length} page(s)\n`);
  } catch (error) {
    auditFailed = true;
    failureStage = stage;
    if (activeRoute !== null) { outcomes.push({ route: activeRoute, status: 'error', stage }); }
    throw new Error('Accessibility audit failed', { cause: error });
  } finally {
    try {
      if (browser) {
        try {
          await browser.close();
        } catch (error) {
          if (auditFailed) {
            console.error('Could not close browser after audit failure:', error);
          } else {
            auditFailed = true;
            failureStage = 'cleanup';
            throw new Error('Could not close accessibility audit browser', { cause: error });
          }
        }
      }
    } finally {
      writeOutcomeEvidence(outcomes, auditFailed, failureStage);
    }
  }
}

main().catch((err) => {
  console.error('a11y-static-audit failed:', err);
  process.exit(1);
});

