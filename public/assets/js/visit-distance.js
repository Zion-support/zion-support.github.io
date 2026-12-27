(() => {
  const panel = document.getElementById('distance-check');
  if (!panel) { return; }
  const fields = Array.from(panel.querySelectorAll('input'));
  const results = panel.querySelector('output');
  const error = panel.querySelector('[role="alert"]');
  const format = new Intl.NumberFormat(document.documentElement.lang);
  function update() {
    const values = fields.map(input => {
      const ok = input.validity.valid && Number.isInteger(input.valueAsNumber);
      input.setAttribute('aria-invalid', String(!ok));
      return ok ? input.valueAsNumber : NaN;
    });
    const [distance, radius] = values;
    const invalid = values.some(Number.isNaN);
    error.hidden = !invalid;
    results.hidden = invalid;
    const travel = distance * 2;
    const amounts = [travel, Math.max(0, distance - radius) * 2, distance > radius ? travel : 0];
    results.querySelectorAll('strong').forEach((item, index) => {
      item.textContent = invalid ? '' : format.format(amounts[index]) + ' km';
    });
  }
  panel.addEventListener('input', update);
  panel.querySelector('button').addEventListener('click', () => {
    fields.forEach(input => { input.value = input.defaultValue; });
    update();
    fields[0].focus();
  });
  update();
  panel.hidden = false;
})();
