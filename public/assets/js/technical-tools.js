// All inputs stay on the page. Match clauses only, never execute user text.
(() => {
  const clear = document.querySelector('#clear');
  const sql = document.querySelector('#sql');
  if (sql) {
    const input = document.querySelector('#q');
    const out = document.querySelector('#out');
    const hints = document.querySelector('#rules').content.querySelectorAll('li');
    const rules = [
      ['SELECT DISTINCT', /\bselect\s+distinct\b/i],
      ['SELECT', /\bselect\b/i],
      ['SELECT *', /\bselect\s*\*/i],
      ['LEFT JOIN', /\bleft\s+(?:outer\s+)?join\b/i],
      ['RIGHT JOIN', /\bright\s+(?:outer\s+)?join\b/i],
      ['JOIN', /\bjoin\b/i],
      ['WHERE', /\bwhere\b/i],
      ['GROUP BY', /\bgroup\s+by\b/i],
      ['HAVING', /\bhaving\b/i],
      ['ORDER BY', /\border\s+by\b/i],
      ['LIMIT', /\blimit\b/i],
      ["LIKE '%…'", /\blike\s*'%/i],
      ['NOT IN', /\bnot\s+in\s*\(/i],
      ['UNION', /\bunion\b(?!\s+all\b)/i],
      ['(SELECT …)', /\(\s*select\b/i]
    ];
    function explain() {
      const text = input.value.trim();
      // Skip common quoted strings, identifiers and comments in this keyword aid.
      const clean = text.replace(/--[^\r\n]*|\/\*[\s\S]*?\*\/|'(?:''|[^'])*'|"(?:""|[^"])*"/g,
        token => token.startsWith("'%") ? "'%'" : ' ');
      const items = [];
      rules.forEach(([name, pattern], i) => {
        if (!pattern.test(clean)) { return; }
        const row = document.createElement('li');
        const keyword = document.createElement('code');
        keyword.textContent = name;
        row.append(keyword, ' ', hints[i].textContent);
        items.push(row);
      });
      if (!items.length) {
        const row = document.createElement('li');
        row.textContent = text ? out.dataset.unknown : out.dataset.empty;
        items.push(row);
      }
      out.replaceChildren(...items);
    }
    input.addEventListener('input', () => out.replaceChildren());
    document.querySelector('#explain').addEventListener('click', explain);
    document.querySelector('#example').addEventListener('click', () => {
      input.value = document.querySelector('#demo').textContent;
      explain();
    });
    clear.addEventListener('click', () => {
      input.value = '';
      out.replaceChildren();
      input.focus();
    });
    sql.hidden = false;
    return;
  }

  const checks = document.querySelector('#checks');
  const boxes = Array.from(checks.querySelectorAll('input'));
  const score = document.querySelector('#score');
  const output = score.querySelector('output');
  const progress = score.querySelector('progress');
  function update() {
    const count = boxes.filter(box => box.checked).length;
    const next = boxes.find(box => !box.checked);
    const comment = next ? output.dataset.next + ' — ' + next.nextElementSibling.textContent : output.dataset.done;
    progress.value = count;
    output.textContent = count + ' / ' + boxes.length + ' · ' + Math.round(count * 100 / boxes.length) + '% · ' + comment;
  }
  checks.addEventListener('change', update);
  clear.addEventListener('click', () => {
    boxes.forEach(box => { box.checked = false; });
    update();
    boxes[0].focus();
  });
  window.addEventListener('pageshow', update);
  score.hidden = false;
  update();
})();
