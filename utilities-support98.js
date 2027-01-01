(() => {
  'use strict';
  const normalize = value => String(value || '').trim().toUpperCase();
  const states = {supported:{symbol:'✓',label:'Suportado'},unsupported:{symbol:'×',label:'Não suportado'},unknown:{symbol:'—',label:'Sem informação'},conflict:{symbol:'!',label:'Dados divergentes'}};
  function filterRecords(records, query, packageName = '') {
    const term = normalize(query);
    return records.filter(record => !packageName || record.package === packageName).map(record => {
      const names = [record.code,...(record.aliases || [])].map(normalize);
      const rank = !term ? 3 : names.includes(term) ? 0 : names.some(name=>name.startsWith(term)) ? 1 : names.some(name=>name.includes(term)) ? 2 : -1;
      return {record,rank};
    }).filter(hit=>hit.rank>=0).sort((a,b)=>a.rank-b.rank||a.record.code.localeCompare(b.record.code,'en',{numeric:true})||a.record.package.localeCompare(b.record.package)).map(hit=>hit.record);
  }
  function recordsWithTable(records, supportRecords) {
    const keys=new Set(supportRecords.filter(record=>record.tableIds?.length).map(record=>record.package+'|'+record.code));
    return records.filter(record=>keys.has(record.package+'|'+record.code));
  }
  if (typeof module === 'object' && module.exports) {module.exports={filterRecords,recordsWithTable,states};return;}
  if (window.NexoNandSupport98) return;
  const dialog=document.createElement('dialog');
  dialog.id='nandSupport98';dialog.className='nand-support98';dialog.setAttribute('aria-labelledby','nandSupport98Title');
  dialog.innerHTML=`
    <header class="nand98-header"><div><h2 id="nandSupport98Title">NAND · Format / R/W</h2><p>Suporte de operações no JCID Repair</p></div><button id="nand98Close" type="button" class="nand98-close" aria-label="Voltar à consulta NAND" title="Voltar à consulta · Esc"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18"/></svg></button></header>
    <form id="nand98Filters" class="nand98-filters" role="search">
      <input id="nand98Query" type="search" placeholder="Código da NAND" aria-label="Filtrar código da NAND" autocomplete="off" autocapitalize="characters" spellcheck="false" maxlength="100">
      <select id="nand98Package" aria-label="Encapsulamento"><option value="">BGA110 e BGA315</option><option>BGA110</option><option>BGA315</option></select>
      <select id="nand98Model" aria-label="Modelo ou grupo de modelos"><option value="">Todos os modelos</option></select>
      <button id="nand98All" type="button">Tabela completa</button>
    </form>
    <div id="nand98Scroll" class="nand98-scroll" tabindex="0" aria-label="Tabela de suporte Format e R/W, com rolagem" data-allow-selection><table id="nand98Table"><caption class="nand98-sr-only">R/W significa leitura e gravação; Format significa formatação. Valores conforme as tabelas do JCID.</caption><thead id="nand98Head"></thead><tbody id="nand98Body"></tbody></table><div id="nand98Empty" class="nand98-empty" hidden></div></div>
    <footer class="nand98-footer"><div class="nand98-feedback"><span id="nand98Status" role="status" aria-live="polite"></span><button id="nand98Retry" type="button" hidden>Tentar novamente</button></div><div id="nand98Legend" class="nand98-legend" aria-label="Legenda"></div><p id="nand98Source" data-allow-selection></p></footer>`;
  document.body.append(dialog);
  const $=window.NexoToolWindows.byId,query=$('nand98Query'),packageFilter=$('nand98Package'),modelFilter=$('nand98Model'),head=$('nand98Head'),body=$('nand98Body'),status=$('nand98Status'),scroll=$('nand98Scroll'),empty=$('nand98Empty');
  let catalog=null,support=null,pending=null,opener=null,renderTimer=0,viewportFrame=0,selectedCode='';
  const text=(tag,className,value)=>{const node=document.createElement(tag);if(className)node.className=className;node.textContent=value;return node;};
  for(const [id,state] of Object.entries(states)){const item=text('span','nand98-legend-item','');item.append(text('span','nand98-mark nand98-'+id,state.symbol),text('span','',state.label));$('nand98Legend').append(item);}
  function cellState(id){const state=states[id]||states.unknown;const element=text('span','nand98-mark nand98-'+(states[id]?id:'unknown'),state.symbol);element.setAttribute('aria-label',state.label);element.title=state.label;return element;}
  function models(){return(support?.tables||[]).filter(table=>!packageFilter.value||table.package===packageFilter.value).flatMap(table=>table.models.map(model=>({...model,table,package:table.package})));}
  function updateModels(){const prior=modelFilter.value;modelFilter.replaceChildren(new Option('Todos os modelos',''));for(const model of models())modelFilter.add(new Option(model.label,model.id));modelFilter.value=[...modelFilter.options].some(option=>option.value===prior)?prior:'';}
  function showMessage(message,error=false){empty.hidden=false;empty.textContent=message;$('nand98Table').hidden=true;status.textContent=error?'Tabela indisponível':message;$('nand98Retry').hidden=!error;}
  function render(){
    clearTimeout(renderTimer);renderTimer=0;if(!catalog||!support)return;
    const groups=models().filter(model=>!modelFilter.value||model.id===modelFilter.value);
    const references=recordsWithTable(catalog.records,support.records);
    const referenceKeys=new Set(references.map(record=>record.package+'|'+record.code));
    const hits=filterRecords(references,query.value,packageFilter.value).filter(record=>!modelFilter.value||groups.some(model=>model.package===record.package));
    const exactCapacityOnly=normalize(query.value)&&catalog.records.some(record=>(!packageFilter.value||record.package===packageFilter.value)&&[record.code,...(record.aliases||[])].some(code=>normalize(code)===normalize(query.value))&&!referenceKeys.has(record.package+'|'+record.code));
    head.replaceChildren();body.replaceChildren();$('nand98Retry').hidden=true;
    const groupRow=document.createElement('tr'),operationRow=document.createElement('tr');
    const codeHead=text('th','nand98-code-col','Memória NAND');codeHead.rowSpan=2;codeHead.scope='col';
    const capacityHead=text('th','nand98-capacity-col','Capacidade');capacityHead.rowSpan=2;capacityHead.scope='col';groupRow.append(codeHead,capacityHead);
    for(const model of groups){const label=text('th','nand98-model-col',model.label);label.colSpan=2;label.scope='colgroup';label.title=model.sourceLabel||model.label;groupRow.append(label);for(const operation of ['R/W','Format']){const th=text('th','nand98-operation',operation);th.scope='col';operationRow.append(th);}}
    head.append(groupRow,operationRow);
    const supportMap=new Map(support.records.map(record=>[record.package+'|'+record.code,record]));
    for(const record of hits){
      const entry=supportMap.get(record.package+'|'+record.code),row=document.createElement('tr');row.dataset.code=record.code;row.dataset.package=record.package;
      row.classList.toggle('nand98-selected',normalize(record.code)===normalize(selectedCode));
      const code=text('th','nand98-code-col','');code.scope='row';code.append(text('strong','',record.code),text('span','nand98-meta',[record.manufacturer,record.package].filter(Boolean).join(' · ')));
      const size=text('td','nand98-capacity-col',record.capacity);if(record.conflict){size.classList.add('nand98-capacity-conflict');size.title='Capacidades divergentes no cadastro JCID';}
      row.append(code,size);
      for(const model of groups){const data=entry?.rows?.find(value=>value.modelId===model.id);for(const operation of ['rw','format']){const cell=document.createElement('td');cell.className='nand98-state';cell.dataset.operation=operation;cell.dataset.model=model.id;cell.dataset.state=data?.[operation]||'unknown';cell.dataset.status=cell.dataset.state;cell.append(cellState(data?.[operation]));row.append(cell);}}
      body.append(row);
    }
    $('nand98Table').hidden=!hits.length;empty.hidden=hits.length>0;
    if(!hits.length)empty.textContent=exactCapacityOnly?'Código presente no catálogo de capacidades; sem tabela de Format/R/W no JCID.':'Nenhum código encontrado com estes filtros.';
    status.textContent=hits.length?`${hits.length} ${hits.length===1?'código':'códigos'} com tabela de suporte`:exactCapacityOnly?'Sem tabela para este código':'Nenhum resultado';
    const tables=(support.tables||[]).filter(table=>!packageFilter.value||table.package===packageFilter.value);
    $('nand98Source').textContent='R/W: leitura e gravação · Format: formatação. '+tables.map(table=>`${table.title}${table.sourceDate?' · '+table.sourceDate:''}`).join(' | ')+'. O traço indica ausência de informação, inclusive para modelos não listados.';
    scroll.scrollTop=0;
  }
  async function load(){
    if(catalog&&support){updateModels();render();return;}
    if(pending)return pending;
    dialog.setAttribute('aria-busy','true');showMessage('Carregando tabela…');
    pending=(async()=>{try{const responses=await Promise.all(['utilities-nand97.json','utilities-nand-support98.json'].map(name=>fetch(new URL(name,document.baseURI))));if(responses.some(response=>!response.ok))throw Error('Unavailable NAND table');const [nextCatalog,nextSupport]=await Promise.all(responses.map(response=>response.json()));if(!Array.isArray(nextCatalog.records)||!Array.isArray(nextSupport.records)||!Array.isArray(nextSupport.tables))throw Error('Invalid NAND table');catalog=nextCatalog;support=nextSupport;updateModels();render();}catch{showMessage('Não foi possível abrir a tabela. Tente novamente ou atualize o aplicativo.',true);}finally{dialog.removeAttribute('aria-busy');pending=null;}})();return pending;
  }
  function viewport(){viewportFrame=0;if(!dialog.open)return;const view=dialog.ownerDocument.defaultView.visualViewport;dialog.style.setProperty('--nand98-width',(view?.width||innerWidth)+'px');dialog.style.setProperty('--nand98-height',(view?.height||innerHeight)+'px');dialog.style.setProperty('--nand98-left',(view?.offsetLeft||0)+'px');dialog.style.setProperty('--nand98-top',(view?.offsetTop||0)+'px');}
  function scheduleViewport(){if(dialog.open&&!viewportFrame)viewportFrame=requestAnimationFrame(viewport);}
  function open(options={}){opener=options.opener||dialog.ownerDocument.activeElement;query.value=String(options.code||'').slice(0,100);selectedCode=query.value;packageFilter.value=['BGA110','BGA315'].includes(options.package)?options.package:'';modelFilter.value='';if(!dialog.open)dialog.showModal();viewport();$('nand98Close').focus({preventScroll:true});scroll.scrollLeft=0;void load();return true;}
  function close(){if(dialog.open)dialog.close();}
  $('nand98Close').addEventListener('click',close);
  dialog.addEventListener('close',()=>{clearTimeout(renderTimer);if(opener?.isConnected)opener.focus({preventScroll:true});});
  dialog.addEventListener('keydown',event=>{if(event.key==='Escape'){event.preventDefault();close();}event.stopPropagation();});
  $('nand98Filters').addEventListener('submit',event=>{event.preventDefault();render();query.blur();});
  query.addEventListener('input',()=>{clearTimeout(renderTimer);renderTimer=setTimeout(render,80);});
  packageFilter.addEventListener('change',()=>{updateModels();render();});modelFilter.addEventListener('change',render);
  $('nand98All').addEventListener('click',()=>{query.value='';packageFilter.value='';modelFilter.value='';updateModels();render();});$('nand98Retry').addEventListener('click',()=>void load());
  new ResizeObserver(scheduleViewport).observe(dialog);
  window.addEventListener('resize',scheduleViewport);window.visualViewport?.addEventListener('resize',scheduleViewport);window.visualViewport?.addEventListener('scroll',scheduleViewport);window.addEventListener('nexus:mobile-scale',scheduleViewport);
  window.NexoNandSupport98=Object.freeze({open,close,isOpen:()=>dialog.open});
})();
