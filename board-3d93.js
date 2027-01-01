/* Lightweight entry point. The WebGL renderer is loaded only on demand. */
(() => {
 'use strict';
 if(window.Nexo3D93)return;
 const base=new URL('.',document.currentScript.src),clone=x=>x==null?null:structuredClone(x);
 let engine=null,pending=null,button=null,generation=0;
 const remembered=new Map();
 function wifiBlock(){
  const map=window.NexoBoardFaces95?.wifi?.(window.JCID_BOARD);
  return map?.shown(window.JCIDBoardView?.getVisibleFaces?.())?map:null;
 }
 function syncVariant(){
  if(!button)return;
  const map=wifiBlock();
  if(map&&(pending||engine?.isOpen())){generation++;engine?.close();}
  const blocked=!!map;
  button.disabled=blocked||!!pending;
  button.classList.toggle('wifi-disabled',blocked);
  button.title=blocked?(map.only?'O módulo Wi-Fi está disponível apenas em 2D':
   'Oculte o módulo Wi-Fi para usar o 3D'):'Abrir a placa 3D realista ou técnica';
 }
 for(const event of ['jcid:faceschange','jcid:boardchange','jcid:document','jcid:boardloadstate','nexus:session-ready'])
  window.addEventListener(event,syncVariant);
 function fingerprint(data){let h=2166136261;for(const char of JSON.stringify((data.boards||[]).map(b=>[String(b.id),b.points])))h=Math.imul(h^char.charCodeAt(0),16777619);return (h>>>0).toString(16);}
 function key(data,id=window.JCID_ACTIVE_BOARD?.id||'iphone-11-motherboard'){return 'nexo-3d-v1:'+id+':'+(data.nexusRevision||'base')+':'+fingerprint(data);}
 function configurationFor(data,id,validate=true){
  if(!data)return null;const k=key(data,id);let config=remembered.get(k);
  if(!config){try{config=JSON.parse(localStorage.getItem(k)||'null');}catch{}}
  if(!config&&data.nexo3D93?.geometry===fingerprint(data))config=data.nexo3D93;
  if(!config&&data.nexusGeometry?.layout==='portrait-pair'){
   const boards=data.boards.map(b=>({id:b.id,points:data.nexusGeometry.sourceBoardPoints?.[b.id]}));
   const original=configurationFor({...data,boards,nexusGeometry:null},id,false);
   if(original){
    config=window.NexusBoardGeometry.rebaseAlignment(data,original);
    if(config)config.geometry=fingerprint(data);
   }
  }
  if(!config)return null;
  if(validate&&window.Nexo3DModel93&&!Nexo3DModel93.validateConfiguration(data,config).valid)return null;
  return clone(config);
 }
 function save(data,config){const saved={...clone(config),geometry:fingerprint(data)};remembered.set(key(data),saved);try{localStorage.setItem(key(data),JSON.stringify(saved));return true;}catch{return false;}}
 async function openStudy(){
  const external=!engine?.isOpen()&&window.Nexo3DWindow116?.externalStudy();
  if(external)return external;
  const ticket=generation;
  if(!engine?.isOpen())await open();
  if(ticket!==generation||!engine?.isOpen())return false;
  return engine.showStudy();
 }
 async function open(view){
  if(view instanceof Event)view=null;
  if(wifiBlock()){syncVariant();return;}
  if(document.body.classList.contains('board-loading')||document.body.classList.contains('source-mode'))return;
  if(!view&&window.Nexo3DWindow116?.focusCurrent())return;
  if(engine?.isOpen()){engine.close();return;}
  if(pending)return pending;
  const ticket=generation;button.disabled=true;button.setAttribute('aria-busy','true');
  pending=(async()=>{try{
   await Promise.all([import(new URL('board-3d-model93.js?v=115',base)),import(new URL('board-3d-surface93.js?v=119',base)),import(new URL('board-3d-mounted94.js?v=115',base))]);
   if(!engine){const module=await import(new URL('board-3d-view93.js?v=120',base));engine=module.create({configurationFor:data=>configurationFor(data,undefined,false),save,fingerprint,onClose:()=>button.setAttribute('aria-pressed','false')});}
   if(ticket!==generation||wifiBlock()||document.body.classList.contains('source-mode')||document.body.classList.contains('board-loading'))return;
   await engine.open(view);button.setAttribute('aria-pressed',String(engine.isOpen()));
  }catch(error){engine?.close();const message=document.getElementById('boardImageNotice');if(message){message.textContent='Não foi possível abrir o 3D. '+(error.message||'Recarregue e tente novamente.');message.hidden=false;}console.error('NEXO 3D:',error);}finally{pending=null;syncVariant();button.removeAttribute('aria-busy');}})();return pending;
 }
 function install(){const panel=document.getElementById('nexusToolbar-display');if(!panel||button)return false;
  button=document.createElement('button');button.id='nexo3DButton';button.type='button';button.className='ribbon-button';button.setAttribute('aria-pressed','false');button.title='Abrir a placa 3D realista ou técnica';
  button.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m12 2 9 5v10l-9 5-9-5V7l9-5ZM3 7l9 5 9-5M12 12v10"/></svg><span>3D</span>';
  panel.appendChild(button);button.addEventListener('click',open);syncVariant();return true;
 }
 if(!install()){const observer=new MutationObserver(()=>{if(install())observer.disconnect();});observer.observe(document.body,{childList:true,subtree:true});}
 // Direct links use the current board and wait for normal session restoration.
 // Standard startup and previously saved document choices stay unchanged.
 function openDirect(){
  if(location.hash.toLowerCase()!=='#3d'||!button||pending||engine?.isOpen()||!window.JCIDSession?.isReady())return;
  if(document.body.classList.contains('source-mode')||document.body.classList.contains('board-loading'))return;
  if(!document.documentElement.classList.contains('nexo-wide100')){
   window.JCIDBoardView?.closePanels?.();window.NexusToolbar45?.open?.('display');
  }
  open();
 }
 window.addEventListener('hashchange',openDirect);
 if(location.hash.toLowerCase()==='#3d'){
  if(window.JCIDSession?.isReady())queueMicrotask(openDirect);
  else window.addEventListener('nexus:session-ready',openDirect,{once:true});
 }
 window.addEventListener('jcid:boardchange',()=>{generation++;engine?.close();});
 let documentBlocked=false;
 new MutationObserver(()=>{const blocked=document.body.classList.contains('board-loading')||document.body.classList.contains('source-mode');if(blocked&&!documentBlocked){generation++;engine?.close();}documentBlocked=blocked;}).observe(document.body,{attributes:true,attributeFilter:['class']});
 // Edits remain a 2D operation; opening the editor restores the original map.
 document.addEventListener('click',event=>{if(event.target.closest('#boardEditorTool')&&document.getElementById('boardEditorTool')?.getAttribute('aria-pressed')!=='true')engine?.close();if(engine?.isOpen()&&event.target.closest('#fitView')){event.preventDefault();event.stopImmediatePropagation();engine.fit();if(document.documentElement.classList.contains('nexo-dual100'))window.JCIDBoardView?.fitMap?.();}},true);
 window.Nexo3D93=Object.freeze({open,openStudy,presentation:()=>engine?.presentation(),studyState:()=>engine?.studyState()||{active:false},restoreStudy:state=>engine?.restoreStudy(state),close:()=>{generation++;engine?.close();},isOpen:()=>!!engine?.isOpen(),configurationFor,fingerprint,save,state:()=>engine?.state()||{open:false},projectPin:(id)=>engine?.projectPin(id),pickAt:(x,y)=>engine?.pickAt(x,y)});
})();
