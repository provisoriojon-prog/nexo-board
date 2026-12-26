import {geometry,unfold,framing} from './study-geometry105.js';
import {lightLayer} from './study-light105.js?v=106';

const icons={
 back:'m14 5-7 7 7 7',next:'m10 5 7 7-7 7',fit:'M3 9V3h6m6 0h6v6m0 6v6h-6M9 21H3v-6',
 play:'m8 5 11 7-11 7Z',pause:'M9 5v14M15 5v14',
 cube:'m12 2 9 5v10l-9 5-9-5V7zM3 7l9 5 9-5M12 12v10',
 flow:'M5 7h10a5 5 0 0 1 0 10H5m3-3-3 3 3 3M3 7h.01M6 4l3 3-3 3',
 tools:'M3 4h18v16H3zM14 4v16m3-12h1m-1 4h1m-1 4h1',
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
 '<div class="s3d-bottom"><div class="s3d-transport">'+button('prev','Caminho anterior','back')+
 button('play','Pausar fluxo','pause')+button('next','Próximo caminho','next')+'</div>'+
 '<div class="s3d-info"><div class="s3d-line"><b></b><span class="s3d-number"></span></div>'+
 '<select aria-label="Comunicação em destaque" class="s3d-signal"></select></div>'+
 button('all','Mostrar todos os caminhos visíveis','all','Todos')+
 '<div class="s3d-legend"><span class="s3d-role"></span><span class="s3d-key">Pontilhado indica continuidade elétrica</span></div></div>';
const actionNames=['auto','both','from','to'];
const byId=id=>document.getElementById(id);
const flow=()=>window.NexusStudyFlow77,story=()=>window.NexusStudyStory83;
const emit=()=>window.dispatchEvent(new Event('nexo:study-3d'));

export function createStudy({root,stage,close,leave,fly,manual,schedule}){
 const deck=document.createElement('div');deck.innerHTML=header+footer;
 const [top,bottom]=Array.from(deck.children);
 const forMode=name=>root.querySelector('[data-flow3d="'+name+'"]');
 root.insertBefore(top,stage);root.append(bottom);
 const info=bottom.querySelector('.s3d-info'),title=info.querySelector('b'),number=info.querySelector('.s3d-number');
 const select=info.querySelector('select'),role=bottom.querySelector('.s3d-role');
 const banner=document.createElement('div');banner.className='s3d-message';banner.setAttribute('role','status');
 const note=document.createElement('div');note.className='s3d-note';note.setAttribute('aria-hidden','true');
 stage.append(banner,note);
 const lights=lightLayer(stage),motion=matchMedia('(prefers-reduced-motion: reduce)');
 let active=false,board=null,model=null,undo=null,playing=false,expanded=false,all=false;
 let routes=[],paths=[],shown=[],index=0,mode='auto',flowKey='',focus=null,playingStory=false;
 let autoFrame=true,queued=false,free=false,lastSize='',small=false,showWarnings=false;
 function selected(){return routes[index];}
 const stageSize=()=>[stage.clientWidth,stage.clientHeight];
 const refreshPlay=()=>{
  const p=forMode('play'),label=playing?'Pausar':'Continuar';
  p.innerHTML=icon(playing?'pause':'play');
  p.title=p.ariaLabel=label+(playingStory?' apresentação':' fluxo');
  p.setAttribute('aria-pressed',String(playing));
  p.disabled=!routes.length&&!playingStory;
 };
 function describe(){
  const r=paths[index];
  const direction=r?.directed;
  const n=routes.length,step=playingStory?story()?.state():null;
  const count=step?step.steps.length:n,current=step?step.index:index;
  const noun=step?'Etapa':'Caminho';
  number.textContent=all&&!step?String(n):count?(current+1)+' / '+count:'';
  title.textContent=step?.step?.title||(all?'Todos os caminhos':r?r.from.component+(direction?' → ':' — ')+r.to.component:'Sem comunicação');
  title.title=title.textContent;
  for(const [key,title] of [['prev',noun+' anterior'],['next',step?'Próxima etapa':'Próximo caminho']]){
   const b=forMode(key);b.title=b.ariaLabel=title;b.disabled=count<2;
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
  allButton.setAttribute('aria-pressed',String(all));
  allButton.disabled=n<2;
  select.disabled=!n;
  select.value=all?'*':selected()?.id||'';
  select.title=select.selectedOptions[0]?.textContent||'Sem caminho';
  bottom.dataset.role=all?'all':r?.role||'neutral';
  role.textContent=all?'Visão geral':!r?'Escolha um circuito':!direction?'Sem sentido único':r.role==='in'?'Entrada':r.role==='out'?'Saída':'Fluxo com sentido';
  banner.hidden=!!r&&!showWarnings;
  banner.textContent=!r?'Sem caminho visível. Selecione outro circuito ou mostre todas as direções.':
   showWarnings?'Parte do percurso está fora das faces disponíveis. Consulte o mapa 2D.':'';
  note.textContent=expanded?'Duas vistas da mesma placa · altura ilustrativa':'Traçado sobre a placa · altura ilustrativa';
  note.title='O arco conecta as duas vistas de uma passagem pela placa. Os pontos marcam os terminais do mapa.';
  refreshPlay();
 }
 function fold(){
  if(undo)undo();
  undo=null;expanded=false;
 }
 function reframe({animate=true,terminal=null}={}){
  if(!active||!board)return;
  const [width,height]=stageSize();
  if(!width||!height)return;
  lastSize=width+'x'+height;
  const chosen=selected();
  const open=!terminal&&(mode==='both'||(mode==='auto'&&(all||chosen?.viewTransitionCount>0||
    (chosen&&model.terminal(chosen.fromPinId)?.face!==model.terminal(chosen.toPinId)?.face))));
  const compact=width/height<.95;
  if(!!open!==expanded||compact!==small){
   fold();small=compact;
   if(open)undo=unfold(board.group,board.faces,board.body,board.ratio,compact);
   expanded=!!undo;animate=false;
  }
  paths=routes.map(model.trace);
  flow().preview3D(all?null:selected()?.id??null);
  showWarnings=!!routes.length&&(all?paths.some(v=>!v):!paths[index]);
  shown=(all?paths:[paths[index]]).filter(Boolean);
  const focus=terminal||null;
  if(focus&&!shown.some(p=>p.from.id===focus.id||p.to.id===focus.id)){
   const match=paths.find(v=>v?.from.face===focus.face||v?.to.face===focus.face);
   if(match)shown=[match];
  }
  autoFrame=true;free=false;
  const target=framing({faces:board.faces,geometry:model,paths:shown,mode,width,height,opened:expanded,terminal:focus});
  fly(target,animate&&!motion.matches);
  describe();lights.reset();schedule();
 }
 function fill(){
  const opts=[];
  const components=new Map(board.data.components.map(c=>[c.id,c.name]));
  const nets=new Map(board.data.nets.map(n=>[n.id,n.name]));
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
  const journey=story()?.state();
  playingStory=!!state.storyStepId&&journey?.mode==='story'&&state.storyStepId===journey.stepId;
  const key=JSON.stringify([state.storyStepId,state.componentId,state.filter,state.routes.map(r=>[r.id,r.flowRole,r.directed])]);
  const changed=key!==flowKey;
  const was=selected()?.id;
  playing=state.playing;lights.play(playing);
  if(changed||force){
   routes=state.routes;flowKey=key;mode='auto';
   index=Math.max(0,routes.findIndex(r=>r.id===was));
   if(changed){index=0;all=!!state.storyStepId&&routes.length>1;}
   fill();
  }
  const pin=state.focusedEndpoint;
  if(pin!=null&&(pin!==focus||changed||force)){
   focus=pin;
   const route=routes.findIndex(r=>r.fromPinId===pin||r.toPinId===pin);
   if(route>=0){index=route;all=false;mode=routes[index].toPinId===pin?'to':'from';}
   reframe({terminal:model.terminal(pin)});return;
  }
  focus=pin;
  if(changed||force)reframe({animate:!force});else describe();
 }
 function queue(){
  if(queued||!active)return;
  queued=true;queueMicrotask(()=>{queued=false;sync();});
 }
 function choose(value){
  if(!active||!board)return;
  all=value==='*'&&routes.length>1;
  if(!all)index=Math.max(0,routes.findIndex(r=>r.id===value));
  if(all)mode='auto';
  if(playingStory&&story()?.state().running)story().pause();
  reframe();
 }
 function move(by){
  if(playingStory){
   const s=story().state();
   void story().showStep((s.index+by+s.steps.length)%s.steps.length);
  }else if(routes.length)choose(routes[(index+by+routes.length)%routes.length].id);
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
  if(name==='play'){
   if(playingStory){if(playing)story().pause();else story().play();}
   else flow().setPlaying(!playing);
  }else if(name==='prev'||name==='next')move(name==='prev'?-1:1);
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
  if(!free){autoFrame=false;free=true;describe();}
 }
 for(const bar of [top,bottom]){
  bar.addEventListener('click',e=>{const b=e.target.closest('[data-flow3d]');if(b&&!b.disabled)action(b.dataset.flow3d);});
  bar.addEventListener('keydown',e=>{if(e.key==='Escape')close();e.stopPropagation();});
 }
 select.addEventListener('change',()=>choose(select.value));
 const redraw=()=>{
  if(!active||!board)return;
  if(stageSize().join('x')!==lastSize&&autoFrame)reframe({animate:false});
 };
 const observer=new ResizeObserver(redraw);
 function attach(scene){
  if(!active)return;
  board=scene;model=geometry(scene);
  lights.enable();sync(true);observer.observe(stage);
 }
 function detach(){
  observer.disconnect();manual();fold();lights.disable();
  board=model=null;paths=[];shown=[];
 }
 function enter(scene){
  active=true;flowKey='';focus=null;mode='auto';all=false;index=0;routes=[];autoFrame=true;
  root.classList.add('s3d-active');document.body.classList.add('nexo-study3d-active');
  window.addEventListener('nexus:study-flow',queue);
  window.addEventListener('nexus:function-study',queue);
  attach(scene);emit();
 }
 function exit(){
  if(!active)return;
  active=false;detach();routes=[];select.replaceChildren();flow()?.preview3D(null);
  root.classList.remove('s3d-active');document.body.classList.remove('nexo-study3d-active');
  window.removeEventListener('nexus:study-flow',queue);window.removeEventListener('nexus:function-study',queue);emit();
 }
 function draw(camera,group){
  if(active&&board)lights.projectScene(camera,group,shown);
 }
 function state(){
  if(!active)return {active:false};
  return {active,mode,expanded,autoFrame,all,playing,playingStory,selected:selected()?.id,
   count:routes.length,unavailable:paths.filter(v=>!v).length,focus,
   endpoints:shown.map(p=>[p.from.id,p.to.id]),...lights.summary()};
 }
 return {enter,exit,attach,detach,draw,state,interact,reframe,active:()=>active,expanded:()=>expanded};
}
