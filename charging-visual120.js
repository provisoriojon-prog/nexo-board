/* Location practice for the two source-only entries. These six subjects
   are labels in the CG layout on pages 1 and 2, not a circuit diagram. */
import * as T from './vendor/three/three.module.min.js';
import {visualTarget} from './board-study18-model115.js?v=120';

const subjects=[
 ['J_DOCK','Conector do flex','Comece pela conexão do flex de carga na placa lógica. Observe a fileira de contatos do conector comprido.','Qual referência identifica o conector do flex de carga?'],
 ['U9500','Controlador USB','No verso, localize o CI identificado como USB IC no desenho. Compare sua posição com a dos outros CIs.','Qual referência aparece como USB IC na vista de montagem?'],
 ['U9710','Dados USB','Localize o bloco USB DATA perto de U9500. O desenho separa a área de dados da identificação do controlador USB.','Qual é o CI pequeno identificado no desenho como USB DATA?'],
 ['U4000','CI de carga','Este é o CI identificado como Charging IC. Use este ponto como referência para reconhecer a região de carga.','Qual é a referência do CI assinalado como Charging IC?'],
 ['U3300','Gerenciamento de energia','Encontre o Power IC. Compare sua posição e o tamanho do encapsulamento com o CI de carga U4000.','Qual é a referência do Power IC no verso da placa lógica?'],
 ['J_BATT','Conector da bateria','De volta à frente, localize a conexão da bateria. Compare o formato e a largura dos contatos com os de J_DOCK.','Qual é a referência do conector da bateria?']
];
const duration=7200,clamp=(n,a,b)=>Math.max(a,Math.min(b,n)),smooth=x=>x*x*x*(10+x*(-15+6*x));
const angle=(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a));
const icons={
 prev:'M15 5 8 12l7 7',next:'M9 5l7 7-7 7',play:'M7 5v14l11-7Z',pause:'M8 5v14M16 5v14',
 loop:'M17 2l4 4-4 4M3 13V9a3 3 0 0 1 3-3h15M7 22l-4-4 4-4m14-3v4a3 3 0 0 1-3 3H3',
 focus:'M3 9V4h5m8 0h5v5m0 6v5h-5m-8 0H3v-5M8 12a4 4 0 1 0 8 0 4 4 0 1 0-8 0',
 practice:'M2 13h5l3-9 4 16 3-8h5'
};
const svg=name=>'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+icons[name]+'"/></svg>';
const button=(key,label)=>'<button type="button" data-s18="'+key+'" title="'+label+'" aria-label="'+label+'">'+svg(key)+'</button>';
export function visualLesson({pane,canvas,label,qualifier,read,write,update}){
 const steps=subjects.map(([name,title,description,question])=>({name,title,description,question,target:visualTarget(name)}));
 if(steps.some(s=>!s.target))return null;
 const launch=document.createElement('button'),ui=document.createElement('section'),marker=document.createElement('div');
 const motion=matchMedia('(prefers-reduced-motion: reduce)');
 launch.type='button';launch.className='s18-launch120';launch.textContent='Tutorial de carga';
 launch.setAttribute('aria-pressed','false');
 pane.querySelector('.s18-group').after(launch);
 marker.hidden=true;marker.className='s18-mark120';marker.setAttribute('aria-hidden','true');
 marker.innerHTML='<i></i><i></i><i></i><i></i><b></b>';
 ui.className='s18-tutorial120';ui.setAttribute('aria-label','Tutorial de carga pelo desenho de montagem');
 ui.innerHTML='<div class="s18-clock120"><i></i></div><div class="s18-player120">'+
  button('prev','Etapa anterior')+button('play','Pausar')+button('next','Próxima etapa')+
  '<select data-s18="step" aria-label="Etapa da carga"></select>'+button('loop','Repetir tutorial')+
  '<select data-s18="speed" aria-label="Velocidade do tutorial"><option value="0.5">0,5×</option><option value="1">1×</option><option value="1.5">1,5×</option><option value="2">2×</option></select>'+
  button('focus','Localizar componente')+button('practice','Treino de localização')+'</div>'+
  '<div class="s18-copy120" aria-live="polite"><strong></strong><p></p><small></small></div>';
 const q=name=>ui.querySelector('[data-s18="'+name+'"]'),step=q('step'),play=q('play'),loop=q('loop'),speed=q('speed');
 const bar=ui.querySelector('.s18-clock120 i'),heading=ui.querySelector('strong'),description=ui.querySelector('p'),basis=ui.querySelector('small');
 steps.forEach((s,i)=>step.add(new Option((i+1)+' / '+steps.length+' · '+s.name+' · '+s.title,String(i))));
 let saved=null,index=0,elapsed=0,rate=1,playing=false,repeat=true,terminal=false,flight=null,dialog=null;
 let raf=0,last=0,automatic=true,suspended=false;
 const current=()=>steps[index],active=()=>!!saved;
 const usable=()=>active()&&!document.hidden&&!suspended&&!pane.hidden;
 const size=()=>[canvas.clientWidth,canvas.clientHeight];
 function pose(){
  const [width,height]=size();if(!width||!height)return null;
  const a=current().target;
  const yaw=a.side>0?-.24:Math.PI+.23,pitch=.26,euler=new T.Euler(pitch,yaw,0,'XYZ');
  const middle=a.center.clone().applyEuler(euler);
  const bounds=new T.Box3().setFromPoints(a.corners.map(p=>p.clone().applyEuler(euler))).getSize(new T.Vector3());
  const span=Math.max((bounds.x+15)/(width*.4),(bounds.y+15)/(height*.38));
  return {yaw,pitch,dx:-middle.x,dy:-middle.y,zoom:clamp(Math.max(680/width,1490/height)/span,1.35,24)};
 }
 function place(animate=true){
  if(!active())return;
  automatic=true;flight=null;
  const target=pose();if(!target)return;
  const a=read();
  if(!animate||motion.matches){write(target);return;}
  const delta=angle(a.yaw,target.yaw),distance=Math.hypot(a.dx-target.dx,a.dy-target.dy);
  const turn=Math.abs(delta)>1,travel=turn?1:clamp(distance/820,0,.93);
  flight={a,b:target,delta,travel,elapsed:0,duration:turn?1130:clamp(460+distance*.52,480,920)};
  marker.hidden=true;run();
 }
 function move(ms){
  const f=flight;if(!f)return;
  f.elapsed+=ms;
  if(f.elapsed>=f.duration||motion.matches){flight=null;write(f.b);return;}
  const t=smooth(f.elapsed/f.duration),reach=1-Math.sin(t*Math.PI)**2*f.travel;
  const mix=(a,b)=>a+(b-a)*t;
  write({yaw:f.a.yaw+f.delta*t,pitch:mix(f.a.pitch,f.b.pitch)+.105*(1-reach),
   dx:mix(f.a.dx,f.b.dx)*reach,dy:mix(f.a.dy,f.b.dy)*reach,
   zoom:1+(Math.exp(mix(Math.log(f.a.zoom),Math.log(f.b.zoom)))-1)*reach},true);
 }
 // Marker follows the actual projected corners, including hand rotation and
 // panning. Never put a label on the opposite face or over a clipped target.
 function project(rotation,dx,dy,span){
  if(!active())return;
  const target=current().target,[w,h]=size();
  if(flight||!w||!h||Math.cos(rotation.x)*Math.cos(rotation.y)*target.side<.17){marker.hidden=true;return;}
  const points=target.corners.map(p=>p.clone().applyEuler(rotation));
  const x=points.map(p=>(p.x+dx)/span+w/2),y=points.map(p=>h/2-(p.y+dy)/span);
  const l=Math.min(...x)-8,r=Math.max(...x)+8,t=Math.min(...y)-8,b=Math.max(...y)+8;
  if(l<0||r>w||t<0||b>h){marker.hidden=true;return;}
  const width=r-l,height=b-t;
  marker.style.cssText='left:'+(canvas.offsetLeft+l)+'px;top:'+(canvas.offsetTop+t)+'px;width:'+width+'px;height:'+height+'px';
  marker.querySelector('b').textContent=target.name;
  marker.dataset.below=String(t<30);marker.dataset.ref=target.name;
  marker.hidden=false;
 }
 function controls(){
  play.innerHTML=svg(playing?'pause':'play');
  play.title=play.ariaLabel=terminal?'Recomeçar':playing?'Pausar':'Continuar';
  play.setAttribute('aria-pressed',String(playing));loop.setAttribute('aria-pressed',String(repeat));
  speed.value=String(rate);
 }
 function progress(){bar.style.transform='scaleX('+clamp(elapsed/duration,0,1)+')';}
 function describe(){
  step.value=String(index);step.title=step.selectedOptions[0].textContent;
  const s=current(),a=s.target;
  heading.textContent=(terminal?'Concluído · ':'')+s.name+' · '+s.title+' · '+(a.side>0?'Frente':'Verso')+' · PDF p. '+a.page;
  description.textContent=s.description;
  basis.textContent=label+' · Estudo visual compartilhado. Sem redes ou pads verificados.'+(qualifier?' '+qualifier:'');
  progress();controls();
 }
 function stop(){cancelAnimationFrame(raf);raf=0;last=0;}
 function run(){
  if(!raf&&usable()&&(playing||flight))raf=requestAnimationFrame(tick);
 }
 function tick(now){
  raf=0;if(!usable()){last=0;return;}
  const dt=last?clamp(now-last,0,240):0;last=now;
  if(flight)move(dt);
  else if(playing){
   elapsed+=dt*rate;
   if(elapsed>=duration){
    if(index<steps.length-1||repeat){choose((index+1)%steps.length,true);return;}
    playing=false;terminal=true;elapsed=duration;last=0;describe();
   }
   progress();
  }
  run();
 }
 function choose(value,going=playing){
  if(!active()||!steps[value])return;
  stop();playing=going;terminal=false;index=value;elapsed=0;describe();place();run();
 }
 function pause(){
  if(!active())return;
  playing=false;stop();controls();
  if(flight)place(false);
 }
 function interrupt(){
  if(!active())return;
  flight=null;automatic=false;pause();update();
 }
 function toggle(){
  if(playing){pause();return;}
  if(terminal){choose(0,true);return;}
  playing=true;controls();if(!automatic)place();run();
 }
 function removeDialog(){
  if(!dialog)return;
  const prior=dialog;dialog=null;prior.close();prior.remove();
 }
 function practice(){
  pause();removeDialog();
  const d=document.createElement('dialog');dialog=d;d.className='charge120-practice';
  d.setAttribute('aria-label','Treino de localização');
  d.innerHTML='<header><div><span class="charge120-model"></span><h2>Treino de localização</h2></div><button type="button" class="charge120-close" aria-label="Fechar treino">'+
   '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M6 18 18 6"/></svg></button></header>'+
   '<label class="charge120-case">Exercício<select aria-label="Exercício visual"></select></label>'+
   '<section><p class="charge120-question"></p><div class="charge120-choices"></div><p class="charge120-result" role="status"></p></section>'+
   '<footer><button type="button" data-answer>Mostrar resposta</button><button type="button" data-review disabled>Localizar na placa</button></footer>';
  const el=s=>d.querySelector(s),select=el('select'),choices=el('.charge120-choices'),note=el('.charge120-result'),answer=el('[data-answer]'),review=el('[data-review]');
  el('.charge120-model').textContent=label+' · Desenho de montagem';
  steps.forEach((s,i)=>select.add(new Option((i+1)+' · '+s.title,String(i))));
  let wanted;
  function resolve(right){
   for(const b of choices.children){b.disabled=true;b.dataset.answer=b.textContent===wanted.name?'right':'other';}
   note.dataset.kind='right';note.textContent=(right?'Acertou. ':'Resposta · ')+wanted.name+' · '+wanted.title+' · PDF p. '+wanted.target.page+'.';
   answer.disabled=true;review.disabled=false;review.focus();
  }
  function present(){
   const n=select.selectedIndex;wanted=steps[n];el('.charge120-question').textContent=wanted.question;
   note.dataset.kind='hint';note.textContent='Escolha uma referência do desenho de montagem.';
   choices.replaceChildren();answer.disabled=false;review.disabled=true;
   const options=[steps[(n+1)%steps.length],steps[(n+5)%steps.length]];
   options.splice((n*2+1)%3,0,wanted);
   for(const candidate of options){
    const b=document.createElement('button');b.type='button';b.textContent=candidate.name;
    b.onclick=()=>{
     if(candidate===wanted){resolve(true);return;}
     b.disabled=true;b.dataset.answer='wrong';note.dataset.kind='retry';
     note.textContent=candidate.name+' · '+candidate.title+'. Tente outra referência.';
    };
    choices.append(b);
   }
  }
  select.selectedIndex=(index+1)%steps.length;select.onchange=present;present();
  answer.onclick=()=>resolve(false);review.onclick=()=>{const n=select.selectedIndex;removeDialog();choose(n,false);};
  el('.charge120-close').onclick=removeDialog;
  d.addEventListener('keydown',event=>event.stopPropagation());
  d.addEventListener('close',()=>{d.remove();if(dialog===d)dialog=null;},{once:true});
  document.body.append(d);d.showModal();select.focus();
 }
 function capture(){
  return active()?{saved,index,elapsed,playing,rate,repeat,terminal,automatic}:null;
 }
 function enter(state=null){
  if(active()&&!state)return;
  saved=state?.saved||read();index=state?.index||0;elapsed=state?.elapsed||0;
  rate=state?.rate||1;playing=state?.playing??true;repeat=state?.repeat??true;terminal=!!state?.terminal;
  automatic=state?.automatic??true;
  pane.classList.add('s18-guided');pane.append(marker,ui);
  launch.textContent='Sair do tutorial';launch.setAttribute('aria-pressed','true');
  write({...read(),spin:false,pair:'logic'});describe();
  if(automatic)place(!state&&playing);
  run();
 }
 function exit(restore=true){
  if(!active())return;
  stop();removeDialog();const previous=saved;saved=null;flight=null;playing=false;
  marker.remove();ui.remove();pane.classList.remove('s18-guided');
  launch.textContent='Tutorial de carga';launch.setAttribute('aria-pressed','false');
  if(restore)write(previous);
 }
 function suspend(){suspended=true;stop();removeDialog();}
 function resume(state){
  suspended=false;
  if(state!==undefined){exit(false);if(state)enter(state);}
  else if(active()){if(automatic)place(false);run();}
 }
 function visibility(){
  if(!active())return;
  if(document.hidden)stop();else run();
 }
 function resize(){
  if(!active()||!automatic||!usable())return;
  if(flight){const target=pose();if(target)flight.b=target;}
  else place(false);
 }
 launch.onclick=()=>active()?exit():enter();
 q('prev').onclick=()=>choose((index+steps.length-1)%steps.length);
 q('next').onclick=()=>choose((index+1)%steps.length);play.onclick=toggle;
 loop.onclick=()=>{repeat=!repeat;controls();};
 speed.onchange=()=>{rate=Number(speed.value);};step.onchange=()=>choose(step.selectedIndex);
 q('practice').onclick=practice;q('focus').onclick=()=>place();
 ui.addEventListener('keydown',event=>event.stopPropagation());
 document.addEventListener('visibilitychange',visibility);
 return {active,enter,exit,capture,project,suspend,resume,interrupt,resize,
  dispose(){exit(false);document.removeEventListener('visibilitychange',visibility);launch.remove();}};
}
