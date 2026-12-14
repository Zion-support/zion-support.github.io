(() => {
  const languages = document.querySelectorAll('.langs a[href]');
  const search = document.getElementById('catalog-search');
  const input = search?.querySelector('input');
  const status = search?.querySelector('[role="status"]');
  const fold = text => text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/ß/g, 'ss');
  const groups = [...document.querySelectorAll('#catalog-finder nav a')].map(link => {
    const section = document.getElementById(link.hash.slice(1));
    const cards = [...section.querySelectorAll('.card[id^="app-"]')].map(card => ({
      card, text: fold([link.textContent, card.querySelector('h3 a').textContent,
        card.querySelector('p').textContent, card.id.slice(4).replaceAll('-', ' ')].join(' '))
    }));
    const counter = section.querySelector('.sub');
    return { link, section, cards, counter, label: counter.textContent };
  });

  function filter() {
    const terms = fold(input.value.trim()).split(/\s+/);
    let total = 0;
    for (const {link, section, cards, counter, label} of groups) {
      let count = 0;
      for (const {card, text} of cards) {
        card.hidden = !terms.every(term => text.includes(term));
        if (!card.hidden) count += 1;
      }
      section.hidden = link.hidden = count === 0;
      counter.textContent = count === cards.length ? label : label.replace(/\d+$/, String(count));
      total += count;
    }
    status.textContent = total ? status.dataset.count + ' · ' + total : status.dataset.none;
  }

  function keepEntry() {
    const hash = location.hash;
    const target = document.getElementById(hash.slice(1));
    const linked = target && (target.matches('.card[id^="app-"]') || groups.some(g => g.section === target));
    if (linked && target.closest('[hidden]') && input) {
      input.value = '';
      filter();
      target.scrollIntoView();
    }
    for (const link of languages) link.hash = linked ? hash : '';
  }

  if (input && status && groups.length) {
    search.hidden = false;
    input.addEventListener('input', filter);
    search.querySelector('button').addEventListener('click', () => {
      input.value = '';
      filter();
      input.focus();
    });
    filter();
  }
  keepEntry();
  window.addEventListener('hashchange', keepEntry);
})();
