(() => {
  const panel = document.getElementById('time-check');
  const fields = Array.from(panel.querySelectorAll('input'));
  const result = panel.querySelector('output');
  const copy = result.dataset;

  function reconcile() {
    for (const field of fields) {
      field.setAttribute('aria-invalid', String(!field.validity.valid));
    }
    if (fields.some(field => !field.validity.valid)) {
      result.textContent = copy.invalid;
      result.dataset.state = 'review';
      return;
    }
    const [visit, wait, work, tests] = fields.map(field => field.valueAsNumber);
    const logged = wait + work + tests;
    const difference = visit - logged;
    const review = difference > 0 ? copy.missing : copy.excess;
    const message = difference ? review + ' · ' + Math.abs(difference) : copy.balanced;
    result.textContent = copy.total + ' · ' + logged + ' / ' + visit + ' — ' + message;
    result.dataset.state = difference ? 'review' : 'balanced';
  }

  panel.addEventListener('input', reconcile);
  panel.querySelector('button').addEventListener('click', () => {
    for (const field of fields) {
      field.value = field.defaultValue;
    }
    reconcile();
    fields[0].focus();
  });
  window.addEventListener('pageshow', reconcile);
  reconcile();
  panel.hidden = false;
})();
