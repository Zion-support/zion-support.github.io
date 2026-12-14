(() => {
  const languages = document.querySelectorAll('nav.langs a[href]');
  function keepEntry() {
    const hash = location.hash;
    const entry = hash.startsWith('#app-') && document.getElementById(hash.slice(1));
    for (const link of languages) {
      link.hash = entry ? hash : '';
    }
  }
  keepEntry();
  window.addEventListener('hashchange', keepEntry);
})();
