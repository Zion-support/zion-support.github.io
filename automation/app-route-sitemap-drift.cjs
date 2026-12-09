const { appendFileSync } = require('node:fs');

console.log("stub: automation/app-route-sitemap-drift.cjs no-op - automation paused post-P0");
if (process.env.GITHUB_OUTPUT) {
  appendFileSync(process.env.GITHUB_OUTPUT, 'paused=true\n');
}
if (process.env.GITHUB_STEP_SUMMARY) {
  appendFileSync(process.env.GITHUB_STEP_SUMMARY, 'The route/sitemap comparison is paused. No drift report was produced.\n');
}
