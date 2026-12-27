'use strict';

const fields = Array.from(document.querySelectorAll('#inputs input'));
const results = document.getElementById('results');
const message = document.getElementById('message');
const outputs = ['hours', 'net', 'months'].map(id => document.getElementById(id));
const format = new Intl.NumberFormat(document.documentElement.lang, { maximumFractionDigits: 2 });

function updateScorecard() {
  const values = fields.map(field => field.valueAsNumber);
  const [volume, before, after, hourly, operating, setup] = values;
  const hours = volume * (before - after) / 60;
  const net = hours * hourly - operating;
  const months = setup === 0 ? 0 : net > 0 ? setup / net : null;
  const valid = fields.every(field => field.validity.valid) &&
    [hours, net].every(Number.isFinite) && (months === null || Number.isFinite(months));
  if (!valid) {
    outputs.forEach(output => { output.textContent = '—'; });
    message.textContent = results.dataset.invalid;
    message.hidden = false;
    return;
  }
  message.hidden = true;
  outputs[0].textContent = format.format(hours);
  outputs[1].textContent = format.format(net);
  outputs[2].textContent = months === null ? results.dataset.noPayback : format.format(months);
}

document.getElementById('inputs').addEventListener('input', updateScorecard);
updateScorecard();
