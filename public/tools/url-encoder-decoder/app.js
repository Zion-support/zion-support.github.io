(() => {
  'use strict';

  const form = document.getElementById('url-form');
  const controls = document.getElementById('url-controls');
  const scope = document.getElementById('url-scope');
  const input = document.getElementById('url-input');
  const output = document.getElementById('url-output');
  const convert = document.getElementById('convert');
  const copy = document.getElementById('copy-result');
  const error = document.getElementById('tool-error');
  const status = document.getElementById('result-status');
  const help = document.getElementById('scope-help');

  const descriptions = {
    component: 'Encode reserved characters in one value. When decoding, a literal + stays a +.',
    full: 'Keep URL delimiters such as : / ? & = and #. Decoding also preserves percent-encoded reserved delimiters.',
    query: 'Convert each key and value separately, preserving & between fields. Decode + as a space. Omit a leading ?; use one query per line.',
  };
  const examples = {
    component: 'São Paulo + café & tea',
    full: 'https://example.com/search?q=São Paulo&language=pt#results',
    query: 'name=John Doe&email=user@example.com&city=São Paulo',
  };

  // Same field conversion as tools/url-encoder-decoder/query.ts (PR #72905).
  // The public page is exported as static files, independently of the React tool.
  function transformQuery(value, mode) {
    const transform = mode === 'encode'
      ? encodeURIComponent
      : part => decodeURIComponent(part.replace(/\+/g, ' '));

    return value.split('\n').map(line => line.split('&').map(pair => {
      const separator = pair.indexOf('=');
      if (separator === -1) {
        return transform(pair);
      }
      return `${transform(pair.slice(0, separator))}=${transform(pair.slice(separator + 1))}`;
    }).join('&')).join('\n');
  }

  function transform(value, mode, type) {
    if (type === 'query') {
      return transformQuery(value, mode);
    }
    if (type === 'full') {
      return mode === 'encode' ? encodeURI(value) : decodeURI(value);
    }
    return mode === 'encode' ? encodeURIComponent(value) : decodeURIComponent(value);
  }

  function operation() {
    return form.querySelector('input[name="operation"]:checked').value;
  }

  function clearResult() {
    output.value = '';
    copy.disabled = true;
    error.hidden = true;
    error.textContent = '';
    input.removeAttribute('aria-invalid');
    status.textContent = '';
  }

  function updateOptions() {
    clearResult();
    convert.textContent = operation() === 'encode' ? 'Encode text' : 'Decode text';
    help.textContent = descriptions[scope.value];
  }

  form.addEventListener('submit', event => {
    event.preventDefault();
    clearResult();
    if (input.value === '') {
      status.textContent = 'Paste text or load an example to begin.';
      input.focus();
      return;
    }
    try {
      output.value = transform(input.value, operation(), scope.value);
      copy.disabled = false;
      status.textContent = 'Result ready. Copy or select the result.';
    } catch {
      error.textContent = operation() === 'decode'
        ? 'Cannot decode this text. Check percent escapes (such as %20) and valid UTF-8 characters.'
        : 'Cannot encode this text. Check for incomplete Unicode characters.';
      error.hidden = false;
      input.setAttribute('aria-invalid', 'true');
      input.focus();
    }
  });

  input.addEventListener('input', clearResult);
  scope.addEventListener('change', updateOptions);
  form.querySelectorAll('input[name="operation"]').forEach(radio => {
    radio.addEventListener('change', updateOptions);
  });
  document.getElementById('load-example').addEventListener('click', () => {
    clearResult();
    const example = examples[scope.value];
    input.value = operation() === 'decode' ? transform(example, 'encode', scope.value) : example;
    status.textContent = 'Example loaded. Convert it to see the result.';
    input.focus();
  });
  form.addEventListener('reset', event => {
    event.preventDefault();
    input.value = '';
    clearResult();
    input.focus();
  });
  copy.addEventListener('click', async () => {
    const value = output.value;
    try {
      await navigator.clipboard.writeText(value);
      if (output.value === value) {
        status.textContent = 'Result copied.';
      }
    } catch {
      if (output.value === value) {
        output.focus();
        output.select();
        status.textContent = 'Copy is unavailable. The result is selected so you can copy it manually.';
      }
    }
  });

  controls.disabled = false;
})();
