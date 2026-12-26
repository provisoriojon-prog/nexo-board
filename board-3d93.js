/* Lightweight entry point. The WebGL renderer is loaded only on demand. */
(() => {
 'use strict';
 if(window.Nexo3D93)return;
 const base=new URL('.',document.currentScript.src),clone=x=>x==null?null:structuredClone(x);
 let engine=null,pending=null,button=null,generation=0;
 const remembered=new Map();
 function fingerprint(data){let h=2166136261;for(const char of JSON.stringify((data.boards||[]).map(b=>[String(b.id),b.points])))h=Math.imul(h^char.charCodeAt(0),16777619);return (h>>>0).toString(16);}
 function key(data,id=window.JCID_ACTIVE_BOARD?.id||'iphone-11-motherboard'){return 'nexo-3d-v1:'+id+':'+(data.nexusRevision||'base')+':'+fingerprint(data);}
 function configurationFor(data,id,validate=true){
  if(!data)return null;const k=key(data,id);let config=remembered.get(k);
  if(!config){try{config=JSON.parse(localStorage.getItem(k)||'null');}catch{}}
  if(!config&&data.nexo3D93?.geometry===fingerprint(data))config=data.nexo3D93;
  if(!config)return null;
  if(validate&&window.Nexo3DModel93&&!Nexo3DModel93.validateConfiguration(data,config).valid)return null;
  return clone(config);
 }
 function save(data,config){const saved={...clone(config),geometry:fingerprint(data)};remembered.set(key(data),saved);try{localStorage.setItem(key(data),JSON.stringify(saved));return true;}catch{return false;}}
 async function openStudy(){
  const ticket=generation;
  if(!engine?.isOpen())await open();
  if(ticket!==generation||!engine?.isOpen())return false;
  return engine.showStudy();
 }
 async function open(){
  if(document.body.classList.contains('board-loading')||document.body.classList.contains('source-mode'))return;
  if(engine?.isOpen()){engine.close();return;}
  if(pending)return pending;
  const ticket=generation;button.disabled=true;button.setAttribute('aria-busy','true');
  pending=(async()=>{try{
   await Promise.all([import(new URL('board-3d-model93.js?v=104',base)),import(new URL('board-3d-surface93.js?v=104',base)),import(new URL('board-3d-mounted94.js?v=104',base))]);
   if(!engine){const module=await import(new URL('board-3d-view93.js?v=106',base));engine=module.create({configurationFor:data=>configurationFor(data,undefined,false),save,fingerprint,onClose:()=>button.setAttribute('aria-pressed','false')});}
   if(ticket!==generation||document.body.classList.contains('source-mode')||document.body.classList.contains('board-loading'))return;
   await engine.open();button.setAttribute('aria-pressed',String(engine.isOpen()));
  }catch(error){engine?.close();const message=document.getElementById('boardImageNotice');if(message){message.textContent='Não foi possível abrir o 3D. '+(error.message||'Recarregue e tente novamente.');message.hidden=false;}console.error('NEXO 3D:',error);}finally{pending=null;button.disabled=false;button.removeAttribute('aria-busy');}})();return pending;
 }
 function install(){const panel=document.getElementById('nexusToolbar-display');if(!panel||button)return false;
  button=document.createElement('button');button.id='nexo3DButton';button.type='button';button.className='ribbon-button';button.setAttribute('aria-pressed','false');button.title='Abrir a placa 3D realista ou técnica';
  button.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m12 2 9 5v10l-9 5-9-5V7l9-5ZM3 7l9 5 9-5M12 12v10"/></svg><span>3D</span>';
  panel.appendChild(button);button.addEventListener('click',open);return true;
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
 document.addEventListener('click',event=>{if(event.target.closest('#boardEditorTool'))engine?.close();if(engine?.isOpen()&&event.target.closest('#fitView')){event.preventDefault();event.stopImmediatePropagation();engine.fit();if(document.documentElement.classList.contains('nexo-dual100'))window.JCIDBoardView?.fitMap?.();}},true);
 window.Nexo3D93=Object.freeze({open,openStudy,studyState:()=>engine?.studyState()||{active:false},close:()=>{generation++;engine?.close();},isOpen:()=>!!engine?.isOpen(),configurationFor,fingerprint,save,state:()=>engine?.state()||{open:false},projectPin:(id)=>engine?.projectPin(id),pickAt:(x,y)=>engine?.pickAt(x,y)});
})();
