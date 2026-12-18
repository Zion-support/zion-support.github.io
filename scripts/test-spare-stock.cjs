'use strict';

// Exercise the browser script and its actual labels, limits and default values
// in the assembled site. No network calls, storage or inventory transactions.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');

const root = process.argv[2] || 'out';
const script = fs.readFileSync(path.join(root, 'assets/js/spare-stock.js'), 'utf8');
const copy = require('../content/catalog-stock.json');

for (const lang of ['en', 'pt', 'es', 'fr', 'de']) {
  test(lang + ' · available units, shortages, minimum, invalid entries and reset', () => {
    const page = fs.readFileSync(path.join(root, lang, 'depot-stock-balancer/index.html'), 'utf8');
    const panel = page.split('<div id="spare-stock" hidden>')[1].split('</output>')[0];
    const fields = [...panel.matchAll(/id="part-\d+" min="(\d+)" max="(\d+)" step="1" value="(\d+)"/g)]
      .map(([, min, max, value]) => ({
        value, defaultValue: value,
        setAttribute(key, content) { this[key] = content; },
        get valueAsNumber() { return this.value === '' ? NaN : Number(this.value); },
        get validity() {
          return { valid: this.valueAsNumber >= +min && this.valueAsNumber <= +max };
        },
      }));
    assert.equal(fields.length, 5);
    const events = {};
    const listen = (key, cb) => { events[key] = cb; };
    const output = {
      dataset: Object.fromEntries([...panel.matchAll(/data-([a-z]+)="([^"]+)"/g)]
        .map(([, k, v]) => [k, v.replaceAll('&#x27;', "'")])),
      replaceChildren(...rows) { this.rows = rows.map(row => row.contents); },
    };
    const parts = {
      hidden: true,
      addEventListener: listen,
      querySelectorAll: () => fields,
      querySelector: name => (name === 'output' ? output : { addEventListener: listen }),
    };
    vm.runInNewContext(script, { document: {
      documentElement: { lang },
      getElementById: id => (id === 'spare-stock' ? parts : null),
      createElement: () => ({ append(label, number) { this.contents = [label, number.textContent]; } }),
    } });
    const set = (...counts) => {
      fields.forEach((f, i) => { f.value = String(counts[i]); });
      events.input();
    };
    const c = copy[lang];
    assert.equal(parts.hidden, false);
    assert.deepEqual(output.rows, [[c.available, '3'], [c.missing, '2']]);
    set(12, 4, 2, 3, 3);
    assert.equal(output.dataset.state, 'ready');
    assert.deepEqual(output.rows, [[c.available, '3'], [c.left, '0']]);
    set(12, 4, 2, 3, 1);
    assert.deepEqual(output.rows[1], [c.left, '2']);
    set(5, 3, 2, 3, 2);
    assert.deepEqual(output.rows, [[c.available, '0'], [c.missing, '2'], [c.gap, '3']]);
    set(2, 1, 2, 0, 2);
    assert.equal(output.textContent, c.overlap);
    assert.equal(fields[1]['aria-invalid'], 'true');
    const fractionalUnit = 1.5;
    const aboveLimit = 1000000;
    for (const invalid of ['', 0, -1, fractionalUnit, aboveLimit]) {
      set(3, 0, 0, 0, invalid);
      assert.equal(output.textContent, c.invalid);
      assert.equal(output.dataset.state, 'review');
    }
    events.click();
    assert.equal(fields[1]['aria-invalid'], 'false');
    assert.deepEqual(output.rows, [[c.available, '3'], [c.missing, '2']]);
  });
}
