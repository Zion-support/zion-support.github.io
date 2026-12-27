export function compareCompletions(starts, currentRate, proposedRate) {
  const current = Math.round(starts * currentRate / 100)
  const proposed = Math.round(starts * proposedRate / 100)
  return { current, proposed, change: proposed - current }
}
if (typeof document !== 'undefined') {
  const form = document.querySelector('#exercise')
  form.addEventListener('submit', event => {
    event.preventDefault()
    if (!form.reportValidity()) {
      return
    }
    const { current, proposed, change } = compareCompletions(form.elements.starts.valueAsNumber, form.elements.current.valueAsNumber, form.elements.proposed.valueAsNumber)
    const delta = change > 0 ? '+' + change.toLocaleString('en') : change.toLocaleString('en')
    document.querySelector('#result').textContent = `Estimated monthly completions\nCurrent: ${current.toLocaleString('en')}\nProposed: ${proposed.toLocaleString('en')}\nChange: ${delta}`
  })
  form.querySelector('fieldset').disabled = false
}
