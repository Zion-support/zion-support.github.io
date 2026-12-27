(() => {
  'use strict';

  const form = document.getElementById('json-form');
  const controls = document.getElementById('json-controls');
  const input = document.getElementById('json-input');
  const output = document.getElementById('json-output');
  const result = document.getElementById('json-result');
  const error = document.getElementById('tool-error');
  const status = document.getElementById('result-status');
  const copy = document.getElementById('copy-result');
  const portuguese = document.documentElement.lang.toLowerCase().startsWith('pt');
  const messages = portuguese ? {
    empty: 'Cole um JSON ou carregue o exemplo fictício.',
    large: 'Use um JSON de até 1 MiB de texto.',
    deep: 'Use até 100 níveis de estrutura para formatar com indentação.',
    invalid: 'JSON inválido. Confira aspas duplas, vírgulas, colchetes e chaves.',
    formatted: 'JSON válido e formatado. Os valores originais foram preservados.',
    minified: 'JSON válido e minificado. Os valores originais foram preservados.',
    copied: 'Resultado copiado.',
    manual: 'Selecionei o resultado. Copie manualmente pelo teclado ou pelo menu do dispositivo.',
    cleared: 'Entrada e resultado limpos.',
    example: 'Exemplo fictício carregado. Escolha Formatar ou Minificar.',
  } : {
    empty: 'Paste JSON or load the fictional example.',
    large: 'Use JSON with up to 1 MiB of text.',
    deep: 'Use up to 100 levels of nesting for indented formatting.',
    invalid: 'Invalid JSON. Check double quotes, commas, brackets and braces.',
    formatted: 'Valid JSON formatted. The original values were preserved.',
    minified: 'Valid JSON minified. The original values were preserved.',
    copied: 'Result copied.',
    manual: 'The result is selected. Copy it manually using your keyboard or device menu.',
    cleared: 'Input and result cleared.',
    example: 'Fictional example loaded. Choose Format or Minify.',
  };
  const maximumBytes = 1024 * 1024;
  const indentation = 2;
  const maximumDepth = 100;
  const example = '{"requestId":"DEMO-014","assetId":"SW-DEMO-01","status":"pending_review","checks":["scope","site_access"],"approved":false}';

  function resetResult() {
    output.value = '';
    result.hidden = true;
    copy.disabled = true;
    error.textContent = '';
    error.hidden = true;
    input.removeAttribute('aria-invalid');
    status.textContent = '';
  }

  function showError(message) {
    error.textContent = message;
    error.hidden = false;
    input.setAttribute('aria-invalid', 'true');
    input.focus();
  }

  function formatTokens(tokens) {
    let depth = 0;
    const parts = [];
    const line = () => '\n' + ' '.repeat(depth * indentation);
    tokens.forEach((token, index) => {
      if (token === '{' || token === '[') {
        parts.push(token);
        depth += 1;
        if (depth > maximumDepth) {
          throw new RangeError(messages.deep);
        }
        if (tokens[index + 1] !== '}' && tokens[index + 1] !== ']') {
          parts.push(line());
        }
      } else if (token === '}' || token === ']') {
        depth -= 1;
        if (tokens[index - 1] !== '{' && tokens[index - 1] !== '[') {
          parts.push(line());
        }
        parts.push(token);
      } else if (token === ',') {
        parts.push(',', line());
      } else if (token === ':') {
        parts.push(': ');
      } else {
        parts.push(token);
      }
    });
    return parts.join('');
  }

  function convert(minify) {
    resetResult();
    const value = input.value;
    if (!value.trim()) {
      showError(messages.empty);
      return;
    }
    if (new Blob([value]).size > maximumBytes) {
      showError(messages.large);
      return;
    }
    try {
      // Validate syntax only. Rendering parsed objects would round large numbers
      // and discard repeated keys, so preserve the original lexical tokens.
      JSON.parse(value);
      const tokens = value.match(/"(?:\\.|[^"\\])*"|-?(?:0|[1-9]\d*)(?:\.\d+)?(?:[eE][+-]?\d+)?|true|false|null|[{}[\]:,]/g);
      output.value = minify ? tokens.join('') : formatTokens(tokens);
      result.hidden = false;
      copy.disabled = false;
      status.textContent = minify ? messages.minified : messages.formatted;
    } catch (failure) {
      showError(failure instanceof RangeError ? messages.deep : messages.invalid);
    }
  }

  form.addEventListener('submit', event => {
    event.preventDefault();
    convert(false);
  });
  document.getElementById('minify').addEventListener('click', () => convert(true));
  input.addEventListener('input', resetResult);
  document.getElementById('load-example').addEventListener('click', () => {
    resetResult();
    input.value = example;
    status.textContent = messages.example;
    input.focus();
  });
  form.addEventListener('reset', event => {
    event.preventDefault();
    input.value = '';
    resetResult();
    status.textContent = messages.cleared;
    input.focus();
  });
  copy.addEventListener('click', async () => {
    if (!output.value) {
      return;
    }
    const currentResult = output.value;
    try {
      await navigator.clipboard.writeText(currentResult);
      if (output.value === currentResult) {
        status.textContent = messages.copied;
      }
    } catch {
      if (output.value === currentResult) {
        output.focus();
        output.select();
        status.textContent = messages.manual;
      }
    }
  });
  controls.disabled = false;
})();
