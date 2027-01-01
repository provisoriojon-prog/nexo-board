import {geometry,unfold,framing} from './study-geometry105.js?v=120';
import {lightLayer} from './study-light105.js?v=120';
import {revealIC} from './study-reveal119.js?v=120';

const icons={
 back:'m14 5-7 7 7 7',next:'m10 5 7 7-7 7',fit:'M3 9V3h6m6 0h6v6m0 6v6h-6M9 21H3v-6',
 replay:'M3 10a9 9 0 1 1 2.6 8.4M3 4v6h6',play:'m8 5 11 7-11 7Z',pause:'M9 5v14M15 5v14',
 loop:'M3 11V9a4 4 0 0 1 4-4h13m-3-3 3 3-3 3M21 13v2a4 4 0 0 1-4 4H4m3 3-3-3 3-3',
 cube:'m12 2 9 5v10l-9 5-9-5V7zM3 7l9 5 9-5M12 12v10',
 flow:'M5 7h10a5 5 0 0 1 0 10H5m3-3-3 3 3 3M3 7h.01M6 4l3 3-3 3',
 tools:'M3 4h18v16H3zM14 4v16m3-12h1m-1 4h1m-1 4h1',
 training:'M3 12h4l3-8 4 16 3-8h4',
 all:'M4 6h16M4 12h16M4 18h16M8 4v4m8 2v4m-6 2v4'
};
const icon=name=>'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+icons[name]+'"/></svg>';
const button=(action,title,glyph,text='')=>'<button type="button" data-flow3d="'+action+'" title="'+title+'" aria-label="'+title+'">'+
 (glyph?icon(glyph):'')+(text?'<span>'+text+'</span>':'')+'</button>';
const header=
 '<div class="s3d-top"><div class="s3d-nav">'+button('close','Voltar ao estudo em 2D','back','2D')+
 '<strong>'+icon('flow')+'Fluxo 3D</strong></div>'+
 '<div class="s3d-modes" role="group" aria-label="Perspectiva do estudo">'+
 button('auto','Enquadrar a comunicação automaticamente',null,'Auto')+button('both','Ver as duas faces abertas',null,'Duas faces')+
 button('from','Ver o início do caminho',null,'Origem')+button('to','Ver o fim do caminho',null,'Destino')+'</div>'+
 '<div class="s3d-nav">'+button('fit','Reenquadrar a perspectiva','fit')+button('panel','Mostrar os controles de Estudos','tools')+
 button('board','Voltar à placa 3D sem as setas','cube','Placa 3D')+'</div></div>';
const footer=
 '<div class="s3d-bottom"><div class="s3d-transport" role="group" aria-label="Reprodução">'+button('prev','Caminho anterior','back')+
 button('play','Pausar fluxo','pause')+button('next','Próximo caminho','next')+
 button('loop','Loop de circuitos','loop','Loop')+'</div>'+
 '<div class="s3d-info"><div class="s3d-line"><b aria-live="polite"></b><span class="s3d-progress" role="progressbar" aria-label="Progresso do caminho" aria-valuemin="0" aria-valuemax="100"><i></i></span><span class="s3d-number"></span></div>'+
 '<select aria-label="Comunicação em destaque" class="s3d-signal"></select></div>'+
 '<select class="s3d-rate" aria-label="Velocidade da sequência" title="Velocidade da sequência didática">'+
 '<option value="0.5">0,5×</option><option value="1" selected>1×</option><option value="1.5">1,5×</option><option value="2">2×</option></select>'+
 button('all','Mostrar todos os caminhos visíveis','all','Todos')+
 '<div class="s3d-legend"><div class="s3d-heading"><span class="s3d-role"></span><span class="s3d-key"></span></div><span class="s3d-caption"></span></div></div>';
const actionNames=['auto','both','from','to'];
const loopKey='nexus-study-circuits-loop';
const byId=id=>window.NexoToolWindows.byId(id);
const flow=()=>window.NexusStudyFlow77,story=()=>window.NexusStudyStory83;
const emit=()=>window.dispatchEvent(new Event('nexo:study-3d'));

