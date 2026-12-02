'use strict';

(function (root) {
  const amountLimit = 1e9;
  const percentScale = 100;
  const monthLimit = 120;
  const inputs = ['baseline', 'reduction', 'recurring', 'implementation', 'months'];

  function calculate(values) {
    if (!Array.isArray(values) || values.length !== inputs.length ||
        values.some(value => !Number.isFinite(value))) {
      throw new RangeError('Invalid scenario');
    }

    const [baseline, reduction, recurring, implementation, months] = values;
    if (baseline < 0 || baseline > amountLimit ||
        reduction < 0 || reduction > percentScale ||
        recurring < 0 || recurring > amountLimit ||
        implementation < 0 || implementation > amountLimit ||
        !Number.isInteger(months) || months < 1 || months > monthLimit) {
      throw new RangeError('Invalid scenario');
    }

    const gross = baseline * reduction / percentScale;
    const net = gross - recurring;
    return [gross, net, net * months - implementation, net > 0 ? implementation / net : null];
  }

  root.ZionFinopsScenario = { calculate };
  if (typeof document === 'undefined') {
    return;
  }

  const form = document.getElementById('finops-scenario-form');
  if (!form) {
    return;
  }

  const copy = JSON.parse(document.getElementById('finops-scenario-copy').textContent);
  const result = document.getElementById('finops-scenario-result');
  const clear = () => {
    result.replaceChildren();
    result.textContent = copy.pending;
  };

  form.addEventListener('input', clear);
  form.addEventListener('submit', event => {
    event.preventDefault();
    result.replaceChildren();

    try {
      const values = inputs.map(id => {
        const value = document.getElementById(id).value.trim();
        if (!value) {
          throw new RangeError();
        }
        return Number(value);
      });
      if (!form.checkValidity()) {
        throw new RangeError();
      }

      const list = document.createElement('dl');
      const currency = { style: 'currency', currency: 'USD' };
      const paybackMonths = { maximumFractionDigits: 2 };
      calculate(values).forEach((value, index, outputs) => {
        const term = document.createElement('dt');
        const description = document.createElement('dd');
        term.textContent = copy.outputs[index];
        const format = index === outputs.length - 1 ? paybackMonths : currency;
        description.textContent = value === null
          ? copy.noPayback
          : new Intl.NumberFormat(copy.locale, format).format(value);
        list.append(term, description);
      });
      result.append(list);
    } catch {
      result.textContent = copy.error;
    }
  });
  clear();
})(globalThis);
