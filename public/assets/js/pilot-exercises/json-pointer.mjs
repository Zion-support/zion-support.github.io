export function selectValue(source, path) {
  let value = JSON.parse(source)
  if (path === '') {
    return value
  }
  if (!path.startsWith('/')) {
    throw new Error('Start the pointer with / or leave it empty to select the full document.')
  }
  for (const part of path.slice(1).split('/')) {
    if (/~(?![01])/.test(part)) {
      throw new Error('Use ~0 for a tilde and ~1 for a slash in a key.')
    }
    const key = part.replaceAll('~1', '/').replaceAll('~0', '~')
    if (value === null || typeof value !== 'object' ||
        (Array.isArray(value) && !/^(0|[1-9][0-9]*)$/.test(key)) ||
        !Object.hasOwn(value, key)) {
      throw new Error('This path does not select a value in the input.')
    }
    value = value[key]
  }
  return value
}
if (typeof document !== 'undefined') {
  const form = document.querySelector('#exercise')
  form.addEventListener('submit', event => {
    event.preventDefault()
    const result = document.querySelector('#result')
    try {
      result.textContent = JSON.stringify(selectValue(form.elements.sample.value, form.elements.pointer.value), null, 2)
    } catch (error) {
      result.textContent = error instanceof SyntaxError ? 'The input is not valid JSON. Check the quotes, commas and brackets.' : error.message
    }
  })
  form.querySelector('fieldset').disabled = false
}
