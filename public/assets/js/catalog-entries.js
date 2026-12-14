(() => {
  const languages = document.querySelectorAll('.langs a[href]');
  const categories = document.querySelectorAll('.catalog-jump nav a[href^="#"]');
  const search = document.querySelector('.catalog-search');
  const query = search?.querySelector('input');
  const status = search?.querySelector('output');
  const normalize = value => value.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ß/g, 'ss');

  const groups = Array.from(categories, link => {
    const section = document.getElementById(link.hash.slice(1));
    const cards = Array.from(section.querySelectorAll('.card'), card => ({
      card,
      text: normalize([link.textContent, card.querySelector('h3 a').textContent,
        card.querySelector('p').textContent, card.id.slice(4).replaceAll('-', ' ')].join(' ')),
    }));
    return { section, link, cards };
  });
  const total = groups.reduce((sum, group) => sum + group.cards.length, 0);

  function filter() {
    const terms = normalize(query.value).trim().split(/\s+/);
    let shown = 0;
    for (const { section, link, cards } of groups) {
      let matches = 0;
      for (const { card, text } of cards) {
        card.hidden = !terms.every(term => text.includes(term));
        if (!card.hidden) {
          matches++;
        }
      }
      section.hidden = !matches;
      link.hidden = !matches;
      section.querySelector('p.sub').hidden = matches !== cards.length;
      shown += matches;
    }
    status.textContent = shown ? status.dataset.results + ' · ' + shown + ' / ' + total : status.dataset.empty;
  }

  function keepEntry() {
    const hash = location.hash;
    const target = document.getElementById(hash.slice(1));
    const entry = target && (hash.startsWith('#app-') || groups.some(g => g.section === target));
    if (entry && target.closest('[hidden]') && query) {
      query.value = '';
      filter();
      target.scrollIntoView();
    }
    for (const link of languages) {
      link.hash = entry ? hash : '';
    }
  }

  if (search && groups.length) {
    query.addEventListener('input', filter);
    search.querySelector('button').addEventListener('click', () => {
      query.value = '';
      filter();
      query.focus();
    });
    filter();
    search.hidden = false;
  }
  keepEntry();
  window.addEventListener('hashchange', keepEntry);
})();
