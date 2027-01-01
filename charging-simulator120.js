/* UI for the guided, board-backed simulator. A practice case never edits
   a net, sets a measurement or fabricates a fault in the source map. */
(function(root){
 'use strict';
 const topics={
  cc:{title:'USB-C · contatos de configuração',href:'https://www.ti.com/lit/ds/symlink/tusb320.pdf#page=9'},
  bus:{title:'I²C · dados e relógio',href:'https://www.nxp.com/docs/en/user-guide/UM10204.pdf#page=8'}
 };
 const caseDefs=[
  ['vbus','Sem entrada de energia','to','A alimentação do cabo não chegou à placa. Qual contato pertence à entrada VBUS?'],
  ['valid','Cabo sem validação','to','A alimentação está presente, mas falta o aviso de validação. Em qual pad o circuito de carga recebe esse aviso?'],
  ['detect','Sem aviso de detecção','from','O gerenciamento de energia não recebeu o aviso de detecção de VBUS. De qual pad do carregador parte o sinal?'],
  ['gauge-data','Bateria sem comunicação','to','O exercício indica ausência de dados na linha SDA da bateria. Qual pad corresponde à linha de dados?'],
  ['battery','Ligação da bateria','to','Identifique o contato que compartilha a rede de referência da bateria com o circuito de carga.'],
  ['cc1','Uma orientação do cabo','to','Compare os canais de configuração do USB-C. Qual contato pertence a CC1 neste mapa?'],
  ['acc1','Identificação do acessório','to','Ao conferir a identificação do acessório, você quer localizar a linha ACC1. Qual pad pertence a esse ramo?']
 ];
 const label=end=>end.componentName+' · '+end.pad;
 function cases(study){
  if(!study?.tutorial)return [];
  const out=[];
  for(const [code,title,side,text] of caseDefs){
   const path=study.flows.filter(f=>f.code===code).at(-1);
   if(!path)continue;
   const end=path[side],other=side==='to'?path.from:path.to;
   // Each choice is a pad on this very component, from a different
   // verified net. Never use a same-net sibling as a wrong answer.
   const answers=[{end,path}],seen=new Set([path.netId]);
   for(const f of study.flows){
    if(seen.has(f.netId)||f.code===code)continue;
    const candidate=[f.from,f.to].find(e=>e.componentId===end.componentId);
    if(!candidate)continue;
    answers.push({end:candidate,path:f});seen.add(f.netId);
   }
   if(answers.length<2)continue;
   const position=(path.netId+end.pinId)%Math.min(3,answers.length);
   const choices=answers.slice(1,3);choices.splice(position,0,answers[0]);
   const question=path.probable||study.fragment?'Qual pad de '+end.componentName+' compartilha a rede com '+label(other)+' neste mapa?':text;
   out.push({title,code,question,choices,answer:answers[0],step:study.flows.indexOf(path)});
  }
  return out;
 }
 const make=(doc,tag,text)=>{const el=doc.createElement(tag);el.textContent=text;return el;};
 function mount(panel){
  const box=document.createElement('div');
  box.className='charge120';box.hidden=true;
  box.innerHTML='<div class="charge120-track"><button type="button" class="charge120-from"></button>'+
    '<span class="charge120-wire" aria-hidden="true"></span><button type="button" class="charge120-to"></button></div>'+
    '<strong class="charge120-net"></strong><p class="charge120-basis"></p>'+
    '<div class="charge120-actions"><button type="button" data-charge-practice><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 12h4l3-8 4 16 3-8h4"/></svg>Treino de falhas</button>'+
    '<label>Ritmo <select aria-label="Velocidade do tutorial" data-charge-rate><option value=".5">0,5×</option><option value="1">1×</option><option value="1.5">1,5×</option><option value="2">2×</option></select></label></div>';
  panel.querySelector('.story84-detail').before(box);
  const ref=document.createElement('p');ref.className='charge120-refs';
  panel.querySelector('.story84-detail').append(ref);
  const q=selector=>box.querySelector(selector),speed=q('[data-charge-rate]'),button=q('[data-charge-practice]');
  const story=()=>root.NexusStudyStory83;
  let lesson=null,step=null,dialog=null,releaseProbe=null;
  function update(study,item,rate,mode){
   const active=study?.tutorial&&item&&mode==='story';
   if(lesson!==study||!active)close();
   box.hidden=!active;
   ref.hidden=!active||!ref.childElementCount;
   const same=lesson===study&&step===item;
   lesson=study;step=active?item:null;
   if(!active)return;
   speed.selectedIndex=Array.from(speed.options).findIndex(opt=>Number(opt.value)===rate);
   if(same)return;
   const path=study.flows.find(f=>f.id===step.id);
   if(!path){box.hidden=ref.hidden=true;return;}
   box.dataset.directed=String(!!(path.from.direction||path.to.direction));
   for(const key of ['from','to']){
    const target=q('.charge120-'+key),point=path[key];
    target.dataset.storyPad=String(point.pinId);target.title='Ampliar '+label(point);
    target.replaceChildren(make(document,'b',point.componentName),make(document,'span','Pad '+point.pad));
   }
   q('.charge120-net').textContent=path.netName;
   const certainty=path.probable?'Função provável por comparação com o '+path.evidence.comparison+'.':
    study.fragment?'Trecho da placa '+study.fragment+'.':'Pads do mapa · sequência didática.';
   q('.charge120-basis').textContent=certainty+' O pontilhado indica um trajeto ilustrativo.';
   ref.replaceChildren();
   const standard=path.kind==='bus'?topics.bus:path.code.startsWith('cc')?topics.cc:null;
   if(standard){
    const link=make(document,'a',standard.title);
    link.href=standard.href;link.target='_blank';link.rel='noreferrer noopener';
    ref.append('Referência geral · ',link);
   }
   ref.hidden=!standard;
  }
  function close(){if(dialog){releaseProbe?.();releaseProbe=null;dialog.close();dialog.remove();dialog=null;}}
  function practice(host){
   if(!lesson?.tutorial||!story()?.state().available)return false;
   const collection=cases(lesson);if(!collection.length)return false;
   close();story().pause();
   const context=lesson,doc=(host||box).ownerDocument,d=doc.createElement('dialog');dialog=d;
   d.className='charge120-practice';d.setAttribute('aria-labelledby','charge120-label');
   d.innerHTML='<header><div><span class="charge120-model"></span><h2 id="charge120-label">Treino de falhas</h2></div>'+
    '<button type="button" class="charge120-close" aria-label="Fechar treino"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M6 18 18 6"/></svg></button></header>'+
    '<label class="charge120-case">Cenário<select aria-label="Cenário de falha"></select></label>'+
    '<section><p class="charge120-question"></p><div class="charge120-probe"><div class="charge120-footprint">'+
    '<canvas hidden aria-hidden="true"></canvas><div class="charge120-choices" role="group" aria-label="Contatos do mapa"></div></div>'+
    '<small>Mapa 2D · Toque em um dos pads marcados ou no botão correspondente.</small></div>'+
    '<p class="charge120-result" role="status" aria-live="polite"></p></section>'+
    '<footer><button type="button" data-answer>Mostrar resposta</button><button type="button" data-review disabled>Rever etapa</button></footer>';
   const el=k=>d.querySelector(k),select=el('select'),list=el('.charge120-choices'),note=el('.charge120-result');
   const help=el('[data-answer]'),review=el('[data-review]');
   el('.charge120-model').textContent=lesson.modelLabel+' · Simulação didática';
   for(const item of collection){const opt=make(doc,'option',item.title);opt.value=item.code;select.append(opt);}
   const probe=root.NexoChargeProbe120?.mount(el('.charge120-footprint'),list);
   releaseProbe=probe?.remove;
   let active;
   function answer(correct){
    const {end,path}=active.answer;
    for(const [i,child] of Array.from(list.children).entries()){
     child.dataset.answer=active.choices[i]===active.answer?'right':'other';
     child.disabled=true;
    }
    note.dataset.kind='right';
    note.textContent=(correct?'Acertou. ':'Resposta · ')+label(end)+' pertence a '+path.netName+'. '+
      (path.probable?'O contato está no mapa. A função é provável.':path.lesson.mechanism);
    probe?.paint();help.disabled=true;review.disabled=false;review.focus({preventScroll:true});
   }
   function present(){
    active=collection[select.selectedIndex];help.disabled=false;review.disabled=true;
    el('.charge120-question').textContent=active.question;
    note.dataset.kind='hint';
    note.textContent=active.answer.path.probable?'Função provável. Use a ligação entre os pads para responder.':'Escolha um contato da placa. O caso é fictício.';
    list.replaceChildren();
    for(const option of active.choices){
     const {end,path}=option,b=make(doc,'button','');
     b.type='button';b.dataset.pin=String(end.pinId);
     b.append(make(doc,'span',end.componentName),make(doc,'b','Pad '+end.pad));
     b.onclick=()=>{
      if(option===active.answer){answer(true);return;}
      b.dataset.answer='wrong';b.disabled=true;note.dataset.kind='retry';probe?.paint();
      note.textContent=label(end)+' pertence a '+path.netName+' ('+path.lesson.title+'). Tente outro pad.';
     };
     list.append(b);
    }
    probe?.select(active.choices);
   }
   select.onchange=present;help.onclick=()=>answer(false);
   review.onclick=()=>{
    if(lesson!==context)return close();
    const target=active.step;
    close();
    void story().showStep(target).then(ok=>{if(ok&&lesson===context)story().play();});
   };
   el('.charge120-close').onclick=close;
   d.addEventListener('keydown',event=>event.stopPropagation());
   d.addEventListener('close',()=>{probe?.remove();d.remove();if(dialog===d){dialog=null;releaseProbe=null;}},{once:true});
   doc.body.append(d);present();d.showModal();probe?.paint();select.focus();return true;
  }
  speed.addEventListener('change',()=>story()?.setRate(Number(speed.value)));
  button.addEventListener('click',()=>practice(button));
  root.addEventListener('pagehide',close);
  root.addEventListener('nexo:study-close',close);
  return {update,practice,close};
 }
 root.NexoChargeLab120=Object.freeze({cases,mount});
})(globalThis);
