import {configureLibraryManager,applyLibraryLayout,initializeLibraryManager} from './library-manager64.js';
import {listPackages,cleanupStaging,getFile,getLibrarySnapshot65} from './nexus-db.js';
import * as durableDocuments from './durable-documents65.js';
import {materialize,resourceUrl,safePath} from './nexus-manifest.js';
// The separate PDF viewer reads the existing library without running
// migration, writing layout snapshots or installing service workers.
const readerWindow=!!document.getElementById('pageViewer')&&!!document.getElementById('pageStack');
const baseCatalog=structuredClone(window.JCID_DEVICES||{version:1,models:[]}),baseRegistry=structuredClone(window.JCID_SCHEMATICS||{version:1,documents:[]});
let currentCatalog=baseCatalog,currentRegistry=baseRegistry;
// A verified package can reuse this installation's exact matching PDF assets.
// Never trust a render path supplied by a foreign package or compare by title.
const localReaders=new Map(baseRegistry.documents.filter(d=>d.reader121?.sha&&d.reader121.sha===d.pdf_sha256).map(d=>[d.pdf_sha256,d]));
function attachReader(next,source,manifest){
 delete next.reader121;delete next.study121;delete next.checkedReader121;
 const hash=source?.pdf_sha256;
 if(!hash||!manifest.files.some(f=>f.path===source.pdf&&f.sha256===hash))return;
 if(readerWindow)next.checkedReader121=true;
 const local=localReaders.get(hash);
 if(!local||local.page_count!==source.page_count)return;
 next.reader121=local.reader121;if(local.study121)next.study121=true;
}
let installed=[],offlinePromise,problem='',prepared=!!navigator.serviceWorker?.controller;
export const status=()=>({packages:installed,error:problem,controlled:!!navigator.serviceWorker?.controller,prepared});
const announce=()=>window.dispatchEvent(new CustomEvent('nexus:offline'));
export function readableError(error){
 const text=error?.message||String(error);
 if(/module script|service.?worker|load failed|fetch|networkerror|network request/i.test(text))return 'Não foi possível preparar o app offline. Confira a conexão e toque em “Tentar novamente”. Seus arquivos já importados foram mantidos.';
 return text;
}
export function localResource(item,path){if(item.nexus_document||item.nexus_server_package)return durableDocuments.localResource(item,path);if(!item.nexus_package)return path;const record=installed.find(p=>p.id===item.nexus_package),clean=safePath(String(path).split('?')[0]);if(!record?.manifest.files.some(f=>f.path===clean))return null;return resourceUrl(item.nexus_package,clean);}
export function assetDigest(item,path){
 const clean=safePath(String(path).split('?')[0]);
 if(item.nexus_document||item.nexus_server_package)return durableDocuments.assetDigest(item,clean);
 const record=installed.find(p=>p.id===item.nexus_package);
 return record?.manifest.files.find(f=>f.path===clean)?.sha256;
}
// Decode imported component artwork from the stored file itself. An <img> request
// routed through a worker is unnecessary here and is less reliable on mobile.
export async function loadImage(item,path){
 const clean=safePath(String(path).split('?')[0]),record=installed.find(p=>p.id===item.nexus_package),entry=record?.manifest.files.find(f=>f.path===clean);
 if(!entry||!/^image\//.test(entry.type))throw Error('Os desenhos desta placa não estão no pacote importado.');
 const file=await getFile(record.id,clean);
 if(!(file?.blob instanceof Blob)||!file.blob.size)throw Error('Não foi possível ler os desenhos guardados neste aparelho.');
 return file.blob.type===entry.type?file.blob:new Blob([file.blob],{type:entry.type});
}
export async function loadImageAsset(item,path){
 const base=new URL('.',location.href);let url;
 if(/^https?:\/\//i.test(path))url=new URL(path);else {const resolved=localResource(item,path);if(!resolved)throw Error('Os desenhos deste mapa não estão no pacote.');url=new URL(resolved,base);}
 if(url.origin!==base.origin||!url.pathname.startsWith(base.pathname))throw Error('Os desenhos devem pertencer à biblioteca deste aplicativo.');
 const relative=decodeURIComponent(url.pathname.slice(base.pathname.length)),match=/^__nexus_data__\/([^/]+)\/(.+)$/.exec(relative);let blob;
 if(match){safePath(match[2]);blob=(await getFile(match[1],match[2]))?.blob;}else {const response=await fetch(url);if(!response.ok)throw Error('Não foi possível carregar os desenhos.');blob=await response.blob();}
 if(!(blob instanceof Blob)||!blob.size||!/^image\//.test(blob.type))throw Error('Os desenhos deste mapa não estão disponíveis.');return blob;
}
export async function ensureOffline({update=false,signal}={}){
 if(!('serviceWorker' in navigator)||!window.isSecureContext)throw Error('Abra o endereço seguro do aplicativo para importar os arquivos.');
 if(signal?.aborted)throw new DOMException('Cancelado','AbortError');
 if(prepared&&!update)return true;
 if(!offlinePromise){
  offlinePromise=(async()=>{
   let timer,poll;
   try{
    const work=(async()=>{
     const registration=await navigator.serviceWorker.register(new URL('nexus-sw.js',import.meta.url),{scope:'./',updateViaCache:'none'});
     // Re-registering an unchanged URL can return the active worker without a
     // network check. An explicit update must finish before the UI reloads.
     if(update&&registration.active)await registration.update();
     const worker=registration.installing||registration.waiting||registration.active;
     await new Promise((resolve,reject)=>{const check=()=>{if(worker?.state==='redundant')reject(Error('Não foi possível preparar o app offline. Confira a conexão e toque em “Tentar novamente”.'));else if(worker?.state==='activated'&&navigator.serviceWorker.controller===worker)resolve();};poll=setInterval(check,150);check();});
     prepared=true;problem='';announce();return true;
    })();
    return await Promise.race([work,new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('A preparação offline demorou mais que o esperado. Confira a conexão e toque em “Tentar novamente”.')),90000);})]);
   }catch(error){problem=readableError(error);announce();throw Error(problem);}
   finally{clearTimeout(timer);clearInterval(poll);offlinePromise=null;}
  })();
 }
 if(!signal)return offlinePromise;
 let cancel;try{return await Promise.race([offlinePromise,new Promise((_,reject)=>{cancel=()=>reject(new DOMException('Cancelado','AbortError'));signal.addEventListener('abort',cancel,{once:true});})]);}finally{signal.removeEventListener('abort',cancel);}
}
export async function refresh({metadataOnly=false}={}){
 const ready=(await listPackages()).filter(p=>p.status==='ready').sort((a,b)=>(a.lastImportedAt||a.createdAt)-(b.lastImportedAt||b.createdAt));installed=ready;
 if(ready.length&&!readerWindow)await ensureOffline();
 const snapshot=await getLibrarySnapshot65();if(snapshot&&!readerWindow&&!window.Nexo3DWindow116?.child)await window.NexusLibraryManager.adoptSnapshot(snapshot.layout,snapshot.id);
 // A synchronized library is authoritative, even when its final package was
 // explicitly deleted. Bundled preview maps must never reappear underneath it.
 const models=new Map((snapshot?[]:baseCatalog.models).map(m=>[m.id,structuredClone(m)])),documents=new Map((snapshot?[]:baseRegistry.documents).map(d=>[d.id,structuredClone(d)]));
 for(const record of ready){const data=materialize(record);for(const m of data.models){const prior=models.get(m.id),children=new Map((prior?.children||[]).map(item=>[item.id,item]));for(const item of m.children)children.set(item.id,item);models.set(m.id,{...prior,...m,children:[...children.values()]});}for(const d of data.documents){
   attachReader(d,record.manifest.schematics.documents.find(s=>s.id===d.id),record.manifest);
   documents.set(d.id,d);
  }
 }
 const durable=durableDocuments.catalog(attachReader);for(const m of durable.catalog.models){const prior=models.get(m.id),children=new Map((prior?.children||[]).map(item=>[item.id,item]));for(const item of m.children)children.set(item.id,item);models.set(m.id,{...prior,...m,children:[...children.values()]});}for(const d of durable.registry.documents)documents.set(d.id,d);
 currentCatalog={version:1,models:[...models.values()].sort((a,b)=>(a.nexus_order??1000)-(b.nexus_order??1000))};currentRegistry={version:1,documents:[...documents.values()]};publishLibrary(metadataOnly);return installed;
}
export async function start(){
 const child=readerWindow||!!window.Nexo3DWindow116?.child;
 // A desktop server on loopback still works when Windows is disconnected.
 // A web reader never needs the PC catalog, even on a slow online connection.
 const browserReader=readerWindow&&document.documentElement.dataset.readerPlatform==='browser';
 const offlinePwa=navigator.onLine===false&&!!navigator.serviceWorker?.controller&&(readerWindow||!!document.getElementById('nexusFilesButton'));
 if(!child&&!offlinePwa)ensureOffline({update:true}).catch(()=>{if(prepared){problem='';announce();}});
 try{
  if(!child&&!offlinePwa)await initializeLibraryManager();
  let desktopProblem='';
  if(!offlinePwa&&!browserReader){
   try{await durableDocuments.ready({readOnly:readerWindow});if(!child)await durableDocuments.migrateLegacy();}
   catch(e){if(navigator.onLine!==false)desktopProblem=e.message;}
  }
  if(!child)await cleanupStaging();
  await refresh();
  if(desktopProblem){problem=desktopProblem;announce();}
 }catch(e){problem=e.message;announce();}
}

function publishLibrary(metadataOnly=true){
 const files=window.NexoFiles.visible(currentCatalog,currentRegistry);
 const result=applyLibraryLayout(files.catalog,files.registry);
 window.JCID_DEVICES=result.catalog;window.JCID_SCHEMATICS=result.registry;
 window.dispatchEvent(new CustomEvent('nexus:library',{detail:{metadataOnly}}));
}
configureLibraryManager({refresh,refreshMetadata:()=>publishLibrary(),render:()=>window.JCIDDesktop?.renderLibrary?.()});
durableDocuments.configure({refreshLibrary:refresh});
