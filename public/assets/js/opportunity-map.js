(() => {
  'use strict';
  const byId = id => document.getElementById(id);
  const inputs = ['cases', 'before', 'target'].map(byId);
  const hours = new Intl.NumberFormat(document.documentElement.lang, {maximumFractionDigits: 2});
  const result = byId('result');
  byId('inputs').addEventListener('input', () => { result.hidden = true; });
  byId('build').addEventListener('click', () => {
    if (!inputs.every(input => input.reportValidity())) {
      return;
    }
    const [count, before, target] = inputs.map(input => input.valueAsNumber);
    byId('current').textContent = hours.format(count * before / 60);
    byId('goal').textContent = hours.format(count * target / 60);
    byId('difference').textContent = hours.format(count * Math.max(0, before - target) / 60);
    byId('warning').hidden = target < before;
    for (const tip of result.querySelectorAll('[data-case]')) {
      tip.hidden = tip.dataset.case !== byId('area').value;
    }
    result.hidden = false;
    result.focus();
  });
})();
