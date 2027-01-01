(() => {
  'use strict';
  const normalize = value => String(value || '').trim().toUpperCase();
  function searchRecords(records, query, packageName = '') {
    const term = normalize(query);
    return records.filter(record => !packageName || record.package === packageName).map(record => {
      const codes = [record.code, ...(record.aliases || [])].map(normalize);
      const rank = !term ? 3 : codes.some(code => code === term) ? 0 : codes.some(code => code.startsWith(term)) ? 1 : codes.some(code => code.includes(term)) ? 2 : -1;
      return { record, rank };
    }).filter(hit => hit.rank >= 0).sort((a, b) => a.rank - b.rank || a.record.code.localeCompare(b.record.code, 'en', { numeric: true }) || a.record.package.localeCompare(b.record.package));
  }
  if (typeof module === 'object' && module.exports) { module.exports = { normalize, searchRecords }; return; }
  const $ = window.NexoToolWindows.byId, inspector = $('inspector'), menu = inspector?.querySelector('.tool-menu');
  if (!inspector || !menu || $('utilitiesTool')) return;
  const button = document.createElement('button');
  button.id = 'utilitiesTool'; button.className = 'tool-tab'; button.type = 'button'; button.textContent = 'Utilitários'; button.title = 'Utilitários · consultar memória NAND';
  button.setAttribute('aria-controls', 'utilitiesPane'); button.setAttribute('aria-pressed', 'false'); button.setAttribute('aria-expanded', 'false'); menu.append(button);
  const pane = document.createElement('section');
  pane.id = 'utilitiesPane'; pane.className = 'utilities-panel'; pane.hidden = true; pane.setAttribute('aria-label', 'Utilitários · memória NAND');
  pane.innerHTML = `
    <div class="nand97-heading"><strong>Memória NAND</strong><span>iPhone 8 em diante</span></div>
    <form id="nand97Form" class="nand97-search" role="search">
      <input id="nand97Query" type="search" placeholder="Código da NAND" aria-label="Código da memória NAND" autocomplete="off" autocapitalize="characters" spellcheck="false" maxlength="100" aria-describedby="nand97Status">
      <select id="nand97Package" aria-label="Encapsulamento da NAND"><option value="">Todos</option><option>BGA110</option><option>BGA315</option></select>
    </form>
    <button id="nand97Support" type="button" class="nand97-support-button" aria-haspopup="dialog" aria-controls="nandSupport98"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="1"/><path d="M3 9h18M9 9v11m6-11v11M3 14h18"/></svg>Format / R/W</button>
    <div id="nand97Detail" class="nand97-detail" data-allow-selection hidden></div>
    <div class="nand97-list-wrap"><div id="nand97Empty" class="nand97-empty" hidden></div><ul id="nand97Results" class="nand97-results" aria-label="Códigos de memória NAND"></ul></div>
    <div class="nand97-footer"><span id="nand97Status" role="status" aria-live="polite"></span><button id="nand97Retry" type="button" hidden>Tentar novamente</button><span class="nand97-source">JCID Repair</span></div>`;
  inspector.append(pane);
  const query = $('nand97Query'), packageFilter = $('nand97Package'), results = $('nand97Results'), detail = $('nand97Detail'), status = $('nand97Status'), empty = $('nand97Empty');
  const stateKey = 'nexo-utilities-nand-v1:' + location.pathname.replace(/(?:index\.html)?$/, '');
  let records = null, pending = null, current = null, hits = [], loadError = false;
  try { const saved = JSON.parse(localStorage.getItem(stateKey)); if (saved && typeof saved.query === 'string') query.value = saved.query.slice(0, 100); if (['BGA110', 'BGA315'].includes(saved?.package)) packageFilter.value = saved.package; } catch {}
  function save() { try { localStorage.setItem(stateKey, JSON.stringify({ query: query.value, package: packageFilter.value })); } catch {} }
  function text(tag, className, value) { const node = document.createElement(tag); if (className) node.className = className; node.textContent = value; return node; }
  function choose(record) {
    current = record; detail.replaceChildren(); detail.hidden = !record;
    for (const row of results.children) row.querySelector('button')?.setAttribute('aria-pressed', String(row.dataset.code === record?.code && row.dataset.package === record?.package));
    if (!record) return;
    const main = text('div', 'nand97-detail-main', '');
    main.append(text('strong', 'nand97-code', record.code), text('strong', 'nand97-capacity', record.conflict ? 'Conferir capacidade' : record.capacity));
    detail.append(main, text('p', 'nand97-detail-meta', [record.manufacturer, record.package].filter(Boolean).join(' · ')));
    if (record.conflict) detail.append(text('p', 'nand97-warning', record.capacity));
    for (const note of record.notes || []) detail.append(text('p', record.conflict ? 'nand97-warning' : 'nand97-note', note));
  }
  function render() {
    if (!records) return;
    loadError = false; $('nand97Retry').hidden = true; hits = searchRecords(records, query.value, packageFilter.value); results.replaceChildren();
    empty.hidden = hits.length > 0;
    empty.textContent = hits.length ? '' : 'Código não encontrado. Tente uma parte do código ou outro encapsulamento.';
    const fragment = document.createDocumentFragment();
    for (const { record } of hits) {
      const row = document.createElement('li'); row.dataset.code = record.code; row.dataset.package = record.package;
      const option = document.createElement('button'); option.type = 'button'; option.className = 'nand97-result'; option.setAttribute('aria-pressed', 'false');
      const main = text('span', 'nand97-result-main', ''); main.append(text('span', 'nand97-code', record.code), text('strong', 'nand97-capacity', record.conflict ? 'Conferir' : record.capacity));
      option.append(main, text('span', 'nand97-result-meta', [record.manufacturer, record.package].filter(Boolean).join(' · ')));
      option.addEventListener('click', () => choose(record)); row.append(option); fragment.append(row);
    }
    results.append(fragment);
    const exact = hits.filter(hit => hit.rank === 0);
    choose(exact.length === 1 ? exact[0].record : hits.some(hit => hit.record === current) ? current : null);
    status.textContent = normalize(query.value) ? (hits.length ? `${hits.length} ${hits.length === 1 ? 'resultado' : 'resultados'}${exact.length === 1 ? ' · código exato' : ''}` : 'Nenhum resultado') : `${hits.length} códigos · digite para filtrar`;
    save();
  }
  async function load() {
    if (records) return records;
    if (pending) return pending;
    status.textContent = 'Carregando catálogo…'; empty.hidden = true; $('nand97Retry').hidden = true; pane.setAttribute('aria-busy', 'true');
    pending = (async () => {
      try {
        const response = await fetch(new URL('utilities-nand97.json', document.baseURI));
        if (!response.ok) throw Error('Catalog HTTP ' + response.status);
        const catalog = await response.json();
        if (!Array.isArray(catalog.records) || !catalog.records.length) throw Error('Invalid catalog');
        records = catalog.records.filter(record => typeof record.code === 'string' && typeof record.capacity === 'string' && ['BGA110', 'BGA315'].includes(record.package));
        if (!records.length) throw Error('Empty catalog');
        render(); return records;
      } catch {
        loadError = true; status.textContent = 'Catálogo indisponível'; empty.hidden = false; empty.textContent = 'Não foi possível abrir o catálogo NAND. Tente novamente ou atualize o aplicativo.'; $('nand97Retry').hidden = false; return null;
      } finally { pane.removeAttribute('aria-busy'); pending = null; }
    })();
    return pending;
  }
  function open() {
    if ($('workspace')?.classList.contains('tools-hidden')) $('detailsButton')?.click();
    pane.hidden = false; button.setAttribute('aria-pressed', 'true'); button.setAttribute('aria-expanded', 'true');
    window.dispatchEvent(new CustomEvent('jcid:tool', { detail: 'utilities' }));
    if (records) render(); else void load();
    return true;
  }
  function close() { pane.hidden = true; button.setAttribute('aria-pressed', 'false'); button.setAttribute('aria-expanded', 'false'); }
  button.addEventListener('click', () => pane.hidden ? open() : close());
  query.addEventListener('input', () => { current = null; render(); });
  packageFilter.addEventListener('change', () => { current = null; render(); });
  $('nand97Form').addEventListener('submit', event => { event.preventDefault(); if (hits.length) choose(hits[0].record); else if (loadError) void load(); });
  $('nand97Retry').addEventListener('click', () => void load());
  $('nand97Support').addEventListener('click', () => window.NexoNandSupport98?.open({ code: current?.code || query.value, package: current?.package || packageFilter.value, opener: $('nand97Support') }));
  pane.addEventListener('keydown', event => { if (event.target.matches('input,select')) event.stopPropagation(); });
  window.addEventListener('jcid:tool', event => { if (event.detail !== 'utilities' && !window.NexoToolWindows.independent('utilities')) close(); });
  window.NexoUtilities97 = Object.freeze({ open, close, async search(term, packageName = '') { await load(); return searchRecords(records || [], term, packageName).map(hit => ({ ...hit.record })); } });
})();
