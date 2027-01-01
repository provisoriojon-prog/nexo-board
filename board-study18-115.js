// Read-only, opt-in by the two source-only catalog entries. Rendering this
// study never registers a fake board with the session, importer, editor or PWA.
import * as T from './vendor/three/three.module.min.js';
import {createStudy} from './board-study18-model115.js?v=120';
import {visualLesson} from './charging-visual120.js?v=120';
import {motionMeshes} from './board-3d-motion104.js';
import {createControls} from './board-3d-controls116.js';
const clamp=(v,l,h)=>Math.min(h,Math.max(l,v));
export function mount(host,{label='18 Pro e Pro Max',qualifier=''}={}){
 const pane=document.createElement('section');pane.className='study18';
 pane.innerHTML=`<style>
 #sourcePlaceholder.preview18{display:block;padding:0;overflow:hidden}
 #sourcePlaceholder.preview18>.source-card{display:none}
 .study18{position:absolute;inset:0;display:flex;flex-direction:column;min-height:0;color:#214562;background:#f2f6f8;font:inherit}
 .study18 .s18-bar,.study18 .s18-group,.study18 .s18-rail,.study18 footer{display:flex;align-items:center;gap:5px;flex-wrap:wrap}
 .study18 .s18-bar{padding:6px 10px;background:#eef4f8;border-bottom:1px solid #c2d2df;gap:6px 10px}
 .study18 .s18-group,.study18 .s18-rail{flex-wrap:nowrap}
 .study18 .s18-group,.study18 .s18-rail,.study18 .s18-bar{font-size:12px;line-height:1.2}
 .study18 .s18-bar button,.study18 .s18-bar select,.study18 .s18-button{font:inherit;color:#143e5b;border:1px solid #abc2d6;background:white;min-height:28px;padding:4px 10px;border-radius:5px;cursor:pointer}
 .study18 button:hover,.study18 button:focus-visible,.study18 .s18-bar select{border-color:#189cb8;color:#006782;background:#dff3fa}
 .study18 .s18-rail label{display:flex;align-items:center;gap:3px}
 .study18 input{accent-color:#17859b}
 .study18 .s18-rail input[type=range]{width:clamp(74px,14vw,206px);cursor:pointer}
 .study18 .s18-bar button[hidden],.study18 .s18-rail[hidden]{display:none}
 .study18 canvas{flex:1 1 0;display:block;touch-action:none;width:100%;height:100%;min-height:0;cursor:grab;outline-offset:-2px;background:radial-gradient(ellipse at center,#fff 0%,#f2f6f8 70%,#e9f0f5 100%)}
 .study18 canvas:active{cursor:grabbing}
 .study18 footer{justify-content:space-between;gap:2px 12px;border-top:1px solid #c2d2df;padding:5px 10px;color:#3c607a;font-size:12px;line-height:1.28}
 .study18 footer strong{font-weight:600;color:#135067}
 .study18 .s18-button{font-size:12px}
 @media(max-width:630px),(max-height:560px){
 .study18 .s18-bar{gap:4px 6px;padding:4px 6px}.study18 .s18-bar button,.study18 .s18-bar select{padding:2px 6px}
 .study18 .s18-rail{flex:1 1 235px}.study18 .s18-rail input[type=range]{min-width:58px;flex:1}
 .study18 footer{font-size:11px;padding:3px 6px}.study18 .s18-help{display:none}}
 @media(max-width:374px){
 .study18 .s18-group,.study18 .s18-rail{gap:3px;width:100%;justify-content:space-between;min-width:0}
 .study18 .s18-bar button,.study18 .s18-bar select{padding-inline:3px}
 .study18 .s18-rail input[type=range]{min-width:32px;width:auto;flex:1 1 32px}
 .study18 .s18-rail input{margin-inline:1px}}
 </style>
 <div class="s18-bar" role="toolbar" aria-label="Estudo visual em 3D">
 <div class="s18-group">
  <select aria-label="Placa física"><option value="all">Conjunto</option><option value="logic">Solo · Lógica</option><option value="rf">Solo · RF</option></select>
  <button type="button" data-do="front">Frente</button><button type="button" data-do="back">Verso</button>
  <button type="button" data-do="fit" title="Repor a vista inicial">Enquadrar</button>
  <button type="button" data-spin18 aria-pressed="false">Girar</button>
 </div>
 <div class="s18-rail">
  <button type="button" data-do="join">Juntar</button>
  <input type="range" min="0" max="100" value="100" aria-label="Separação das placas">
  <button type="button" data-do="separate">Separar</button>
  <label><input type="checkbox" checked> Interposer</label>
 </div></div>
 <canvas tabindex="0" aria-label="Placa ilustrativa. Arraste para girar, use a roda para ampliar e o botão direito para mover."></canvas>
 <footer><span><strong>18 Pro e Pro Max · Estudo visual</strong> · Quatro vistas do PDF, sem redes ou leituras.</span>
 <span class="s18-help">Arraste para girar · Botão direito para mover · Roda para ampliar</span>
 <button type="button" class="s18-button" data-do="source">Ver fontes</button></footer>`;
 const el=s=>pane.querySelector(s),canvas=el('canvas'),select=el('select'),range=el('[type=range]'),check=el('[type=checkbox]');
 const sources=document.createElement('button');sources.type='button';sources.textContent='Voltar ao estudo 3D';
 // Windows WebKit loses the displayed WebGL surface on a buffer resize.
 // Keep its visible canvas stable across flips. Other ports render directly.
 const needsCopy=/^Win/.test(navigator.platform)&&navigator.vendor==='Apple Computer, Inc.';
 const output=needsCopy?canvas.getContext('2d'):null;
 const surface=output?document.createElement('canvas'):canvas;
 const renderer=new T.WebGLRenderer({canvas:surface,antialias:true,alpha:true,powerPreference:'low-power'});
 const scene=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,1,11000);
 camera.position.z=5600;
 let model,motion;
 try{
  model=createStudy();scene.add(model.root);
  motion=motionMeshes();motion.prepare(model.root);
 }catch(error){
  motion?.dispose();model?.dispose();renderer.dispose();renderer.forceContextLoss();throw error;
 }
 const {root,plates,frame}=model;
 let yaw=-.69,pitch=.205,zoom=1,dx=0,dy=0,span=1,disposed=false,raf=0,settle=0,lost=false;
 let width=0,height=0,ratio=0;
 let spin=false,spinTime=0,lesson=null;
 const spinButton=el('[data-spin18]');
 const controls=createControls({
  root:pane,toolbar:el('.s18-bar'),rail:el('.s18-rail'),spinButton,
  rotate:angle=>{lesson?.interrupt();setSpin(false);turn(angle-yaw,0,orbitCentre());update(true);},
  reset:()=>{lesson?.interrupt();fit();},
  detach:()=>window.Nexo3DWindow116.launch()
 });
 if(controls.settings.angle!==null)yaw=controls.settings.angle*Math.PI/180;
 pane.addEventListener('nexo:controls',()=>{controls.sync(yaw);update()});
 function setSpin(on){
  spin=on;spinTime=0;
  spinButton.textContent=spin?'Pausar':'Girar';spinButton.setAttribute('aria-pressed',String(spin));
  if(spin){zoom=1;dx=dy=0;}
  update();
 }
 spinButton.addEventListener('click',()=>setSpin(!spin));
 function suspend(){
  lesson?.suspend();setSpin(false);pane.hidden=true;host.classList.remove('preview18');sources.hidden=false;
 }
 function resume(state){
  controls.load();
  if(state){
   ({yaw,pitch,zoom,dx,dy}=state);select.value=state.pair;
   range.value=state.spread;check.checked=state.frame;setSpin(state.spin);
  }
  sources.hidden=true;host.classList.add('preview18');pane.hidden=false;
  lesson?.resume(state?state.lesson||null:undefined);canvas.focus();update();
 }
 const capture=()=>({yaw,pitch,zoom,dx,dy,pair:select.value,spread:range.value,frame:check.checked,spin});
 function setCamera(state,fast=false){
  ({yaw,pitch,zoom,dx,dy}=state);
  if(state.pair)select.value=state.pair;
  if(state.spread!=null)range.value=state.spread;
  if(state.frame!=null)check.checked=state.frame;
  if(state.spin!=null)setSpin(state.spin);
  update(fast);
 }
 lesson=visualLesson({pane,canvas,label,qualifier,read:capture,write:setCamera,update});
 const visual={capture:()=>({...capture(),lesson:lesson?.capture()}),suspend,resume};
 window.Nexo3DWindow116.visual(visual);
 function layout(){
  const together=select.value==='all',w=canvas.clientWidth,h=canvas.clientHeight;
  const space=+range.value*.01;
  const travel=w/h<.95?685:948;
  const gap=together?(model.closedGap+travel*space):0;
  frame.visible=together&&check.checked;
  plates[0].visible=select.value!=='rf';plates[1].visible=select.value!=='logic';
  plates[0].position.z=gap;plates[1].position.z=-gap;
  el('.s18-rail').hidden=!together;
  range.setAttribute('aria-valuetext',space?range.value+'% de separação':'Juntas');
  controls.separation();controls.sync(yaw);return gap;
 }
 function draw(){
  raf=0;if(disposed||lost||pane.hidden)return;
  if(spin){const now=performance.now();if(spinTime)yaw+=Math.min(66,now-spinTime)*.00048*controls.settings.speed;spinTime=now;}
  const gap=layout(),w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h)return;
  const dpr=Math.min(2,window.devicePixelRatio||1,Math.sqrt(((settle||spin)?1.8:5.4)*1e6/(w*h)));
  if(w!==width||h!==height||Math.abs(dpr-ratio)>.002){
   width=w;height=h;ratio=dpr;motion.resize(renderer,w,h,dpr);
  }
  const sceneW=680+1.36*gap,sceneH=1490+.30*gap;
  span=Math.max(sceneW/w,sceneH/h)/zoom;
  camera.left=-span*w/2;camera.right=-camera.left;camera.top=span*h/2;camera.bottom=-camera.top;
  camera.updateProjectionMatrix();root.position.set(dx,dy,0);root.rotation.set(pitch,yaw,0,'XYZ');
  motion.draw(renderer,scene,camera,!!settle||spin);
  if(output&&surface.width&&surface.height){
   if(canvas.width!==surface.width||canvas.height!==surface.height){
    canvas.width=surface.width;canvas.height=surface.height;
   }
   output.globalCompositeOperation='copy';output.drawImage(surface,0,0);
  }
  lesson?.project(root.rotation,dx,dy,span);if(spin)update();
 }
 function update(fast=false){
  if(disposed)return;
  if(fast){clearTimeout(settle);settle=setTimeout(()=>{settle=0;update()},148);}
  if(!raf)raf=requestAnimationFrame(draw);
 }
 function fit(angle){
  setSpin(false);
  zoom=1;dx=dy=0;
  if(angle==='front'||angle==='back'){
   yaw=angle==='front'?0:Math.PI;pitch=0;
   if(select.value==='all')range.value='0';
  }else{
   yaw=select.value==='all'?-.69:.39;pitch=.205;
   if(select.value==='all')range.value=controls.settings.spread;
   if(controls.settings.angle!==null)yaw=controls.settings.angle*Math.PI/180;
  }
  update();
 }
 function spacing(){
  setSpin(false);if(controls.settings.angle===null&&+range.value&&Math.abs(Math.sin(yaw))<.32){yaw=Math.cos(yaw)>=0?-.69:Math.PI-.69;pitch=.205;}
  dx=dy=0;zoom=1;update(true);
 }
 select.addEventListener('change',()=>fit());check.addEventListener('change',()=>update());
 range.addEventListener('input',spacing);
 pane.addEventListener('click',ev=>{
  const name=ev.target.closest('[data-do]')?.dataset.do;
  if(!name)return;
  if(name==='source'){
   suspend();sources.focus();return;
  }
  if(name==='join'||name==='separate'){range.value=name==='join'?'0':'100';range.dispatchEvent(new Event('input'));controls.flush();}
  else fit(name);
 });
 sources.addEventListener('click',()=>{if(!window.Nexo3DWindow116.focusCurrent())resume();});
 // Orbit about the visible centre after zooming into the drawing. Pick
 // only a depth plane here, never create a false part or pin selection.
 const pointers=new Map();
 let pivot=null;
 function orbitCentre(){
  if(Math.abs(dx)+Math.abs(dy)<.001)return null;
  const q=new T.Quaternion().setFromEuler(new T.Euler(pitch,yaw,0,'XYZ'));
  const normal=new T.Vector3(0,0,1).applyQuaternion(q);
  const inverse=q.invert();
  const centre=z=>new T.Vector3(-dx,-dy,z).applyQuaternion(inverse);
  if(Math.abs(normal.z)<.16)return centre(0);
  const depths=plates.filter(plate=>plate.visible).map(plate=>plate.position.z);
  if(frame.visible)depths.push(0);
  const positions=depths.map(z=>centre((z+normal.x*dx+normal.y*dy)/normal.z));
  const score=p=>Math.hypot(p.x/320,p.y/700);
  const best=positions.sort((a,b)=>score(a)-score(b))[0];
  return best&&score(best)<1.7?best:centre(0);
 }
 function turn(h,v,about){
  yaw+=h;pitch=clamp(pitch+v,-1.45,1.45);
  if(!about)return;
  const target=about.clone().applyEuler(new T.Euler(pitch,yaw,0,'XYZ'));
  dx=-target.x;dy=-target.y;
 }
 function scaleAt(k,x,y){
  const r=canvas.getBoundingClientRect(),next=clamp(zoom*k,.55,28);
  const d=span*(1-zoom/next);
  // The landscape PWA scales its layout to 60%. Keep the point underneath
  // the fingers fixed in CSS pixels, including during an off-centre pinch.
  dx+=(x-r.left-r.width*.5)*d*width/r.width;
  dy-=(y-r.top-r.height*.5)*d*height/r.height;
  span*=zoom/next;zoom=next;update(true);
 }
 canvas.addEventListener('contextmenu',e=>e.preventDefault());
 canvas.addEventListener('wheel',e=>{
  e.preventDefault();lesson?.interrupt();setSpin(false);scaleAt(Math.exp(-clamp(e.deltaY*(e.deltaMode===2?canvas.clientHeight:e.deltaMode===1?16:1),-300,300)*.0025),e.clientX,e.clientY);
 },{passive:false});
 canvas.addEventListener('pointerdown',e=>{
  if(e.pointerType!=='touch'&&e.button>2)return;
  lesson?.interrupt();setSpin(false);canvas.setPointerCapture(e.pointerId);canvas.focus({preventScroll:true});
  pointers.set(e.pointerId,{x:e.clientX,y:e.clientY,pan:e.shiftKey||e.button>0});
  pivot=pointers.size===1?orbitCentre():null;
 });
 function end(ev){
  if(pointers.delete(ev.pointerId))pivot=pointers.size===1?orbitCentre():null;
 }
 for(const type of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(type,end);
 canvas.addEventListener('pointermove',e=>{
  const p=pointers.get(e.pointerId);if(!p)return;
  const x=e.clientX,y=e.clientY,u=x-p.x,v=y-p.y;
  const r=canvas.getBoundingClientRect();
  if(pointers.size===2){
   const o=[...pointers.values()].find(t=>t!==p);
   const before=Math.hypot(p.x-o.x,p.y-o.y),after=Math.hypot(x-o.x,y-o.y);
   if(before>2&&after>2)scaleAt(after/before,(o.x+p.x)/2,(o.y+p.y)/2);
   dx+=u*span*width/r.width/2;dy-=v*span*height/r.height/2;
  }else if(pointers.size===1){
   if(p.pan){dx+=u*span*width/r.width;dy-=v*span*height/r.height;}
   else{
    turn(u/r.width*Math.PI*1.7,v/r.height*Math.PI,pivot);
   }
  }
  p.x=x;p.y=y;update(true);
 });
 canvas.addEventListener('keydown',e=>{
  if(e.ctrlKey||e.metaKey||e.altKey)return;
  const k=e.key;
  if(!['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','+','=','-','0'].includes(k))return;
  lesson?.interrupt();setSpin(false);
  if(k==='ArrowDown'||k==='ArrowUp')turn(0,k==='ArrowDown'?.12:-.12,orbitCentre());
  else if(k==='ArrowLeft'||k==='ArrowRight')turn(k==='ArrowRight'?.14:-.14,0,orbitCentre());
  else if(k==='+'||k==='='||k==='-')zoom=clamp(zoom*(k==='-'?.8:1.25),.55,28);
  else if(k==='0')fit();else return;
  e.preventDefault();e.stopPropagation();update(true);
 });
 surface.addEventListener('webglcontextlost',e=>{e.preventDefault();lost=true;lesson?.suspend();});
 surface.addEventListener('webglcontextrestored',()=>{lost=false;width=0;if(!pane.hidden)lesson?.resume();update();});
 const observer=new ResizeObserver(()=>{lesson?.resize();update();});
 sources.hidden=true;host.querySelector('.source-card').prepend(sources);
 host.classList.add('preview18');host.append(pane);observer.observe(canvas);
 function dispose(){
  if(disposed)return;
  disposed=true;lesson?.dispose();controls.flush();window.Nexo3DWindow116.visual(null);observer.disconnect();clearTimeout(settle);cancelAnimationFrame(raf);
  motion.reset();motion.dispose();model.dispose();renderer.dispose();renderer.forceContextLoss();
  if(output){canvas.width=canvas.height=surface.width=surface.height=1;}
  pane.remove();sources.remove();host.classList.remove('preview18');
 }
 try{draw();}catch(error){dispose();throw error}
 return {dispose,available:!!lesson,openCharge(){
  if(!lesson||disposed)return false;
  if(window.Nexo3DWindow116.focusCurrent())return true;
  if(pane.hidden)resume();
  lesson.enter();return true;
 }};
}
