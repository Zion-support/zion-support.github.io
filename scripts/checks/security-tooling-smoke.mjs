import assert from 'node:assert/strict';
import { once } from 'node:events';
import { createServer } from 'node:http';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import puppeteer from 'puppeteer';

const root = fileURLToPath(new URL('../../', import.meta.url));
const types = new Map([
  ['.css', 'text/css'], ['.html', 'text/html'], ['.js', 'application/javascript'],
  ['.json', 'application/json'], ['.mjs', 'application/javascript'],
  ['.png', 'image/png'], ['.svg', 'image/svg+xml'], ['.woff', 'font/woff'], ['.woff2', 'font/woff2'],
]);
const forbiddenStatus = 403;
const notFoundStatus = 404;
const failures = [];
let configDir;
let outputDir;
let server;

try {
  configDir = await mkdtemp(path.join(root, '.storybook-dependency-smoke-'));
  outputDir = await mkdtemp(path.join(os.tmpdir(), 'zion-storybook-smoke-'));
  await writeFile(path.join(configDir, 'main.ts'), `
import base from '../.storybook/main.ts';
export default {
  ...base,
  stories: ['./Dependency.stories.tsx'],
  core: { ...base.core, disableTelemetry: true },
};
`);
  await writeFile(path.join(configDir, 'Dependency.stories.tsx'), `
import React, { useState } from 'react';
function Counter({ initialCount = 2 }: { initialCount?: number }) {
  const [count, setCount] = useState(initialCount);
  return <section>
    <h1>Dependency validation</h1>
    <button data-testid="increment" type="button" onClick={() => setCount(count + 1)}>Increment</button>
    <output data-testid="count">{count}</output>
  </section>;
}
export default { title: 'Validation/Dependency', component: Counter };
export const Interactive = { args: { initialCount: 2 } };
`);

  const storybookPackage = JSON.parse(await readFile(path.join(root, 'node_modules/storybook/package.json'), 'utf8'));
  const storybookBin = typeof storybookPackage.bin === 'string' ? storybookPackage.bin : storybookPackage.bin.storybook;
  const build = spawnSync(process.execPath, [
    path.join(root, 'node_modules/storybook', storybookBin), 'build',
    '--config-dir', configDir, '--output-dir', outputDir,
  ], {
    cwd: root, stdio: 'inherit', timeout: 180_000,
    env: { ...process.env, CI: '1', STORYBOOK_DISABLE_TELEMETRY: '1' },
  });
  if (build.error) {
    throw build.error;
  }
  assert.equal(build.status, 0, 'Storybook fixture build must succeed');

  const index = JSON.parse(await readFile(path.join(outputDir, 'index.json'), 'utf8'));
  assert.ok(index.entries['validation-dependency--interactive'], 'The fixture must be included in the built story index');

  server = createServer(async (request, response) => {
    try {
      const pathname = decodeURIComponent(new URL(request.url, 'http://127.0.0.1').pathname);
      const filename = path.resolve(outputDir, `.${pathname === '/' ? '/index.html' : pathname}`);
      if (!filename.startsWith(`${outputDir}${path.sep}`)) {
        response.writeHead(forbiddenStatus).end();
        return;
      }
      const content = await readFile(filename);
      response.setHeader('Content-Type', types.get(path.extname(filename)) || 'application/octet-stream');
      response.end(content);
    } catch {
      response.writeHead(notFoundStatus).end();
    }
  });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const address = server.address();
  const url = `http://127.0.0.1:${address.port}/iframe.html?id=validation-dependency--interactive&viewMode=story`;
  const results = [];

  for (const protocol of ['cdp', 'webDriverBiDi']) {
    const browser = await puppeteer.launch({
      headless: true, protocol,
      args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage'],
    });
    const browserFailures = [];
    try {
      const page = await browser.newPage();
      const pageErrors = [];
      page.on('pageerror', (error) => pageErrors.push(error.message));
      await page.goto(url, { waitUntil: 'networkidle0', timeout: 30_000 });
      await page.waitForSelector('[data-testid="count"]', { visible: true, timeout: 15_000 });
      assert.equal(await page.$eval('[data-testid="count"]', (element) => element.textContent), '2');
      await page.waitForSelector('[data-testid="increment"]', { visible: true, timeout: 15_000 });
      await page.click('[data-testid="increment"]');
      await page.waitForFunction(() => document.querySelector('[data-testid="count"]')?.textContent === '3');
      const png = Buffer.from(await page.screenshot({ type: 'png' }));
      assert.equal(png.subarray(0, 8).toString('hex'), '89504e470d0a1a0a');
      assert.ok(png.length > 100, 'The rendered page screenshot must not be empty');
      assert.deepEqual(pageErrors, [], `${protocol}: browser page errors`);
      const result = { protocol, browser: await browser.version(), interaction: 'pass', screenshotBytes: png.length };
      results.push(result);
      process.stdout.write(`${JSON.stringify(result)}\n`);
    } catch (error) {
      browserFailures.push(error);
    }
    try {
      await browser.close();
    } catch (error) {
      browserFailures.push(error);
    }
    if (browserFailures.length > 0) {
      throw new AggregateError(browserFailures, `${protocol}: browser smoke failed`);
    }
  }
  process.stdout.write(`${JSON.stringify({ storybook: storybookPackage.version, node: process.version, results }, null, 2)}\n`);
} catch (error) {
  failures.push(error);
} finally {
  const cleanup = [
    ['HTTP fixture server', () => server?.listening ? new Promise((resolve, reject) => {
      server.close((error) => error ? reject(error) : resolve());
    }) : undefined],
    ['Storybook configuration', () => configDir ? rm(configDir, { recursive: true, force: true }) : undefined],
    ['Storybook output', () => outputDir ? rm(outputDir, { recursive: true, force: true }) : undefined],
  ];
  for (const [resource, release] of cleanup) {
    try {
      await release();
    } catch (error) {
      failures.push(new Error(`${resource} cleanup failed`, { cause: error }));
    }
  }
}
if (failures.length > 0) {
  throw new AggregateError(failures, 'Storybook and Puppeteer smoke failed');
}
