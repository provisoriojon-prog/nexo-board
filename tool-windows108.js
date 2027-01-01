/* Move the existing controls between the inspector, a floating frame and a
   same-origin browser window. One live controller and one board per tool. */
(() => {
  'use strict';
  const tools = [
    ['netcolor', 'netcolor', 'Netcolor', 'netcolorColorDialog'],
    ['rffe', 'rffe', 'RFFE', 'rffeEspDialog'],
    ['i2c', 'i2c', 'I2C'],
    ['icvalues', 'icValues', 'Valores IC', 'icSmbDialog'],
    ['components', 'componentSearch', 'Buscar componentes'],
    ['boardEditor', 'boardEditor', 'Editor de placas'],
    ['studies', 'studies', 'Notas'],
    ['function-studies', 'functionStudies', 'Estudos'],
    ['utilities', 'utilities', 'Utilitários', 'nandSupport98']
  ];
  const inspector = document.getElementById('inspector');
  const schematic = document.getElementById('schematicPane');
  const records = new Map(), external = new Set();
  const key = 'nexo-tool-windows-108';
  let bounds = {}, poll = 0, adjusting = 0, leaving = false;
  try { bounds = JSON.parse(localStorage.getItem(key)) || {}; } catch {}
  function byId(id) {
    const local = document.getElementById(id);
    if (local) return local;
    for (const rec of external) {
      const found = rec.doc.getElementById(id);
      if (found && (rec.pane.contains(found) || rec.dialog?.contains(found))) return found;
    }
    return null;
  }
  function independent(name) {
    const rec = records.get(name);
    return !!rec && rec.mode !== 'dock' && !rec.pane.hidden;
  }
  window.NexoToolWindows = Object.freeze({byId, independent, openInspector, detach});

  const limit = (x, lo, hi) => Math.max(lo, Math.min(x, hi));
  function save(rec) {
    if (!rec.frame || rec.frame.hidden || !rec.frame.clientWidth) return;
    const {left, top, width, height} = rec.frame.getBoundingClientRect();
    bounds[rec.name] = {left, top, width, height};
    try { localStorage.setItem(key, JSON.stringify(bounds)); } catch {}
  }
  function size() {
    const area = inspector.closest('.workspace').getBoundingClientRect();
    return {width:area.width || innerWidth, height:document.documentElement.clientHeight || innerHeight};
  }
  function layout(rec, left, top, width, height) {
    const room = size(), f = rec.frame;
    const w = limit(width, Math.min(288,room.width-12), room.width-12);
    const h = limit(height, Math.min(230,room.height-12), room.height-12);
    Object.assign(f.style,{width:w+'px', height:h+'px', left:limit(left,6,room.width-w-6)+'px',
      top:limit(top,6,room.height-h-6)+'px'});
  }
  function relayout() {
    if (adjusting) return;
    adjusting = requestAnimationFrame(() => {
      adjusting = 0;
      for (const rec of records.values()) if (rec.frame) {
        const f = rec.frame;
        layout(rec, f.offsetLeft, f.offsetTop, f.offsetWidth, f.offsetHeight);
      }
    });
  }
  function raise(frame) {
    if (!frame) return;
    const list = Array.from(inspector.querySelectorAll(':scope > .tool-frame108, :scope > #schematicPane.floating:not([hidden])'));
    const others = list.filter(x=>x!==frame).sort((a,b)=>Number(a.style.zIndex)-Number(b.style.zIndex));
    others.push(frame);
    others.forEach((el,i)=>el.style.zIndex=String(202+i));
  }
  function front(rec) {
    if (rec.popup) { try { rec.popup.focus(); } catch {} }
    else if (rec.frame) { raise(rec.frame); rec.bar.focus({preventScroll:true}); }
  }
  function label(button, text, title = text) {
    button.setAttribute('aria-label',text);
    button.title = title;
  }
  function reflect(rec) {
    const {tab, mode, bar, pane, float, separate, name, title} = rec;
    bar.hidden = pane.hidden;
    bar.dataset.mode = mode;
    bar.tabIndex = mode === 'float' ? 0 : -1;
    tab.dataset.windowMode = mode;
    if (mode === 'dock') {
      tab.title = rec.titleBefore;
      tab.setAttribute('aria-controls',pane.id);
      rec.notice.hidden = true;
    } else {
      tab.title = 'Mostrar janela de '+title;
      if (mode === 'popup') tab.removeAttribute('aria-controls');
    }
    separate.hidden = mode === 'popup';
    label(float, mode==='dock' ? 'Abrir janela flutuante de '+title : 'Encaixar '+title+' na barra de ferramentas',
      mode==='dock' ? 'Abrir janela flutuante' : 'Encaixar na barra de ferramentas');
    float.replaceChildren((mode==='dock' ? rec.floatIcon : rec.dockIcon).cloneNode(true));
    if (mode==='popup') float.append('Encaixar');
    if (name==='function-studies') window.dispatchEvent(new Event('jcid:panels'));
  }
  function announce(rec) {
    reflect(rec);
    window.dispatchEvent(new CustomEvent('nexo:tool-window',{detail:{name:rec.name,mode:rec.mode}}));
  }
  // Detaching a node may reset scroll offsets. Avoid traversing the thousands
  // of cells in the lists or taking snapshots of the board.
  function move(rec, host, before = null) {
    const {bar,pane} = rec;
    const saved = [pane,...pane.querySelectorAll('div,section,select,textarea,ul')].filter(x=>x.scrollTop||x.scrollLeft)
      .map(x=>[x,x.scrollLeft,x.scrollTop]);
    host.insertBefore(bar,before);
    host.insertBefore(pane,before);
    for (const [el,x,y] of saved) {el.scrollLeft=x;el.scrollTop=y;}
  }
  function unframe(rec) {
    if (!rec.frame) return;
    rec.stopDrag?.();
    rec.frame.remove();
    rec.frame = null;
  }
  function restore(rec, action) {
    if (rec.mode==='dock' || rec.returning) return;
    rec.returning = true;
    const popup = rec.popup, wasOpen = rec.dialog?.open;
    try {
      save(rec);
      external.delete(rec);
      if (!external.size) {clearInterval(poll);poll=0;}
      rec.popup=null;rec.doc=null;
      if (popup && rec.dialog) {
        if (wasOpen) rec.dialog.close();
        rec.dialogHome.after(rec.dialog);
      }
      rec.mode='dock';
      move(rec, inspector, rec.home.nextSibling);
      unframe(rec);
      // A window close closes just this tool. Dock is the only action that
      // replaces the currently docked panel.
      if (action==='dock' && !rec.pane.hidden) {
        window.dispatchEvent(new CustomEvent('jcid:tool',{detail:rec.name}));
        window.JCIDBoardView.openTools();
      } else if (!rec.pane.hidden) {
        rec.tab.click();
      }
      announce(rec);
      if (action==='dock' && !leaving) rec.float.focus({preventScroll:true});
      if (wasOpen && rec.dialog.isConnected && !leaving) rec.dialog.showModal();
    } finally {
      rec.returning = false;
      if (action!=='gone' && popup && !popup.closed) {try {popup.close();} catch {}}
    }
  }
  function close(rec) {
    if (rec.mode==='dock') rec.tab.click();
    else restore(rec,'close');
  }
  function movable(rec, handle, resize) {
    let drag;
    const end = () => {
      if (!drag) return;
      const id=drag.id;
      drag=null;rec.stopDrag=null;
      if (handle.hasPointerCapture(id)) handle.releasePointerCapture(id);
      save(rec);
    };
    handle.addEventListener('pointerdown',e=>{
      if (!rec.frame || e.button!==0 || !e.isPrimary || (!resize&&e.target.closest('button'))) return;
      e.preventDefault();
      const f = rec.frame;
      drag = {id:e.pointerId,x:e.clientX,y:e.clientY,l:f.offsetLeft,t:f.offsetTop,w:f.offsetWidth,h:f.offsetHeight,
        scale:f.getBoundingClientRect().width/f.offsetWidth||1};
      rec.stopDrag=end;
      handle.setPointerCapture(e.pointerId);
      handle.focus({preventScroll:true});
    });
    handle.addEventListener('pointermove',e=>{
      if (!drag || drag.id!==e.pointerId || !rec.frame) return;
      const {x,y,l,t,w,h,scale}=drag,dx=(e.clientX-x)/scale,dy=(e.clientY-y)/scale;
      if (resize) layout(rec,l,t,Math.min(w+dx,size().width-l-6),Math.min(h+dy,size().height-t-6));
      else layout(rec,l+dx,t+dy,w,h);
    });
    for(const event of ['pointerup','pointercancel','lostpointercapture']) handle.addEventListener(event,end);
    handle.addEventListener('keydown',e=>{
      if (!rec.frame || e.target!==handle) return;
      const step=e.shiftKey?40:10, f=rec.frame;
      const dx=({'ArrowLeft':-1,'ArrowRight':1}[e.key]||0)*step;
      const dy=({'ArrowUp':-1,'ArrowDown':1}[e.key]||0)*step;
      if (!dx&&!dy) return;
      e.preventDefault();e.stopPropagation();
      layout(rec,f.offsetLeft+(resize?0:dx),f.offsetTop+(resize?0:dy),
        f.offsetWidth+(resize?dx:0),f.offsetHeight+(resize?dy:0));
      save(rec);
    });
  }
  function floating(rec) {
    if (rec.mode!=='dock') return;
    const frame = document.createElement('div');
    frame.className='tool-frame108 floating';
    frame.setAttribute('role','dialog');frame.setAttribute('aria-label',rec.title);
    const grip=document.createElement('button');
    grip.type='button';grip.className='tool-grip108';
    label(grip,'Redimensionar janela de '+rec.title,'Redimensionar com o mouse ou as setas');
    const {width,height}=size();
    const saved=bounds[rec.name], n=inspector.querySelectorAll(':scope > .tool-frame108').length;
    const w=Math.min(width*.6,Math.max(400, Math.min(640,width*.26)));
    const h=Math.min(780,height*.79);
    rec.frame=frame;rec.mode='float';
    inspector.append(frame);move(rec,frame);frame.append(grip);
    movable(rec,grip,true);
    if (saved && ['left','top','width','height'].every(k=>Number.isFinite(saved[k]))) {
      layout(rec,saved.left,saved.top,saved.width,saved.height);
    } else {
      const left=width>1500 ? Math.max(12,width-inspector.offsetWidth-w-24) : (width-w)*.5;
      layout(rec,left-(n%6)*30,(height-h)*.42+(n%6)*26,w,h);
    }
    announce(rec);front(rec);
  }
  const bodyFlags=['source-mode','board-loading','nexo-study3d-active','nexus-story83-active'];
  function syncStyle(rec) {
    const doc=rec.doc;
    if (!doc) return;
    for (const flag of bodyFlags) doc.body.classList.toggle(flag,document.body.classList.contains(flag));
    const sample=getComputedStyle(rec.tab);
    doc.documentElement.style.setProperty('--window-font108',sample.fontSize);
  }
  // Use the already loaded project styles, also when the PWA is offline.
  // A new about:blank window has no service-worker client of its own.
  const styles = new WeakMap();
  function copyStyles(doc) {
    for (const link of document.head.querySelectorAll('link[rel=stylesheet], link[rel=icon]')) {
      if (new URL(link.href).origin!==location.origin) continue;
      if (link.sheet) {
        try {
          if (!styles.has(link.sheet)) styles.set(link.sheet,Array.from(link.sheet.cssRules,r=>r.cssText).join('\n'));
          const sheet=doc.createElement('style');
          sheet.textContent=styles.get(link.sheet);
          doc.head.append(sheet);
          if(sheet.sheet) continue;
        } catch {}
      }
      const clone=doc.createElement('link');clone.rel=link.rel;clone.href=link.href;doc.head.append(clone);
    }
  }
  function openInspector(title,width,height) {
    let popup;
    try {
      popup=window.open('','_blank','popup=yes,width='+width+',height='+height+',resizable=yes,scrollbars=yes');
      if (!popup||popup.closed||popup===window) return null;
      const doc=popup.document;
      doc.documentElement.lang='pt-BR';doc.title=title+' · Nexo Board';
      const base=doc.createElement('base');base.href=document.baseURI;doc.head.append(base);
      copyStyles(doc);doc.documentElement.className='tool-popup108';
      return popup;
    } catch {
      if (popup&&popup!==window) popup.close();
      return null;
    }
  }
  function separate(rec) {
    if (rec.popup) return front(rec);
    const w=Math.round(limit(innerWidth*.28,500,820)),h=Math.round(limit(innerHeight*.85,550,940));
    const popup=openInspector(rec.title,w,h);
    if (!popup) {
      floating(rec);
      rec.notice.hidden=false;
      rec.notice.textContent='Janela bloqueada. Permita pop-ups para abrir fora do Nexo.';
      return;
    }
    try {
      const doc=popup.document;
      const host=doc.createElement('aside');
      host.id='inspector';host.className='inspector schematic-tools tools-refined';
      host.setAttribute('aria-label',rec.title);
      doc.body.append(host);
      // Only static styles are loaded. All commands still use the original
      // selection, event listeners, drafts and hardware connection.
      save(rec);
      rec.popup=popup;rec.doc=doc;rec.mode='popup';external.add(rec);
      move(rec,host);unframe(rec);
      if (rec.dialog) doc.body.append(rec.dialog);
      rec.notice.hidden=true;
      syncStyle(rec);announce(rec);
      popup.addEventListener('pagehide',()=>{
        if (rec.popup===popup) restore(rec,'gone');
      },{once:true});
      if (!poll) poll=setInterval(()=>{
        for (const r of external) if (r.popup.closed) restore(r,'gone');
      },700);
      popup.focus();
    } catch (error) {
      if(rec.popup===popup) restore(rec,'dock');
      if (!popup.closed) popup.close();
      floating(rec);
      rec.notice.textContent='A janela própria não ficou disponível. Use a flutuante ou tente novamente.';
      rec.notice.hidden=false;
      console.warn('Nexo Board',error);
    }
  }
  function detach(tabId) {
    const tab=byId(tabId);
    if(!tab||tab.hidden||tab.disabled)return;
    if(tabId==='schematicTool'){byId('separateSchematic').click();return;}
    const rec=Array.from(records.values()).find(entry=>entry.tab===tab);
    if(!rec)return;
    if(rec.pane.hidden)tab.click();
    if(!rec.pane.hidden)separate(rec);
  }
  function register([name, id, title, dialogId]) {
    const pane=byId(id+'Pane'),tab=byId(id+'Tool');
    if (!tab || !pane) return;
    const dialog=dialogId && byId(dialogId),home=document.createComment(id);
    const bar=document.getElementById('schematicWindowBar').cloneNode(true);
    bar.removeAttribute('id');
    for (const item of bar.querySelectorAll('[id]')) item.removeAttribute('id');
    bar.classList.add('tool-bar108');
    const heading=bar.querySelector('span');heading.textContent=title;
    const [float,separateButton,closeButton]=bar.querySelectorAll('button');
    for (const b of [float,separateButton,closeButton]) b.type='button';
    const floatIcon=float.querySelector('svg').cloneNode(true);
    const dockIcon=floatIcon.cloneNode(false);
    dockIcon.innerHTML='<rect x="3" y="4" width="18" height="16" rx="1"/><path d="M14 4v16M6 12h6m-3-3 3 3-3 3"/>';
    const notice=document.createElement('span');
    notice.className='tool-warning108';notice.setAttribute('role','status');notice.hidden=true;
    bar.append(notice);
    const rec={name,title,bar,pane,tab,home,dialog,float,separate:separateButton,mode:'dock',
      titleBefore:tab.title,notice,floatIcon,dockIcon};
    records.set(name,rec);pane.before(home,bar);
    if(dialog) {rec.dialogHome=document.createComment(dialogId);dialog.before(rec.dialogHome);}
    label(closeButton,'Fechar '+title);
    label(separateButton,'Abrir '+title+' em nova janela','Abrir em nova janela');
    float.dataset.action='float';separateButton.dataset.action='separate';closeButton.dataset.action='close';
    float.addEventListener('click',()=>rec.mode==='dock'?floating(rec):restore(rec,'dock'));
    separateButton.addEventListener('click',()=>separate(rec));
    closeButton.addEventListener('click',()=>close(rec));
    movable(rec,bar,false);
    bar.addEventListener('dblclick',e=>{
      if (rec.frame && !e.target.closest('button')) restore(rec,'dock');
    });
    reflect(rec);
    new MutationObserver(()=>{
      if (pane.hidden && rec.mode!=='dock') restore(rec,'close');
      bar.hidden=pane.hidden;
    }).observe(pane,{attributes:true,attributeFilter:['hidden']});
  }
  function setup() {
    if (!inspector || !schematic) return;
    tools.forEach(register);
    window.addEventListener('click',e=>{
      const tab=e.target.closest?.('.tool-tab');
      if (!tab) return;
      for (const rec of records.values()) if (tab===rec.tab && independent(rec.name)) {
        e.preventDefault();e.stopImmediatePropagation();front(rec);return;
      }
    },true);
    for (const type of ['pointerdown','focusin']) inspector.addEventListener(type,e=>{
      const frame=e.target.closest('.tool-frame108, #schematicPane.floating');
      if (frame) raise(frame);
    },true);
    new MutationObserver(()=>{
      if (!schematic.classList.contains('floating')) schematic.style.removeProperty('z-index');
      else if (!schematic.hidden) raise(schematic);
    }).observe(schematic,{attributes:true,attributeFilter:['class','hidden']});
    new MutationObserver(()=>external.forEach(syncStyle)).observe(document.body,{attributes:true,attributeFilter:['class']});
    window.addEventListener('resize',()=>{relayout();external.forEach(syncStyle);});
    window.addEventListener('nexo:wide-change',()=>external.forEach(syncStyle));
    window.addEventListener('pagehide',()=>{
      leaving=true;
      for(const rec of Array.from(external)) restore(rec,'close');
    });
    window.addEventListener('pageshow',()=>{leaving=false;relayout();});
  }
  if (document.readyState==='loading') document.addEventListener('DOMContentLoaded',setup,{once:true});
  else setup();
})();
