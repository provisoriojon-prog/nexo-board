// One small preference for every board. Alignment, active pair, pan and
// zoom are document state, not shared control defaults.
const key='nexo-3d-controls-v1';
const defaults=Object.freeze({open:true,spread:100,frame:true,angle:null,speed:1});
const bounded=(v,lo,hi,fallback)=>Number.isFinite(v)?Math.max(lo,Math.min(hi,v)):fallback;
const clean=v=>({
 open:typeof v?.open==='boolean'?v.open:true,
 spread:Math.round(bounded(v?.spread,0,100,100)),
 frame:typeof v?.frame==='boolean'?v.frame:true,
 angle:Number.isFinite(v?.angle)?Math.round(bounded(v.angle,-180,180,0)):null,
 speed:Math.round(bounded(v?.speed,.25,3,1)*4)/4
});
function read(fallback=defaults){
 try{const raw=localStorage.getItem(key);return raw?clean(JSON.parse(raw)):defaults;}
 catch{return fallback;}
}
let session=read(),pending={},timer=0,unavailable=false;
function flush(){
 clearTimeout(timer);timer=0;
 if(!Object.keys(pending).length)return;
 // Keep unsaved fields in memory if quota or private browsing blocks writes.
 session=clean({...read(session),...pending});
 try{localStorage.setItem(key,JSON.stringify(session));pending={};unavailable=false;}
 catch{unavailable=true;}
}
function get(){
 // Re-read at an opening boundary, never from the draw loop. This lets
 // separate windows share updates without jumping a live camera mid-drag.
 if(!unavailable)session=clean({...read(session),...pending});
 return session;
}
function remember(change,immediate=false){
 session=clean({...session,...change});
 Object.assign(pending,change);
 if(immediate)flush();else if(!timer)timer=setTimeout(flush,120);
 return session;
}
addEventListener('pagehide',flush);
document.addEventListener('visibilitychange',()=>{if(document.hidden)flush();});
const svg=path=>'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+path+'"/></svg>';
const degree=yaw=>{
 const n=Math.round(yaw*180/Math.PI)%360;
 return n>180?n-360:n< -180?n+360:n;
};
export function createControls({root,toolbar,rail,rotate,reset,detach,spinButton}){
 const distance=rail.querySelector('[type=range]'),check=rail.querySelector('[type=checkbox]');
 const actions=document.createElement('div');actions.className='n3-actions116';
 actions.innerHTML='<button type="button" data-view116="toggle" aria-controls="n3Settings116">'+svg('M3 6h7m4 0h7M3 12h11m4 0h3M3 18h4m4 0h10M10 4h4v4h-4zM14 10h4v4h-4zM7 16h4v4H7z')+'<span>Controles</span></button>'+
 '<button type="button" data-view116="window"></button>';
 toolbar.append(actions);
 const [toggle,pop]=actions.children;
 const panel=document.createElement('div');
 panel.id=root.classList.contains('study18')?'s18Settings116':'n3Settings116';toggle.setAttribute('aria-controls',panel.id);panel.className='n3-controls116';panel.setAttribute('role','group');panel.setAttribute('aria-label','Ajustes do 3D');
 panel.innerHTML='<label class="n3-angle116">Giro<input type="range" min="-180" max="180" step="1" aria-label="Ângulo de giro"><output></output></label>'+
 '<label class="n3-speed116" title="Velocidade do giro automático">Velocidade<input type="range" min="0.25" max="3" step="0.25" aria-label="Velocidade do giro automático"><output></output></label>'+
 '<button type="button" data-view116="reset" aria-label="Restaurar ajustes do 3D" title="Restaurar ajustes do 3D">'+svg('M4 10a8 8 0 1 1 1 7M4 4v6h6')+'</button>';
 toolbar.after(panel);
 const [angle,speed]=panel.querySelectorAll('input');
 const percent=document.createElement('output');percent.className='n3-percent116';
 distance.after(percent);rail.classList.add('n3-spacing116');panel.prepend(rail);
 const note=document.createElement('div');note.className='n3-status116';note.hidden=true;
 note.setAttribute('role','status');panel.after(note);
 let state=get(),lastAngle=null;
 function showMessage(message){note.hidden=!message;note.textContent=message||'';}
 function warnStorage(){
  if(unavailable)showMessage('Ajustes válidos só nesta sessão. O armazenamento do navegador está indisponível.');
 }
 function store(change,now){state=remember(change,now);warnStorage();}
 function expand(open){
  panel.hidden=!open;
  toggle.setAttribute('aria-expanded',String(open));
  toggle.title=(open?'Ocultar':'Mostrar')+' controles do 3D';
  toggle.setAttribute('aria-label',toggle.title);
 }
 function sync(yaw){
  if(panel.hidden)return;
  const value=degree(yaw);
  if(lastAngle===value)return;
  lastAngle=value;angle.value=String(value);angle.nextElementSibling.textContent=value+'°';
  angle.setAttribute('aria-valuetext',value+' graus');
 }
 function speedText(){
  const text=Number(speed.value).toLocaleString('pt-BR')+'×';
  speed.nextElementSibling.textContent=text;speed.setAttribute('aria-valuetext',text);
 }
 function separation(){percent.textContent=distance.value+'%';}
 function windowLabel(){
  const child=window.Nexo3DWindow116?.child;
  pop.title=child?'Encaixar na janela principal':'Abrir 3D em nova janela';
  pop.setAttribute('aria-label',pop.title);
  pop.innerHTML=svg(child?'M3 4h18v16H3zM14 4v16M6 12h5m-3-3 3 3-3 3':'M14 3h7v7M21 3 10 14M10 4H4v16h16v-6')+'<span>'+(child?'Encaixar':'Nova janela')+'</span>';
 }
 function load(){
  state=get();lastAngle=null;showMessage('');windowLabel();
  speed.value=String(state.speed);speedText();
  distance.value=String(state.spread);check.checked=state.frame;
  separation();expand(state.open);warnStorage();return state;
 }
 toggle.addEventListener('click',()=>{store({open:panel.hidden},true);expand(state.open);lastAngle=null;root.dispatchEvent(new Event('nexo:controls'));});
 pop.addEventListener('click',()=>{
  flush();showMessage('');
  const problem=detach();
  if(problem)showMessage(problem);
 });
 panel.querySelector('[data-view116=reset]').addEventListener('click',()=>{
  store(defaults,true);load();reset();
 });
 angle.addEventListener('input',()=>{
  const value=Number(angle.value);store({angle:value});rotate(value*Math.PI/180);
  sync(value*Math.PI/180);
 });
 speed.addEventListener('input',()=>{speedText();store({speed:Number(speed.value)});});
 distance.addEventListener('input',()=>{separation();store({spread:Number(distance.value)});});
 check.addEventListener('change',()=>store({frame:check.checked},true));
 panel.addEventListener('change',()=>{flush();warnStorage();});
 // Arrow keys move sliders natively and must not also pan the map.
 panel.addEventListener('keydown',e=>{
  if(e.key==='Escape'){e.preventDefault();toggle.click();toggle.focus();}
  if(e.target.matches('input')||e.key==='Escape')e.stopPropagation();
 });
 if(!spinButton)panel.querySelector('.n3-speed116').hidden=true;
 load();
 return {load,sync,separation,showMessage,flush,get settings(){return state;},pop};
}
