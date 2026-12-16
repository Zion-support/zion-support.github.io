// Read-only browser regression. Run after installing Chromium:
// npx playwright install chromium && node scripts/test-discovery-anchor-viewport.cjs
const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright');

const origin = 'https://zion.invalid';
const paths = {
  '/pt/': 'public/pt/index.html',
  '/discovery/': 'public/discovery/index.html',
  '/pt/discovery/': 'public/pt/discovery/index.html',
  '/assets/css/site.css': 'public/assets/css/site.css',
  '/assets/js/zion-shell.js': 'public/assets/js/zion-shell.js',
};
const media = { html: 'text/html', css: 'text/css', js: 'text/javascript' };
const root = path.resolve(__dirname, '..');
const read = (file) => fs.readFileSync(path.join(root, file), 'utf8');
// The source homepage includes the localized alias link. The canonical link in
// the travel example is added by the normal publication generator.
const travelCard = execFileSync('python3', ['-c',
  "import runpy; print(runpy.run_path('scripts/catalog_navigation.py')['travel_card']('pt'))",
], { cwd: root, encoding: 'utf8' });
const home = read(paths['/pt/']).replace('</main>', travelCard + '</main>');
const responsive = [{ width: 1440, height: 936 }, { width: 390, height: 844 }];
const cases = ['/discovery/#dq', '/pt/discovery/#dq'];

async function main() {
  const browser = await chromium.launch();
  try {
    for (const viewport of responsive) {
      const context = await browser.newContext({ viewport, serviceWorkers: 'block' });
      const unexpected = [];
      try {
        // Fulfill only local read fixtures. Never contact the website or email API.
        await context.route('**/*', (route) => {
          const req = route.request();
          const { origin: requestOrigin, pathname } = new URL(req.url());
          if (req.method() !== 'GET') {
            unexpected.push(req.method() + ' ' + pathname);
            return route.abort();
          }
          const file = requestOrigin === origin && Object.hasOwn(paths, pathname) && paths[pathname];
          if (!file) return route.abort();
          return route.fulfill({
            contentType: media[file.split('.').at(-1)] + '; charset=utf-8',
            body: pathname === '/pt/' ? home : read(file),
          });
        });
        const page = await context.newPage();
        for (const target of cases) {
          await page.goto(origin + '/pt/', { waitUntil: 'load' });
          const link = page.locator('a[href="' + target + '"]:visible').first();
          await Promise.all([page.waitForURL(origin + target), link.click()]);
          await page.waitForLoadState('load');
          assert.equal(await page.locator('form#dq').count(), 1, target);
          await page.waitForFunction(() => window.scrollY > 0 && document.querySelector('header.nav'), null,
            { timeout: 3500 });
          const state = await page.evaluate(async () => {
            // With smooth scrolling, visibility while scrolling is not the final position.
            let previous = -1;
            let unchanged = 0;
            for (let frame = 0; frame < 180 && unchanged < 12; frame += 1) {
              await new Promise((callback) => requestAnimationFrame(callback));
              const current = window.scrollY;
              unchanged = current === previous ? unchanged + 1 : 0;
              previous = current;
            }
            const header = document.querySelector('header.nav');
            const question = document.querySelector('#dq .q h3').getBoundingClientRect();
            return { hash: location.hash, questionTop: question.top, questionBottom: question.bottom,
              headerBottom: header.getBoundingClientRect().bottom, viewportHeight: innerHeight,
              sticky: getComputedStyle(header).position === 'sticky', settled: unchanged >= 12 };
          });
          assert.equal(state.hash, '#dq');
          assert.ok(state.sticky && state.settled && state.questionTop >= state.headerBottom &&
            state.questionBottom <= state.viewportHeight, JSON.stringify(state));
          console.log(`${viewport.width}px ${target}: first question visible below the header`);
        }
        assert.deepEqual(unexpected, []);
      } finally {
        await context.close();
      }
    }
  } finally {
    await browser.close();
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