// Time is for reading the study, independent of scale, screen size or
// propagation speed. Give long captions and complex crossings more time.
function readingTime(route,description){
 const words=description.trim().split(/\s+/).length;
 return Math.min(6500,4000+Math.max(0,words-10)*105+Math.min(3,route?.viewTransitionCount||0)*240);
}

export function createStudy({root,stage,close,leave,fly,manual,schedule}){
 const deck=document.createElement('div');deck.innerHTML=header+footer;
 const [top,bottom]=Array.from(deck.children);
 const forMode=name=>root.querySelector('[data-flow3d="'+name+'"]');
 root.insertBefore(top,stage);root.append(bottom);
 const mainPop=root.querySelector('.n3-toolbar [data-view116=window]');
 const studyPop=mainPop.cloneNode(true);
 studyPop.dataset.view116='study-window';
 studyPop.addEventListener('click',()=>mainPop.click());
 top.lastElementChild.append(studyPop);
 if(window.Nexo3DWindow116?.child)forMode('panel').hidden=true;
 const info=bottom.querySelector('.s3d-info'),title=info.querySelector('b'),number=info.querySelector('.s3d-number');
 const select=info.querySelector('select'),role=bottom.querySelector('.s3d-role');
 const progress=info.querySelector('.s3d-progress'),bar=progress.firstElementChild;
 const repeat=forMode('loop');
 const rate=bottom.querySelector('.s3d-rate'),caption=bottom.querySelector('.s3d-caption'),source=bottom.querySelector('.s3d-key');
 const banner=document.createElement('div');banner.className='s3d-message';banner.setAttribute('role','status');
 const note=document.createElement('div');note.className='s3d-note';
 note.innerHTML='<span class="s3d-trace">Traçado e contatos do mapa</span><span class="s3d-lift">Elevação ilustrativa do CI</span><span class="s3d-via">Arco ilustrativo entre faces</span><span class="s3d-gap"></span><span class="s3d-contact"></span>';
 const via=note.querySelector('.s3d-via'),gap=note.querySelector('.s3d-gap'),contact=note.querySelector('.s3d-contact');
 note.setAttribute('role','note');
 stage.append(banner,note);
 const lights=lightLayer(stage,()=>{
  if(playing)toggle();
  action('to');forMode('to').focus({preventScroll:true});
 }),motion=matchMedia('(prefers-reduced-motion: reduce)');
 let active=false,board=null,model=null,undo=null,playing=false,expanded=false,all=false;
 let routes=[],paths=[],shown=[],index=0,mode='auto',flowKey='',focus=null,playingStory=false,tutorial=false;
 let autoFrame=true,queued=false,free=false,lastSize='',small=false,showWarnings=false;
 let descriptions=new Map(),elapsed=0,duration=1,finished=false,waiting=false;
 let circuitLoop=false;
 let frame=0,timeout=0,last=null,percent=-1,scope={},reserved=null;
 const selected=()=>routes[index];
 const detail=()=>descriptions.get(selected()?.id);
 const overview=()=>all&&!playingStory;
 const stageSize=()=>[stage.clientWidth,stage.clientHeight];
 const fraction=()=>Math.min(1,elapsed/duration);
 // Passo a passo already owns its clock and its saved Loop preference.
 const repeating=()=>playingStory?story().timing().loop:circuitLoop;
 function refreshLoop(){
  const on=repeating();
  repeat.disabled=!playingStory&&!routes.length;
  repeat.setAttribute('aria-pressed',String(on));
  repeat.ariaLabel=playingStory?'Loop da apresentação':'Loop de circuitos';
  repeat.title=on?'Desativar loop e parar ao final':playingStory?'Repetir a apresentação ao final':'Repetir os caminhos visíveis ao final';
 }
 function toggleLoop(){
  if(playingStory){story().setLoop(!repeating());return;}
  circuitLoop=!circuitLoop;
  try{localStorage.setItem(loopKey,String(circuitLoop));}catch{}
  refreshLoop();
 }
 function storedLoop(event){
  if(event.key!==loopKey&&event.key!==null)return;
  circuitLoop=event.newValue==='true';
  if(!playingStory)refreshLoop();
 }
 function refreshPlay(){
  const p=forMode('play'),label=finished?'Recomeçar':playing?'Pausar':'Continuar';
  // Keep the click target attached. Replacing its SVG during dispatch makes
  // the board treat a transport click as an outside click and redraw WebGL.
  p.querySelector('path').setAttribute('d',icons[finished?'replay':playing?'pause':'play']);
  p.title=p.ariaLabel=label+(playingStory?' apresentação':' fluxo');
  p.setAttribute('aria-pressed',String(playing));
  p.disabled=!routes.length&&!playingStory;
  bottom.dataset.playback=finished?'finished':playing?'playing':'paused';
 }
 function describe(){
  const r=paths[index],direction=r?.directed;
  const showFaces=forMode('both');
  showFaces.querySelector('span').textContent=board?.assembly?'Conjunto':'Duas faces';
  showFaces.title=showFaces.ariaLabel=board?.assembly?'Ver as placas abertas':'Ver as duas faces abertas';
  const n=routes.length,step=playingStory?story()?.state():null;
  const count=step?step.steps.length:n,current=step?step.index:index;
  const noun=step?'Etapa':'Caminho';
  number.textContent=count?(current+1)+' / '+count:'';
  title.textContent=step?.step?.title||(overview()?'Todos os caminhos':r?r.from.component+(direction?' → ':' — ')+r.to.component:'Sem comunicação');
  title.title=title.textContent;
  progress.setAttribute('aria-label','Progresso '+(step?'da etapa':'do caminho'));
  progress.title='Tempo de leitura ilustrativo';
  const guided=!!step?.tutorial;
  bottom.classList.toggle('s3d-guided120',guided);
  rate.hidden=!!step&&!guided;rate.disabled=!n||overview();
  if(guided)rate.value=String(step.rate);
  for(const [key,label] of [['prev',noun+' anterior'],['next',step?'Próxima etapa':'Próximo caminho']]){
   const b=forMode(key);b.title=b.ariaLabel=label;b.disabled=count<2;
  }
  for(const key of actionNames){
   const b=forMode(key);
   b.setAttribute('aria-pressed',String(mode===key&&autoFrame));
   b.disabled=!r&&key!=='both';
  }
  for(const [key,terminal] of [['from',r?.from],['to',r?.to]]){
   const b=forMode(key),label=direction?(key==='from'?'Origem':'Destino'):(key==='from'?'Ponto A':'Ponto B');
   b.querySelector('span').textContent=label;
   b.title=b.ariaLabel=label+(terminal?' · '+terminal.component+' · '+terminal.side:'');
  }
  const allButton=forMode('all');
  if(guided){
   allButton.removeAttribute('aria-pressed');
   allButton.setAttribute('aria-haspopup','dialog');
   allButton.title=allButton.ariaLabel='Treino de falhas';
  }else{
   allButton.removeAttribute('aria-haspopup');
   allButton.setAttribute('aria-pressed',String(all));
   allButton.title=allButton.ariaLabel=all?'Voltar ao caminho em destaque':'Mostrar todos os caminhos visíveis';
  }
  allButton.querySelector('path').setAttribute('d',icons[guided?'training':'all']);
  allButton.querySelector('span').textContent=guided?'Treino':'Todos';
  allButton.disabled=!guided&&n<2;
  select.setAttribute('aria-label',guided?'Etapa e comunicação em destaque':'Comunicação em destaque');
  select.disabled=!n;
  select.value=all?'*':selected()?.id||'';
  select.title=select.selectedOptions[0]?.textContent||'Sem caminho';
  bottom.dataset.role=all?'all':r?.role||'neutral';
  role.textContent=finished?'Concluído':all?(step?'Etapa em grupo':'Visão geral'):!r?'Escolha um circuito':!direction?'Sem sentido único':r.role==='in'?'Entrada':r.role==='out'?'Saída':'Fluxo com sentido';
  const pages=detail()?.evidence?.pages;
  source.textContent=finished?'Reproduza para recomeçar':overview()?'Sequência em pausa':
   detail()?.probable?'Função provável':(!step||guided)&&r&&pages?.length?'Esquema · p. '+pages.join(', '):'Sequência didática';
  caption.textContent=step?.step?.summary||(overview()?'Reproduza para continuar pelo caminho selecionado.':detail()?.description||'');
  caption.title=caption.textContent;
  banner.hidden=!!r&&!showWarnings;
  banner.textContent=!r?'Sem caminho visível. Selecione outro circuito ou mostre todas as direções.':
   showWarnings?'Parte do percurso está fora das faces disponíveis. Consulte o mapa 2D.':'';
  const joints=shown.flatMap(p=>p.joints||[]);
  const contacts=shown.reduce((n,p)=>n+p.layerContacts,0);
  const gaps=shown.reduce((n,p)=>n+p.bridges,0)-contacts;
  contact.hidden=!contacts;
  contact.textContent=contacts===1?'Contato entre camadas não confirmado':contacts+' contatos entre camadas não confirmados';
  const lift=note.querySelector('.s3d-lift');
  lift.hidden=overview()||!revealIC(shown);
  lift.textContent=shown[0]?.inspectPair?'Inspeção do CI no ponto B':'Elevação ilustrativa do CI';
  via.hidden=!shown.some(p=>p.passes);
  gap.hidden=!gaps;
  gap.textContent=gaps===1?'1 trecho ilustrativo':gaps+' trechos ilustrativos';
  if(joints.length){
   const label=joints.length===1?'Interposer · pad '+joints[0]:'Interposer · '+joints.length+' ligações';
   gap.textContent=label+' · '+(gaps===1?'arco ilustrativo':gaps+' trechos ilustrativos');
  }
  const copper=shown.some(p=>p.legs.some(l=>l.kind==='copper'));
  note.querySelector('.s3d-trace').textContent=copper?'Traçado e contatos do mapa':'Contatos do mapa';
  note.hidden=!shown.length;
  note.setAttribute('aria-label',(copper?'Traço contínuo do mapa. ':'Contatos do mapa. ')+(joints.length?'Ligação ilustrativa no interposer. ':'')+(!lift.hidden?lift.textContent+'. O mesmo contato é destacado no CI e na placa. ':'')+(!via.hidden?'Arco ilustrativo entre as vistas da mesma via. ':'')+
   (gaps?'Pontilhado ilustrativo onde falta o traçado. ':'')+(contacts?'Losango. '+contact.textContent:''));
  note.title='Os arcos entre faces representam as vistas da mesma via. As ligações no interposer usam pads de mesmo nome e rede. O pontilhado mostra a continuidade elétrica onde falta o traçado. A elevação do CI é ilustrativa. Os dois anéis mostram o mesmo contato no CI e na placa.';
  const {offsetWidth:w,offsetHeight:h,offsetLeft:x,offsetTop:y}=note;
  reserved=note.hidden?null:{x,y,w,h};
  refreshPlay();refreshLoop();
 }
 // A single clock for Circuits, including neutral nets. The 19-step
 // presentation already has its own clock; in that mode we only read it.
 function stop(){
  cancelAnimationFrame(frame);clearTimeout(timeout);frame=timeout=0;last=null;
 }
 function canRun(){
  return active&&board&&playing&&!waiting&&!document.hidden&&(playingStory||(!all&&routes.length));
 }
 function start(){
  if(frame||timeout||!canRun())return;
  if(motion.matches)timeout=setTimeout(()=>tick(performance.now()),200);
  else frame=requestAnimationFrame(tick);
 }
 function progressAt(repaint=true){
  const value=fraction(),round=Math.floor(value*100);
  bar.style.transform='scaleX('+value+')';
  if(round!==percent){percent=round;progress.setAttribute('aria-valuenow',String(round));}
  lights.position(value,motion.matches,repaint);
 }
 function readStory(){
  const value=story().timing();
  duration=value.duration;
  elapsed=Math.min(duration,value.elapsed);
  finished=value.finished;
 }
 function reset(){
  stop();finished=false;elapsed=0;
  if(playingStory)readStory();
  else duration=readingTime(selected(),detail()?.description||'');
 }
 function tick(now){
  frame=timeout=0;
  if(!canRun()){last=null;return;}
  if(last===null)last=now;
  // Cap idle overlay updates, skip suspended time and never skip a step.
  const delta=Math.min(250,Math.max(0,now-last));
  if(delta>=1000/60-1){
   last=now;
   if(playingStory)readStory();
   else elapsed=Math.min(duration,elapsed+delta*Number(rate.value));
   if(!playingStory&&elapsed>=duration){
    if(index+1<routes.length||circuitLoop){move(1);return;}
    finished=true;playing=false;stop();progressAt();describe();
    flow().setPlaying(false);return;
   }
   progressAt(!motion.matches);
  }
  start();
 }
 function visibility(){
  stop();
  if(active&&board&&!document.hidden){
   if(playingStory)readStory();
   progressAt();start();
  }
 }
 function fold(){
  if(undo)undo();
  undo=null;expanded=false;
 }
 function reframe({animate=true,terminal=null}={}){
  if(!active||!board)return;
  const [width,height]=stageSize();
  if(!width||!height){waiting=true;stop();lastSize='';return;}
  const resized=lastSize!==width+'x'+height;
  waiting=true;stop();lastSize=width+'x'+height;
  // Keep both faces in the same spatial frame throughout a sequence.
  // A local hop on just one face must not collapse or flip the board.
  const open=!!board.assembly||!terminal&&(mode==='both'||(mode==='auto'&&(all||playingStory||routes.some(r=>
   r.viewTransitionCount>0||model.terminal(r.fromPinId)?.face!==model.terminal(r.toPinId)?.face))));
  const compact=width/height<.95||!!board.assembly&&width<510&&height>=225;
  if(!!open!==expanded||compact!==small||resized&&board.assembly){
   fold();small=compact;
   if(open)undo=unfold(board.group,board.faces,board.body,board.ratio,compact,board,width/height);
   expanded=!!undo;animate=false;paths=[];
  }
  if(!paths.length)paths=routes.map(model.trace);
  flow().preview3D(all?null:selected()?.id??null);
  showWarnings=!!routes.length&&(all?paths.some(v=>!v):!paths[index]);
  shown=(all?paths:[paths[index]]).filter(Boolean);
  if(terminal&&!shown.some(p=>p.from.id===terminal.id||p.to.id===terminal.id)){
   const match=paths.find(v=>v?.from.face===terminal.face||v?.to.face===terminal.face);
   if(match)shown=[match];
  }
  autoFrame=true;free=false;
  if(tutorial&&playingStory&&shown.length===1&&!shown[0].directed){
   // Do not mutate the cached path. Circuit analysis stays neutral, and
   // only a guided single pair can reveal an IC for pad inspection.
   shown=[{...shown[0],inspectPair:true}];
  }
  const receiver=!overview()&&revealIC(shown);
  describe();
  // Size the stage against the current legend, including wrapped rows on phones.
  const inset=reserved&&tutorial?height-reserved.y+18:0;
  const target=framing({faces:board.faces,geometry:model,paths:shown,mode,width,height,opened:expanded,terminal,receiver,inset});
  fly(target,animate&&!motion.matches&&playing);
  progressAt(false);schedule();
 }
 function fill(){
  const opts=[];
  const components=new Map(board.data.components.map(c=>[c.id,c.name]));
  const nets=new Map(board.data.nets.map(n=>[n.id,n.name]));
  descriptions=new Map((window.NexusFunctionStudies77?.getStudy()?.flows||[]).map(f=>[f.id,f]));
  if(playingStory&&story().state().tutorial){
   let i=0;
   for(const f of descriptions.values()){
    const arrow=f.from.direction||f.to.direction?' → ':' — ';
    opts.push(new Option((++i)+'. '+(nets.get(f.netId)||f.netName)+' · '+f.from.componentName+arrow+f.to.componentName,f.id));
   }
   select.replaceChildren(...opts);return;
  }
  if(routes.length>1)opts.push(new Option('Todos os caminhos ('+routes.length+')','*'));
  for(const r of routes){
   const pair=components.get(r.fromComponentId)+(r.directed?' → ':' — ')+components.get(r.toComponentId);
   const line=nets.get(r.net)||r.netName||'Linha';
   opts.push(new Option(line+' · '+pair,r.id));
  }
  if(!opts.length)opts.push(new Option('Nenhum caminho',''));
  select.replaceChildren(...opts);
 }
 function sync(force=false){
  if(!active||!board)return;
  const state=flow()?.presentation();
  if(!state?.studyId||byId('functionStudiesPane')?.hidden){leave();return;}
  const journey=state.storyStepId&&story()?.state();
  tutorial=!!window.NexusFunctionStudies77?.getStudy()?.tutorial;
  playingStory=!!journey&&journey.mode==='story'&&state.storyStepId===journey.stepId;
  const key=JSON.stringify([state.studyId,state.storyStepId,state.componentId,state.filter,state.routes.map(r=>[r.id,r.flowRole,r.directed])]);
  const changed=key!==flowKey,wasPlaying=playing;
  playing=state.playing;
  scope={componentId:state.componentId,filter:state.filter,storyStepId:state.storyStepId};
  if(changed||force){
   routes=state.routes;flowKey=key;paths=[];
   if(changed){index=0;all=playingStory&&routes.length>1;mode='auto';}
   fill();
   if(changed)reset();
  }
  if(playingStory)readStory();
  const pin=state.focusedEndpoint;
  if(pin!=null&&(pin!==focus||changed)){
   focus=pin;
   const route=routes.findIndex(r=>r.fromPinId===pin||r.toPinId===pin);
   if(route>=0){index=route;all=false;mode=routes[index].toPinId===pin?'to':'from';reset();}
   reframe({terminal:model.terminal(pin)});return;
  }
  focus=pin;
  if(changed||force){reframe({animate:!force});return;}
  if(playing&&!wasPlaying&&!playingStory&&(all||finished||free)){
   all=false;
   if(finished){index=0;reset();emit();}
   reframe();return;
  }
  if(!playing)stop();
  // A pause during a camera flight settles the new endpoints once.
  if(wasPlaying&&!playing&&waiting&&!free){reframe({animate:false});return;}
  describe();progressAt(playingStory);start();
 }
 function queue(){
  if(queued||!active)return;
  queued=true;queueMicrotask(()=>{queued=false;sync();});
 }
 function choose(value){
  if(!active||!board)return;
  const prior=overview(),previous=selected()?.id,wasFinished=finished;
  all=value==='*'&&routes.length>1;
  if(!all)index=Math.max(0,routes.findIndex(r=>r.id===value));
  if(all)mode='auto';
  if(playingStory){
   if(story().state().running)story().pause();
  }else if(all){
   if(playing)flow().setPlaying(false);
  }else if(!prior||value!==previous)reset();
  reframe();
  if(finished!==wasFinished)emit();
 }
 function move(by){
  if(playingStory){
   const s=story().state();
   void story().showStep((s.index+by+s.steps.length)%s.steps.length);
  }else if(routes.length)choose(routes[(index+by+routes.length)%routes.length].id);
 }
 function toggle(){
  if(playingStory){if(playing)story().pause();else story().play();}
  else if(routes.length)flow().setPlaying(!playing);
 }
 function action(name){
  if(!active||!board)return;
  if(name==='close'){close();return;}
  if(name==='board'){leave();return;}
  if(name==='panel'){
   if(byId('workspace').classList.contains('tools-hidden'))window.JCIDBoardView.openTools();
   else byId('detailsButton').click();
   return;
  }
  if(name==='play')toggle();
  else if(name==='loop')toggleLoop();
  else if(name==='prev'||name==='next')move(name==='prev'?-1:1);
  else if(name==='all'&&playingStory&&story().state().tutorial)story().practice(bottom);
  else if(name==='all')choose(all?selected()?.id:'*');
  else if(name==='fit')reframe();
  else if(actionNames.includes(name)){
   mode=name;if(name==='from'||name==='to')all=false;
   reframe();
  }
 }
 function interact(){
  if(!active)return;
  manual();
  if(!free){
   autoFrame=false;free=true;
   if(playing)toggle();
   describe();
  }
 }
 for(const bar of [top,bottom]){
  bar.addEventListener('click',e=>{const b=e.target.closest('[data-flow3d]');if(b&&!b.disabled)action(b.dataset.flow3d);});
  bar.addEventListener('keydown',e=>{if(e.key==='Escape')close();e.stopPropagation();});
 }
 select.addEventListener('change',()=>{
  const lesson=playingStory&&story().state();
  if(lesson?.tutorial){
   const i=lesson.steps.findIndex(s=>s.id===select.value);
   if(i>=0)void story().showStep(i);
  }else choose(select.value);
 });
 rate.addEventListener('change',()=>{if(playingStory)story().setRate(Number(rate.value));});
 const redraw=()=>{
  if(!active||!board)return;
  if(stageSize().join('x')!==lastSize&&autoFrame)reframe({animate:false});
 };
 const observer=new ResizeObserver(redraw);
 function attach(scene){
  if(!active)return;
  board=scene;model=geometry(scene);paths=[];
  lights.enable();sync(true);observer.observe(stage);
 }
 function detach(){
  stop();observer.disconnect();manual();fold();lights.disable();
  board=model=null;paths=[];shown=[];
 }
 function enter(scene){
  active=true;flowKey='';focus=null;mode='auto';all=false;index=0;routes=[];autoFrame=true;
  try{circuitLoop=localStorage.getItem(loopKey)==='true';}catch{}
  window.addEventListener('storage',storedLoop);
  window.addEventListener('nexus:study-loop',refreshLoop);
  root.classList.add('s3d-active');document.body.classList.add('nexo-study3d-active');
  window.addEventListener('nexus:study-flow',queue);
  window.addEventListener('nexus:function-study',queue);
  document.addEventListener('visibilitychange',visibility);motion.addEventListener('change',visibility);
  attach(scene);emit();
 }
 function exit(){
  if(!active)return;
  active=false;detach();routes=[];descriptions.clear();select.replaceChildren();flow()?.preview3D(null);
  window.removeEventListener('storage',storedLoop);
  window.removeEventListener('nexus:study-loop',refreshLoop);
  root.classList.remove('s3d-active');document.body.classList.remove('nexo-study3d-active');
  window.removeEventListener('nexus:study-flow',queue);window.removeEventListener('nexus:function-study',queue);
  document.removeEventListener('visibilitychange',visibility);motion.removeEventListener('change',visibility);emit();
 }
 function draw(frame){
  if(!active||!board){frame.drawBoard();frame.present();return;}
  lights.projectScene(frame,shown,reserved,!overview(),model.position,autoFrame&&mode==='auto'&&tutorial);
  if(waiting&&!frame.traveling){waiting=false;start();}
 }
 // Restore only a position from the same visible study. A detached
 // window never transfers a computed path or writes to the board.
 function restore(saved){
  if(!active||!board||!saved)return;
  const target=routes.findIndex(r=>r.id===saved.selected);
  if(target<0)return;
  index=target;all=!!saved.all&&routes.length>1;
  if(actionNames.includes(saved.mode))mode=saved.mode;
  if(Array.from(rate.options).some(o=>Number(o.value)===saved.rate))rate.value=String(saved.rate);
  reset();
  if(!playingStory){
   if(Number.isFinite(saved.elapsed))elapsed=Math.min(duration,Math.max(0,saved.elapsed));
   finished=!!saved.finished&&index===routes.length-1;
   playing=!!saved.playing&&!finished&&!all;
   flow().setPlaying(playing);
  }
  reframe({animate:false});
 }
 function state(){
  if(!active)return {active:false};
  return {active,mode,expanded,autoFrame,all,playing,playingStory,loop:repeating(),selected:selected()?.id,
   count:routes.length,unavailable:paths.filter(v=>!v).length,focus,
   index,elapsed,duration,progress:fraction(),rate:Number(rate.value),finished,waiting,
   phase:elapsed,animating:!!frame,...scope,
   endpoints:shown.map(p=>[p.from.id,p.to.id]),...lights.summary()};
 }
 return {enter,exit,attach,detach,draw,state,restore,interact,reframe,active:()=>active,expanded:()=>expanded};
}
