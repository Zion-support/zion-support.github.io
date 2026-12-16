/* Add the shared navigation and footer on pages that omit them. */
(function () {
  if (window.__zionShell) {
    return;
  }
  window.__zionShell = true;

  function element(tag, className, label) {
    var node = document.createElement(tag);
    if (className) {
      node.className = className;
    }
    if (label) {
      node.textContent = label;
    }
    return node;
  }

  function link(href, label, className) {
    var anchor = element('a', className, label);
    anchor.setAttribute('href', href);
    return anchor;
  }

  function ensureCss() {
    var sheets = document.querySelectorAll('link[rel="stylesheet"]');
    if (Array.prototype.some.call(sheets, function (sheet) {
      return /\/assets\/css\/site\.css/.test(sheet.getAttribute('href') || '');
    })) {
      return;
    }
    var style = document.createElement('link');
    style.rel = 'stylesheet';
    style.href = '/assets/css/site.css';
    document.head.appendChild(style);
  }

  function hide(node) {
    node.hidden = true;
    node.style.display = 'none';
  }

  function buildHeader(pt, discovery) {
    var fragment = document.createDocumentFragment();
    fragment.appendChild(link('#conteudo', pt ? 'Ir para o conteúdo' : 'Skip to content', 'skip'));
    var header = element('header', 'nav');
    var wrap = element('div', 'wrap navin');
    wrap.appendChild(link(pt ? '/' : '/en/', 'Zion Tech Group', 'brand'));
    var nav = element('nav', 'links');
    nav.setAttribute('aria-label', pt ? 'Principal' : 'Primary');
    var button = element('button', 'menu', '☰');
    button.type = 'button';
    button.setAttribute('aria-expanded', 'false');
    button.setAttribute('aria-label', pt ? 'Abrir menu' : 'Open menu');
    button.addEventListener('click', function () {
      var open = nav.classList.toggle('open');
      button.setAttribute('aria-expanded', String(open));
      button.setAttribute('aria-label', open ? (pt ? 'Fechar menu' : 'Close menu') : (pt ? 'Abrir menu' : 'Open menu'));
    });
    wrap.appendChild(button);
    [
      ['/services/', pt ? 'Serviços' : 'Services'], ['/plans/', pt ? 'Planos' : 'Plans'],
      ['/autonomous-ai-agents/', pt ? 'Agentes' : 'Agents'], [discovery, 'Discovery'],
      ['/field-services/', 'Field'], ['/offers/', pt ? 'Ofertas' : 'Offers'],
      ['/cases/', pt ? 'Casos' : 'Cases'], ['/contact/', pt ? 'Contato' : 'Contact'], ['/blog/', 'Blog']
    ].forEach(function (item) { nav.appendChild(link(item[0], item[1])); });
    nav.appendChild(link(discovery, pt ? 'Discovery gratuito' : 'Free Discovery', 'cta'));
    var languages = element('span', 'langsw');
    languages.setAttribute('aria-label', pt ? 'Idioma' : 'Language');
    [['/', 'PT'], ['/en/', 'EN'], ['/es/', 'ES'], ['/fr/', 'FR']].forEach(function (item) {
      languages.appendChild(link(item[0], item[1]));
    });
    nav.appendChild(languages);
    wrap.appendChild(nav);
    header.appendChild(wrap);
    fragment.appendChild(header);
    return fragment;
  }

  function buildFooter(pt, discovery) {
    var footer = element('footer');
    var sections = element('div', 'wrap foot');
    var groups = [
      [pt ? 'Empresa' : 'Company', [['/about/', pt ? 'Sobre' : 'About'], ['/cases/', pt ? 'Casos' : 'Cases'], ['/contact/', pt ? 'Contato' : 'Contact'], ['/status-page/', 'Status']]],
      [pt ? 'Oferta' : 'Offer', [['/plans/', pt ? 'Planos' : 'Plans'], [discovery, pt ? 'Discovery gratuito' : 'Free Discovery'], ['/offers/', pt ? 'Ofertas' : 'Offers'], ['/field-services/', 'Field']]],
      [pt ? 'Recursos' : 'Resources', [['/blog/', 'Blog'], ['/autonomous-ai-agents/', pt ? 'Agentes' : 'Agents'], ['/telegram/', 'Telegram'], ['/finops-consulting/', 'FinOps']]],
      ['Legal', [[pt ? '/privacidade/' : '/privacy/', pt ? 'Privacidade' : 'Privacy'], ['/terms/', pt ? 'Termos' : 'Terms'], ['/cookies/', 'Cookies'], ['mailto:kleber@ziontechgroup.com', 'kleber@ziontechgroup.com']]]
    ];
    groups.forEach(function (group) {
      var column = element('div');
      column.appendChild(element('h3', '', group[0]));
      group[1].forEach(function (item) { column.appendChild(link(item[0], item[1])); });
      sections.appendChild(column);
    });
    footer.appendChild(sections);
    var wrap = element('div', 'wrap');
    var details = element('p', 'muted', 'Zion Tech Group · ');
    details.appendChild(link('https://wa.me/5511976140076', 'WhatsApp +55 11 97614-0076'));
    details.appendChild(document.createTextNode(' · 364 E Main St STE 1008, Middletown, DE 19709'));
    wrap.appendChild(details);
    footer.appendChild(wrap);
    return footer;
  }

  function inject() {
    ensureCss();
    Array.prototype.forEach.call(document.querySelectorAll('nav.top'), hide);
    var pt = (document.documentElement.lang || '').toLowerCase().indexOf('pt') === 0;
    var discovery = pt ? '/pt/discovery/#dq' : '/en/discovery/#dq';
    if (!document.querySelector('header.nav')) {
      document.body.insertBefore(buildHeader(pt, discovery), document.body.firstChild);
    }
    if (!document.querySelector('footer .foot')) {
      Array.prototype.forEach.call(document.querySelectorAll('footer'), hide);
      document.body.appendChild(buildFooter(pt, discovery));
    }
    var main = document.querySelector('main');
    if (main && !document.getElementById('conteudo')) {
      main.id = 'conteudo';
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', inject);
  } else {
    inject();
  }
})();
