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

  let readingGroup = null;
  let scrollTimer;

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
      link.hash = entry ? hash : !hash && readingGroup && !readingGroup.hidden ? readingGroup.id : '';
    }
  }

  function trackReadingGroup() {
    // Language links live at the top and bottom. Moving keyboard focus to a
    // selector, or returning to the top, is not reading another category.
    if (location.hash || window.scrollY <= 0 ||
        Array.from(languages).includes(document.activeElement)) {
      return;
    }
    const height = window.innerHeight;
    let best = null;
    for (const { section } of groups) {
      if (section.hidden) {
        continue;
      }
      const { top, bottom } = section.getBoundingClientRect();
      const overlap = Math.min(height, bottom) - Math.max(0, top);
      if (overlap <= 0) {
        continue;
      }
      const centered = top <= height / 2 && bottom >= height / 2;
      if (!best || (centered && !best.centered) || (centered === best.centered && overlap > best.overlap)) {
        best = { section, centered, overlap };
      }
    }
    if (best) {
      readingGroup = best.section;
      keepEntry();
    }
  }

  if (search && groups.length) {
    query.addEventListener('input', () => {
      filter();
      if (!location.hash) {
        keepEntry();
      }
    });
    search.querySelector('button').addEventListener('click', () => {
      query.value = '';
      filter();
      if (!location.hash) {
        keepEntry();
      }
      query.focus();
    });
    filter();
    search.hidden = false;
  }
  keepEntry();
  window.addEventListener('hashchange', keepEntry);
  window.addEventListener('pageshow', keepEntry);
  if (languages.length && groups.length) {
    window.addEventListener('scroll', () => {
      window.clearTimeout(scrollTimer);
      scrollTimer = window.setTimeout(trackReadingGroup, 100);
    }, { passive: true });
  }
})();
