import './board-population113.js?v=114';
import './board-x114.js';
import './board-eleven114.js';
import './board-ports114.js';
import './board-se114.js';
import './board-population114.js';
import './board-twelve114.js';
import './board-twelve-parts114.js';
import './board-series115.js';
import './board-ports115.js';
import './board-population-data115.js';
import './board-population115.js';
// Read once per session, lazily, even if the 2D and 3D views open together.
// Only the common catalogue is retained here. No board or user data is stored.
let pending;
async function read(){
 const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),15000);
 try{
  const [compact,evidence]=await Promise.all(['board-3d-catalog94.json','board-3d-evidence94.json'].map(async file=>{
   const r=await fetch(new URL(file,import.meta.url),{signal:controller.signal});
   if(!r.ok)throw Error('Dados de montagem indisponíveis');
   return r.json();
  }));
  if(!Array.isArray(compact?.rows)||!Array.isArray(compact.columns)||!compact.columns.includes('boardIds')||
   !Array.isArray(compact.boardGroups)||!compact.boardGroups.every(Array.isArray)||!Array.isArray(compact.documents)||!evidence?.boards)
   throw Error('Dados de montagem inválidos');
  return {catalog:{compact},evidence};
 }catch(error){
  controller.abort();
  if(error.name==='AbortError')throw Error('Tempo esgotado ao abrir os dados de montagem');
  throw error;
 }finally{clearTimeout(timer)}
}
export function loadAssembly(){
 return pending??=read().catch(error=>{pending=null;throw error});
}
