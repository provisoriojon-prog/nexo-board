// One independent 3D page per open board. Only the main page owns the
// workspace session. Exchange view state directly with this exact same-origin
// window; no board data in the URL, network relay, or global message bus.
(() => {
 'use strict';
 const route=new URLSearchParams(location.search);
 const requested=route.get('janela')==='3d'&&route.get('board');
 const child=!!requested,html=document.documentElement,windows=new Map();
 if(child)html.classList.add('n3-window116','n3-starting116');
 const current=()=>window.JCIDDesktop?.currentDocument?.();
 const board=()=>window.JCIDBoardView,viewer=()=>window.Nexo3D93;
 const isVisual=id=>/^iphone-18-pro(?:-max)?-motherboard$/.test(id);
 const version=()=>window.JCID_BOARD?.nexusRevision||'base';
 let remote=false,active=false,docking=false,visual=null;
 function peer(win){
  try{
   if(!win||win.closed||win.location.origin!==location.origin||win.location.pathname!==location.pathname)return null;
   return win.Nexo3DWindow116||null;
  }catch{return null;}
 }
 function belongs(win,id){
  try{
   if(!win||win.closed||win.opener!==window)return false;
   const url=new URL(win.location.href);
   return url.origin===location.origin&&url.pathname===location.pathname&&
    url.searchParams.get('board')===id&&url.searchParams.get('janela')==='3d';
  }catch{return false;}
 }
 function record(id){
  const entry=windows.get(id);
  if(entry?.win.closed){windows.delete(id);return null;}
  return entry;
 }
 function focusCurrent(){
  const entry=record(current()?.itemId);
  if(!entry)return false;
  if(entry.ready&&!belongs(entry.win,entry.id)){windows.delete(entry.id);reflect();return false;}
  try{entry.win.focus();return true;}catch{windows.delete(entry.id);reflect();return false;}
 }
 function reflect(){
  if(child)return;
  const button=document.getElementById('nexo3DButton');
  if(!button)return;
  const entry=record(current()?.itemId);
  button.classList.toggle('n3-out116',!!entry?.ready);
  if(!button.disabled)button.title=entry?.ready?'Mostrar janela do 3D':'Abrir a placa 3D realista ou técnica';
  button.querySelector('span').textContent=entry?.ready?'3D ↗':'3D';
 }
 function launch(){
  if(child){
   if(docking)return;
   const main=peer(window.opener);
   if(!main)return 'A janela principal foi fechada. O modelo continua disponível aqui.';
   reconnect();docking=true;
   Promise.resolve(main.dock(window,requested,capture(requested))).then(ok=>{
    if(!ok)status('Não foi possível encaixar o 3D. Verifique se a mesma placa está disponível no mapa principal.');
   },()=>status('Não foi possível encaixar a janela.')).finally(()=>{docking=false;});
   return;
  }
  const doc=current(),id=doc?.itemId;
  if(!id)return 'Selecione uma placa para abrir uma nova janela.';
  if(focusCurrent())return;
  const url=new URL(location.href);url.search='';url.hash='';
  url.searchParams.set('board',id);url.searchParams.set('janela','3d');
  const width=Math.min(1320,Math.round((screen.availWidth||innerWidth)*.86));
  const height=Math.min(960,Math.round((screen.availHeight||innerHeight)*.86));
  let win;
  try{win=window.open(url.href,'_blank','popup=yes,width='+width+',height='+height+',resizable=yes,scrollbars=yes');}catch{}
  if(!win||win.closed||win===window)return 'Janela bloqueada. Permita pop-ups para o Nexo Board e tente novamente.';
  const entry={win,id,model:doc.modelId,state:capture(id),ready:false};
  windows.set(id,entry);
  try{win.focus();}catch{}
  watch();
 }
 let timer=0;
 function watch(){
  if(timer)return;
  timer=setInterval(()=>{
   for(const [id,entry] of windows){
    if(entry.win.closed||(entry.ready&&!belongs(entry.win,id))){windows.delete(id);reflect();}
   }
   if(!windows.size){clearInterval(timer);timer=0;}
  },800);
 }
 function capture(id){
  if(isVisual(id))return {visual:visual?.capture()};
  const state=viewer().studyState();
  return {revision:version(),view:viewer().presentation(),snapshot:board().snapshot(),
   study:state.active?{mode:state.mode,all:state.all,selected:state.selected,playing:state.playing,
    storyStepId:state.storyStepId,componentId:state.componentId,filter:state.filter,
    elapsed:state.elapsed,finished:state.finished,rate:state.rate}:null};
 }
 function claim(win,id){
  const entry=record(id);
  if(!entry||entry.win!==win||!peer(win)?.child)return null;
  return entry.state;
 }
 function ready(win,id){
  const entry=record(id);
  if(!entry||entry.win!==win||!peer(win)?.child)return;
  if(!entry.ready&&current()?.itemId===id){
   if(isVisual(id))visual?.suspend();
   else if(version()===entry.state?.revision)viewer().close();
  }
  entry.ready=true;entry.state=null;reflect();
 }
 // A page may refresh on either screen. WindowProxy survives the navigation,
 // but the old document, JS globals and WebGL resources do not.
 function remember(win,id,state){
  const entry=record(id);
  if(!entry||entry.win!==win)return;
  if(state)entry.state=structuredClone(state);
  else{windows.delete(id);reflect();}
 }
 function reconnect(){
  if(!active||!child||current()?.itemId!==requested)return;
  peer(window.opener)?.restorePeer(window,requested,current().modelId);
 }
 function restorePeer(win,id,model){
  if(child||record(id)||!belongs(win,id)||!peer(win)?.child)return;
  windows.set(id,{win,id,model,ready:true,state:null});
  watch();reflect();
 }
 function status(message){
  const el=document.querySelector('.nexo-3d93:not([hidden]) .n3-status116,.study18:not([hidden]) .n3-status116');
  if(el){el.textContent=message;el.hidden=false;}
  else {const notice=document.getElementById('boardImageNotice');if(notice){notice.textContent=message;notice.hidden=false;}}
 }
 function send(){
  if(remote||(!active&&child)||(!child&&!windows.size))return;
  const id=current()?.itemId;
  if(!id||isVisual(id)||document.body.matches('.source-mode,.board-loading'))return;
  if(child)reconnect();
  const target=child?window.opener:record(id)?.win;
  if(!target)return;
  const state=board().getState();
  peer(target)?.select(window,id,version(),state.component,state.pin,state.net);
 }
 function select(sender,id,revision,component,pin,net){
  if(remote||!id||current()?.itemId!==id||revision!==version()||document.body.matches('.source-mode,.board-loading'))return;
  if(child?(!active||sender!==window.opener||requested!==id):record(id)?.win!==sender)return;
  if(viewer()?.studyState().active||board().getStudyComponents().length)return;
  const b=board(),s=b.getState();
  if(s.component===component&&s.pin===pin&&s.net===net)return;
  remote=true;
  try{
   if(pin!=null){
    if(window.JCID_BOARD.pins[pin]?.via&&id==='iphone-11-motherboard'){
     if(!b.selectLineVia(pin,!child)&&net!=null)b.selectNet(net);
    }else if(child)b.selectReadingPin(pin);else b.focusPinById(pin);
   }
   else if(component!=null){if(child)b.selectComponentById(component);else b.focusComponentById(component);}
   else if(net!=null)b.selectNet(net);
   else b.clearSelection();
  }finally{remote=false;}
 }
 function shareLayers(e){
  const id=current()?.itemId;
  if(child||id!=='iphone-11-motherboard')return;
  const entry=record(id);
  if(entry?.ready)peer(entry.win)?.layers(window,id,version(),e.detail);
 }
 function layers(sender,id,revision,settings){
  if(child&&active&&sender===window.opener&&requested===id&&current()?.itemId===id&&version()===revision)
   board().applyLineLayers(settings);
 }
 function externalStudy(){
  if(child)return;
  const entry=record(current()?.itemId);
  if(entry?.ready&&peer(entry.win)?.child&&focusCurrent())return entry.win.Nexo3DWindow116.openStudy(window,entry.id,version());
 }
 async function openStudy(sender,id,revision){
  if(!active||!child||sender!==window.opener||requested!==id||revision!==version()||!viewer()?.isOpen())return false;
  if(viewer().studyState().active)return true;
  window.NexusFunctionStudies77?.open();
  return !!(await window.NexusFunctionStudies77?.open3D());
 }
 async function showStudy(state){
  if(!state)return;
  const flow=window.NexusFunctionStudies77;
  flow?.open({tutorial:false});
  const selection=window.NexusStudyFlow77;
  if(state.storyStepId)await window.NexusStudyStory83?.restore3D(state);
  else{
   if(Number.isInteger(state.componentId))selection?.focusComponent(state.componentId);
   if(state.filter&&state.filter!=='both')selection?.setDirectionFilter(state.filter);
   selection?.setPlaying(state.playing);
  }
  if(await flow?.open3D())viewer().restoreStudy(state);
 }
 async function dock(win,id,state){
  const entry=record(id);
  if(child||!entry||entry.win!==win||!peer(win)?.child)return false;
  if(current()?.itemId!==id){
   if(!await window.JCIDDesktop.openItem(entry.model,id))return false;
   await window.JCIDDesktop.whenReady();
  }
  if(current()?.itemId!==id||record(id)!==entry)return false;
  if(isVisual(id)){if(!visual)return false;visual.resume(state.visual);}
  else{
   if(state.revision!==version())return false;
   if(viewer().isOpen())viewer().close();
   if(state.snapshot&&!state.study){
    const s=state.snapshot;
    select(win,id,state.revision,s.component,s.pin,s.net);
   }
   await viewer().open(state.view);
   if(!viewer().isOpen()||!viewer().state().webgl||current()?.itemId!==id)return false;
   await showStudy(state.study);
  }
  windows.delete(id);reflect();window.focus();
  if(!win.closed)win.close();
  return true;
 }
 function leave(){
  if(!child||!active)return;
  active=false;
  const opener=peer(window.opener);
  if(opener){
   opener.remember(window,requested,null);
   try{window.opener.focus();window.close();}catch{}
  }
  // When the opener is gone, make 2D a normal workspace again. The
  // auxiliary page deliberately has session and note writes disabled.
  setTimeout(()=>{
   if(window.closed)return;
   const url=new URL(location.href);url.searchParams.delete('janela');url.hash='';
   location.replace(url.href);
  },100);
 }
 async function start(){
  if(!child){reflect();return;}
  try{
   const main=peer(window.opener),hand=main?.claim(window,requested);
   const state=hand?structuredClone(hand):null;
   if(current()?.itemId!==requested){
    const model=window.JCID_DEVICES?.models.find(m=>m.children.some(i=>i.id===requested));
    if(model)await window.JCIDDesktop.openItem(model.id,requested);
    await window.JCIDDesktop.whenReady();
   }
   const doc=current();
   if(doc?.itemId!==requested)throw Error('Esta placa não está disponível na biblioteca desta janela.');
   if(isVisual(requested)){
    if(!visual)throw Error('Não foi possível abrir o estudo visual.');
    visual.resume(state?.visual);
   }else{
    if(!doc.interactiveMapReady||window.JCIDBoards?.current()!==requested)throw Error('O mapa solicitado não foi carregado.');
    if(state&&state.revision!==version())throw Error('Esta placa tem alterações locais. Salve a edição antes de destacar o 3D.');
    if(state?.snapshot)board().restore(state.snapshot);
    await viewer().open(state?.view);
    if(!viewer().isOpen()||!viewer().state().webgl)throw Error('Não foi possível iniciar o 3D nesta janela.');
    await showStudy(state?.study);
   }
   document.title=doc.modelLabel+' · 3D · Nexo Board';
   html.classList.remove('n3-starting116');active=true;
   main?.ready(window,requested);
   window.dispatchEvent(new Event('resize'));
  }catch(error){
   peer(window.opener)?.remember(window,requested,null);
   html.classList.remove('n3-starting116','n3-window116');
   status(error.message);
   window.dispatchEvent(new Event('resize'));
  }
 }
 window.Nexo3DWindow116=Object.freeze({
  child,launch,focusCurrent,claim,ready,dock,select,remember,restorePeer,externalStudy,openStudy,layers,
  visual(controller){visual=controller;},
  leave
 });
 if(child){
  addEventListener('focus',reconnect);
  addEventListener('pagehide',()=>{
   if(active&&!docking&&current()?.itemId===requested)
    peer(window.opener)?.remember(window,requested,capture(requested));
  });
 }
 addEventListener('nexus:session-ready',start,{once:true});
 addEventListener('jcid:selection',send);
 addEventListener('nexo:layer-display11',shareLayers);
 addEventListener('jcid:document',()=>queueMicrotask(reflect));
 addEventListener('nexo:3d-visibility',()=>{
  if(child&&active&&!viewer()?.isOpen())leave();
 });
})();
