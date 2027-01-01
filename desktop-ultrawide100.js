/* The desktop may move between a notebook display and a 32:9 screen. Use
   the usable window, not the panel's advertised inches or physical pixels. */
(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const ribbon = document.querySelector('.workbench-ribbon');
  const root = document.documentElement, panel = $('documentPanel');
  if (!panel || !ribbon || $('nexoWideModes')) return;
  const wide = matchMedia('(min-width:1800px) and (min-height:470px) and (min-aspect-ratio:8/3) and (pointer:fine)');
  const storage = 'nexo-wide-view-v1';
  let fraction = .5, preferSplit = true, drag = null, next = 0, tick = 0;
  try {
    const saved = JSON.parse(localStorage.getItem(storage));
    if (Number.isFinite(saved?.fraction)) fraction = Math.max(.3, Math.min(.7, saved.fraction));
    preferSplit = saved?.split !== false;
  } catch {}
  const save = () => {
    try { localStorage.setItem(storage, JSON.stringify({split:preferSplit,fraction})); } catch {}
  };
  const icon = path => '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+path+'"/></svg>';
  const controls = document.createElement('div');
  controls.id = 'nexoWideModes';
  controls.hidden = true;
  controls.innerHTML =
    '<div class="wide-views" role="group" aria-label="Visualização da placa">'+
    '<button type="button" data-view="map" aria-controls="canvasWrap" title="Mostrar apenas o mapa 2D">'+icon('M3 4h18v16H3zM7 9h4v6H7zM15 9h2m-2 4h2')+'Mapa 2D</button>'+
    '<button type="button" data-view="both" aria-controls="documentPanel" title="Abrir o mapa e o modelo lado a lado">'+icon('M3 4h18v16H3zM12 4v16')+'2D + 3D</button>'+
    '<button type="button" data-view="model" aria-controls="documentPanel" title="Mostrar apenas a placa em 3D">'+icon('m12 2 9 5v10l-9 5-9-5V7zM3 7l9 5 9-5M12 12v10')+'Só 3D</button></div>'+
    '<button type="button" id="nexoWidePdf" aria-controls="schematicPane">'+icon('M5 3h9l5 5v13H5zM14 3v6h5M8 13h8M8 17h5')+'Esquemático</button>'+
    '<button type="button" id="nexoWideTools" aria-controls="inspector">'+icon('M3 4h18v16H3zM14 4v16m3-12h1m-1 4h1m-1 4h1')+'Ferramentas</button>';
  ribbon.insertBefore(controls, $('searchForm'));
  const views = Array.from(controls.querySelectorAll('[data-view]'));
  const titles = new Map(views.map(button=>[button,button.title]));
  const mapBar = document.createElement('div');
  mapBar.className = 'wide-mapbar';
  mapBar.hidden = true;
  mapBar.innerHTML = '<strong>Mapa 2D</strong><span></span><button type="button" title="Enquadrar o mapa sem alterar a câmera 3D">'+icon('M3 9V3h6m6 0h6v6m0 6v6h-6M9 21H3v-6')+'Enquadrar mapa</button>';
  const mapLabel = mapBar.querySelector('span');
  mapBar.querySelector('button').addEventListener('click', () => window.JCIDBoardView?.fitMap?.());
  const divider = document.createElement('div');
  divider.id = 'nexoWideDivider';
  divider.hidden = true;
  divider.tabIndex = 0;
  divider.setAttribute('role', 'separator');
  divider.setAttribute('aria-label','Divisão entre o mapa 2D e a placa 3D');
  divider.setAttribute('aria-controls','canvasWrap');
  divider.setAttribute('aria-orientation','vertical');
  divider.title = 'Arraste ou use as setas para dividir a tela. Clique duas vezes para centralizar.';
  panel.insertBefore(mapBar, $('canvasWrap'));
  panel.insertBefore(divider, $('canvasWrap').nextSibling);

  const split = () => root.classList.contains('nexo-dual100');
  const active = () => root.classList.contains('nexo-wide100');
  function limits() {
    const room = panel.clientWidth - divider.offsetWidth;
    return {room, min:Math.max(.3,500/room), max:Math.min(.7,1-640/room)};
  }
  function layout() {
    if (!split()) return;
    const {room,min,max} = limits();
    if (room <= 0 || max < min) return;
    const shown = Math.max(min, Math.min(max, fraction));
    const pixels = Math.round(shown*room);
    if (panel.style.getPropertyValue('--wide-map-width') !== pixels+'px')
      panel.style.setProperty('--wide-map-width', pixels+'px');
    for (const [key,value] of Object.entries({min,max,now:shown}))
      divider.setAttribute('aria-value'+key, String(Math.round(value*100)));
    divider.setAttribute('aria-valuetext', 'Mapa '+Math.round(shown*100)+'%, 3D '+(100-Math.round(shown*100))+'%');
  }
  function setFraction(value) {
    const {min,max} = limits();
    if (!split() || !Number.isFinite(value) || min > max) return;
    fraction = Math.max(min, Math.min(max,value));
    layout();
  }
  function apply() {
    tick = 0;
    if (drag) setFraction((next-drag.left-drag.offset)/limits().room);
  }
  function end() {
    if (!drag) return;
    if (tick) { cancelAnimationFrame(tick); apply(); }
    const id = drag.id;
    drag = null;
    panel.classList.remove('wide-resizing');
    if (divider.hasPointerCapture(id)) divider.releasePointerCapture(id);
    save();
  }
  divider.addEventListener('pointerdown', event => {
    if (event.button !== 0 || drag || !split()) return;
    event.preventDefault();
    divider.focus({preventScroll:true});
    drag = {id:event.pointerId, left:panel.getBoundingClientRect().left,
      offset:event.clientX-divider.getBoundingClientRect().left};
    divider.setPointerCapture(event.pointerId);
    panel.classList.add('wide-resizing');
  });
  divider.addEventListener('pointermove', event => {
    if (drag?.id !== event.pointerId) return;
    next = event.clientX;
    if (!tick) tick = requestAnimationFrame(apply);
  });
  for (const name of ['pointerup','pointercancel','lostpointercapture'])
    divider.addEventListener(name, event => { if (drag?.id === event.pointerId) end(); });
  divider.addEventListener('dblclick', () => { setFraction(.5); save(); });
  divider.addEventListener('keydown', event => {
    const step = event.shiftKey ? .1 : .02;
    const shown = parseFloat(divider.getAttribute('aria-valuenow'))/100;
    const value = {ArrowLeft:shown-step,ArrowRight:shown+step,Home:0,End:1,Enter:.5}[event.key];
    if (!Number.isFinite(value)) return;
    event.preventDefault(); event.stopPropagation(); setFraction(value); save();
  });
  function label() {
    if (!split()) return;
    const part = $('statusPart').value, pin = $('statusPad').value, net = $('statusNet').value;
    mapLabel.textContent = [part, pin && 'Pad '+pin, net].filter(Boolean).join('  ·  ') ||
      'Selecione uma peça para localizá-la nas duas vistas';
    mapLabel.title = mapLabel.textContent;
  }
  function sync() {
    const isWide = active(), opened = document.body.classList.contains('nexo-3d-open');
    const entry = $('nexo3DButton');
    const busy = document.body.matches('.source-mode,.board-loading') || !entry;
    const wifi = entry?.classList.contains('wifi-disabled');
    // Reflow using the space left by docked panels. No second renderer,
    // duplicated model, or second set of pointer coordinates is needed.
    const canSplit = isWide && !window.Nexo3DWindow116?.child && panel.clientWidth >= 1160;
    const dual = opened && preferSplit && canSplit;
    if (drag && !dual) end();
    root.classList.toggle('nexo-dual100', dual);
    controls.hidden = !isWide;
    divider.hidden = mapBar.hidden = !dual;
    if (!isWide) return;
    for (const button of views) {
      const mode = button.dataset.view;
      button.disabled = busy || (mode!=='map' && entry.disabled) || (mode==='both' && !canSplit);
      button.title = mode!=='map' && wifi ? entry.title : titles.get(button);
      button.setAttribute('aria-pressed',String(mode===(opened?(dual?'both':'model'):'map')));
    }
    const tools = !$('workspace').classList.contains('tools-hidden');
    const pdf = $('schematicPane'), source = $('schematicTool');
    $('nexoWideTools').setAttribute('aria-expanded',String(tools));
    $('nexoWidePdf').disabled = !source || source.disabled;
    $('nexoWidePdf').title = source?.title || 'Esquemático';
    $('nexoWidePdf').setAttribute('aria-pressed',String(!!pdf && !pdf.hidden && (tools || pdf.classList.contains('floating'))));
    if (dual) { layout(); label(); }
  }
  function detect() {
    const enabled = wide.matches && !root.classList.contains('nexo-mobile94');
    if (enabled !== active()) {
      end();
      root.classList.toggle('nexo-wide100',enabled);
      window.dispatchEvent(new Event('nexo:wide-change'));
    }
    sync();
  }
  controls.addEventListener('click', async event => {
    const button = event.target.closest('button');
    if (!button || button.disabled || !active()) return;
    if (button.id==='nexoWideTools') { $('detailsButton').click(); return; }
    if (button.id==='nexoWidePdf') {
      const pdf = $('schematicPane');
      if (!pdf.hidden && !pdf.classList.contains('floating') && $('workspace').classList.contains('tools-hidden'))
        window.JCIDBoardView?.openTools();
      else $('schematicTool').click();
      return;
    }
    const mode = button.dataset.view;
    if (mode==='map') {
      window.Nexo3D93.close();
      $('boardCanvas').focus({preventScroll:true});
    } else {
      preferSplit = mode==='both';
      save();
      if (!window.Nexo3D93.isOpen()) await window.Nexo3D93.open();
    }
    sync();
  });
  const observer = new MutationObserver(sync);
  for (const [id,attrs] of [['schematicPane',['hidden','class']],['schematicTool',['disabled','title']],['nexo3DButton',['disabled','class','title']]])
    if ($(id)) observer.observe($(id),{attributes:true,attributeFilter:attrs});
  observer.observe(document.body,{attributes:true,attributeFilter:['class']});
  new ResizeObserver(sync).observe(panel);
  for (const event of ['jcid:panels','nexo:3d-visibility','nexus:session-ready']) window.addEventListener(event,sync);
  for (const event of ['jcid:selection','jcid:boardchange']) window.addEventListener(event,label);
  window.addEventListener('nexo:pwa-mode', detect);
  wide.addEventListener('change', detect);
  detect();
})();
