const { appendFileSync } = require('node:fs');

// Report collection remains paused following the P0 incident.
console.log('Automation issue index collection is paused.');
if (process.env.GITHUB_OUTPUT) {
  appendFileSync(process.env.GITHUB_OUTPUT, 'paused=true\n');
}
