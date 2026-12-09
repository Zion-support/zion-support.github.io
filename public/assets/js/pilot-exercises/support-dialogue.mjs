const replies = {
  visit: {
    none: 'Where is the site, and what task would you like the technician to help with?',
    partial: 'Thanks for the site details. What date, arrival window and duration should the coordinator check?',
    complete: 'The request is ready for a coordinator to check coverage and access. Which email should receive the written confirmation?',
  },
  part: {
    none: 'Which device needs the replacement, and which part number is on its label?',
    partial: 'Thanks for the part number. Can you confirm the required quantity and delivery city?',
    complete: 'The part number, quantity and delivery city are recorded. Which email should receive the availability and price?',
  },
}
export function nextReply(request, evidence) {
  return replies[request][evidence]
}
if (typeof document !== 'undefined') {
  const form = document.querySelector('#exercise')
  form.addEventListener('submit', event => {
    event.preventDefault()
    document.querySelector('#result').textContent = nextReply(form.elements.request.value, form.elements.evidence.value)
  })
  form.querySelector('fieldset').disabled = false
}
