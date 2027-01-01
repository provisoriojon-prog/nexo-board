import {createControls} from './board-3d-controls116.js';
import {motionMeshes} from './board-3d-motion104.js';
import {netProbe} from './board-3d-xray99.js?v=116';
import {matchAssembly,makeSpacer,layerFace} from './board-3d-assembly99.js?v=115';
import {applyArtwork} from './board-3d-art99.js?v=115';
import {loadAssembly} from './board-assembly-data112.js?v=115';
import {studioMaterial,boardEdge,findBores,contours,contactFinish} from './board-3d-studio99.js?v=115';
import * as THREE from './vendor/three/three.module.min.js';
import {createMountedGroup} from './board-3d-packages94.js?v=119';

const $=id=>document.getElementById(id),clone=x=>structuredClone(x),clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const icon=path=>'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+path+'"/></svg>';
const paths={back:'m14 5-7 7 7 7',fit:'M3 9V3h6m6 0h6v6m0 6v6h-6M9 21H3v-6',align:'M4 5h10v14H4zM10 2h10v14H10z',close:'m6 6 12 12M6 18 18 6'};
export function create(store){
 let model=null,viewCache=null;
 const M=()=>model||window.Nexo3DModel93;
 const motion=motionMeshes();
 const root=document.createElement('section');root.className='nexo-3d93';root.hidden=true;root.setAttribute('aria-label','Mapa da placa em 3D');
 root.innerHTML='<div class="n3-toolbar"><button data-action="close" title="Voltar ao mapa 2D">'+icon(paths.back)+'2D</button><select class="n3-pairs" aria-label="Placa física em 3D"></select><button data-action="real" aria-label="Realista" aria-pressed="true" title="Alternar entre acabamento realista e mapa técnico">'+icon('M12 2 3 7v10l9 5 9-5V7zM3 7l9 5 9-5M12 12v10M7.5 4.5l9 5v5')+'<span>Realista</span></button><button data-action="mounted" aria-pressed="false" aria-label="Componentes montados" title="Componentes montados · dimensões estimadas">'+icon('M7 7h10v10H7zM9 3v4m6-4v4M9 17v4m6-4v4M3 9h4m-4 6h4m10-6h4m-4 6h4')+'<span>Componentes</span></button><button data-action="front">Frente</button><button data-action="back">Verso</button><button data-action="assembly" aria-label="Conjunto das duas placas" title="Conjunto das duas placas" aria-pressed="false" hidden>'+icon('m12 2 10 5-10 5L2 7zM2 12l10 5 10-5M2 17l10 5 10-5')+'<span>Conjunto</span></button><button data-action="spin" aria-label="Girar automaticamente" aria-pressed="false" title="Girar automaticamente">'+icon('M16 5h5V1M21 5a10 10 0 1 0 1 11M10 8l6 4-6 4z')+'<span>Girar</span></button><button data-action="fit" aria-label="Enquadrar" title="Enquadrar">'+icon(paths.fit)+'</button><button data-action="align" aria-label="Alinhar frente e verso" title="Ajustar frente e verso">'+icon(paths.align)+'<span>Alinhar</span></button></div><div class="n3-section" hidden><button type="button" data-action="join">Juntar</button><input type="range" min="0" max="100" value="100" aria-label="Separar as placas"><button type="button" data-action="separate">Separar</button><label title="Prévia aproximada da moldura entre as placas"><input type="checkbox" checked> Moldura</label></div><div class="n3-stage"><div class="n3-notice" role="status" hidden><p></p><button type="button" data-action="recover">Voltar ao 2D</button></div></div><div class="n3-hint"></div>';
 // Both views live under the same stage. In split mode the real map
 // keeps its own measured viewport, hit testing and camera.
 $('documentPanel').append(root);
 const dual=()=>document.documentElement.classList.contains('nexo-dual100');
 const stage=root.querySelector('.n3-stage'),selector=root.querySelector('.n3-pairs'),hint=root.querySelector('.n3-hint'),notice=root.querySelector('.n3-notice');
 const dialog=document.createElement('dialog');dialog.className='n3-dialog';dialog.id='nexo3DAlignment';dialog.setAttribute('aria-labelledby','n3AlignmentTitle');
 dialog.innerHTML='<header><strong id="n3AlignmentTitle">Frente e verso</strong><button data-align="close" aria-label="Fechar ajuste">'+icon(paths.close)+'</button></header><div class="n3-fields"><label>Frente<select name="front"></select></label><label>Verso<select name="back"></select></label></div><canvas class="n3-preview" aria-label="Prévia dos contornos: arraste para ajustar o verso"></canvas><div class="n3-legend"><span class="n3-front-color">Frente · ciano</span><span class="n3-back-color">Verso · rosa</span></div><div class="n3-fields"><button data-align="left" title="Girar verso à esquerda">'+icon('M3 9a8 8 0 1 1 0 7M3 3v6h6')+'</button><button data-align="right" title="Girar verso à direita">'+icon('M21 9a8 8 0 1 0 0 7M21 3v6h-6')+'</button><button data-align="mirrorH">Espelhar H</button><button data-align="mirrorV">Espelhar V</button><button data-align="reset">Sugerir</button></div><div class="n3-fields"><label>X (%)<input name="dx" type="number" step="0.1" value="0"></label><label>Y (%)<input name="dy" type="number" step="0.1" value="0"></label></div><p class="n3-help">Sobreponha os contornos. O verso é visto através da frente nesta prévia. A espessura e as alturas são estimadas pelo encapsulamento; não são medidas para fabricação.</p><p class="n3-error" role="status"></p><footer><button data-align="cancel">Cancelar</button><button data-align="apply" class="n3-apply">Aplicar</button></footer>';
 document.body.append(dialog);
 let opened=false,data=null,config=null,renderer=null,scene=null,camera=null,group=null,body=null,faces=[],extent=100,ratio=1,origin=[0,0],height=100,zoom=1,pan=[0,0],yaw=-.32,pitch=.36,raf=0,textureDirty=true,lastSignature='',quality=2048,lost=false,frameCount=0,drawTime=0;
 let draft=null,baseBack=null,alignmentScale=1,previewMapping=null,openSerial=0,alignNew=false,detailTimer=0,readingsRevision=0,readingsStore=null;
 let catalog94={components:[]},evidence94={boards:{}},mountedMode=true,metadata94=null,metadataError='',physicalScale=null,pcbThicknessMm=.8;
 let probe=null,realistic=true,art='off',artController=null,spin=false,spinTime=0;
 const marker=document.createElement('i'),other=document.createElement('button');
 marker.className='n3-via116';marker.setAttribute('aria-hidden','true');marker.hidden=true;
 other.type='button';other.className='n3-other116';other.hidden=true;
 let markerPoint=null,otherPair=null,resumeProbe=false;
 let together=false,stack=null,walls=[],spacer=null,gap=0,spread=100,spreadMm=32;
 const assemblyButton=root.querySelector('[data-action=assembly]'),section=root.querySelector('.n3-section'),distance=section.querySelector('input[type=range]'),frameCheck=section.querySelector('input[type=checkbox]');
 const realButton=root.querySelector('[data-action=real]'),spinButton=root.querySelector('[data-action=spin]');
 const mountedButton=root.querySelector('[data-action=mounted]');
 const readerButton=document.createElement('button');
 readerButton.type='button';readerButton.dataset.action='sim';readerButton.hidden=true;
 mountedButton.after(readerButton);
 let hideReader=false;
 const pointers=new Map(),alignmentFaces=new Map();let gesture=null,ownSelection=false,magnet=null;
 const raycaster=new THREE.Raycaster(),pointer=new THREE.Vector2();
 const mobile=()=>matchMedia('(pointer:coarse)').matches;
 const current=()=>config?.pairs.find(p=>p.id===config.activePairId);
 const availablePairs=()=>{const ids=window.JCIDBoardView.getState().visibleFaces;return !Array.isArray(ids)?config?.pairs||[]:(config?.pairs||[]).filter(p=>ids.includes(String(p.frontId))||ids.includes(String(p.backId)));};
 const controls=createControls({
  root,toolbar:root.querySelector('.n3-toolbar'),rail:section,spinButton,
  rotate:angle=>{
   if(!opened||!group||lost)return;
   stopFlight();setSpin(false);
   if(zoom<=1.01){yaw=angle;refit=true;}
   else orient(angle,pitch,orbitPivot());
   wheelFrame();
  },
  reset:()=>{
   setSpin(false);spread=controls.settings.spread;
   if(together){assemblyAngle();positionLayers();}
   else{yaw=realistic?.42:-.32;pitch=realistic?.42:.36;}
   updateHint();fit();
  },
  detach:()=>window.Nexo3DWindow116.launch()
 });
 root.addEventListener('nexo:controls',()=>{controls.sync(yaw);resize();});
 function presentation(){
  // The study temporarily swaps the assembled view for the signal's pair.
  // Transfer the return view too, so “Placa 3D” restores the same assembly.
  const back=lesson?.active()?returnPair:null;
  return {xray:!!probe?.active(),pairId:back?.id??config?.activePairId,together:back?.together??together,realistic,mountedMode,hideReader,spin,
   yaw:back?.yaw??yaw,pitch:back?.pitch??pitch,zoom:back?1:zoom,pan:[...pan],height,spread,frame:frameCheck.checked};
 }
 function applyCamera(view){
  if(!view)return;
  if(Number.isFinite(view.yaw)&&Number.isFinite(view.pitch)){yaw=view.yaw;pitch=clamp(view.pitch,-1.45,1.45);}
  if(view.spin){setSpin(true);schedule();return;}
  if(Number.isFinite(view.zoom)&&view.zoom!==1&&Number.isFinite(view.height)&&view.height>0&&
      Array.isArray(view.pan)&&view.pan.length===2&&view.pan.every(Number.isFinite)){
   pan=[...view.pan];zoom=clamp(view.zoom,.45,32);height=view.height;autoFrame=null;
  }
  schedule();
 }
// The study uses the same scene, camera and picking as normal inspection.
 // Only this voluntary mode opens the two sides like a book.
 let lesson=null,flight=null,lessonTicket=0,returnPair=null;
 // The Windows WebKit compositor can stop presenting WebGL after its first
 // buffer resize even while the scene is drawn correctly. Mirror only the
 // finished 3D frames on that port, never the animation ticks or other GPUs.
 const windowsWebKit=/^Win/.test(navigator.platform)&&navigator.vendor==='Apple Computer, Inc.';
 let mirror=null,lastBuffer='',mirrorNeeded=false;
 function releaseMirror(){
  if(mirror){mirror.canvas.remove();mirror.canvas.width=mirror.canvas.height=1;mirror=null;}
 }
 function present(){
  if(!windowsWebKit)return;
  const source=renderer.domElement,w=source.width,h=source.height,size=w+'x'+h;
  mirrorNeeded=mirrorNeeded||!!(lastBuffer&&lastBuffer!==size)||!!lesson?.active();
  lastBuffer=size;
  if(!mirrorNeeded||!w||!h)return;
  if(!mirror){
   const copy=document.createElement('canvas');copy.className='n3-mirror';
   copy.style.cssText='position:absolute;inset:0;width:100%;height:100%;pointer-events:none';
   copy.setAttribute('aria-hidden','true');
   mirror=copy.getContext('2d');
   if(!mirror)return;
   source.after(copy);
  }
  if(mirror.canvas.width!==w||mirror.canvas.height!==h){mirror.canvas.width=w;mirror.canvas.height=h;}
  mirror.globalCompositeOperation='copy';
  mirror.drawImage(source,0,0);
 }
 function studyScene(){
  return {data,group,body,faces,ratio,origin,model:M(),walls,assembly:together&&stack?.reviewed?stack:null};
 }
 function stopFlight(){flight=null;}
 function flyTo(target,animate){
  setSpin(false);magnet=null;autoFrame=null;
  const startZoom=115*zoom/height;
  const distance=Math.hypot(target.pan[0]-pan[0],target.pan[1]-pan[1]);
  const travel=distance*Math.min(startZoom,target.zoom)/115;
  const scaleChange=Math.abs(Math.log(startZoom/target.zoom));
  if(!animate||(travel<.002&&scaleChange<.003&&Math.abs(target.yaw-yaw)+Math.abs(target.pitch-pitch)<.002)){
   flight=null;({yaw,pitch,pan,zoom}=target);height=115;
  }else{
   const delta=Math.atan2(Math.sin(target.yaw-yaw),Math.cos(target.yaw-yaw));
   // Pull back on long pans between the opened faces. Close neighbours
   // keep the same magnification, e.g. the two coils of the converter.
   const duration=clamp(390+travel*125+scaleChange*65+Math.abs(delta)*70,390,850);
   const lift=clamp((travel-.42)*.46,0,1.25);
   flight={start:performance.now(),target,delta,yaw,pitch,pan:[...pan],zoom:startZoom,duration,lift};
   height=115;zoom=flight.zoom;
  }
  schedule();
 }
 function stepFlight(){
  if(!flight)return false;
  const from=flight,to=from.target,t=clamp((performance.now()-from.start)/from.duration,0,1),e=t*t*(3-2*t);
  yaw=from.yaw+from.delta*e;pitch=from.pitch+(to.pitch-from.pitch)*e;
  zoom=Math.exp(Math.log(from.zoom)*(1-e)+Math.log(to.zoom)*e)/(1+4*from.lift*e*(1-e));
  pan=[0,1].map(i=>from.pan[i]+(to.pan[i]-from.pan[i])*e);
  if(t===1){flight=null;({yaw,pitch,pan,zoom}=to);}
  return !!flight;
 }
 function endStudy(restore=true){
  lessonTicket++;
  if(!lesson?.active())return;
  lesson.exit();stopFlight();
  if(restore&&opened&&config&&renderer&&!lost){
   if(returnPair&&availablePairs().some(p=>p.id===returnPair.id)){
    const rebuild=together!==returnPair.together||config.activePairId!==returnPair.id;
    config.activePairId=returnPair.id;together=returnPair.together;
    if(rebuild)build();else if(together)syncFrame();
    yaw=returnPair.yaw;pitch=returnPair.pitch;
   }
   fit();schedule(true);
  }
  returnPair=null;
 }
 async function showStudy(){
  const ticket=++lessonTicket;
  if(!opened||!renderer||lost||!config||dialog.open)return false;
  if(!lesson){
   const module=await import('./board-3d-study105.js?v=120');
   if(ticket!==lessonTicket||!opened||!config||lost)return false;
   lesson=module.createStudy({root,stage,close,leave:endStudy,fly:flyTo,manual:stopFlight,schedule});
  }
  const state=window.NexusStudyFlow77?.presentation();
  if(!state?.studyId||window.NexoToolWindows.byId('functionStudiesPane')?.hidden)return false;
  if(lesson.active()){lesson.reframe();return true;}
  const owners=M().ownership(data).pins;
  // A lesson can cross the interposer after its first step. Choose once
  // from its complete set of pads, never rebuild the GPU scene per step.
  const study=window.NexusFunctionStudies77?.getStudy();
  const pinIds=study?.tutorial?study.flows.flatMap(f=>[f.from.pinId,f.to.pinId]):state.routes.flatMap(r=>[r.fromPinId,r.toPinId]);
  const faceIds=new Set(pinIds.map(id=>owners.get(String(id))).filter(v=>v!=null));
  const needed=availablePairs().find(p=>[...faceIds].every(id=>p.frontId===id||p.backId===id));
  const multiple=!needed&&study?.tutorial&&stack?.reviewed&&[...faceIds].every(id=>
   stack.layers.some(layer=>layer.frontId===id||layer.backId===id));
  if(!needed&&!multiple)return false;
  setSpin(false);magnet=null;stopFlight();probe?.reset();
  returnPair={id:config.activePairId,together,yaw,pitch};
  if(multiple){
   if(!together){together=true;build();}
  }else if(together||config.activePairId!==needed.id){
   together=false;config.activePairId=needed.id;build();
  }
  for(const f of faces)disposeDetail(f);
  lesson.enter(studyScene());
  if(multiple)syncFrame();
  resize();schedule(true);return true;
 }
 function viewFit(){if(lesson?.active())lesson.reframe();else fit();}
 window.addEventListener('nexo:study-close',()=>endStudy());
 window.addEventListener('nexo:study-fit',()=>lesson?.reframe());
 function state(){return{open:opened,webgl:!!renderer&&!lost,pair:clone(current()||null),configuration:config?clone(config):null,faces:faces.map(f=>({id:f.face.id,side:f.side,z:f.mesh.position.z,pins:f.face.pins.length,selectedPins:f.surface.stats.selectedPinIds.length,contacts:f.finish?.body.visible?f.finish.body.count:0,texture:[f.surface.canvas.width,f.surface.canvas.height],detail:f.detail?{bounds:f.detail.surface.bounds,size:[f.detail.surface.canvas.width,f.detail.surface.canvas.height]}:null})),mounted:{enabled:mountedMode,readerHidden:hideReader,realistic,art,spin,xray:probe?.status(),details:body?.userData?.details,assembly:{available:!!stack,active:together,spread,sections:stack?.frames?.map(f=>f.count),contacts:stack?.count,direct:stack?.direct||0,offsetMm:stack?.maxOffsetMm,thicknessMm:spacer?.depthMm,frame:!!spacer?.mesh.visible},ready:!!metadata94,error:metadataError,scale:physicalScale,pcbThicknessMm,faces:faces.map(f=>({id:f.face.id,plans:f.plan?.plans.map(p=>({componentId:p.componentId,kind:p.kind,heightMm:p.heightMm,bbox:p.bbox})),omitted:f.plan?.omitted,stats:f.mounted?.stats}))},controls:{...controls.settings},camera:{yaw,pitch,zoom,pan:[...pan]},frameCount,lastDrawMs:drawTime,pending:!!raf};}
 function message(text){notice.querySelector('p').textContent=text;notice.hidden=!text;}
 function enableControls(enabled){for(const control of root.querySelectorAll('.n3-toolbar button:not([data-action=close]),.n3-toolbar select,.n3-controls116 input,.n3-controls116 button,.n3-probe button'))control.disabled=!enabled;}
 // A GPU process restart may leave the original canvas permanently lost.
 // Give the browser first chance to restore it. Replace at most one canvas
 // per opening, keeping the camera, buffers on the CPU and the selected net.
 let recoveryTimer=0,replaced=false,wheelTimer=0;
 function endWheel(){clearTimeout(wheelTimer);wheelTimer=0;}
 function wheelFrame(){
  endWheel();
  wheelTimer=setTimeout(()=>{wheelTimer=0;schedule();},145);
  schedule();
 }
 function stopRecovery(){clearTimeout(recoveryTimer);recoveryTimer=0;}
 // Three rebuilds its GL caches on restore. Detach the previous context's
 // buffer/texture listeners while it is still lost, or later disposal of a
 // shared face or chip can call deleteBuffer on the restored context.
 // Keep the CPU arrays, map canvases, materials and instance transforms.
 function retireGraphics(){
  motion.dispose();
  const assets=new Set();
  scene?.traverse(obj=>{
   if(obj.isInstancedMesh)assets.add(obj);
   if(obj.geometry)assets.add(obj.geometry);
   for(const mat of (Array.isArray(obj.material)?obj.material:[obj.material])){
    if(!mat)continue;
    assets.add(mat);
    if(mat.map?.isTexture)assets.add(mat.map);
    if(mat.uniforms?.atlas?.value?.isTexture)assets.add(mat.uniforms.atlas.value);
   }
  });
  for(const asset of assets)asset.dispose();
 }
 function resumeGraphics(){
  stopRecovery();lost=false;renderer.domElement.style.visibility='';
  if(!opened)return;
  enableControls(true);mountedButton.disabled=!metadata94;message('');
  if(!faces.length)build();
  else{
   if(realistic)motion.prepare(group);
   if(lesson?.active())lesson.attach(studyScene());
  }
  resize();schedule(true);
 }
 function queueRecovery(){
  if(!opened||!lost||document.hidden||recoveryTimer||replaced)return;
  recoveryTimer=setTimeout(()=>{
   recoveryTimer=0;
   if(!lost||!opened||document.hidden)return;
   replaced=true;
   const focus=document.activeElement===renderer.domElement;
   try{
    initRenderer();
    resumeGraphics();
    if(focus)renderer.domElement.focus({preventScroll:true});
   }catch{
    lost=true;enableControls(false);
    message('O 3D ainda está indisponível. Volte ao mapa 2D e reabra o modelo para tentar novamente.');
   }
  },1800);
 }
 function initRenderer(){
  if(renderer&&!lost)return;
  const previous=renderer;
  const canvas=document.createElement('canvas');canvas.className='n3-canvas';canvas.tabIndex=0;canvas.setAttribute('role','application');canvas.setAttribute('aria-label','Placa 3D. Arraste para girar; dois dedos ou botão direito para mover; roda ou pinça para ampliar.');
  const next=new THREE.WebGLRenderer({canvas,antialias:true,alpha:true,powerPreference:'low-power'});
  if(next.getContext().isContextLost()){next.dispose();throw Error('Contexto gráfico indisponível.');}
  if(previous){previous.domElement.remove();previous.dispose();}
  renderer=next;lost=false;
  renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.setClearColor(window.JCIDBoardView.getAppearance().background);stage.prepend(canvas);
  if(!scene){
   scene=new THREE.Scene();camera=new THREE.OrthographicCamera(-100,100,100,-100,.1,1000);camera.position.set(0,0,300);camera.lookAt(0,0,0);group=new THREE.Group();scene.add(group);scene.add(new THREE.HemisphereLight(0xffffff,0x5b6273,2.1));const keyLight=new THREE.DirectionalLight(0xfff8ed,2.8);keyLight.position.set(-90,100,180);scene.add(keyLight);const backLight=new THREE.DirectionalLight(0xddeaff,1.7);backLight.position.set(70,-50,-150);scene.add(backLight);
   probe=netProbe(stage,group,focusNetwork);
  }
  canvas.addEventListener('webglcontextlost',event=>{
   if(canvas!==renderer?.domElement)return;
   event.preventDefault();endWheel();motion.reset();lesson?.detach();releaseMirror();lost=true;setSpin(false);enableControls(false);
   pointers.clear();gesture=magnet=null;
   if(raf)cancelAnimationFrame(raf);raf=0;clearTimeout(detailTimer);
   canvas.style.visibility='hidden';
   retireGraphics();
   message(replaced?'O 3D foi interrompido de novo. Volte ao mapa 2D e reabra o modelo para tentar novamente.':'Restaurando a placa 3D. Você pode continuar usando o mapa 2D.');
   queueRecovery();
  });
  canvas.addEventListener('webglcontextrestored',()=>{if(canvas===renderer?.domElement)resumeGraphics();});
  canvas.addEventListener('contextmenu',e=>e.preventDefault());
  canvas.addEventListener('pointerdown',e=>{if(e.button>2)return;e.preventDefault();lesson?.interact();setSpin(false);magnet=null;canvas.focus({preventScroll:true});canvas.setPointerCapture(e.pointerId);pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});startGesture(e);});
  canvas.addEventListener('pointermove',e=>{
   if(!pointers.has(e.pointerId))return;const previous=pointers.get(e.pointerId);pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
   if(!gesture)return;const r=canvas.getBoundingClientRect(),uiScale=r.width/(canvas.clientWidth||r.width);
   if(pointers.size>=2){const [a,b]=[...pointers.values()],mid=[(a.x+b.x)/2,(a.y+b.y)/2],distance=Math.max(1,Math.hypot(a.x-b.x,a.y-b.y));if(!gesture.multi){startGesture(e);return;}const factor=distance/gesture.distance;zoomAt(factor,...gesture.mid);movePan(mid[0]-gesture.mid[0],mid[1]-gesture.mid[1]);gesture.distance=distance;gesture.mid=mid;gesture.moved=true;
   }else {const dx=e.clientX-previous.x,dy=e.clientY-previous.y;if(Math.hypot(e.clientX-gesture.x,e.clientY-gesture.y)>5*uiScale)gesture.moved=true;if(gesture.moved){if(gesture.pan){movePan(dx,dy);}else if(!gesture.suppressOrbit){
     // Client Y increases downwards. Positive X tilt moves the visible
     // surface down, for both the front and the back of the board.
     const turn=dx/Math.max(1,r.width)*Math.PI*1.7;
     const tilt=dy/Math.max(1,r.height)*Math.PI;
     orient(yaw+turn,clamp(pitch+tilt,-1.45,1.45),gesture.pivot);
    }}}
   schedule();
  });
  const finish=e=>{if(!pointers.has(e.pointerId))return;const old=gesture;pointers.delete(e.pointerId);if(canvas.hasPointerCapture(e.pointerId))canvas.releasePointerCapture(e.pointerId);if(pointers.size){startGesture(e);gesture.moved=true;gesture.suppressOrbit=!!(old?.multi||old?.suppressOrbit);return;}gesture=null;if(e.type==='pointerup'&&old){if(!old.moved&&!old.multi&&old.button===0)selectAt(e.clientX,e.clientY);else if(old.moved&&!old.multi&&!old.pan&&!old.suppressOrbit)settleOrbit(old.pivot);}schedule();};
  canvas.addEventListener('pointerup',finish);canvas.addEventListener('pointercancel',finish);canvas.addEventListener('lostpointercapture',e=>{if(pointers.has(e.pointerId)){pointers.delete(e.pointerId);gesture=null;schedule();}});
  canvas.addEventListener('wheel',e=>{e.preventDefault();lesson?.interact();setSpin(false);magnet=null;const unit=e.deltaMode===1?16:e.deltaMode===2?canvas.clientHeight:1;zoomAt(Math.exp(-clamp(e.deltaY*unit,-220,220)*.0025),e.clientX,e.clientY);wheelFrame();},{passive:false});
  canvas.addEventListener('keydown',e=>{if(e.ctrlKey||e.metaKey||e.altKey)return;if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','0','+','=','-'].includes(e.key)){e.preventDefault();e.stopPropagation();lesson?.interact();setSpin(false);magnet=null;if(e.key==='0')viewFit();else if(['+','=','-'].includes(e.key)){zoom=clamp(zoom*(e.key==='-'?1/1.3:1.3),.45,32);}else{const pivot=orbitPivot();orient(yaw+(e.key==='ArrowLeft'?-.15:e.key==='ArrowRight'?.15:0),clamp(pitch+(e.key==='ArrowDown'?.15:e.key==='ArrowUp'?-.15:0),-1.45,1.45),pivot);settleOrbit(pivot);}schedule();}else if(e.key==='Escape'){e.stopPropagation();close();}});
 }
 function startGesture(e){const list=[...pointers.values()];if(list.length>=2){const[a,b]=list;gesture={multi:true,moved:true,distance:Math.max(1,Math.hypot(a.x-b.x,a.y-b.y)),mid:[(a.x+b.x)/2,(a.y+b.y)/2]};}else if(list.length){gesture={multi:false,moved:false,x:list[0].x,y:list[0].y,button:e.button,pan:e.button===2||e.button===1||e.shiftKey,pivot:orbitPivot()};}}
 // Rotate the region under the viewport centre, not the distant centre of the
 // complete PCB. This keeps a magnified component in view while turning it.
 function orbitPivot(){updateCamera();const plane=new THREE.Plane(new THREE.Vector3(0,0,1),0).applyMatrix4(group.matrixWorld);raycaster.setFromCamera(new THREE.Vector2(0,0),camera);const hit=Math.abs(plane.normal.z)>.18&&raycaster.ray.intersectPlane(plane,new THREE.Vector3());if(hit){const local=group.worldToLocal(hit);if(Math.max(Math.abs(local.x),Math.abs(local.y))<200)return local;}return group.worldToLocal(new THREE.Vector3(-pan[0],-pan[1],0));}
 // Three.js uses intrinsic Euler angles. XYZ turns the board about Y first,
 // then tilts it around screen X. That axis stays fixed even at yaw = +/-pi.
 // Use the same transform for drawing, projection, framing and the zoom pivot.
 function applyOrientation(turn=yaw,tilt=pitch){
  group.rotation.set(tilt,turn,0,'XYZ');
  group.updateMatrixWorld(true);
 }
 function orient(nextYaw,nextPitch,pivot){
  // In the unfolded study the inward sides are empty. Keep both faces
  // in view, including at the extremes of a combined tilt and turn.
  if(lesson?.expanded()){nextYaw=clamp(nextYaw,-1.08,1.08);nextPitch=clamp(nextPitch,-1.17,1.17);}
  yaw=nextYaw;pitch=nextPitch;if(!pivot)return;applyOrientation();const position=group.localToWorld(pivot.clone());pan=[-position.x,-position.y];}
 // A small release-only attraction (6 degrees) makes front/back and level
 // views settle gently. It never resists a drag or snaps arbitrary oblique views.
 function settleOrbit(pivot){const limit=Math.PI/30,targetYaw=Math.round(yaw/Math.PI)*Math.PI,toYaw=Math.abs(yaw-targetYaw)<limit?targetYaw:yaw,toPitch=Math.abs(pitch)<limit?0:pitch;if(Math.abs(toYaw-yaw)+Math.abs(toPitch-pitch)<1e-6)return;magnet={start:performance.now(),yaw,pitch,toYaw,toPitch,pivot:pivot||orbitPivot()};}
 function stepMagnet(){if(!magnet)return false;const m=magnet,t=clamp((performance.now()-m.start)/180,0,1),ease=1-Math.pow(1-t,3);orient(m.yaw+(m.toYaw-m.yaw)*ease,m.pitch+(m.toPitch-m.pitch)*ease,m.pivot);if(t===1)magnet=null;return !!magnet;}
 function movePan(dx,dy){const r=renderer.domElement.getBoundingClientRect();pan[0]+=dx/r.height*height/zoom;pan[1]-=dy/r.height*height/zoom;}
 function zoomAt(factor,x,y){if(!renderer)return;const r=renderer.domElement.getBoundingClientRect(),before=zoom;zoom=clamp(zoom*factor,.45,32);const sx=(x-r.left-r.width/2)/r.height*height,sy=-(y-r.top-r.height/2)/r.height*height;pan[0]+=sx*(1/zoom-1/before);pan[1]+=sy*(1/zoom-1/before);}
 function disposeDetail(f){if(!f.detail)return;const d=f.detail;d.mesh.removeFromParent();d.mesh.geometry.dispose();d.mesh.material.dispose();d.texture.dispose();d.surface.dispose();f.detail=null;}
 // WebGL texture storage keeps its initial dimensions. A changing crop can
 // resize the Canvas, so replace its texture rather than uploading into an old
 // allocation (which leaves stale, stretched detail after repeated zooms).
 function updateDetailTexture(d){const canvas=d.surface.canvas;if(d.width===canvas.width&&d.height===canvas.height){d.texture.needsUpdate=true;return;}const old=d.texture;d.texture=new THREE.CanvasTexture(canvas);d.texture.colorSpace=THREE.SRGBColorSpace;d.texture.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());d.width=canvas.width;d.height=canvas.height;if(d.mesh.material.isShaderMaterial)d.mesh.material.uniforms.atlas.value=d.texture;else d.mesh.material.map=d.texture;d.mesh.material.needsUpdate=true;old.dispose();}
 function disposeMeshes(){refit=resumeProbe=false;otherPair=markerPoint=null;other.remove();marker.remove();lesson?.detach();motion.dispose();probe?.reset();artController?.abort();artController=null;art="off";clearTimeout(detailTimer);detailTimer=0;for(const f of faces){disposeDetail(f);f.finish?.dispose();f.mounted?.dispose();f.mesh.geometry.dispose();f.mesh.material.dispose();f.texture.dispose();f.surface.dispose();}faces=[];for(const wall of walls){wall.geometry.dispose();wall.material.dispose();}walls=[];body=null;spacer?.dispose();spacer=null;group?.clear();renderer?.renderLists.dispose();}
 function viewOptions(){const board=window.JCIDBoardView;return{viewCache,followLine11:!!board.followLine11?.(),maxSize:together&&stack?.reviewed?Math.min(quality,mobile()?1024:1536):quality,appearance:board.getAppearance(),state:board.getState(),isolation:board.getNetColorIsolation(),netColors:new Map((board.getEffectiveNetColors?.()||[]).map(n=>[n.id,n])),classifier:window.JCIDPadKinds.create(data,data.ncDisplay||window.JCID_NC_DISPLAY),readingsRevision,readings:(pin,mode)=>readingsStore?.get(pin.id)?.[mode]||(mode==='diode'?(data.readings||window.JCID_READINGS)?.pins?.[pin.id]:null)};}
 function sourceBoardId94(){const active=window.JCID_ACTIVE_BOARD,item=window.JCID_DEVICES?.models?.find(m=>m.id===active?.modelId)?.children?.find(i=>i.id===active?.id);return data?.nexusSourceItemId||item?.nexusSourceItemId;}
 function positionLayers(){
  if(!together||!stack)return;
  const mm=physicalScale.unitsPerMm*ratio;
  const shift=(gap+pcbThicknessMm*mm+spread*.01*spreadMm*mm)*.5;
  for(const [i,wall] of walls.entries()){
   const layer=stack.layers[i];
   // The Lift BGA closes against the main board, independently of the
   // Loft spacer. At full separation both daughterboards line up.
   const lift=layer.directGapMm==null?0:Math.max(0,gap-layer.directGapMm*mm)*(1-spread*.01);
   wall.position.z=(layer.deck??(i===0?1:-1))*shift+lift;
  }
  for(const f of faces){
   const z=walls[f.level].position.z;
   f.mesh.position.z=f.baseZ+z;
   if(f.mounted)f.mounted.group.position.z=z;
   if(f.detail)f.detail.mesh.position.z=f.mesh.position.z+(f.side==='front'?.004:-.004);
  }
  distance.value=String(spread);controls.separation();
  distance.setAttribute('aria-valuetext',spread===0?'Juntas':spread+'% de separação');
  syncFrame();
 }
 function syncFrame(){
  if(!spacer)return;
  const board=window.JCIDBoardView;
  spacer.mesh.visible=!lesson?.active()&&frameCheck.checked&&!board.getNetColorIsolation()?.enabled&&board.getState().objects?.components!==false;
 }
 function changeSpread(value){
  if(!together)return;
  setSpin(false);distance.value=String(value);spread=clamp(Number(value),0,100);
  if(controls.settings.angle===null&&spread>0&&Math.abs(Math.sin(yaw))<.30&&Math.abs(pitch)<.35){
   yaw=Math.cos(yaw)>=0?-.86:Math.PI-.86;pitch=.39;
  }
  positionLayers();if(zoom<=1.01){zoom=1;pan=[0,0];refit=true;}wheelFrame();
 }
 distance.addEventListener('input',()=>changeSpread(distance.value));
 frameCheck.addEventListener('change',()=>{syncFrame();updateHint();schedule();});
 function assemblyAngle(){
  const wide=stack?.reviewed&&stage.clientWidth>stage.clientHeight*1.1;
  yaw=wide?-.66:-.87;pitch=wide?.19:.39;
 }
 function switchAssembly(on){
  if(on&&!stack)return;
  together=!!on;setSpin(false);
  if(together)assemblyAngle();else{yaw=.42;pitch=.42;}
  if(controls.settings.angle!==null)yaw=controls.settings.angle*Math.PI/180;
  build();fit();
 }
 function requestArt(){
  if(!realistic||!mountedMode||!metadata94||art==='loading'||art==='ready'||!faces.length)return;
  const loader=new AbortController(),target=faces;
  artController?.abort();artController=loader;art='loading';
  const timeout=setTimeout(()=>{loader.abort();if(artController===loader){art='plain';updateHint();}},14000);
  const limit=Math.min(mobile()?1024:1792,renderer.capabilities.maxTextureSize);
  applyArtwork(data,target,window.JCIDBoardView.get3DImageSource?.(),limit,loader.signal)
    .catch(()=>0).then(n=>{
     if(loader.signal.aborted||!opened||artController!==loader||faces!==target)return;
     art=n?'ready':'plain';updateHint();schedule();
    }).finally(()=>clearTimeout(timeout));
 }
 function setSpin(on){
  spin=!!on;spinTime=0;magnet=null;
  spinButton.setAttribute('aria-pressed',String(spin));
  spinButton.title=spin?'Pausar giro':'Girar automaticamente';
  spinButton.setAttribute('aria-label',spinButton.title);
  spinButton.querySelector('span').textContent=spin?'Pausar':'Girar';
  if(spin)fit();
 }
 function toggleReal(){
  if(!current())return;
  setSpin(false);const inAssembly=together;together=false;realistic=!realistic;
  realButton.setAttribute('aria-pressed',String(realistic));
  build();if(inAssembly){yaw=controls.settings.angle===null ? .42 : controls.settings.angle*Math.PI/180;pitch=.42;fit();}else resize();
 }
 function boardMaterial(texture,side,detail=false){
  return realistic?studioMaterial('board',{texture,side,detail}):new THREE.MeshBasicMaterial({map:texture,side,transparent:detail,depthWrite:!detail});
 }
 function build(openStack=false){
  disposeMeshes();root.classList.toggle('n3-real',realistic);const pair=current();if(!pair||!renderer||lost){stack=null;section.hidden=assemblyButton.hidden=true;return;}
  const options=viewOptions(),settings={boardId:window.JCID_ACTIVE_BOARD?.id,sourceBoardId:sourceBoardId94(),evidence:evidence94};
  const planner=window.Nexo3DMounted94.planner(data,catalog94,settings);
  physicalScale=planner.scale;
  const unit=physicalScale.unitsPerMm;
  const visible=options.state.visibleFaces;
  const allowedAssemblyPairs=availablePairs().filter(p=>!Array.isArray(visible)||[p.frontId,p.backId].every(id=>visible.includes(String(id))));
  stack=realistic&&metadata94?matchAssembly(data,allowedAssemblyPairs,M(),unit):null;
  if(openStack&&stack?.reviewed){
   together=true;
   assemblyAngle();
  }
  if(!stack)together=false;
  const assembled=together&&stack.reviewed;
  assemblyButton.querySelector('span').textContent=assembled?'Solo':'Conjunto';
  assemblyButton.title=assembled?'Ver apenas a placa selecionada':stack?.reviewed?'Mostrar as placas com o interposer':'Conjunto das duas placas';
  assemblyButton.setAttribute('aria-label',assembled?'Solo':assemblyButton.title);
  // The exploded view may have six faces. Limit the base surfaces here;
  // zoom still uses the separate high-resolution detail pass.
  options.maxSize=assembled?Math.min(quality,mobile()?1024:1536):quality;
  assemblyButton.hidden=!stack;assemblyButton.setAttribute('aria-pressed',String(together));
  section.hidden=!together;frameCheck.parentNode.hidden=!stack?.frame.length;
  frameCheck.parentNode.lastChild.textContent=stack?.reviewed?' Interposer':' Moldura';
  refreshSelector();
  const layers=(together?stack.layers:[pair]).map(p=>[
   layerFace(data,p,'front',M()),layerFace(data,p,'back',M())
  ]);
  const b=layers.flat().map(f=>f.bbox).reduce((a,b)=>[Math.min(a[0],b[0]),Math.min(a[1],b[1]),Math.max(a[2],b[2]),Math.max(a[3],b[3])]);
  origin=[(b[0]+b[2])/2,(b[1]+b[3])/2];extent=Math.max(b[2]-b[0],b[3]-b[1],1);ratio=100/extent;
  const byLayer=layers.map(layer=>layer.map(face=>planner.plan(face)));
  pcbThicknessMm=byLayer[0][0]?.pcbThicknessMm||.8;
  const thickness=pcbThicknessMm*unit*ratio;
  if(together){
   const room=stack.reviewed&&stage.clientWidth>stage.clientHeight*1.1;
   // The broad L boards need more travel than a narrow sandwich.
   // At the initial camera angle the centre frame must clear BOTH decks.
   const full=!!(window.NexoTwelve114.profile(data)||window.NexoSeries115.profile(data)),span=(b[2]-b[0])/unit;
   spreadMm=room?clamp(2.93*span,55,full?126:86):clamp(2.06*span,25,full?85:42);
   // The SIM cage sits on the exposed extension of this board. No
   // opposite deck lies over it, so it does not set the spacer depth.
   const tallest=f=>f.plans.reduce((v,p)=>stack.reviewed&&p.packageStyle==='sim-deck'?
    v:Math.max(v,p.heightMm||0),0);
   const heights=deck=>Math.max(...byLayer.map((plans,i)=>{
    if((stack.layers[i].deck??(i===0?1:-1))!==deck)return 0;
    return tallest(plans[deck===1?1:0]);
   }));
   gap=(heights(1)+heights(-1)+.12)*unit*ratio;
   const depth=Math.max(gap*.88,gap-.1*unit*ratio);
   spacer=makeSpacer(stack,origin,ratio,depth,M());
   if(spacer)spacer.depthMm=depth/(unit*ratio);
   if(spacer)group.add(spacer.mesh);
  }
  layers.forEach((prepared,level)=>{
  const plans=byLayer[level],bores=realistic?findBores(prepared,unit,M().point,data):[];
  prepared.forEach((face,index)=>{
   const shape=contours(face,origin,ratio,bores),geometry=new THREE.ShapeGeometry(shape);
   const studio=realistic?{plans:plans[index].plans,unit,mounted:mountedMode,holes:bores.map(h=>({...h,center:M().point(face.inverse,h.center)}))}:null;
   const surface=window.Nexo3DSurface93.create(data,face.id,{...options,studio}),sb=surface.bounds,positions=geometry.attributes.position,uv=[];
   for(let i=0;i<positions.count;i++){const q=M().point(face.inverse,positions.getX(i)/ratio+origin[0],positions.getY(i)/ratio+origin[1]);uv.push((q[0]-sb[0])/(sb[2]-sb[0]),(q[1]-sb[1])/(sb[3]-sb[1]));}
   geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
   const texture=new THREE.CanvasTexture(surface.canvas);texture.colorSpace=THREE.SRGBColorSpace;texture.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());
   const material=boardMaterial(texture,index===0?THREE.FrontSide:THREE.BackSide);
   const mesh=new THREE.Mesh(geometry,material);mesh.position.z=index===0?thickness/2:-thickness/2;mesh.userData.faceIndex=faces.length;group.add(mesh);
   const finish=realistic?contactFinish(face,origin,ratio,unit,index?-1:1,M().point,options.classifier,stack?.reviewed&&window.NexoSeries115.profile(data)?.group):null;
   if(finish){mesh.add(finish.body);finish.update(options);}
   faces.push({finish,level,baseZ:mesh.position.z,face,surface,studio,texture,mesh,classifier:options.classifier,side:index===0?'front':'back',plan:plans[index],reader:plans[index].plans.find(p=>p.coversChips),mounted:null});
  });
  if(realistic){body=boardEdge(prepared,origin,ratio,thickness,bores,unit,M().point);group.add(body);}
  else{
  const points=prepared[0].contour,verts=[];
  for(let i=0;i<points.length;i++){const a=points[i],b=points[(i+1)%points.length],ax=(a[0]-origin[0])*ratio,ay=(a[1]-origin[1])*ratio,bx=(b[0]-origin[0])*ratio,by=(b[1]-origin[1])*ratio,z=thickness/2;verts.push(ax,ay,z,bx,by,z,bx,by,-z,ax,ay,z,bx,by,-z,ax,ay,-z);}
  const wall=new THREE.BufferGeometry();wall.setAttribute('position',new THREE.Float32BufferAttribute(verts,3));wall.computeVertexNormals();body=new THREE.Mesh(wall,new THREE.MeshLambertMaterial({color:'#8c7954',side:THREE.DoubleSide}));group.add(body);
  }
  walls.push(body);
  });
  if(mountedMode)mountComponents();
  positionLayers();if(lesson?.active())lesson.attach(studyScene());lastSignature='';updateHint();schedule(true);
 }
 async function loadMetadata94(){
  if(metadata94)return true;
  metadataError='';
  try{const result=await loadAssembly();catalog94=result.catalog;evidence94=result.evidence;metadata94=true;return true;}
  catch(error){metadataError=error.message;return false;}
 }
 function focusNetwork(box){
  const center=box.getCenter(new THREE.Vector3()),size=box.getSize(new THREE.Vector3());
  const r=stage.getBoundingClientRect(),aspect=r.width/Math.max(1,r.height);
  yaw=Math.cos(yaw)<0?Math.PI-.36:.36;pitch=.36;fit();
  group.localToWorld(center);pan=[-center.x,-center.y];
  zoom=clamp(height/(Math.max((size.x+size.z*.45)/Math.max(aspect,.15),size.y+size.z*.45,4.7)*1.68),1,17);
  schedule();
 }
 // Route information exists only for the individual iPhone 11 map.
 // Locate a selected via even if a mounted component obscures its pad.
 function prepareLine(state){
  markerPoint=otherPair=null;
  if(marker.isConnected)marker.remove();
  if(other.isConnected)other.remove();
  const line=window.JCIDBoardView.lineDetails?.();
  if(!line||together||lesson?.active())return;
  if(line.viaLabel&&state.objects.vias&&state.selectionTracks){
   const pin=data.pins[state.pin],owner=M().ownership(data).pins.get(String(pin.id));
   const face=faces.find(f=>f.face.id===owner);
   if(face){
    const [x,y]=M().point(face.face.transform,pin.x,pin.y);
    marker.hidden=true;stage.append(marker);
    markerPoint={mesh:face.mesh,p:new THREE.Vector3((x-origin[0])*ratio,(y-origin[1])*ratio,0)};
   }
  }
  if(!probe?.status().available||!line.boards.logic||!line.boards.rf)return;
  const deck=window.NexoLine11.deck;
  const which=p=>deck(p.frontId)===deck(p.backId)?deck(p.frontId):null;
  const here=which(current()),there=here==='logic'?'rf':'logic';
  const pair=here&&availablePairs().find(p=>which(p)===there);
  if(!pair)return;
  otherPair=pair;
  const n=line.boards[there],name=there==='rf'?'RF':'Lógica';
  other.textContent='Ver '+name+' · '+n;
  other.title='Abrir o Raio X na outra placa com '+n+(n===1?' trecho':' trechos');
  other.hidden=false;stage.querySelector('.n3-probe').append(other);
 }
 function renderVia(){
  if(!markerPoint)return;
  if(probe.active()||lesson?.active()){marker.hidden=true;return;}
  const v=markerPoint.p.clone().applyMatrix4(markerPoint.mesh.matrixWorld).project(camera);
  marker.hidden=Math.abs(v.x)>1||Math.abs(v.y)>1;
  if(!marker.hidden)marker.style.transform='translate('+((1+v.x)*stage.clientWidth/2)+'px,'+((1-v.y)*stage.clientHeight/2)+'px)';
 }
 other.addEventListener('click',()=>{
  if(!otherPair||!opened||lost)return;
  setSpin(false);config.activePairId=otherPair.id;
  build();resumeProbe=true;fit();
 });
 function updateHint(){
  const controls=mobile()?'Arraste para girar · pinça para ampliar':'Arraste para girar · botão direito para mover · roda para ampliar';
  const line=window.JCIDBoardView.lineDetails?.();
  if(probe?.active()){
   const detail=probe.status();
   const partial=line&&otherPair?detail.tracks+' de '+line.count+' trechos nesta placa':null;
   hint.textContent=(partial||'Somente trechos do mapa')+' · profundidade ilustrativa';
   hint.title='O raio X mostra os pads e os trechos registrados. Interrupções no desenho não comprovam uma falha na placa.';
   return;
  }
  if(line&&!line.hasDrawing){
   hint.textContent=line.name+' · sem traçado no arquivo';
   hint.title='O mapa indica os pontos da rede, sem segmentos nem arcos para desenhar o percurso.';
   return;
  }
  if(markerPoint&&line?.viaLabel){
   hint.textContent='Via · '+line.viaLabel+(line.bottom?' · sem traçado em Bottom':'');
   hint.title='O círculo indica a posição da via, inclusive sob componentes montados.';
   return;
  }
  if(together){
   hint.textContent=stack.reviewed?
    stack.count+(stack.direct?' contatos + '+stack.direct+' no Lift':' pontos de alinhamento')+' · '+(spacer?.mesh.visible?'Interposer e alturas estimados':'Alturas estimadas'):
    stack.count+' contatos alinhados · '+(spacer?.mesh.visible?'Moldura e alturas estimadas':'Alturas estimadas');
   hint.title='A separação é ilustrativa. As placas são alinhadas pelos contatos do interposer. Os nomes originais das redes foram mantidos.';
   return;
  }
  if(realistic&&mountedMode){
   const illustrated=art==='ready'&&window.JCIDBoardView.get3DImageSource?.()?.drawings;
   const details=art==='ready'?(illustrated?'Ilustração dos componentes':'Gravações do mapa'):'Montagem estimada';
   hint.textContent=details+' · '+(art==='ready'?'Alturas estimadas · ':'')+(mobile()?'Pinça para ampliar':'Arraste para girar');
   hint.title=illustrated?'Desenhos baseados no mapa e no esquemático. Formas e alturas aproximadas. Desative Realista para consultar a vista técnica.':
    'Tampas com desenhos do mapa quando disponíveis. Formas, alturas e materiais aproximados. Desative Realista para consultar a vista técnica.';
   return;
  }
  hint.textContent=mountedMode?'Peças e espessura estimadas · posições sem identificação ficam livres':metadataError?'Placa 3D · montagem indisponível; reabra para tentar novamente':controls;
  hint.title='A geometria não informa alturas nem uma lista completa das peças montadas. São usados encapsulamentos e exclusões do esquemático; posições sem identificação confiável permanecem apenas com os pads.';
 }
 function mountComponents(){
  if(!mountedMode||!metadata94)return;
  for(const f of faces)if(!f.mounted){f.mounted=createMountedGroup({data,face:f.face,classifier:f.classifier,plans:f.plan.plans,ratio,origin,z:f.baseZ,side:f.side,realistic,unitsPerMm:physicalScale.unitsPerMm});f.mesh.parent.add(f.mounted.group);}
  if(realistic)motion.prepare(group);
  positionLayers();updateMounted();requestArt();
 }
 function updateMounted(){
  syncFrame();
  const state=window.JCIDBoardView.getState(),on=mountedMode&&state.objects?.components!==false;
  readerButton.hidden=!on||!faces.some(f=>f.reader);
  if(!readerButton.hidden){
   const caption=hideReader?'Mostrar SIM':'Ocultar SIM';
   if(readerButton.textContent!==caption){
    readerButton.textContent=caption;
    readerButton.title=hideReader?'Recolocar o leitor SIM':'Ocultar o leitor SIM para ver os CIs sob ele';
   }
  }
  for(const f of faces)if(f.mounted){
   f.mounted.group.visible=on;
   let visibleIds=f.surface.stats.allowedComponentIds;
   if(hideReader&&f.reader){
    const id=String(f.reader.componentId);
    visibleIds=(visibleIds||f.plan.plans.map(p=>p.componentId)).filter(v=>String(v)!==id);
   }
   f.mounted.update({selectedId:state.component,selectedIds:f.surface.stats.selectedComponentIds,visibleIds});
  }
 }
 function toggleMounted(){if(!metadata94)return;mountedMode=!mountedMode;mountedButton.setAttribute('aria-pressed',String(mountedMode));for(const f of faces)if(f.studio)f.studio.mounted=mountedMode;
  if(mountedMode)mountComponents();updateMounted();updateHint();schedule(true);}
 function resize(){if(!opened||!renderer||lost)return;const r=stage.getBoundingClientRect();if(r.width<1||r.height<1)return;if(autoFrame&&zoom===1&&pan[0]===0&&pan[1]===0&&Math.abs(autoFrame.aspect-r.width/r.height)>.002)measureFrame();
  const w=stage.clientWidth,h=stage.clientHeight,gl=renderer.getContext();
  if(!w||!h||gl.isContextLost())return;
  const limit=gl.getParameter(gl.MAX_RENDERBUFFER_SIZE);
  const density=window.NexusMobileLandscape91?.pixelRatio()||devicePixelRatio||1;
  const dpr=Math.min(mobile()?1.5:2,density,limit/Math.max(w,h),Math.sqrt(12000000/(w*h)));
  // Updating the ratio and then the size allocates the old surface at the
  // new density first. A single buffer change avoids transient 5K allocations.
  motion.resize(renderer,w,h,dpr);
  updateCamera();schedule();}
 function updateCamera(){if(!camera)return;const r=stage.getBoundingClientRect(),aspect=r.width/Math.max(1,r.height);camera.left=-height*aspect/2;camera.right=height*aspect/2;camera.top=height/2;camera.bottom=-height/2;camera.zoom=zoom;camera.position.x=-pan[0];camera.position.y=-pan[1];camera.updateProjectionMatrix();camera.updateMatrixWorld();applyOrientation();}
 let autoFrame=null,refit=false;
 function measureFrame(){
  refit=false;
  // Auto-spin sweeps the untilted X/Z bounds before the screen-space tilt.
  // Include the separated PCBs and reserve their vertical envelope as well.
  if(spin)applyOrientation(0,0);else applyOrientation();
  const box=new THREE.Box3(),objects=[...walls,spacer?.mesh,...faces.map(f=>f.mesh),...faces.filter(f=>f.mounted?.group.visible).map(f=>f.mounted.group)];
  for(const o of objects)if(o?.visible)box.expandByObject(o);
  if(box.isEmpty()){height=100;autoFrame=null;return;}
  const x=2*Math.max(-box.min.x,box.max.x),y=2*Math.max(-box.min.y,box.max.y),z=2*Math.max(-box.min.z,box.max.z);
  const r=stage.getBoundingClientRect(),aspect=r.width/Math.max(1,r.height);
  const width=spin?Math.hypot(x,z):x;
  const vertical=spin?Math.abs(Math.cos(pitch))*y+Math.abs(Math.sin(pitch))*width:y;
  height=Math.max(vertical,width/Math.max(.1,aspect),15)*1.15;
  autoFrame={aspect};
 }
 function fit(){
  if(!group||!opened||!renderer||lost)return;
  magnet=null;for(const f of faces)disposeDetail(f);pan=[0,0];zoom=1;measureFrame();resize();
 }
 function signature(){const board=window.JCIDBoardView,s=board.getState();return JSON.stringify([s.component,s.pin,s.net,s.layers,s.selectionTracks,s.objects,s.toolNets,s.toolComponents,s.markedComponents,board.getAppearance(),board.getEffectiveNetColors?.(),board.getNetColorIsolation(),readingsRevision]);}
 function schedule(dirty=false){textureDirty=textureDirty||dirty;if(!opened||lost||raf||document.hidden)return;raf=requestAnimationFrame(draw);}
 function detailTextScale(crop,maxSize){const texels=maxSize/Math.max(crop[2]-crop[0],crop[3]-crop[1]),screen=ratio*zoom*stage.clientHeight/height;return clamp(texels/Math.max(.000001,screen),.5,8);}
 function draw(){raf=0;if(!opened||lost||!renderer)return;const started=performance.now();
  // A slider may send several input events before a single frame.
  if(refit){refit=false;if(group&&zoom<=1.01&&!lesson?.active())measureFrame();}
  if(spin){if(spinTime)yaw+=Math.min(66,started-spinTime)*.00048*controls.settings.speed;spinTime=started;}
  const moving=stepFlight()||stepMagnet()||spin,sig=signature();if(textureDirty||lastSignature!==sig){const options=viewOptions();for(const f of faces){if(f.surface.refresh(options))f.texture.needsUpdate=true;f.finish?.update(options);if(f.detail){const maxSize=mobile()?2048:3072;if(f.detail.surface.refresh({...options,maxSize,textScale:detailTextScale(f.detail.surface.bounds,maxSize)}))updateDetailTexture(f.detail);}}updateMounted();
   if(realistic&&!together&&!lesson?.active())probe.prepare(data,faces,M(),origin,ratio,physicalScale.unitsPerMm,options.state,window.JCIDBoardView.lineDetails?.()?window.NexoLine11:null);
   prepareLine(options.state);
   if(resumeProbe){resumeProbe=false;if(!probe.active()&&probe.status().available)probe.toggle();}
   updateHint();lastSignature=sig;textureDirty=false;}renderer.setClearColor(realistic?0:window.JCIDBoardView.getAppearance().background,realistic?0:1);updateCamera();probe.draw(camera);renderVia();
  if(!lesson?.active())controls.sync(yaw);
  const interacting=moving||!!gesture?.moved||!!wheelTimer;
  renderScene(interacting);
  frameCount++;drawTime=performance.now()-started;clearTimeout(detailTimer);detailTimer=0;if(moving)schedule();else detailTimer=setTimeout(updateDetails,160);}
 function renderScene(interacting){
  const drawBoard=()=>motion.draw(renderer,scene,camera,interacting);
  if(lesson?.active()){
   lesson.draw({renderer,scene,camera,group,traveling:!!flight,interacting,drawBoard,present});
  }else{drawBoard();present();}
 }
 // Redraw only the visible area at high resolution once a gesture settles.
 // Orbit/pan itself reuses GPU textures; no full-board Canvas repaint per frame.
 function updateDetails(){
  detailTimer=0;if(!opened||lost||pointers.size||magnet||!current()||document.hidden)return;updateCamera();let changed=false;
  for(const f of faces){
   const sign=f.side==='front'?1:-1,normal=new THREE.Vector3(0,0,sign).transformDirection(f.mesh.matrixWorld);
   if(zoom<1.8||normal.z<.15){if(f.detail){disposeDetail(f);changed=true;}continue;}
   const plane=new THREE.Plane(new THREE.Vector3(0,0,1),0).applyMatrix4(f.mesh.matrixWorld),points=[];
   for(const[x,y]of[[-1,-1],[-1,1],[1,-1],[1,1]]){raycaster.setFromCamera(new THREE.Vector2(x,y),camera);const hit=raycaster.ray.intersectPlane(plane,new THREE.Vector3());if(hit){const p=f.mesh.worldToLocal(hit);points.push(M().point(f.face.inverse,p.x/ratio+origin[0],p.y/ratio+origin[1]));}}
   if(points.length!==4)continue;const full=f.surface.bounds,b=[Math.min(...points.map(p=>p[0])),Math.min(...points.map(p=>p[1])),Math.max(...points.map(p=>p[0])),Math.max(...points.map(p=>p[1]))],mx=(b[2]-b[0])*.08,my=(b[3]-b[1])*.08,crop=[Math.max(full[0],b[0]-mx),Math.max(full[1],b[1]-my),Math.min(full[2],b[2]+mx),Math.min(full[3],b[3]+my)];
   if(crop[2]<=crop[0]||crop[3]<=crop[1]){if(f.detail){disposeDetail(f);changed=true;}continue;}
   const maxSize=mobile()?2048:3072,options={...viewOptions(),studio:f.studio,cropBounds:crop,maxSize,textScale:detailTextScale(crop,maxSize)};
   if(!f.detail){const surface=window.Nexo3DSurface93.create(data,f.face.id,options),texture=new THREE.CanvasTexture(surface.canvas);texture.colorSpace=THREE.SRGBColorSpace;texture.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());const mesh=new THREE.Mesh(new THREE.BufferGeometry(),boardMaterial(texture,f.side==='front'?THREE.FrontSide:THREE.BackSide,true));mesh.position.z=f.mesh.position.z+sign*.004;mesh.renderOrder=1;probe.shadeDetail(mesh.material);f.mesh.parent.add(mesh);f.detail={surface,texture,mesh,width:surface.canvas.width,height:surface.canvas.height};}else if(f.detail.surface.refresh(options))updateDetailTexture(f.detail);
   const d=f.detail,bb=d.surface.bounds,contour=[[bb[0],bb[1]],[bb[2],bb[1]],[bb[2],bb[3]],[bb[0],bb[3]]].map(p=>M().point(f.face.transform,p)),shape=new THREE.Shape(contour.map(p=>new THREE.Vector2((p[0]-origin[0])*ratio,(p[1]-origin[1])*ratio))),g=new THREE.ShapeGeometry(shape),position=g.attributes.position,uv=[];
   for(let i=0;i<position.count;i++){const q=M().point(f.face.inverse,position.getX(i)/ratio+origin[0],position.getY(i)/ratio+origin[1]);uv.push((q[0]-bb[0])/(bb[2]-bb[0]),(q[1]-bb[1])/(bb[3]-bb[1]));}g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));d.mesh.geometry.dispose();d.mesh.geometry=g;changed=true;
  }
  if(changed&&opened){renderScene(false);frameCount++;}
 }
 function ray(x,y){if(!opened||lost||!renderer||!current())return null;updateCamera();const r=renderer.domElement.getBoundingClientRect();pointer.set((x-r.left)/r.width*2-1,-(y-r.top)/r.height*2+1);raycaster.setFromCamera(pointer,camera);const pickable=[...faces.map(f=>f.mesh),...walls,...(spacer?.mesh.visible?[spacer.mesh]:[]),...faces.filter(f=>f.mounted?.group.visible).map(f=>f.mounted.group)];const hits=raycaster.intersectObjects(pickable,true);let first=null;for(const candidate of hits){if(candidate.object.name==='nexo-contact-finish')continue;const mountedFace=faces.find(f=>f.mounted?.group.children.includes(candidate.object));if(mountedFace){const pick=mountedFace.mounted.pick(candidate);if(pick)return{f:mountedFace,pick};continue;}first=candidate;break;}if(!first||walls.includes(first.object)||first.object===spacer?.mesh||first.object.parent===spacer?.mesh)return null;const f=faces[first.object.userData.faceIndex];if(!f)return null;const p=f.mesh.worldToLocal(first.point.clone()),source=M().point(f.face.inverse,p.x/ratio+origin[0],p.y/ratio+origin[1]);return{f,source};}
 function pickAt(x,y){const hit=ray(x,y);if(!hit)return null;const pick=hit.pick||hit.f.surface.pickDetailed(...hit.source);return pick?{...pick,side:hit.f.side,boardId:hit.f.face.id}:null;}
 function selectAt(x,y){const hit=pickAt(x,y),board=window.JCIDBoardView;if(hit?.blocked)return;ownSelection=true;try{const visible=board.getState().visibleFaces;if(hit&&(hit.pinId!=null||hit.componentId!=null)&&Array.isArray(visible)&&!visible.includes(String(hit.boardId)))board.setVisibleFaces?.([...visible,String(hit.boardId)],{fit:false});if(hit?.pinId!=null){
   if(hit.via)board.selectLineVia(hit.pinId,dual());
   else if(dual())board.focusPinById(hit.pinId);else board.selectReadingPin(hit.pinId);
  }else if(hit?.componentId!=null){
   if(dual())board.focusComponentById(hit.componentId);else board.selectComponentById(hit.componentId);
  }else board.clearSelection();}finally{ownSelection=false;}schedule(true);}
 function revealSelection(){
  if(lesson?.active())return;
  setSpin(false);
  if(!opened||!config?.pairs.length||!renderer||lost)return;const state=window.JCIDBoardView.getState(),owners=M().ownership(data);let pin=data.pins[state.pin],component=data.components.find(c=>c.id===(pin?.part??state.component));
  const via=pin?.via&&window.JCIDBoardView.lineDetails?.()&&state.objects.vias;
  if(!via&&!component&&state.net!=null){const shown=current(),front=Math.cos(yaw)>=0,preferred=front?shown.frontId:shown.backId,paired=new Set(availablePairs().flatMap(p=>[p.frontId,p.backId])),candidates=data.pins.filter(p=>p.net===state.net&&!p.via&&paired.has(owners.components.get(String(p.part))));pin=candidates.find(p=>owners.components.get(String(p.part))===preferred)||candidates.find(p=>[shown.frontId,shown.backId].includes(owners.components.get(String(p.part))))||candidates[0];component=pin&&data.components.find(c=>c.id===pin.part);}
  if(!component&&!via)return;
  const owner=via?owners.pins.get(String(pin.id)):owners.components.get(String(component.id)),pair=availablePairs().find(p=>p.frontId===owner||p.backId===owner);if(!pair)return;
  if(together||pair.id!==config.activePairId){together=false;config.activePairId=pair.id;refreshSelector();build();store.save(data,config);}
  yaw=pair.backId===owner?Math.PI:0;pitch=0;fit();const transform=pair.frontId===owner?pair.frontTransform:pair.backTransform,b=via?pin.bbox:component.bbox,cx=pin?.x??(b[0]+b[2])/2,cy=pin?.y??(b[1]+b[3])/2,xy=M().point(transform,cx,cy),position=new THREE.Vector3((xy[0]-origin[0])*ratio,(xy[1]-origin[1])*ratio,0);group.localToWorld(position);pan=[-position.x,-position.y];const r=stage.getBoundingClientRect(),target=Math.max((b[2]-b[0])*ratio/(r.width/r.height),(b[3]-b[1])*ratio,3);zoom=clamp(height/(target*1.8),1,24);schedule(true);
 }
 function projectPin(id){const pin=data?.pins[id];if(!opened||!pin)return null;const f=faces.find(f=>f.face.pins.some(p=>p.id===id));if(!f)return null;updateCamera();const q=M().point(f.face.transform,pin.x,pin.y),p=new THREE.Vector3((q[0]-origin[0])*ratio,(q[1]-origin[1])*ratio,0);f.mesh.localToWorld(p);p.project(camera);const r=renderer.domElement.getBoundingClientRect();return{x:r.left+(p.x+1)*r.width/2,y:r.top+(1-p.y)*r.height/2,side:f.side};}
 function refreshSelector(){
  selector.replaceChildren();const allowed=availablePairs();
  for(const [i,p] of (config?.pairs||[]).entries()){
   if(!allowed.includes(p))continue;
   const level=stack?.reviewed?stack.layers.findIndex(l=>l.frontId===p.frontId||l.backId===p.frontId):-1;
   const role=stack?.layers[level]?.label||(stack?.reviewed&&['Lógica','RF','RF auxiliar'][level]);
   const option=new Option(role?'Solo · '+role:'Placa '+(i+1),p.id);
   option.selected=p.id===config.activePairId;selector.add(option);
  }
  if(stack){const option=new Option('Conjunto','__assembly');selector.add(option);if(together)option.selected=true;}
  selector.add(new Option('Montar outra…','__new'));}
 async function open(view){
  const serial=++openSerial,requestedData=window.JCID_BOARD,recoveredMetadata=!!metadataError;await loadMetadata94();if(serial!==openSerial||requestedData!==window.JCID_BOARD||document.body.classList.contains('board-loading')||document.body.classList.contains('source-mode'))return;data=requestedData;if(!data?.boards?.length)throw Error('Este arquivo não possui contornos de placa.');
  readingsStore=window.JCIDICValues?.forBoard(window.JCID_ACTIVE_BOARD?.id||'iphone-11-motherboard',data,data.readings||window.JCID_READINGS);readingsRevision++;
  opened=true;together=false;stack=null;hideReader=false;readerButton.hidden=true;root.hidden=false;document.body.classList.add('nexo-3d-open');window.dispatchEvent(new Event('nexo:3d-visibility'));message('');enableControls(false);
  const prefs=controls.load();spread=prefs.spread;
  if(view){spread=clamp(view.spread,0,100);frameCheck.checked=view.frame;}
  stopRecovery();replaced=false;
  try{initRenderer();}catch(error){renderer?.domElement.remove();renderer?.dispose();renderer=null;message('Este navegador não conseguiu iniciar o WebGL. Continue no mapa 2D ou ative a aceleração gráfica do navegador.');return;}
  if(serial!==openSerial)return;
  if(!metadata94)mountedMode=false;
  else if(recoveredMetadata)mountedMode=true;
  const series=window.NexoSeries115,revision=series.profile(data);
  const physical=pairs=>series.physicalPairs(data,window.NexoX114.physicalPairs(data,pairs,M()),M());
  const openStack=!!(revision?.stacked||window.NexoX114.profile(data)?.stacked||window.NexoEleven114.profile(data)||window.NexoTwelve114.profile(data));
  if(openStack){realistic=true;realButton.setAttribute('aria-pressed','true');}
  let autoFit=false;
  model=window.Nexo3DModel93.forView(data);viewCache={};
  const saved=store.configurationFor(data),validation=saved&&M().validateConfiguration(data,saved);
  if(validation?.valid){
   config=validation.config;
   config.pairs=physical(config.pairs);
  }else{const suggested=M().suggestPairs(data,{compatibleOnly:true});
   const primary=window.NexoPopulation113?.primaryPair(data,suggested.pairs,M());
   const pairs=primary?[primary]:physical(suggested.pairs);
   const aux=revision&&window.NexoBoardFaces95?.wifi?.(data)?.faces;
   autoFit=!!primary||series.paired(data,aux?pairs.filter(p=>!aux.includes(p.frontId)&&!aux.includes(p.backId)):pairs)||pairs.length>0&&(pairs.length*2===data.boards.length||pairs.length<suggested.pairs.length)&&pairs.every(p=>p.compatible&&!p.ambiguous&&p.reflected&&p.confidence>.997);
   config={version:1,pairs:pairs.filter(p=>p.compatible).map(p=>({id:p.id,frontId:p.frontId,backId:p.backId,frontTransform:p.frontTransform,backTransform:p.backTransform})),activePairId:''};config.activePairId=config.pairs[0]?.id||'';}
  const extra=window.NexoBoardFaces95?.wifi?.(data)?.faces;
  if(extra)config.pairs=config.pairs.filter(p=>![p.frontId,p.backId].some(id=>extra.includes(String(id))));
  const allowed=availablePairs();if(config.pairs.length&&!allowed.length)throw Error('As faces escolhidas ainda não têm um par frente e verso em 3D. Selecione outras faces em Exibição.');if(allowed.length&&!allowed.some(p=>p.id===config.activePairId))config.activePairId=allowed[0].id;
  // Several maps list a small flex before either half of the motherboard.
  // Keep explicit alignments and visible-face filters, otherwise open a
  // populated PCB in preference to a standalone flex or an empty outline.
  if(!validation?.valid&&realistic&&allowed.length>1){
   const owners=M().ownership(data).components;
   const occupied=new Set(data.components.filter(c=>/^U[_A-Z0-9]/i.test(c.sourceComponentName??c.name)&&c.pins?.length>=8)
    .map(c=>owners.get(String(c.id))));
   const logic=openStack&&data.components.find(c=>c.name==='U1000');
   const logicFace=revision?.logic??(logic&&owners.get(String(logic.id)));
   const populated=logicFace!=null&&allowed.find(p=>p.frontId===logicFace||p.backId===logicFace)||
    allowed.find(p=>occupied.has(p.frontId)||occupied.has(p.backId));
   if(populated)config.activePairId=populated.id;
  }
  if(view){
   if(allowed.some(p=>p.id===view.pairId))config.activePairId=view.pairId;
   realistic=view.realistic;mountedMode=!!metadata94&&view.mountedMode;hideReader=view.hideReader;
   realButton.setAttribute('aria-pressed',String(realistic));together=view.together;
  }
  yaw=realistic?.42:-.32;pitch=realistic?.42:.36;quality=2048;refreshSelector();hint.textContent=mobile()?'Arraste para girar · dois dedos para mover e ampliar':'Arraste para girar · botão direito para mover · roda para ampliar';
  build(!view&&openStack);
  if(prefs.angle!==null)yaw=prefs.angle*Math.PI/180;
  if(view){yaw=view.yaw;pitch=view.pitch;resumeProbe=!!view.xray;}
  resize();fit();applyCamera(view);controls.sync(yaw);enableControls(!lost);mountedButton.disabled=!metadata94||lost;mountedButton.setAttribute('aria-pressed',String(mountedMode));if(lost)message('Aguardando a recuperação gráfica. Você pode continuar no mapa 2D.');renderer.domElement.focus({preventScroll:true});
  if(!config.pairs.length||(!validation?.valid&&!autoFit))showAlignment(false);
  else if(!view&&dual()&&window.JCIDBoardView.getState().component!=null)revealSelection();
 }
 function close(){controls.flush();endStudy(false);releaseMirror();endWheel();motion.reset();stopRecovery();setSpin(false);++openSerial;magnet=null;if(!opened)return;if(dialog.open)dialog.close();const wasDual=dual();opened=false;root.hidden=true;document.body.classList.remove('nexo-3d-open');window.dispatchEvent(new Event('nexo:3d-visibility'));if(raf)cancelAnimationFrame(raf);raf=0;pointers.clear();alignmentFaces.clear();gesture=null;disposeMeshes();
  // A detached page owns the only visible 3D surface. Release the hidden
  // high-DPI color + depth buffers as well as the model textures.
  if(renderer&&!lost&&!renderer.getContext().isContextLost())motion.resize(renderer,1,1,1);
  stack=null;together=false;model=null;viewCache=null;data=null;config=null;readingsStore=null;store.onClose();window.JCIDBoardView?.resizeViewport?.({preserveCamera:!wasDual});}
 selector.addEventListener('change',()=>{setSpin(false);if(selector.value==='__assembly'){switchAssembly(true);return;}if(selector.value==='__new'){showAlignment(true);refreshSelector();return;}const wasAssembly=together;together=false;config.activePairId=selector.value;
  if(realistic){yaw=.42;pitch=.42;}else if(wasAssembly){yaw=-.32;pitch=.36;}
  if(controls.settings.angle!==null)yaw=controls.settings.angle*Math.PI/180;
  store.save(data,config);build();fit();});
 root.addEventListener('click',event=>{const action=event.target.closest('[data-action]')?.dataset.action;if(!action)return;if(action==='spin'){setSpin(!spin);return;}setSpin(false);if(action==='xray'){probe.toggle();updateHint();}else if(action==='assembly')switchAssembly(!together);else if(action==='join'||action==='separate'){distance.value=action==='join'?'0':'100';distance.dispatchEvent(new Event('input'));controls.flush();}else if(action==='real')toggleReal();else if(['close','recover'].includes(action))close();else if(action==='mounted')toggleMounted();else if(action==='sim'&&!readerButton.hidden){hideReader=!hideReader;updateMounted();}else if(action==='align')showAlignment(false);else if(action==='fit')fit();else if(action==='front'||action==='back'){yaw=action==='back'?Math.PI:0;pitch=0;fit();}schedule();});
 new ResizeObserver(resize).observe(stage);
 window.addEventListener('resize',resize);
 window.addEventListener('jcid:faceschange',()=>{if(!opened||!config)return;if(lesson?.active())endStudy(false);const allowed=availablePairs();if(!allowed.length){close();return;}if(!allowed.some(p=>p.id===config.activePairId)){config.activePairId=allowed[0].id;build();fit();}
  else if(realistic&&config.pairs.length>=2){const was=together;build();if(was&&!together)fit();}refreshSelector();});
 for(const event of ['jcid:selection','jcid:netcolors','nexo:appearance','jcid:icvalues-changed','nexo:layer-display11'])window.addEventListener(event,()=>{if(event==='jcid:icvalues-changed')readingsRevision++;if(event==='jcid:selection'&&!ownSelection)revealSelection();schedule(true);});
 document.addEventListener('click',event=>{if(opened&&!root.contains(event.target)&&!dialog.contains(event.target))requestAnimationFrame(()=>schedule(true));});
 document.addEventListener('visibilitychange',()=>{if(document.hidden){motion.reset();endWheel();spinTime=0;if(raf)cancelAnimationFrame(raf);raf=0;stopRecovery();}else if(lost)queueRecovery();else schedule(true);});

 // Alignment is independent of data geometry. Only this presentation metadata is saved.
 const frontSelect=dialog.querySelector('[name=front]'),backSelect=dialog.querySelector('[name=back]'),dxInput=dialog.querySelector('[name=dx]'),dyInput=dialog.querySelector('[name=dy]'),preview=dialog.querySelector('canvas'),errorLabel=dialog.querySelector('.n3-error');
 const alignError=text=>{errorLabel.textContent=text||'';};
 // Ownership is fixed while this dialog is open. Dragging only transforms the
 // contour; it must not rediscover tens of thousands of pads for each move.
 function alignmentFace(id,transform){const key=String(id);let base=alignmentFaces.get(key);if(!base){base=M().createFace(data,key,[1,0,0,1,0,0]);alignmentFaces.set(key,base);}const contour=base.contour.map(p=>M().point(transform,p)),bbox=contour.reduce((b,p)=>[Math.min(b[0],p[0]),Math.min(b[1],p[1]),Math.max(b[2],p[0]),Math.max(b[3],p[1])],[Infinity,Infinity,-Infinity,-Infinity]);return{...base,transform,contour,bbox};}
 function showAlignment(fresh){
  if(!data)return;if(together)switchAssembly(false);alignError('');alignNew=fresh;const old=fresh?null:current();draft=old?clone(old):null;
  const extra=window.NexoBoardFaces95?.wifi?.(data)?.faces;
  const physical=extra?data.boards.filter(b=>!extra.includes(String(b.id))):data.boards;
  for(const select of[frontSelect,backSelect]){select.replaceChildren();for(const b of physical)select.add(new Option(b.label||'Vista '+b.id,String(b.id)));}
  if(draft){frontSelect.value=draft.frontId;backSelect.value=draft.backId;}else {const used=new Set(config?.pairs.flatMap(p=>[p.frontId,p.backId])||[]),free=physical.filter(b=>!used.has(String(b.id)));frontSelect.value=String((free[0]||physical[0]).id);backSelect.value=String((free[1]||physical.find(b=>String(b.id)!==frontSelect.value)||physical[0]).id);suggest();}
  if(draft){baseBack=draft.backTransform.slice();const b=alignmentFace(draft.frontId,draft.frontTransform).bbox;alignmentScale=Math.max(b[2]-b[0],b[3]-b[1])/100;}
  dxInput.value=dyInput.value='0';if(!dialog.open)dialog.showModal();requestAnimationFrame(previewDraw);
 }
 function suggest(){
  try{const fit=M().fitPair(data,frontSelect.value,backSelect.value);if(!fit.compatible){draft=null;baseBack=null;alignError(fit.reason||'Estas vistas não têm contornos compatíveis. Escolha outro par.');previewDraw();return;}
   draft={id:'pair:'+frontSelect.value+':'+backSelect.value,frontId:frontSelect.value,backId:backSelect.value,frontTransform:fit.frontTransform.slice(),backTransform:fit.backTransform.slice()};baseBack=draft.backTransform.slice();const b=alignmentFace(draft.frontId,draft.frontTransform).bbox;alignmentScale=Math.max(b[2]-b[0],b[3]-b[1])/100;dxInput.value=dyInput.value='0';alignError('');previewDraw();
  }catch(error){draft=null;baseBack=null;alignError(error.message);previewDraw();}
 }
 function offset(){if(!draft||!baseBack)return;const dx=Number(dxInput.value),dy=Number(dyInput.value);if(!Number.isFinite(dx)||!Number.isFinite(dy)||Math.abs(dx)>100||Math.abs(dy)>100){alignError('Use deslocamentos entre -100 e 100%.');dialog.querySelector('[data-align=apply]').disabled=true;return;}draft.backTransform=M().compose([1,0,0,1,dx*alignmentScale,dy*alignmentScale],baseBack);alignError('');previewDraw();}
 function previewDraw(){
  if(!data)return;dialog.querySelector('[data-align=apply]').disabled=!draft;const r=preview.getBoundingClientRect();preview.width=Math.max(1,Math.round(r.width*Math.min(2,devicePixelRatio||1)));preview.height=Math.max(1,Math.round(r.height*Math.min(2,devicePixelRatio||1)));const ctx=preview.getContext('2d'),w=preview.width,h=preview.height;ctx.clearRect(0,0,w,h);if(!draft)return;
  const a=alignmentFace(draft.frontId,draft.frontTransform),b=alignmentFace(draft.backId,draft.backTransform),box=[Math.min(a.bbox[0],b.bbox[0]),Math.min(a.bbox[1],b.bbox[1]),Math.max(a.bbox[2],b.bbox[2]),Math.max(a.bbox[3],b.bbox[3])],s=Math.min((w-30)/(box[2]-box[0]),(h-30)/(box[3]-box[1])),cx=(box[0]+box[2])/2,cy=(box[1]+box[3])/2;
  previewMapping={scale:s*(r.width/w),cx,cy};
  for(const[f,color]of[[a,'#137b96'],[b,'#ab467e']]){ctx.save();ctx.setTransform(s,0,0,-s,w/2-s*cx,h/2+s*cy);ctx.beginPath();f.contour.forEach((p,i)=>i?ctx.lineTo(...p):ctx.moveTo(...p));ctx.closePath();ctx.strokeStyle=color;ctx.lineWidth=2/s;ctx.fillStyle=color+'18';ctx.fill();ctx.stroke();ctx.fillStyle=color+'65';for(const c of f.components){const q=M().point(f.transform,c.x,c.y);ctx.fillRect(q[0]-1/s,q[1]-1/s,2/s,2/s);}ctx.restore();}
 }
 frontSelect.addEventListener('change',suggest);backSelect.addEventListener('change',suggest);dxInput.addEventListener('input',offset);dyInput.addEventListener('input',offset);
 let previewDrag=null;preview.addEventListener('pointerdown',e=>{if(!draft||!previewMapping)return;preview.setPointerCapture(e.pointerId);previewDrag={id:e.pointerId,x:e.clientX,y:e.clientY,dx:Number(dxInput.value)||0,dy:Number(dyInput.value)||0,scale:previewMapping.scale};});preview.addEventListener('pointermove',e=>{if(!previewDrag||previewDrag.id!==e.pointerId)return;dxInput.value=(previewDrag.dx+(e.clientX-previewDrag.x)/previewDrag.scale/alignmentScale).toFixed(2);dyInput.value=(previewDrag.dy-(e.clientY-previewDrag.y)/previewDrag.scale/alignmentScale).toFixed(2);offset();});for(const event of['pointerup','pointercancel','lostpointercapture'])preview.addEventListener(event,()=>previewDrag=null);
 dialog.addEventListener('click',event=>{const action=event.target.closest('[data-align]')?.dataset.align;if(!action)return;if(action==='cancel'||action==='close'){dialog.close();if(!config.pairs.length)close();return;}if(action==='reset'){suggest();return;}if(action==='apply'){
   if(!draft)return;const previous=alignNew?null:current(),pairs=[];let inserted=false;for(const p of config.pairs){if(p.id===previous?.id){pairs.push(clone(draft));inserted=true;}else if(![p.frontId,p.backId].some(id=>[draft.frontId,draft.backId].includes(id)))pairs.push(p);}if(!inserted)pairs.push(clone(draft));const next={version:1,pairs,activePairId:draft.id},valid=M().validateConfiguration(data,next);if(!valid.valid){alignError(valid.errors.join(' '));return;}config=valid.config;
   // Reveal a deliberately chosen assembly only when both faces were filtered
   // out. Confirming an already permitted pair keeps a single-face filter.
   const board=window.JCIDBoardView,visible=board.getState().visibleFaces,chosen=[String(current().frontId),String(current().backId)];if(Array.isArray(visible)&&chosen.every(id=>!visible.includes(id))){const previousSelection=ownSelection;ownSelection=true;try{board.setVisibleFaces?.([...new Set([...visible,...chosen])],{fit:false});}finally{ownSelection=previousSelection;}}
   const persistent=store.save(data,config);refreshSelector();build();fit();dialog.close();if(!persistent)hint.textContent='Alinhamento aplicado nesta sessão. O armazenamento do navegador está cheio.';return;
  }if(!draft)return;
  const matrix=action==='left'?[0,-1,1,0,0,0]:action==='right'?[0,1,-1,0,0,0]:action==='mirrorH'?[-1,0,0,1,0,0]:action==='mirrorV'?[1,0,0,-1,0,0]:null;
  if(matrix){baseBack=M().compose(matrix,draft.backTransform);dxInput.value=dyInput.value='0';offset();}
 });
 dialog.addEventListener('cancel',()=>{if(!config?.pairs.length)close();});
 return{open,close,presentation,fit:viewFit,isOpen:()=>opened,state,projectPin,pickAt,showStudy,studyState:()=>lesson?.state()||{active:false},restoreStudy:state=>lesson?.restore(state)};
}
