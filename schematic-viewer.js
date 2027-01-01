(async () => {
 'use strict';
 const $=id=>document.getElementById(id),viewer=$('pageViewer'),stack=$('pageStack'),query=new URLSearchParams(location.search),origin=location.origin;
 const requested=query.get('schematic')||'iphone-11-schematic';
 const bundled=window.JCID_SCHEMATICS?.documents?.find(d=>d.id===requested);
 window.JCIDPdfPages?.prime?.(bundled);
 const local=document.documentElement.dataset.readerPlatform==='desktop'&&['127.0.0.1','localhost','[::1]'].includes(location.hostname)&&
  bundled?.reader121?.sha&&bundled.reader121.sha===bundled.pdf_sha256;

 // Overlap the local index read with library startup. Only a packaged,
 // content-addressed file on the desktop is eligible for this request.
 const early=local&&/^(?:schematics\/[a-z0-9-]+\.([a-f0-9]{10})\.json\?v=\1|leitor121\/indice-[a-f0-9]{16}\.json)$/.test(bundled.index)
  ?fetch(bundled.index,{mode:'same-origin',redirect:'error'}).then(r=>r.ok?r.json():null).catch(()=>null):null;
 const portuguese=window.NexoPT121;
 if(local)portuguese?.prime?.(bundled);
 // Imported documents are registered asynchronously in each viewer window.
 // Wait before resolving a document so the bundled preview cannot mask them.
 try{await (window.NexusReady||Promise.resolve());}catch(error){$('viewerStatus').textContent='Não foi possível preparar a biblioteca. Reabra o documento para tentar novamente.';for(const el of document.querySelectorAll('button,input,select'))el.disabled=true;return;}
 const documents=window.JCID_SCHEMATICS?.documents||[],doc=documents.find(d=>d.id===requested);
 if(!doc){const libraryError=window.NexusStartupError||window.NexusLibrary?.status?.().error;$('viewerStatus').textContent=libraryError?'Não foi possível preparar a biblioteca. Reabra o documento para tentar novamente.':'Este esquemático não está disponível.';for(const el of document.querySelectorAll('button,input,select'))el.disabled=true;return;}
 const context={schematicId:doc.id,boardId:query.get('board')||doc.board_ids?.[0]||'',session:query.get('session')||'standalone'},canSync=(doc.board_ids||[]).includes(context.boardId);
 window.JCID_CURRENT_SCHEMATIC=doc;document.title=window.NexoBrand92?.title(doc.title)||(doc.title+' · SB APPLE');$('viewerTitle').textContent=doc.title;$('originalPdf').href=doc.pdf;
 // A page number entered before the library resolves used to remain visible
 // while the first page was shown. The HTML also locks controls before JS runs.
 const loadingControls=[...document.querySelectorAll('button,input,select')].map(el=>({
  el,disabled:el.disabled&&!el.hasAttribute('data-await-viewer')
 }));
 for(const {el} of loadingControls)el.disabled=true;
 const translation=portuguese?.start(doc);
 window.JCIDPdfPages.start();
 // Begin both small catalog requests during the main index transfer.
 // Only the verified index can select which sheets and pins to attach.
 let D;try{
  const warm=early&&doc.index===bundled.index&&doc.pdf_sha256===bundled.pdf_sha256;
  const read=async()=>{
   const result=warm&&await early;
   if(result?.pdf_sha256===doc.pdf_sha256&&result.pages?.length&&Array.isArray(result.regions))return result;
   const response=await fetch(doc.index);if(!response.ok)throw Error('Index unavailable');return response.json();
  };
  const reading=read();
  if(doc.reader121||doc.checkedReader121){
   window.JCIDSchematicNets94.preload?.();
   if(!doc.pin_index)window.JCIDSchematicPins.preload?.();
  }
  D=await reading;if(!D.pages?.length||!Array.isArray(D.regions))throw Error('Invalid index');}catch(error){$('viewerStatus').textContent='Não foi possível abrir o esquema. Reabra este documento.';return;}
 // Show the sheet while the two lookup tables load. Keep selection disabled
 // until exact pad positions are available, including for board-to-PDF sync.
 let pinCatalog=null,netCatalog=null,netUIReady=false;
 // When the user is already zooming, give their first frames priority
 // over the two JSON lookups. Even continuous movement has a hard limit.
 let quietAt=0;
 const pauseLookup=async()=>{
  const deadline=performance.now()+275;
  for(;;){
   const ms=Math.min(deadline,quietAt)-performance.now();
   if(ms<=0)return;
   await new Promise(resolve=>setTimeout(resolve,ms));
  }
 };
 const pinLoading=window.JCIDSchematicPins.prepare(D,{pauseLookup}).catch(()=>null);
 const netLoading=window.JCIDSchematicNets94.prepare(D,{pauseLookup,onUpdate:(_c,page)=>{
  if(!netUIReady)return;
  if(mounted.has(page))netText(mounted.get(page),page);
  if(!page||document.activeElement===$('componentQuery'))updateSuggestions();
 }}).catch(()=>null);
 const nameOrder=new Intl.Collator('pt-BR',{numeric:true}).compare;
 const wheelModeKey='nexus-schematic-wheel-mode',touchNavigation=matchMedia('(pointer:coarse)'),desktopSuggestions=matchMedia('(hover:hover) and (pointer:fine)');
 let wheelMode='zoom';try{if(localStorage.getItem(wheelModeKey)==='scroll')wheelMode='scroll';}catch{}
 const frameHint='O PDF original traz apenas a moldura e a identificação nesta página.';
 let navigationHint='';
 function updateWheelControl(){
  const previous=navigationHint,zoom=wheelMode==='zoom';navigationHint=touchNavigation.matches?'Deslize para mover · use dois dedos para ampliar.':zoom?'Arraste para mover · roda para ampliar.':'Roda para rolar · Ctrl + roda para ampliar.';
  $('wheelMode').setAttribute('aria-pressed',String(zoom));$('wheelMode').setAttribute('aria-label','Roda do mouse: '+(zoom?'zoom. Alternar para rolagem':'rolagem. Alternar para zoom'));$('wheelMode').title=zoom?'Roda do mouse: zoom. Clique para rolar as páginas':'Roda do mouse: rolagem. Clique para ampliar';$('wheelModeLabel').textContent=zoom?'Zoom':'Rolar';
  const hint=document.querySelector('.viewer-hint');if(hint)hint.textContent=zoom?'Roda: zoom · arraste para mover':'Roda: rolagem · Ctrl + roda: zoom';
  if($('viewerStatus').textContent===previous)$('viewerStatus').textContent=navigationHint;
 }
 updateWheelControl();touchNavigation.addEventListener?.('change',updateWheelControl);
 $('viewerStatus').textContent=navigationHint;
 const embedded=query.get('embedded')==='1',host=embedded?window.parent:window.opener,svgNS='http://www.w3.org/2000/svg';
 document.body.classList.toggle('embedded',embedded);$('dockViewer').hidden=!(host&&!embedded);
 const pages=[...D.pages].sort((a,b)=>a.page-b.page),byPage=new Map(),byName=new Map(),shells=new Map(),mounted=new Map();
 const navigation=window.JCIDSchematicNavigation.create(D);
 const state={zoom:.35,fit:'width',page:pages[0].page,selected:null,selectedPin:null,pad:null,name:'',searchMatches:null,layout:[],width:0,height:0,searchKind:'net',netName:'',netMatches:null,selectedNet:null};
 let raf=0,wheelFrame=0,wheelDelta=0,wheelPoint=null,wheelFocus=null,drag=null,suppressClick=false,pending=null;
 let selectionSerial=0;
 let momentum=null,momentumFrame=0;const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)');
 let visit=0;const lastVisit=new Map();
 const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
 const send=(type,extra={})=>{if(host)host.postMessage({channel:'jcid-workbench',...context,type,...extra},origin);};
 // The printed code alone does not establish an electrical correspondence
 // with the board. Keep these four labels out of the original index and pins.
 const pdfOnly=new Set(window.JCIDSchematicNets94.printedComponents?.(D)||[]);
 function addReference(r){
  const key=r.identifier.toUpperCase();
  if(!byName.has(key))byName.set(key,[]);byName.get(key).push(r);
  if(!byPage.has(r.page))byPage.set(r.page,[]);byPage.get(r.page).push(r);
 }
 for(const r of D.regions)addReference(r);
 for(const r of pdfOnly)addReference(r);
 for(const regions of byName.values())regions.sort(navigation.compare);
 for(const regions of byPage.values())regions.sort((a,b)=>{const ar=navigation.rectangle(a),br=navigation.rectangle(b);return br[2]*br[3]-ar[2]*ar[3];});
 for(const p of pages){const shell=document.createElement('section');shell.className='schema-page';shell.setAttribute('aria-label','Página '+p.page);shell.dataset.page=p.page;const placeholder=document.createElement('div');placeholder.className='page-placeholder';placeholder.textContent='Página '+p.page;shell.append(placeholder);shells.set(p.page,shell);stack.append(shell);}
 const pageGap=14,widest=Math.max(...pages.map(p=>p.width));
 const pageData=n=>pages.find(p=>p.page===n)||pages[0];
 const entry=n=>state.layout.find(p=>p.page===n);
 // A phone may display two or three whole sheets. Keep the first readable
 // page as the current one. Respect an explicit jump or zoom focal point
 // until the next vertical movement.
 let focal=null;
 function pageInView(){
  const scroll=viewer.scrollTop,mid=viewer.clientHeight*.5;
  if(focal&&Math.abs(focal.top-scroll)<1){
   const p=entry(focal.page);
   if(p&&p.top+p.height>=scroll+1&&p.top<scroll+2*mid)return p;
  }
  focal=null;
  return state.layout.find(p=>p.top+p.height>=scroll+Math.min(mid,p.height*.5))||state.layout.at(-1);
 }
 function anchor(){
  const p=pageInView();if(!p)return null;
  const sy=Math.min(viewer.clientHeight*.5,p.top+p.height*.5-viewer.scrollTop);
  const sx=viewer.clientWidth*.5;
  return {page:p.page,x:(viewer.scrollLeft+sx-p.left)/state.zoom,y:(viewer.scrollTop+sy-p.top)/state.zoom,sx,sy};
 }
 function restore(a){if(!a)return;const p=entry(a.page);if(!p)return;viewer.scrollTop=clamp(p.top+a.y*state.zoom-(a.sy??viewer.clientHeight/2),0,Math.max(0,state.height-viewer.clientHeight));viewer.scrollLeft=clamp(p.left+a.x*state.zoom-(a.sx??viewer.clientWidth/2),0,Math.max(0,state.width-viewer.clientWidth));}
 function fitScale(){const p=pageData(state.page),w=Math.max(40,viewer.clientWidth-24)/p.width,h=Math.max(40,viewer.clientHeight-24)/p.height;return state.fit==='page'?Math.min(w,h):w;}
 function layout(a){
  if(!viewer.clientWidth||!viewer.clientHeight)return;
  const gap=pageGap;state.width=Math.max(viewer.clientWidth,widest*state.zoom+24);let top=12;
  // During a zoom-in on a small image, retain only the existing blank
  // margin needed for the cursor. Once the sheet fills the view, it vanishes.
  if(a?.follow){
   const paper=pageData(a.page);
   if(a.x>=0&&a.x<=paper.width){
    const distance=viewer.clientWidth/2-a.sx+(a.x-paper.width/2)*state.zoom;
    // A stable scrollbar gutter can reduce the available scroll range.
    const gutter=distance>0?Math.max(0,viewer.offsetWidth-viewer.clientWidth):0;
    if(Math.abs(distance)>.5)state.width=Math.max(state.width,Math.ceil(viewer.clientWidth+2*(Math.abs(distance)+gutter)));
   }
  }
  state.layout=pages.map((p,i)=>{const width=p.width*state.zoom,height=p.height*state.zoom,left=(state.width-width)/2;const shell=shells.get(p.page);Object.assign(shell.style,{left:left+'px',top:top+'px',width:width+'px',height:height+'px'});const row={page:p.page,top,left,width,height,gutter:12+i*gap};top+=height+gap;return row;});
  state.height=top-2+Math.max(0,viewer.clientHeight-state.layout.at(-1).height);
  if(a?.follow&&a.page===state.layout.at(-1).page&&a.y>=0&&a.y<=pageData(a.page).height){
   const target=state.layout.at(-1).top+a.y*state.zoom-a.sy;
   state.height=Math.max(state.height,Math.ceil(target+viewer.clientHeight));
  }
  stack.style.width=state.width+'px';stack.style.height=state.height+'px';restore(a);focal=a?{page:a.page,top:viewer.scrollTop}:null;$('fitDocument').setAttribute('aria-pressed',String(!!state.fit));
  $('fitDocument').title=state.fit==='width'?'Mostrar a página inteira':'Ajustar à largura disponível';refresh();
 }
 function limitZoom(value){const p=pageData(state.page),fit=Math.min(Math.max(40,viewer.clientWidth-24)/p.width,Math.max(40,viewer.clientHeight-24)/p.height);return clamp(value,Math.min(fit*.5,8),Math.max(fit*4,8,viewer.clientWidth/p.width*2));}
 function setZoom(value,a=anchor()){stopMomentum();state.fit=null;state.zoom=limitZoom(value);layout(a);}
 function chooseFit(mode){
  stopMomentum();const a=anchor();state.fit=mode;
  if(mode==='page'){gotoPage(state.page);return}
  state.zoom=fitScale();layout(a);
 }
 function mount(p,priority=0){
  const shell=shells.get(p.page),meta=pageData(p.page);const surface=window.JCIDPdfPages.create(p.page,p.width,()=>{if(mounted.get(p.page)?.surface!==surface)return;const el=document.createElement('div');el.className='page-placeholder page-error';el.textContent='Não foi possível abrir esta página. Use o botão PDF.';shell.append(el);},priority);const img=surface.element;
  const svg=document.createElementNS(svgNS,'svg');svg.setAttribute('viewBox','0 0 '+meta.width+' '+meta.height);svg.setAttribute('preserveAspectRatio','none');svg.setAttribute('aria-label','Componentes da página '+p.page);
  let pagePins=[];const regions=new Map(),interactiveRegions=(byPage.get(p.page)||[]).filter(r=>navigation.selectionRectangle(r));
  function pick(e,fallback=null){
   if(suppressClick||!netUIReady)return;
   const box=svg.getBoundingClientRect(),x=(e.clientX-box.left)/box.width,y=(e.clientY-box.top)/box.height,pin=e.detail===0?null:window.JCIDSchematicPins.hitTest(pagePins,x,y);
   if(pin){selectPin(pin,false,true);return;}
   const r=e.detail===0?fallback:navigation.hitTest(interactiveRegions,x,y);
   if(r)selectRecord(r,false,true);
  }
  svg.addEventListener('click',e=>pick(e));
  for(const r of interactiveRegions){const [x,y,w,h]=navigation.selectionRectangle(r),rect=document.createElementNS(svgNS,'rect');rect.setAttribute('x',x*meta.width);rect.setAttribute('y',y*meta.height);rect.setAttribute('width',w*meta.width);rect.setAttribute('height',h*meta.height);rect.setAttribute('class','region'+(!state.selectedPin&&state.selected?.record===r.record?' selected':''));rect.setAttribute('role','button');rect.setAttribute('tabindex','0');rect.setAttribute('aria-label',r.identifier+' · Página '+r.page);const title=document.createElementNS(svgNS,'title');title.textContent=r.identifier;rect.append(title);rect.addEventListener('click',e=>{e.stopPropagation();pick(e,r);});rect.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();selectRecord(r,false,true);}});regions.set(r.record,rect);svg.append(rect);}
  function attachPins(){
   pagePins=pinCatalog?.forPage(p.page)||[];
   const frag=document.createDocumentFragment();
   for(const pin of pagePins){const [x,y,w,h]=window.JCIDSchematicPins.rectangle(pin),rect=document.createElementNS(svgNS,'rect');rect.setAttribute('x',x*meta.width);rect.setAttribute('y',y*meta.height);rect.setAttribute('width',w*meta.width);rect.setAttribute('height',h*meta.height);rect.setAttribute('class','pin-hit');rect.setAttribute('role','button');rect.setAttribute('tabindex','0');rect.setAttribute('aria-label',pin.component+' · Pad '+pin.pad+' · Página '+pin.page);rect.dataset.component=pin.component;rect.dataset.pad=pin.pad;const title=document.createElementNS(svgNS,'title');title.textContent=pin.component+' · Pad '+pin.pad;rect.append(title);rect.addEventListener('click',e=>{e.stopPropagation();if(e.detail===0&&!suppressClick)selectPin(pin,false,true);else pick(e);});rect.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();selectPin(pin,false,true);}});frag.append(rect);}
   svg.append(frag);
  }
  if(netUIReady)attachPins();
  const netLayer=document.createElement('div');netLayer.className='net-text-layer';netLayer.setAttribute('aria-label','Nomes das linhas · selecione o texto para copiar');
  portuguese?.annotate(p.page,svg,shell);
  img.addEventListener('pdfpagepaint',schedule);shell.append(img,svg,netLayer);mounted.set(p.page,{img,svg,regions,surface,netLayer,attachPins});pinOverlay(mounted.get(p.page),p.page);netText(mounted.get(p.page),p.page);
 }
 function netText(m,number){
  const rows=netCatalog?.byPage.get(number)||[];if(m.netCount===rows.length){for(const el of m.netLayer.children)el.classList.toggle('selected',el.dataset.record===state.selectedNet?.record);return;}
  m.netCount=rows.length;m.netZoom=null;m.netLayer.replaceChildren();const meta=pageData(number);
  for(const r of rows){const [x,y,w,h]=r.rect_normalized,span=document.createElement('span');span.className='net-label'+(state.selectedNet?.record===r.record?' selected':'');span.dataset.record=r.record;span.dataset.net=r.identifier;span.textContent=r.identifier;span.title=r.identifier;span.setAttribute('aria-label',r.identifier);span.draggable=false;
   // A transparent copyable text run, bounded by the printed PDF label. The
   // PDF itself remains the only visible rendering, avoiding doubled letters.
   Object.assign(span.style,{left:(x*100)+'%',top:(y*100)+'%',width:(w*100)+'%',height:(h*100)+'%',fontSize:'1px'});
   span.dataset.width=String(w*meta.width);span.dataset.height=String(h*meta.height);span.dataset.angle=String(r.angle);
   span.addEventListener('click',e=>{if(suppressClick)return;e.stopPropagation();selectNetRecord(r,false,true);});
   span.addEventListener('contextmenu',()=>{stopMomentum();drag=null;pinch=null;touches.clear();viewer.classList.remove('panning','pinching');if(!getSelection()?.toString()){const range=document.createRange();range.selectNodeContents(span);const selection=getSelection();selection.removeAllRanges();selection.addRange(range);}});
   span.addEventListener('dragstart',e=>e.preventDefault());m.netLayer.append(span);
  }sizeNetText(m); 
 }
 function sizeNetText(m){
  if(!m.netCount||m.netZoom===state.zoom)return;
  // Size the copyable labels once in page units. A single transform preserves
  // the exact selection coordinates for all labels during drag and zoom.
  const scale0=2;
  if(m.netZoom==null){
   const meta=pageData(Number(m.netLayer.parentNode.dataset.page));
   Object.assign(m.netLayer.style,{width:meta.width*scale0+'px',height:meta.height*scale0+'px',transformOrigin:'0 0'});
   for(const span of m.netLayer.children){const w=Number(span.dataset.width)*scale0,h=Number(span.dataset.height)*scale0,angle=Number(span.dataset.angle),vertical=Math.abs(angle%180)===90,font=vertical?w:h,length=span.textContent.length,scale=(vertical?h:w)/Math.max(.1,length*font*.6);span.style.fontSize=font+'px';span.style.width=(vertical?h:w)/scale+'px';span.style.height=font+'px';span.style.transform=vertical?(angle<0?'translateY('+h+'px) rotate(-90deg)':'translateX('+w+'px) rotate(90deg)')+' scaleX('+scale+')':Math.abs(angle)===180?'translate('+w+'px,'+h+'px) rotate(180deg) scaleX('+scale+')':'scaleX('+scale+')';}
  }
  m.netZoom=state.zoom;m.netLayer.style.transform='scale('+(state.zoom/scale0)+')';
 }
 function unmount(number){mounted.get(number)?.surface.destroy();const shell=shells.get(number);shell.replaceChildren();const placeholder=document.createElement('div');placeholder.className='page-placeholder';placeholder.textContent='Página '+number;shell.append(placeholder);mounted.delete(number);}
 function refresh(){
  if(raf){cancelAnimationFrame(raf);raf=0;}if(!state.layout.length||!viewer.clientHeight)return;
  const margin=viewer.clientHeight*(touchNavigation.matches ? .09 : .55);
  const start=viewer.scrollTop-margin,end=viewer.scrollTop+viewer.clientHeight+margin,visible=state.layout.filter(p=>p.top+p.height>=start&&p.top<=end),wanted=new Set(visible.map(p=>p.page));
  const current=pageInView(),center=viewer.scrollTop+viewer.clientHeight/2;
  const rank=p=>p===current?0:1+Math.abs(p.top+p.height/2-center);
  visible.sort((a,b)=>rank(a)-rank(b));
  for(const p of visible){lastVisit.set(p.page,++visit);const priority=rank(p);if(!mounted.has(p.page))mount(p,priority);const m=mounted.get(p.page),surface=m.surface;sizeNetText(m);surface.setPriority?.(priority);surface.resize(p.width,{x:viewer.scrollLeft-p.left,y:viewer.scrollTop-p.top,width:viewer.clientWidth,height:viewer.clientHeight,pageHeight:p.height,moving:!!momentum||!!pinch||!!drag?.moved});}
  for(const n of [...mounted.keys()])if(!wanted.has(n)&&mounted.get(n).img.dataset.ready!=='true'){unmount(n);lastVisit.delete(n);}
  let bytes=[...mounted.values()].reduce((n,m)=>n+(m.surface.getBytes?.()||m.img.width*m.img.height*4),0);
  const cold=[...mounted.keys()].filter(n=>!wanted.has(n)).sort((a,b)=>(lastVisit.get(a)||0)-(lastVisit.get(b)||0));
  while(cold.length&&(mounted.size>6||bytes>24000000)){const n=cold.shift(),m=mounted.get(n);bytes-=m.surface.getBytes?.()||m.img.width*m.img.height*4;unmount(n);lastVisit.delete(n);}
  for(const n of cold)mounted.get(n).surface.suspend?.();
  state.page=current.page;portuguese?.showPage(state.page);
  if(doc.reader121?.onlyFrame){
   const status=$('viewerStatus');
   const empty=doc.reader121.onlyFrame.includes(state.page);
   if(empty&&status.textContent===navigationHint)status.textContent=frameHint;
   if(!empty&&status.textContent===frameHint)status.textContent=navigationHint;
  }
  if(document.activeElement!==$('pageNumber'))$('pageNumber').value=state.page;$('previousPage').disabled=state.page===pages[0].page;$('nextPage').disabled=state.page===pages.at(-1).page;$('originalPdf').href=doc.pdf+'#page='+state.page;
 }
 function schedule(){if(!raf)raf=requestAnimationFrame(()=>{raf=0;refresh();});}
 function pinOverlay(m,page){
  m.svg.querySelector('.pin-target')?.remove();const pin=state.selectedPin;if(!pin||pin.page!==page)return;
  const meta=pageData(page),[x,y,w,h]=pin.terminal||pin.rect,node=document.createElementNS(svgNS,'rect');
  node.setAttribute('x',x*meta.width-.5);node.setAttribute('y',y*meta.height-.5);node.setAttribute('width',w*meta.width+1);node.setAttribute('height',h*meta.height+1);node.setAttribute('class','pin-target');node.setAttribute('aria-label',state.name+' · Pad '+state.pad+' · Página '+page);node.dataset.component=state.name;node.dataset.pad=state.pad;m.svg.append(node);
 }
 function highlight(){for(const [n,m] of mounted){for(const r of byPage.get(n)||[])m.regions.get(r.record)?.setAttribute('class','region'+(!state.selectedPin&&state.selected?.record===r.record?' selected':''));pinOverlay(m,n);netText(m,n);}}
 function occurrenceRows(){
  if(state.searchKind==='net')return state.netMatches||netCatalog?.byName.get(state.netName)||[];
  const rows=(state.searchMatches||(byName.get(state.name)||[])).filter(r=>navigation.selectionRectangle(r));
  // A precise pin may still point to its historical bank record. Represent
  // that current pad explicitly instead of leaving the occurrence field empty.
  if(state.selectedPin&&state.selected&&!rows.some(r=>r.record===state.selected.record))rows.unshift({...state.selected,pinSelection:state.selectedPin});
  return rows;
 }
 function fillOccurrences(){const choices=occurrenceRows(),select=$('occurrences'),selected=state.searchKind==='net'?state.selectedNet:state.selected;select.replaceChildren();if(!selected||!choices.length){const o=document.createElement('option');o.value='';o.textContent=choices.length?'Escolha…':'Ocorrências';select.append(o);}for(const r of choices){const o=document.createElement('option');o.value=r.record;o.textContent=r.identifier+(pdfOnly.has(r)?' · só no PDF':'')+(r.pinSelection?' · Pad '+r.pinSelection.pad:'')+' · p. '+r.page+(r.kind!=='net'&&navigation.pageRole(r)==='physical'?' · posição':'');o.title=pdfOnly.has(r)?r.identifier+' · Só no PDF · posição na placa sem confirmação':r.kind==='net'?'Linha '+r.identifier+' · Página '+r.page:r.pinSelection?r.identifier+' · Pad '+r.pinSelection.pad:(navigation.pageRole(r)==='physical'?'Desenho de posição · ':navigation.exactLabel(r)?'Símbolo elétrico · ':'Terminais · ')+(r.marker_tokens||[r.identifier]).join(' / ');select.append(o);}select.disabled=!choices.length;if(selected)select.value=selected.record;select.title=selected?selected.identifier+' · Página '+selected.page:'Resultados da busca';}
 function updateSuggestions(){
  const input=$('componentQuery'),list=$('schematicSuggestions');list.replaceChildren();
  if(!desktopSuggestions.matches){input.removeAttribute('list');return;}
  input.setAttribute('list',list.id);const q=input.value.trim().toUpperCase(),names=state.searchKind==='net'?netCatalog?.names(q)||[]:[...byName.keys()].filter(n=>!q||n.includes(q)).sort((a,b)=>Number(b===q)-Number(a===q)||nameOrder(a,b));
  for(const name of names.slice(0,80)){const option=document.createElement('option');option.value=name;list.append(option);}
 }
 desktopSuggestions.addEventListener?.('change',updateSuggestions);
 function setSearchKind(kind){selectionSerial++;state.searchKind=kind==='component'?'component':'net';if(state.searchKind==='component')state.selectedNet=null;else{state.selected=null;state.selectedPin=null;state.pad=null;}highlight();const components=state.searchKind==='component',label=components?'componente':'linha';$('searchKind').textContent=components?'Componentes':'Linhas';$('searchKind').setAttribute('aria-pressed',String(components));$('searchKind').title=components?'Buscar componentes. Clique para buscar linhas':'Buscar linhas. Clique para buscar componentes';$('componentQuery').placeholder='Buscar '+label+'…';$('componentQuery').setAttribute('aria-label','Buscar '+label+' no esquema');$('componentQuery').title='Digite o nome '+(components?'do componente':'da linha')+' e aperte Enter';$('occurrences').setAttribute('aria-label','Ocorrências '+(components?'do componente':'da linha'));$('componentQuery').value=components?state.name:state.netName;fillOccurrences();updateSuggestions();}
 async function searchNets(){stopMomentum();const value=$('componentQuery').value.trim().toUpperCase(),ticket=++selectionSerial;state.selected=null;state.selectedPin=null;state.pad=null;state.netMatches=null;state.netName=value;state.selectedNet=null;
  if(!value){fillOccurrences();highlight();return;}
  if(netCatalog&&!netCatalog.complete){$('viewerStatus').textContent='Lendo nomes das linhas…';await netCatalog.ready;if(ticket!==selectionSerial)return;}
  const matches=netCatalog?.search(value,$('searchExact').checked)||[];state.netMatches=matches;
  if(!matches.length){fillOccurrences();highlight();$('viewerStatus').textContent='Nenhuma linha encontrada para '+value;return;}
  const names=new Set(matches.map(r=>r.identifier));if(names.size===1){const r=matches.find(r=>r.page===state.page)||matches[0];selectNetRecord(r,true,true,true);}
  else{fillOccurrences();$('viewerStatus').textContent='Escolha a linha na lista de ocorrências.';}
 }
 function selectNetRecord(r,focus=true,notify=true,keepResults=false){stopMomentum();selectionSerial++;state.selected=null;state.selectedPin=null;state.pad=null;state.selectedNet=r;state.netName=r.identifier;if(!keepResults)state.netMatches=null;if(state.searchKind!=='net')setSearchKind('net');$('componentQuery').value=r.identifier;fillOccurrences();highlight();$('viewerStatus').textContent=r.identifier+' · Página '+r.page;if(focus)focusRecord(r);if(notify&&canSync)send('net-selected',{net:r.identifier,page:r.page});}
 function reflectNetName(value){selectionSerial++;state.netName=String(value||'').trim().toUpperCase();state.netMatches=null;state.selectedNet=null;highlight();if(state.searchKind==='net'){$('componentQuery').value=state.netName;fillOccurrences();updateSuggestions();}}
 async function selectNetName(value){
  // Imported PDFs may still be building their text index when the board sends
  // a selection. Keep that request, unless a later user action supersedes it.
  await selectName(null,false);const ticket=++selectionSerial,name=String(value).trim().toUpperCase();
  let rows=netCatalog?.byName.get(name)||[];
  if(!rows.length&&netCatalog&&!netCatalog.complete){$('viewerStatus').textContent='Localizando '+name+'…';await netCatalog.ready;if(ticket!==selectionSerial)return;rows=netCatalog.byName.get(name)||[];}
  if(ticket!==selectionSerial)return;const r=rows.find(r=>r.page===state.page)||rows[0];
  if(r)selectNetRecord(r,true,false);else $('viewerStatus').textContent='Sem nome impresso no esquema para '+name;
 }
 function searchComponents(){
  stopMomentum();
  const value=$('componentQuery').value.trim();state.selectedNet=null;highlight();state.searchMatches=null;const parts=value.toUpperCase().match(/^(.+?)[.:/\s]([A-Z]*[0-9]+)$/);if(parts&&byName.has(parts[1]))return selectName(parts[1],true,parts[2]);
  if($('searchExact').checked||!value)return selectName(value||null);
  const name=value.toUpperCase(),names=[...byName.keys()].filter(n=>n.includes(name)).sort((a,b)=>Number(b===name)-Number(a===name)||nameOrder(a,b));
  if(!names.length)return selectName(value);
  state.searchMatches=names.flatMap(n=>byName.get(n)).filter(r=>navigation.selectionRectangle(r));
  if(names.length===1){if(state.searchMatches.length)selectRecord(state.searchMatches[0],true,true,true);else selectName(names[0]);return;}
  selectionSerial++;state.name='';state.selected=null;state.selectedPin=null;state.pad=null;pending=null;highlight();fillOccurrences();$('viewerStatus').textContent='Escolha o componente na lista de ocorrências.';
 }
 function focusRecord(r){
  stopMomentum();
  if(!viewer.clientWidth||!viewer.clientHeight){pending=r;return;}
  const meta=pageData(r.page),[x,y,w,h]=navigation.rectangle(r);state.page=r.page;const scale=Math.min(viewer.clientWidth*.65/(w*meta.width),viewer.clientHeight*.45/(h*meta.height),2.2);
  state.fit=null;state.zoom=limitZoom(Math.max(state.zoom,Math.min(scale,r.pinTarget?1.1:.72)));layout({page:r.page,x:(x+w/2)*meta.width,y:(y+h/2)*meta.height});
 }
 function selectRecord(r,focus=true,notify=true,keepResults=false){
  stopMomentum();
  selectionSerial++;state.selectedPin=null;state.pad=null;state.selectedNet=null;
  if(!keepResults)state.searchMatches=null;
  state.selected=r;state.name=r.identifier.toUpperCase();
  if(state.searchKind==='component')$('componentQuery').value=r.identifier;
  fillOccurrences();highlight();
  const localLabel=pdfOnly.has(r);
  const message=r.identifier==='R4005'?'Mapa e esquema indicam linhas diferentes':'Posição na placa sem confirmação';
  $('viewerStatus').textContent=localLabel?r.identifier+' · Só no PDF · p. '+r.page+' · '+message:r.identifier+' · Página '+r.page;
  if(focus)focusRecord(r);
  if(notify&&canSync&&!localLabel)send('selected',{component:r.identifier,page:r.page});
 }
 function selectPin(pin,focus=true,notify=true){
  const parent=(byName.get(pin.component)||[]).find(r=>r.record===pin.record);if(!parent)return false;
  selectRecord(parent,false,false);state.selectedPin=pin;state.pad=pin.pad;fillOccurrences();if(state.searchKind==='component')$('componentQuery').value=pin.component+'.'+pin.pad;highlight();if(focus)focusSelection();$('viewerStatus').textContent=pin.component+' · Pad '+pin.pad+' · Página '+pin.page;if(canSync)send(notify?'selected':'located',{component:pin.component,pad:pin.pad,page:pin.page});return true;
 }
 function focusSelection(){const pin=state.selectedPin;if(state.selectedNet)focusRecord(state.selectedNet);else if(pin)focusRecord({page:pin.page,rect_normalized:pin.terminal||pin.rect,pinTarget:true});else if(state.selected)focusRecord(state.selected);}
 async function selectName(value,notify=true,pad=null,preferredPage=null){
  stopMomentum();
  const ticket=++selectionSerial;state.selectedNet=null;highlight();state.searchMatches=null;
  if(value===null){state.name='';state.selected=null;state.selectedPin=null;state.pad=null;state.selectedNet=null;pending=null;highlight();fillOccurrences();if(state.searchKind==='component')$('componentQuery').value='';$('viewerStatus').textContent=navigationHint;return true;}
  const name=String(value||'').trim().toUpperCase(),allMatches=byName.get(name);
  const matches=notify?allMatches:allMatches?.filter(r=>!pdfOnly.has(r));
  if(!matches?.length){state.name='';state.selected=null;state.selectedPin=null;state.pad=null;pending=null;highlight();fillOccurrences();if(state.searchKind==='component')$('componentQuery').value=name;$('viewerStatus').textContent=allMatches?.length?name+' · Só no PDF · sem vínculo confirmado com a placa':'Sem posição no esquema para '+name;send('missing',{component:name});return false;}
  const pinName=typeof pad==='string'&&pad.length<=32?pad.trim().toUpperCase():null;
  if(pinName){
   $('viewerStatus').textContent='Localizando '+name+'.'+pinName+'…';let pins=[];
   try{pins=await window.JCIDSchematicPins.find(D,name,pinName);}catch{}
   if(ticket!==selectionSerial)return false;
   if(pins.length){
    const old=state.name===name&&state.pad===pinName?state.selectedPin:null;
    pins.sort((a,b)=>a.page-b.page||a.rect[1]-b.rect[1]||a.rect[0]-b.rect[0]);
    const pin=pins.find(p=>old&&p.page===old.page&&p.record===old.record)||pins.find(p=>p.page===state.page)||pins[0],parent=matches.find(r=>r.record===pin.record);
    if(parent)return selectPin(pin,true,notify);
   }
  }
  const safeMatches=matches.filter(r=>navigation.selectionRectangle(r));
  if(!safeMatches.length){state.name=name;state.selected=null;state.selectedPin=null;state.pad=null;pending=null;highlight();fillOccurrences();$('componentQuery').value=pinName?name+'.'+pinName:name;$('viewerStatus').textContent='Referência individual não localizada para '+name;send(pinName?'pin-missing':'missing',{component:name,...(pinName?{pad:pinName}:{})});return false;}
  const exactPage=Number.isInteger(preferredPage)?safeMatches.filter(r=>r.page===preferredPage):[],r=navigation.choose(exactPage.length?exactPage:safeMatches,state.page,preferredPage===null&&state.name===name?state.selected:null);selectRecord(r,true,notify&&!pinName);
  if(pinName){if(state.searchKind==='component')$('componentQuery').value=name+'.'+pinName;$('viewerStatus').textContent=(pdfOnly.has(r)?'Só no PDF · ':'')+'Terminal '+pinName+' não localizado · mostrando '+name;send('pin-missing',{component:name,pad:pinName,page:r.page});}
  else if(!notify)send('located',{component:r.identifier,page:r.page});return !pinName;
 }

 function gotoPage(value){wheelFocus=null;stopMomentum();const number=clamp(Math.round(Number(value)||1),1,pages.length),page=pageData(number).page;state.page=page;if(state.fit){state.zoom=fitScale();layout({page,x:pageData(page).width/2,y:0,sy:10});}else{const p=entry(page);if(p){viewer.scrollTop=p.top-10;focal={page,top:viewer.scrollTop};refresh();}}$('pageNumber').value=state.page;}
 function runSearch(){if(state.searchKind==='net')void searchNets();else searchComponents();}
 $('componentSearch').addEventListener('submit',e=>{e.preventDefault();runSearch();});
 // Safari's native datalist may consume implicit form submission. Handle the
 // search key explicitly so one press opens the requested occurrence list.
 $('componentQuery').addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.isComposing){e.preventDefault();runSearch();}});
 $('searchKind').addEventListener('click',()=>setSearchKind(state.searchKind==='net'?'component':'net'));$('componentQuery').addEventListener('input',updateSuggestions);
 $('occurrences').addEventListener('change',()=>{const r=occurrenceRows().find(r=>String(r.record)===$('occurrences').value);if(r?.kind==='net')selectNetRecord(r,true,true,true);else if(r?.pinSelection)selectPin(r.pinSelection,true,true);else if(r)selectRecord(r,true,true,true);});
 $('pageNumber').max=pages.length;$('pageTotal').textContent='/ '+pages.length;$('pageNumber').addEventListener('change',()=>gotoPage($('pageNumber').value));$('pageNumber').addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();gotoPage($('pageNumber').value);viewer.focus();}});
 $('previousPage').addEventListener('click',()=>gotoPage(state.page-1));$('nextPage').addEventListener('click',()=>gotoPage(state.page+1));$('fitDocument').addEventListener('click',()=>chooseFit(state.fit==='width'?'page':'width'));
 $('dockViewer').addEventListener('click',()=>send('dock'));
 viewer.addEventListener('scroll',schedule,{passive:true});
 function setWheelMode(mode,persist=true){
  stopMomentum();if(wheelFrame)cancelAnimationFrame(wheelFrame);wheelFrame=0;wheelDelta=0;wheelPoint=null;wheelFocus=null;wheelMode=mode==='scroll'?'scroll':'zoom';
  if(persist)try{localStorage.setItem(wheelModeKey,wheelMode);}catch{}
  updateWheelControl();
 }
 $('wheelMode').addEventListener('click',()=>setWheelMode(wheelMode==='zoom'?'scroll':'zoom'));
 window.addEventListener('storage',e=>{if(e.key===wheelModeKey)setWheelMode(e.newValue,false);});
 function flushWheel(){
  wheelFrame=0;
  const point=wheelPoint,delta=wheelDelta;
  wheelDelta=0;
  if(!point||!delta)return;
  const box=viewer.getBoundingClientRect(),sx=point.x-box.left,sy=point.y-box.top;
  const left=viewer.scrollLeft,top=viewer.scrollTop;
  // A short sheet can hit the scroll limit for the first ticks of a wheel
  // gesture. Keep the original point in PDF coordinates across those ticks.
  const prev=wheelFocus;
  const same=prev&&prev.sx===sx&&prev.sy===sy&&prev.zoom===state.zoom&&
   Math.abs(prev.left-left)<1&&Math.abs(prev.top-top)<1&&performance.now()-prev.time<1000;
  let anchor=same?prev:null;
  if(!anchor){
   const p=state.layout.find(p=>top+sy<p.top+p.height)||state.layout.at(-1);
   if(!p)return;
   anchor={page:p.page,x:(left+sx-p.left)/state.zoom,y:(top+sy-p.top)/state.zoom,sx,sy};
  }
  const startZoom=same?prev.startZoom:state.zoom;
  const next=state.zoom*Math.exp(-clamp(delta,-600,600)*.002);
  anchor.follow=delta<0||next>startZoom*1.000001;
  setZoom(next,anchor);
  wheelFocus={page:anchor.page,x:anchor.x,y:anchor.y,sx,sy,startZoom,left:viewer.scrollLeft,
   top:viewer.scrollTop,zoom:state.zoom,time:performance.now()};
 }
 viewer.addEventListener('wheel',e=>{if(!netUIReady)quietAt=performance.now()+125;stopMomentum();if(wheelMode==='scroll'&&!e.ctrlKey)return;e.preventDefault();wheelPoint={x:e.clientX,y:e.clientY};wheelDelta+=e.deltaY*(e.deltaMode===1?16:e.deltaMode===2?viewer.clientHeight:1);if(!wheelFrame)wheelFrame=requestAnimationFrame(flushWheel);},{passive:false});
 // Own the PDF gesture from its first contact. Native scrolling can otherwise
 // cancel the sequence before the second finger arrives, especially in an iframe.
 const touches=new Map();let pinch=null,touchFrame=0,touchClickTimer=0,touchMoved=false,pinchedSequence=false;
 // All motion is in CSS pixels and milliseconds, independent of frame rate.
 // Only a recent, uninterrupted one-finger touch can launch a glide.
 function stopMomentum(){
  const moving=!!momentum;momentum=null;if(momentumFrame)cancelAnimationFrame(momentumFrame);momentumFrame=0;
  if(moving)schedule();
 }
 function sampleDrag(d,time=performance.now()){
  if(!d.samples)return;
  d.samples.push({time,x:viewer.scrollLeft,y:viewer.scrollTop});
  while(d.samples.length>2&&d.samples[1].time<time-100)d.samples.shift();
  d.lastMove=time;
 }
 function glide(d,releasedAt=performance.now()){
  if(!d?.samples||!d.moved||pinchedSequence||reducedMotion.matches||document.hidden)return;
  const now=performance.now();if(releasedAt-d.lastMove>80)return;
  const samples=d.samples,last=samples.at(-1),first=samples.find(p=>p!==last&&p.time>=last.time-100)||samples.at(-2)||last,dt=last.time-first.time;
  if(dt<12)return;
  let vx=(last.x-first.x)/dt,vy=(last.y-first.y)/dt;
  const speed=Math.hypot(vx,vy);if(speed<.08)return;if(speed>3){vx*=3/speed;vy*=3/speed;}
  momentum={x:viewer.scrollLeft,y:viewer.scrollTop,vx,vy,last:now};
  function step(time){
   momentumFrame=0;const m=momentum;if(!m)return;
   if(document.hidden||reducedMotion.matches||touches.size){stopMomentum();return;}
   const elapsed=Math.min(48,Math.max(0,time-m.last)),decay=Math.exp(-elapsed/260),distance=260*(1-decay);m.last=time;
   const maxX=Math.max(0,viewer.scrollWidth-viewer.clientWidth),maxY=Math.max(0,viewer.scrollHeight-viewer.clientHeight);
   const nextX=m.x+m.vx*distance,nextY=m.y+m.vy*distance;
   m.x=clamp(nextX,0,maxX);m.y=clamp(nextY,0,maxY);
   m.vx=nextX!==m.x?0:m.vx*decay;m.vy=nextY!==m.y?0:m.vy*decay;
   viewer.scrollLeft=m.x;viewer.scrollTop=m.y;schedule();
   if(Math.hypot(m.vx,m.vy)<.035){stopMomentum();return;}
   momentumFrame=requestAnimationFrame(step);
  }
  momentumFrame=requestAnimationFrame(step);schedule();
 }
 document.addEventListener('visibilitychange',()=>{if(document.hidden)stopMomentum();});
 document.addEventListener('pointerdown',e=>{wheelFocus=null;if(!viewer.contains(e.target))stopMomentum();},{capture:true});
 window.addEventListener('pagehide',stopMomentum);
 reducedMotion.addEventListener?.('change',()=>{if(reducedMotion.matches)stopMomentum();});
 function holdClick(){clearTimeout(touchClickTimer);suppressClick=true;touchMoved=true;}
 function capture(id){try{viewer.setPointerCapture(id);}catch{}}
 function pairPosition(){const [a,b]=[...touches.values()];if(!a||!b)return null;return {x:(a.x+b.x)/2,y:(a.y+b.y)/2,distance:Math.max(1,Math.hypot(a.x-b.x,a.y-b.y))};}
 function startPinch(){
  const point=pairPosition();if(!point)return;
  const box=viewer.getBoundingClientRect(),sx=point.x-box.left,sy=point.y-box.top,y=viewer.scrollTop+sy,p=state.layout.find(p=>y<p.top+p.height)||state.layout.at(-1);if(!p)return;
  mounted.get(p.page)?.surface.anticipate?.();
  pinchedSequence=true;pinch={zoom:state.zoom,distance:point.distance,page:p.page,x:(viewer.scrollLeft+sx-p.left)/state.zoom,y:(y-p.top)/state.zoom};
  drag=null;holdClick();for(const id of touches.keys())capture(id);viewer.classList.remove('panning');viewer.classList.add('pinching');
  refresh();
 }
 // Keep page canvases, notes, pins and selection in the same coordinate system
 // throughout a touch gesture. Scale only the visible sheets on the compositor.
 // Fixed page gaps and the usual scroll limits are also applied in the preview.
 const pinchSheets=new Set();
 function clearPinchPreview(){
  if(!pinchSheets.size)return;
  for(const el of pinchSheets){el.style.removeProperty('transform');el.classList.remove('pinch-live')}
  pinchSheets.clear();stack.classList.remove('pinch-preview');
 }
 function showPinchPreview(zoom,sx,sy){
  const focus=entry(pinch.page);if(!focus)return false;
  const scale=zoom/state.zoom,vw=viewer.clientWidth,vh=viewer.clientHeight;
  const width=Math.max(vw,widest*zoom+24),last=state.layout.at(-1);
  const top=p=>p.gutter+(p.top-p.gutter)*scale;
  const left=p=>(width-p.width*scale)/2;
  const height=top(last)+Math.max(vh,last.height*scale)+pageGap-2;
  const x=clamp(left(focus)+pinch.x*zoom-sx,0,Math.max(0,width-vw));
  const y=clamp(top(focus)+pinch.y*zoom-sy,0,Math.max(0,height-vh));
  const dx=viewer.scrollLeft-x,dy=viewer.scrollTop-y;
  // Reflow normally when zooming out reveals a page that isn't loaded yet.
  let start=state.layout.indexOf(focus),sheets=[];
  while(start>0&&top(state.layout[start])>y)start--;
  for(let j=start;j<state.layout.length;j++){
   const p=state.layout[j],ty=top(p);if(ty>=y+vh)break;
   if(ty+p.height*scale<=y)continue;
   if(!mounted.has(p.page))return false;
   sheets.push([shells.get(p.page),left(p)+dx-p.left,ty+dy-p.top]);
  }
  if(!sheets.length)return false;
  for(const el of pinchSheets)if(!sheets.some(([sheet])=>sheet===el))el.classList.remove('pinch-live');
  for(const [el,xx,yy]of sheets){
   el.classList.add('pinch-live');pinchSheets.add(el);
   el.style.transform='translate3d('+xx+'px,'+yy+'px,0) scale('+scale+')';
  }
  stack.classList.add('pinch-preview');return true;
 }
 function flushTouch(commit=true){
  if(touchFrame){cancelAnimationFrame(touchFrame);touchFrame=0;}
  if(!pinch)return;const point=pairPosition();if(!point)return;
  const box=viewer.getBoundingClientRect(),sx=point.x-box.left,sy=point.y-box.top;
  const zoom=limitZoom(pinch.zoom*point.distance/pinch.distance);
  if(!commit&&showPinchPreview(zoom,sx,sy))return;
  clearPinchPreview();setZoom(zoom,{...pinch,sx,sy});
 }
 function startDrag(e){const time=e.timeStamp;drag={id:e.pointerId,x:e.clientX,y:e.clientY,left:viewer.scrollLeft,top:viewer.scrollTop,moved:false,lastMove:time,samples:e.pointerType==='touch'?[{time,x:viewer.scrollLeft,y:viewer.scrollTop}]:null};}
 viewer.addEventListener('pointerdown',e=>{
  const stopped=!!momentum;stopMomentum();
  // Printed net names own text selection. Other page areas keep grab/pinch.
  if(e.pointerType==='mouse'&&e.target.closest('.net-label')){suppressClick=false;return;}
  if(e.pointerType==='mouse'){if(e.button!==0||touches.size)return;suppressClick=false;startDrag(e);viewer.focus({preventScroll:true});return;}
  if(!touches.size){clearTimeout(touchClickTimer);touchMoved=stopped;suppressClick=stopped;pinchedSequence=false;startDrag(e);}
  touches.set(e.pointerId,{x:e.clientX,y:e.clientY});if(touches.size>=2){if(e.cancelable)e.preventDefault();flushTouch();startPinch();}
 });
 viewer.addEventListener('pointermove',e=>{
  if(!netUIReady&&e.buttons)quietAt=performance.now()+125;
  if(touches.has(e.pointerId)){touches.set(e.pointerId,{x:e.clientX,y:e.clientY});if(pinch){if(e.cancelable)e.preventDefault();if(!touchFrame)touchFrame=requestAnimationFrame(()=>flushTouch(false));return;}}
  if(!drag||drag.id!==e.pointerId)return;
  if(!drag.moved&&Math.hypot(e.clientX-drag.x,e.clientY-drag.y)>4){drag.moved=true;capture(e.pointerId);viewer.classList.add('panning');if(e.pointerType!=='mouse')holdClick();}
  if(drag.moved){if(e.cancelable)e.preventDefault();viewer.scrollLeft=drag.left+drag.x-e.clientX;viewer.scrollTop=drag.top+drag.y-e.clientY;sampleDrag(drag,e.timeStamp);schedule();}
 });
 function endPointer(e){
  // A touch begins implicitly captured by the hit SVG rect. Moving capture to
  // this viewport emits a bubbling loss from that rect, not an ended gesture.
  if(e.type==='lostpointercapture'&&e.target!==viewer)return;
  if(touches.has(e.pointerId)){
   const ended=drag,wasPinch=!!pinch;flushTouch();touches.delete(e.pointerId);pinch=null;drag=null;
   if(touches.size>=2){startPinch();return;}
   viewer.classList.remove('pinching','panning');
   if(touches.size){const [id,p]=[...touches][0];drag={id,x:p.x,y:p.y,left:viewer.scrollLeft,top:viewer.scrollTop,moved:touchMoved};}
   else{if(e.type==='pointerup'&&!wasPinch)glide(ended,e.timeStamp);if(touchMoved)touchClickTimer=setTimeout(()=>{suppressClick=false;},300);schedule();}
   return;
  }
  if(!drag||drag.id!==e.pointerId)return;const d=drag;drag=null;suppressClick=d.moved;viewer.classList.remove('panning');if(suppressClick){schedule();setTimeout(()=>{suppressClick=false;},0)}
 }
 for(const type of ['pointerup','pointercancel','lostpointercapture'])viewer.addEventListener(type,endPointer);
 // Prevent long-press selection and legacy Safari's outer-page magnification.
 viewer.addEventListener('contextmenu',e=>{if(!e.target.closest('.net-label'))e.preventDefault();});
 for(const type of ['gesturestart','gesturechange'])viewer.addEventListener(type,e=>e.preventDefault(),{passive:false});
 function resize(){stopMomentum();if(pinch)flushTouch();if(!viewer.clientWidth||!viewer.clientHeight)return;const a=anchor();if(state.fit)state.zoom=fitScale();else state.zoom=limitZoom(state.zoom);layout(a);if(pending){const r=pending;pending=null;focusRecord(r);}}
 viewer.addEventListener('keydown',e=>{if(e.ctrlKey||e.metaKey||e.altKey)return;if(e.key==='+'||e.key==='='){e.preventDefault();setZoom(state.zoom*1.25);}else if(e.key==='-'){e.preventDefault();setZoom(state.zoom/1.25);}else if(e.key==='0'){e.preventDefault();chooseFit('width');}else if(e.key.toLowerCase()==='f'&&(state.selected||state.selectedNet)){e.preventDefault();focusSelection();}});
 window.addEventListener('message',e=>{if(!host||e.source!==host||e.origin!==origin)return;const m=e.data;if(m?.channel!=='jcid-workbench'||m.schematicId!==context.schematicId||m.boardId!==context.boardId||m.session!==context.session)return;if(m.type==='resize')resize();if(m.type==='line-context'&&canSync&&(m.net===null||typeof m.net==='string'&&m.net.length<=180))reflectNetName(m.net);if(m.type==='reference'&&typeof m.component==='string'&&m.component.length<=128&&Number.isInteger(m.page)&&pages.some(p=>p.page===m.page))selectName(m.component,false,null,m.page);if(m.type==='select'&&(m.component===null||canSync&&typeof m.component==='string'&&m.component.length<=128)){const net=typeof m.net==='string'&&m.net.length<=180?m.net:null;reflectNetName(net);if(m.component===null&&net)void selectNetName(net);else selectName(m.component,false,typeof m.pad==='string'?m.pad:null);}});
 // Use the same page coordinate system as the original lookup rectangles.
 function focusNote(number,box){
  stopMomentum();const meta=pageData(number);state.page=meta.page;
  if(!box){state.fit='page';gotoPage(number);return}
  const [x,y,w,h]=box,fit=Math.min(viewer.clientWidth*.64/Math.max(w,1),viewer.clientHeight*.45/Math.max(h,1));
  const full=Math.min(viewer.clientWidth/meta.width,viewer.clientHeight/meta.height);
  state.fit=null;state.zoom=limitZoom(Math.max(full*.95,Math.min(fit,Math.max(2.8,full*6))));
  layout({page:number,x:x+w/2,y:y+h/2});
  viewer.focus({preventScroll:true});
 }
 const redrawTranslation=()=>{
  for(const n of [...mounted.keys()]){unmount(n);lastVisit.delete(n)}
  refresh();
 };
 await translation;
 if(D.portuguese121)await portuguese?.portable(D);
 window.JCIDPdfPages.configure(D);
 portuguese?.connect(D,{focusNote,redrawTranslation});
 if(doc.study121||document.body.classList.contains('pt121-study'))state.fit='page';
 // Reading, zoom and Portuguese notes already have all their coordinates.
 // Never let the lookup tables reset page buttons after an early jump.
 const search=$('componentSearch');
 for(const {el,disabled} of loadingControls)if(el.form!==search)el.disabled=disabled;
 new ResizeObserver(resize).observe(viewer);
 resize();
 if(!embedded&&!query.has('componente')&&location.hash)portuguese?.openAnchor?.(location.hash);
 [pinCatalog,netCatalog]=await Promise.all([pinLoading,netLoading]);
 netUIReady=true;
 for(const [number,m] of mounted){m.attachPins();netText(m,number);}
 for(const {el,disabled} of loadingControls)if(el.form===search)el.disabled=disabled;
 setSearchKind('net');refresh();if(canSync&&query.get('componente'))selectName(query.get('componente'),false,query.get('pad'),query.has('pagina')?Number(query.get('pagina')):null);send('ready');
})();
