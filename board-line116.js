/* Physical line inspection for the original iPhone 11 only. Draw only source
   paths and pads. Neither proximity nor a common net name creates copper. */
((root,factory)=>{
 const api=factory();
 if(typeof module==='object'&&module.exports)module.exports=api;
 if(root)root.NexoLine11=api;
})(typeof window==='undefined'?null:window,()=>{
 'use strict';
 const eligible=(d,id)=>id==='iphone-11-motherboard'&&d.model==='iPhone 11'&&!d.nexusComposition&&
  d.boards.length===4&&d.layers.map(l=>l.id).join(',')==='12,40,41,42,43,44,45,46,47';
 const micros=v=>Math.round(v*1000);
 const mirror=x=>x<0?-96494102:77300328;
 // Require an exact record match on the other face. Arcs in the mirrored
 // block reverse endpoints. Keep both render paths, count the pair once.
 function newTrackFilter(){
  const seen=new Set();
  return ({raw,layer,arc})=>{
   const scaled=raw.slice(0,-1).map(micros),axis=mirror(scaled[0]);
   const key=layer+'|'+scaled;
   for(let i=0;i<(arc?6:4);i+=2)scaled[i]=axis-scaled[i];
   if(arc)[scaled[2],scaled[3],scaled[4],scaled[5]]=[scaled[4],scaled[5],scaled[2],scaled[3]];
   const other=layer+'|'+scaled;
   if(seen.delete(other))return false;
   seen.add(key);return true;
  };
 }
 function uniqueTracks(items){
  if(items.length<2)return items.length;
  return items.filter(newTrackFilter()).length;
 }
 function counterpart(d,p){
  if(!p?.via||p.net==null||p.id<10108||p.id>=23386)return null;
  const step=p.id<16747?6639:-6639,q=d.pins[p.id+step];
  if(!q?.via||p.id+step!==q.id||p.part+step!==q.part||p.net!==q.net||
     p.startLayer!==q.startLayer||p.endLayer!==q.endLayer||p.hole!==q.hole)return null;
  const [x,y,u,v]=d.nexusGeometry?[p.sourceX,p.sourceY,q.sourceX,q.sourceY]:[p.x,p.y,q.x,q.y];
  if(![x,y,u,v].every(Number.isFinite)||micros(x)+micros(u)!==mirror(x)||y!==v)return null;
  return q;
 }
 // Each physical PCB has two mirrored drawings. U1000 is on 0,
 // J_INT_BOT and J_INT_TOP are on 0 and 1 respectively.
 const deck=id=>id==='0'||id==='2'?'logic':id==='1'||id==='3'?'rf':null;
 function byBoard(items,owner){
  const parts={logic:[],rf:[]};
  for(const t of items)parts[deck(owner(t))]?.push(t);
  return {logic:uniqueTracks(parts.logic),rf:uniqueTracks(parts.rf)};
 }
 function distinctVias(d,vias){
  const visible=new Set(vias.map(p=>p.id));
  return vias.filter(p=>{
   const q=counterpart(d,p);
   return !q||q.id>p.id||!visible.has(q.id);
  });
 }
 function describe(d,tracks,pins,distinct){
  const vias=pins.filter(p=>p.via);
  distinct??=distinctVias(d,vias);
  const layers=d.layers.map(l=>{
   const items=tracks.filter(t=>t.layer===l.id);
   return {id:l.id,label:l.label,records:items.length,count:uniqueTracks(items)};
  }).filter(l=>l.records);
  return {layers,pads:pins.length-vias.length,vias:distinct.length,viaRecords:vias.length,
   bottom:distinct.filter(p=>p.startLayer===13||p.endLayer===13).length,records:tracks.length,
   count:layers.reduce((n,l)=>n+l.count,0)};
 }
 const count=(n,word,plural=word+'s')=>n.toLocaleString('pt-BR')+' '+(n===1?word:plural);
 function create({data,id,nets,tracks,scope,state,pinAllowed,trackAllowed,layerColor,locate,locateVia,locateNet,blocked,requestDraw,on}){
  if(!eligible(data,id))return null;
  const shelf=document.getElementById('layersPanel');
  const trigger=document.createElement('button');
  trigger.id='line11Button';trigger.type='button';trigger.className='line11-button board-controls';
  trigger.setAttribute('aria-expanded','false');trigger.setAttribute('aria-controls','line11Panel');
  trigger.title='Ver camadas, vias e trechos da linha selecionada';
  shelf.append(trigger);
  const panel=document.createElement('section');
  panel.className='line11-panel';panel.id='line11Panel';panel.hidden=true;
  panel.setAttribute('aria-label','Traçado da linha do iPhone 11');
  panel.innerHTML=`
   <header><strong>Camadas da linha</strong>
    <button type="button" data-route="window">Nova janela</button>
    <button type="button" data-route="close" title="Fechar" aria-label="Fechar camadas da linha">×</button>
   </header>
   <div class="line11-content">
    <strong class="line11-name"></strong><div class="line11-summary"></div>
    <div class="line11-layers"></div><p class="line11-info"></p>
    <div class="line11-faces"></div>
    <div class="line11-vias">
     <button type="button" data-route="previous" aria-label="Via anterior">‹</button>
     <span></span>
     <button type="button" data-route="next" aria-label="Próxima via">›</button>
     <button type="button" data-route="mirror">Outra face</button>
    </div>
    <label><input type="checkbox" data-option="selection"> Trilhas da seleção</label>
    <label><input type="checkbox" data-option="vias"> Vias</label>
    <label><input type="checkbox" data-option="overlay"> Realçar sobre a imagem</label>
    <p class="line11-source"></p>
    <details class="line11-find">
     <summary>Consultar linhas do arquivo</summary>
     <select aria-label="Tipo de traçado" class="line11-type"></select>
     <select aria-label="Localizar linha no mapa" class="line11-jump"></select>
     <span class="line11-filter" role="status" hidden>Esta linha está fora da seleção de faces ou do filtro do Netcolor.</span>
    </details>
    <span role="status" class="line11-warning" hidden></span>
   </div>`;
  document.body.append(panel);
  const $=s=>panel.querySelector(s),op=s=>$('[data-route="'+s+'"]');
  let popup=null,overlay=false,shown=[],vias=[],steps=[],paired=null,cursor=-1,details=null;
  const layerName=n=>n===13?'Bottom':data.layers.find(l=>l.id===n)?.label||'Camada '+n;
  const viaName=p=>layerName(p.startLayer)+' ↔ '+layerName(p.endLayer);
  const label=(n,p)=>n+' · '+viaName(p);
  const faces=()=>scope.list().filter(f=>f.selected);
  function position(){
   if(panel.hidden||popup)return;
   const b=trigger.getBoundingClientRect();
   const room=innerWidth-panel.offsetWidth-6;
   const target=innerWidth>panel.offsetWidth*2+40?Math.max(b.left,innerWidth*.56):b.left;
   panel.style.left=Math.max(5,Math.min(target,room))+'px';
   panel.style.top=Math.max(5,Math.min(b.bottom+5,innerHeight-panel.offsetHeight-6))+'px';
  }
  function hide(){
   panel.hidden=true;trigger.setAttribute('aria-expanded','false');
  }
  function dock(closePanel=false){
   const old=popup;
   if(old){popup=null;document.body.append(panel);panel.classList.remove('line11-out');
    op('window').textContent='Nova janela';if(!old.closed)old.close();}
   if(closePanel||shelf.hidden)hide();else position();
  }
  function toggleWindow(){
   if(popup){dock();return;}
   const win=window.NexoToolWindows.openInspector('Camadas · iPhone 11',420,480);
   $('.line11-warning').hidden=!!win;
   if(!win){$('.line11-warning').textContent='Permita pop-ups para abrir em nova janela.';position();return;}
   popup=win;op('window').textContent='Encaixar';panel.classList.add('line11-out');
   win.document.body.append(panel);win.addEventListener('pagehide',()=>{if(popup===win)dock(true);},{once:true});
   win.focus();
  }
  // Consult the whole file even when a face is hidden. Build this index
  // only if requested. A list entry must never override the user's filters.
  const find=$('.line11-find'),choices=$('.line11-type'),jump=$('.line11-jump');
  let catalog;
  function indexLines(){
   const all=[...nets.values()].sort((a,b)=>a.name.localeCompare(b.name,'pt-BR'));
   const empty=[],bottom=[],multi=[],both=[];
   for(const net of all){
    const paths=tracks.get(net.id)||[];
    if(!paths.length)empty.push(net);
    if(paths.some(p=>deck(scope.trackBoard(p))==='logic')&&paths.some(p=>deck(scope.trackBoard(p))==='rf'))both.push(net);
    if(paths.some(p=>p.layer!==paths[0].layer))multi.push(net);
    if(net.pins.some(i=>{const p=data.pins[i];return p.via&&(p.startLayer===13||p.endLayer===13);}))bottom.push(net);
   }
   catalog={empty,bottom,multi,both,all};
   for(const [key,title] of Object.entries({empty:'Sem traçado',bottom:'Com via até Bottom',multi:'Em mais de uma camada',both:'Com trechos nas duas placas',all:'Todas as linhas'}))
    choices.add(new Option(title+' ('+catalog[key].length.toLocaleString('pt-BR')+')',key));
  }
  function options(){
   const fragment=document.createDocumentFragment();
   fragment.append(new Option('Escolha uma linha…',''));
   for(const net of catalog[choices.value]){
    const option=new Option(net.name,String(net.id));
    if(blocked(net.id)){option.disabled=true;option.textContent+=' · fora da seleção';}
    fragment.append(option);
   }
   jump.replaceChildren(fragment);$('.line11-filter').hidden=true;
  }
  find.addEventListener('toggle',()=>{
   if(find.open&&!catalog){indexLines();options();}
   position();
  });
  choices.addEventListener('change',options);
  jump.addEventListener('change',()=>{
   if(jump.value==='')return;
   const id=Number(jump.value),ok=!blocked(id)&&locateNet(id);
   $('.line11-filter').hidden=ok;
   if(ok){
    find.open=false;panel.scrollTop=0;find.querySelector('summary').focus({preventScroll:true});
   }
   jump.value='';position();
  });
  find.addEventListener('keydown',e=>{if(e.key!=='Escape')e.stopPropagation();});
  function reflect(){
   $('[data-option=selection]').checked=state.selectionTracks;
   $('[data-option=vias]').checked=state.objects.vias;
   $('[data-option=overlay]').checked=overlay;
   $('[data-option=overlay]').disabled=!state.selectionTracks;
  }
  function viaControls(){
   const p=vias.find(p=>p.id===state.pin);
   paired=counterpart(data,p);
   cursor=p?steps.findIndex(q=>q===p||q===paired):-1;
   const enabled=state.objects.vias&&state.selectionTracks;
   $('.line11-vias').hidden=!vias.length;
   op('mirror').hidden=!paired;
   op('mirror').disabled=!enabled||!vias.includes(paired);
   op('mirror').title=paired&&!vias.includes(paired)?'A outra face está oculta':'Localizar esta via na vista espelhada';
   op('previous').disabled=op('next').disabled=!enabled;
   const face=p&&faces().find(f=>f.id===scope.pinBoard(p));
   const place=(cursor+1)+'/'+steps.length+(face?' · '+face.label:'');
   $('.line11-vias span').textContent=enabled?p?label(place,p):'Localizar via':'Ative vias e trilhas';
   $('.line11-vias span').title=p?'Via '+(cursor+1)+' de '+steps.length+(face?' · Face '+face.label:''):'';
  }
  function render(){
   if(panel.hidden)return;
   const net=nets.get(state.net),filtered=scope.active();
   $('.line11-name').textContent=net?.name||'Selecione uma linha no mapa';
   const strip=$('.line11-layers'),places=$('.line11-faces');
   strip.replaceChildren();places.replaceChildren();
   if(!net){
    $('.line11-summary').textContent='Pesquise o nome de uma linha ou clique num pino.';
    $('.line11-info').textContent='O mapa tem traçados em Top e em Mid-1 a Mid-8. Há vias até Bottom, mas o arquivo não inclui trilhas em Bottom.';
    $('.line11-source').textContent='Os pontos nas camadas indicam onde há trilhas da seleção.';
   }else{
    const {count:n,records,layers,pads,vias:v,bottom,viaRecords}=details;
    $('.line11-summary').textContent=[count(pads,'pino'),count(v,'via'),count(n,'trecho')].join('  ·  ')+(filtered?' nas faces visíveis':'');
    for(const layer of layers){
     const b=document.createElement('span');
     b.style.setProperty('--line-ink',layerColor(layer.id));
     b.textContent=layer.label+' · '+layer.count;
     b.title=count(layer.records,'registro')+' no mapa';
     strip.append(b);
    }
    const notices=[];
    if(!n){
     const source=(tracks.get(net.id)||[]).length;
     notices.push(source?'Há trechos desta linha fora das faces ou redes visíveis.':'O arquivo contém os pontos da linha, sem desenho de trilha.');
    }
    const parts=details.boards;
    if(parts.logic&&parts.rf)notices.push('Lógica (A e C) · '+count(parts.logic,'trecho')+' RF (B e D) · '+count(parts.rf,'trecho')+'.');
    if(bottom)notices.push(count(bottom,'via')+(bottom===1?' chega':' chegam')+' a Bottom. O arquivo não inclui o traçado nessa camada.');
    if(n&& !bottom)notices.push('Os trechos registrados não garantem um caminho completo entre os pinos.');
    $('.line11-info').textContent=notices.join(' ');
    const add=(id,label)=>{
     const b=document.createElement('button');b.type='button';b.dataset.face=id;
     b.textContent=label;b.title='Enquadrar '+(id==='all'?'toda a linha':label.toLowerCase());places.append(b);
    };
    if(shown.length)add('all','Enquadrar linha');
    for(const face of faces())if(shown.some(g=>g.face===face.id))add(face.id,'Face '+face.label);
    $('.line11-source').textContent=records>n||viaRecords>v?
     'Contagem sem repetir espelhos. Nas vistas, há '+count(records,'registro')+' de trilha e '+viaRecords+' de via.':
     'Contagem dos registros nas vistas exibidas.';
   }
   reflect();viaControls();position();
  }
  let lastDisplay;
  function syncDisplay(){
   const display={layers:[...state.layers],vias:state.objects.vias,selectionTracks:state.selectionTracks};
   const key=JSON.stringify(display),before=lastDisplay;
   lastDisplay=key;
   if(before&&before!==key)window.dispatchEvent(new CustomEvent('nexo:layer-display11',{detail:display}));
  }
  function refresh(){
   syncDisplay();
   const net=nets.get(state.net);
   const route=net&&trackAllowed(net.id)?(tracks.get(net.id)||[]).filter(scope.track):[];
   const pins=net?(net.pins||[]).map(id=>data.pins[id]).filter(p=>pinAllowed(p)&&p.net===net.id):[];
   vias=pins.filter(p=>p.via);
   steps=distinctVias(data,vias);
   shown=panel.hidden?[]:[...route.map(t=>({face:scope.trackBoard(t),box:t.bbox})),...pins.map(p=>({face:scope.pinBoard(p),box:p.bbox}))];
   details=net?{...describe(data,route,pins,steps),name:net.name,hasDrawing:!!tracks.get(net.id)?.length,
    viaLabel:state.pin!=null&&data.pins[state.pin]?.via?viaName(data.pins[state.pin]):'',
    boards:byBoard(route,scope.trackBoard)}:null;
   trigger.textContent=net?'Linha · '+(details.count?count(details.count,'trecho'):tracks.get(net.id)?.length?'fora do filtro':'sem traçado'):'Linha';
   trigger.classList.toggle('line11-empty',!!net&&!details.count);
   render();
  }
  trigger.addEventListener('click',()=>{
   if(popup&&!popup.closed){popup.focus();return;}
   if(!panel.hidden){hide();return;}
   panel.hidden=false;trigger.setAttribute('aria-expanded','true');refresh();
  });
  panel.addEventListener('click',e=>{
   const button=e.target.closest('button');
   if(!button)return;
   const {route,face}=button.dataset;
   if(route==='close'){dock(true);trigger.focus({preventScroll:true});return;}
   if(route==='window'){toggleWindow();return;}
   if(face){
    locate(shown.filter(g=>face==='all'||g.face===face).map(g=>g.box));
    if(!popup)hide();return;
   }
   if(steps.length){
    const direction=route==='previous'?-1:1;
    const i=cursor<0?(direction<0?steps.length-1:0):(cursor+direction+steps.length)%steps.length;
    let next=route==='mirror'?paired:steps[i];
    // Walk physical vias once. After “Outra face”, prefer that same view
    // when the next via also exists in its mirrored drawing.
    if(route!=='mirror'&&cursor>=0){
     const mirror=counterpart(data,next);
     if(mirror&&vias.includes(mirror)&&scope.pinBoard(mirror)===scope.pinBoard(data.pins[state.pin]))next=mirror;
    }
    if(next&&vias.includes(next)){
     locateVia(next);
     if(!popup&&innerWidth<panel.offsetWidth*2+40)hide();
    }
   }
  });
  panel.addEventListener('change',e=>{
   const field=e.target.dataset.option;
   if(field==='selection')document.getElementById('selectionTracks').click();
   if(field==='vias')document.querySelector('[data-object=vias]').click();
   if(field==='overlay'){overlay=e.target.checked;requestDraw();}
   reflect();viaControls();
  });
  const escape=e=>{if(e.key==='Escape'&&!panel.hidden){e.stopPropagation();e.preventDefault();dock(true);trigger.focus({preventScroll:true});}};
  on(document,'keydown',e=>{if(!popup)escape(e);},true);
  panel.addEventListener('keydown',e=>{if(popup)escape(e);});
  on(document,'pointerdown',e=>{if(!popup&&!panel.hidden&&!panel.contains(e.target)&&!trigger.contains(e.target))hide();},true);
  on(window,'resize',position);on(shelf,'scroll',position);
  on(window,'jcid:netcolors',refresh);
  on(window,'pagehide',()=>dock(true));
  const observer=new MutationObserver(()=>{if(!popup&&shelf.hidden)hide();});
  observer.observe(shelf,{attributes:true,attributeFilter:['hidden']});
  return {refresh,viaName,overlay:()=>overlay,details:()=>details,options(){syncDisplay();reflect();viaControls();},
   destroy(){observer.disconnect();dock(true);panel.remove();trigger.remove();}};
 }
 return Object.freeze({create,eligible,uniqueTracks,counterpart,describe,byBoard,deck,newTrackFilter});
});
