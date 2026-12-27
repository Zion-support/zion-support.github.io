(() => {
  'use strict';
  const panel = document.getElementById('spare-stock');
  if (!panel) {
    return;
  }
  const inputs = Array.from(panel.querySelectorAll('input'));
  const output = panel.querySelector('output');
  const labels = output.dataset;
  const format = new Intl.NumberFormat(document.documentElement.lang);
  const row = (label, amount) => {
    const line = document.createElement('span');
    const value = document.createElement('strong');
    value.textContent = format.format(amount);
    line.append(label, value);
    return line;
  };

  function calculate() {
    const counts = inputs.map(field => field.valueAsNumber);
    const valid = inputs.map((field, i) => {
      const ok = field.validity.valid && Number.isSafeInteger(counts[i]);
      field.setAttribute('aria-invalid', String(!ok));
      return ok;
    });
    const [total, reserved, inspection, minimum, requested] = counts;
    output.dataset.state = 'review';
    if (valid.includes(false)) {
      output.textContent = labels.invalid;
      return;
    }
    const usable = total - reserved - inspection;
    if (usable < 0) {
      inputs.slice(0, 3).forEach(field => field.setAttribute('aria-invalid', 'true'));
      output.textContent = labels.overlap;
      return;
    }
    const available = Math.max(0, usable - minimum);
    const missing = requested - available;
    const results = [row(labels.available, available)];
    if (missing > 0) {
      results.push(row(labels.missing, missing));
    } else {
      output.dataset.state = 'ready';
      results.push(row(labels.left, -missing || 0));
    }
    if (minimum > usable) {
      results.push(row(labels.gap, minimum - usable));
    }
    output.replaceChildren(...results);
  }

  panel.addEventListener('input', calculate);
  panel.querySelector('button').addEventListener('click', () => {
    inputs.forEach(field => { field.value = field.defaultValue; });
    calculate();
  });
  calculate();
  panel.hidden = false;
})();
