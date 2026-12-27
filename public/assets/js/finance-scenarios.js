const form = document.querySelector('form[data-scenario]');
const output = document.querySelector('#result');

const scenarios = {
  forecast({ base, rate, months }) {
    const factor = 1 + rate / 100;
    let monthly = base;
    let total = 0;
    for (let month = 1; month <= months; month++) {
      monthly *= factor;
      total += monthly;
    }
    return [[`Month ${months} revenue`, monthly], ['Total projected revenue', total]];
  },
  variance({ budget, actual }) {
    const difference = actual - budget;
    return [['Actual minus budget', difference], ['Variance as a share of budget',
      budget === 0 ? 'No percentage for a zero budget' : (100 * difference / budget).toLocaleString('en-US', { maximumFractionDigits: 2 }) + '%']];
  },
  cash({ opening, receipts, payments, reserve, months }) {
    const startCents = Math.round(opening * 100);
    const reserveCents = Math.round(reserve * 100);
    const netCents = Math.round(receipts * 100) - Math.round(payments * 100);
    const closing = (startCents + months * netCents) / 100;
    let firstBelow = 'Within reserve throughout';
    if (startCents < reserveCents) {
      firstBelow = 'Opening balance is already below reserve';
    } else {
      for (let month = 1; month <= months; month++) {
        if (startCents + month * netCents < reserveCents) {
          firstBelow = `Month ${month}`;
          break;
        }
      }
    }
    return [['Net cash per month', netCents / 100], [`Month ${months} closing balance`, closing], ['First balance below reserve', firstBelow]];
  }
};

function render() {
  if (!form.reportValidity()) {
    return;
  }
  const values = {};
  for (const input of form.querySelectorAll('input[type="number"]')) {
    values[input.name] = input.valueAsNumber;
  }
  const money = new Intl.NumberFormat('en-US', { style: 'currency', currency: form.elements.currency.value });
  output.replaceChildren();
  for (const [label, value] of scenarios[form.dataset.scenario](values)) {
    const term = document.createElement('dt');
    const detail = document.createElement('dd');
    term.textContent = label;
    detail.textContent = typeof value === 'number' ? money.format(value) : value;
    output.append(term, detail);
  }
}

form.addEventListener('input', () => output.replaceChildren());
form.addEventListener('submit', event => {
  event.preventDefault();
  render();
});
render();
