/* Carga com cabo. Os registros de terminais são gerados da biblioteca local.
   A placa em uso continua sendo a única autoridade para nomes, pads e redes.
   As etapas são didáticas. Nenhuma delas escreve trilhas, medições ou leituras. */
(function(root){
 'use strict';
 const unique=list=>[...new Set(list)];
 const state=new WeakMap(),lookup=new WeakMap();
 const profile=data=>root.NexoTwelve114?.profile(data)||root.NexoSeries115?.profile(data);
 const address=end=>end.componentName+'.'+end.pad;
 const compareModel={'13':'iPhone 13','16-pro':'iPhone 16 Pro completo','16e':'iPhone 16e','17-pro':'iPhone 17 Pro'};
 const lab='Animação didática de carga por cabo. A ordem facilita a leitura. Não há medições, negociação USB ou tempos elétricos simulados.';
 const hasPart=(data,part,id)=>data.components[id]===part||data.components.some(c=>c===part&&c.id===id);
 const names=p=>[p?.name,p?.sourceComponentName,p?.sourceName,...(p?.sourceNames||[])].filter(Boolean);
 const numbered=name=>/^(?:New)?Net[\w-]+$/.test(name);
 const alias=(item,text)=>names(item).includes(text)||item?.aliases?.includes(text);
 function match(data,doc){
  if(!data||data.nexusComposition||data.source?.kind==='nexus-composition')return null;
  const rev=profile(data),entry=rev&&root.NexoChargeMaps120?.get(rev.key);
  const id=doc?.modelId||doc?.model_id;
  if(!entry||id&&id!==entry.modelId)return null;
  return {rev,entry};
 }
 // The board may have been edited or reindexed. Check its new pin objects,
 // not their IDs in a previous tab. An ambiguous pin or alias is never used.
 function index(data,rows){
  const needed=new Set(rows.flatMap(r=>[r[2],r[4]])),parts=new Map(),nets=new Map();
  for(const c of data.components)for(const key of unique(names(c))){
   if(!needed.has(key))continue;
   parts.set(key,parts.has(key)?null:c);
  }
  for(const n of data.nets)nets.set(n.id,nets.has(n.id)?null:n);
  let pins=null;
  const pin=id=>{
   if(data.pins[id]?.id===id)return data.pins[id];
   if(!pins)pins=new Map(data.pins.map(p=>[p.id,p]));
   return pins.get(id);
  };
  return function resolve(component,pad,label){
   const part=parts.get(component);
   if(!part||!Array.isArray(part.pins)||!hasPart(data,part,part.id))return null;
   const hits=part.pins.map(pin).filter(p=>p&&!p.via&&p.part===part.id&&
    (String(p.name)===pad||alias(p,pad))&&p.net!=null&&Number.isFinite(p.x)&&Number.isFinite(p.y));
   if(hits.length!==1)return null;
   const p=hits[0],net=nets.get(p.net);
   if(!net||!alias(net,label)||!net.pins?.includes(p.id))return null;
   return {component,componentId:part.id,componentName:part.name,pinId:p.id,pinIds:[p.id],pad:String(p.name),
    pads:[p.name],x:p.x,y:p.y,netId:p.net,direction:null,pinLabel:''};
  };
 }
 function study(data,doc){
  const matched=match(data,doc);if(!matched)return null;
  const {rev,entry}=matched,resolve=index(data,entry.rows),flows=[],missingFlowIds=[];
  const fragment=rev.key==='z16'?'RF':rev.key==='k16'?'lógica':'';
  const comparison=compareModel[entry.basis]||'';
  for(const [id,netName,a,ap,b,bp,pages,anchor] of entry.rows){
   const from=resolve(a,ap,netName),to=resolve(b,bp,netName);
   if(!from||!to||from.netId!==to.netId||from.componentId===to.componentId){
    missingFlowIds.push(id);continue;
   }
   const probable=numbered(netName);
   if(probable&&(!comparison||!anchor||!['from','to'].includes(anchor[3]))){missingFlowIds.push(id);continue;}
   const peer=probable?(anchor[3]==='from'?from:to):null;
   const example=peer?{model:anchor[0],net:anchor[1],pad:anchor[2]+'.'+peer.pad,local:address(peer)}:null;
   const code=id.replace(/-[ab]$/,''),part=id===code?'':id.slice(-1);
   const kind=classOf(code),input=code==='vbus'&&to.component==='U4000';
   // Only VBUS in the stated wired-input mode or explicit FROM / TO names
   // define an arrow. A passive terminal, SCL/SDA, CC and battery rails have
   // no unilateral pin function declared here. Comparisons have no arrows.
   const logic=['valid','limit','detect','alive','feedback-p','feedback-n','choke'].includes(code)
    &&/_(?:FROM|TO)_/.test(netName);
   if(!probable&&logic&&/^U/.test(a))from.direction='out';
   if(!probable&&(input||logic)&&/^U/.test(b))to.direction='in';
   const tie=probable?'No '+example.model+', '+example.pad+' pertence à rede '+example.net+'. Compare com '+example.local+' neste mapa.':
    input?'Sentido de entrada no cenário de carga com cabo.':
    logic?'O nome da rede indica o sentido entre os blocos. Os componentes em série permanecem passivos.':
    'Os pads compartilham a rede. O estudo não atribui um sentido único.';
   const evidence={basis:probable?'pad-comparison':input?'wired-input':logic?'net-label':'same-net',comparison:example?.model||'',example,
    pages:pages.slice(),schematicId:pages.length?entry.document:null,page:pages[0]||null,note:tie};
   const flow={id,netId:from.netId,netName,from,to,kind,code,part,probable,evidence,
    directionScope:input&&!probable?'wired-charging':null,bidirectional:false,signalGroup:part?code:null};
   flow.lesson=explain(flow,fragment);
   flow.description=flow.lesson.summary;
   flows.push(flow);
  }
  // These two independently verified networks identify the study, even
  // on an isolated board export. Never reuse a previous board's program.
  if(!['vbus','battery'].every(id=>flows.some(f=>f.id===id)))return null;
  if(entry.basis&&!fragment&&!['detect','valid','clock'].every(code=>flows.some(f=>f.code===code)))return null;
  const componentProfiles=profiles(flows),ref=componentProfiles.find(c=>c.sourceName===entry.reference);
  if(!ref)return null;
  const modelLabel=entry.label,modelId=entry.modelId,sources=unique(flows.flatMap(f=>f.evidence.pages)).sort((a,b)=>a-b);
  const stages=flows.map(f=>({id:f.id,title:f.lesson.title,componentNames:[f.from.componentName,f.to.componentName],flowIds:[f.id]}));
  const result={id:'charging',dataRevision:120,tutorial:true,profileKey:rev.key,reference:{name:ref.name,componentId:ref.id},
   defaultComponentId:ref.id,componentProfiles,modelId,modelLabel,fragment,comparison,title:'Carga · '+modelLabel,
   summary:fragment?'Trecho da placa '+fragment+' até os contatos do interposer.':'Entrada, identificação, controle e bateria.',
   scope:lab,sourceNotes:[],schematicId:sources.length?entry.document:null,sourcePages:sources,
   flows,missingFlowIds,stages};
  state.set(result,{data,revision:data.nexusRevision});return result;
 }
 function classOf(code){
  if(/^(acc|cc)/.test(code))return 'port';
  if(/^(?:vbus|aux|protect)$/.test(code))return 'power';
  if(/^(?:clock|data|gauge|bridge-)/.test(code))return 'bus';
  if(/^(?:phase|output)/.test(code))return 'conversion';
  if(/^(?:battery|feedback|cell|choke)/.test(code))return 'battery';
  return 'control';
 }
 function componentLabel(id,flows){
  if(/^J_INT_/.test(id))return 'Contato do interposer';
  if(id==='U2470')return 'Interface I²C';
  if(/^L\d/.test(id)||flows.some(f=>f.code.startsWith('phase')&&f.to.component===id))return 'Bobina';
  if(/^(?:R|XR|XW)\d/.test(id)||['X1829','X341','X360'].includes(id))return 'Elemento em série';
  if(/^Q/.test(id)||flows.some(f=>f.code==='protect'&&f.from.component===id))return 'Ramo de proteção';
  if(flows.some(f=>f.code==='vbus'&&f.to.component===id))return 'CI de carga';
  if(flows.some(f=>f.code==='battery'&&f.to.component===id))return 'Conector da bateria';
  if(flows.some(f=>/^(?:cc|acc)/.test(f.code)&&f.to.component===id))return 'Interface do cabo';
  if(flows.some(f=>f.code==='detect'&&f.to.component===id))return 'Gestão de energia';
  if(flows.some(f=>f.code==='clock'&&f.from.component===id))return 'Processador';
  if(flows.some(f=>/^(?:cell|feedback|choke|output)/.test(f.code)))return 'Interface de energia da bateria';
  if(flows.some(f=>f.code==='vbus'))return 'Entrada VBUS no mapa';
  return 'Conector do cabo';
 }
 function profiles(flows){
  const list=new Map();
  for(const f of flows)for(const end of [f.from,f.to]){
   const {componentId:id,componentName:name,component:sourceName}=end;
   if(!list.has(id))list.set(id,{id,name,sourceName,flowIds:[],flowRoles:[],pins:[]});
   const profile=list.get(id);
   profile.flowIds.push(f.id);
   profile.flowRoles.push({flowId:f.id,direction:end.direction,bidirectional:false,evidence:f.evidence});
   const found=profile.pins.find(v=>v.pinId===end.pinId);
   if(found)found.flowIds.push(f.id);
   else profile.pins.push({pinId:end.pinId,netId:end.netId,netName:f.netName,pad:end.pad,pinLabel:'',direction:end.direction,
    flowIds:[f.id],bidirectional:false,evidence:f.evidence});
  }
  for(const p of list.values()){
   const local=flows.filter(f=>p.flowIds.includes(f.id)),uncertain=local.every(f=>f.probable);
   p.label=componentLabel(p.sourceName,local)+(uncertain?' · provável':'');
   p.description=local.length===1?local[0].description:local.length+' trechos do estudo. '+(uncertain?'Função por comparação de pads.':'Selecione uma linha para ver os contatos.');
  }
  return [...list.values()];
 }

 function explain(f,fragment){
  const {from,to,netName:net,code,part,probable}=f;
  const a=from.componentName,b=to.componentName,p=address(from),q=address(to);
  let title='',intro='',why='',watch='';
  const split=part==='a'?' · 1/2':part==='b'?' · 2/2':'';
  const connection=part==='a'?'Acompanhe até '+b+'. O outro pad pode estar em outra rede.':
   part==='b'?'Repare na troca de nome da rede do outro lado de '+a+'.':'';
  if(code==='vbus'){
   title='Entrada do cabo';
   intro=fragment==='RF'?'Siga VBUS de '+p+' até o interposer em '+q+'.':
    fragment?'O trecho disponível começa no interposer em '+p+' e chega a '+q+'.':
    'Acompanhe a entrada de energia entre '+p+' e o CI de carga em '+q+'.';
   why='VBUS identifica a alimentação do cabo. Aqui o tutorial considera o aparelho recebendo energia.';
   watch=from.component==='J_LAT'?'O mapa coloca VBUS em J_LAT. Os sinais CC aparecem em J_DOCK. Confira cada conector pelo nome da rede.':
    'Compare o pad escolhido com os outros contatos da mesma rede. A animação destaca um par por vez.';
  }else if(/^acc/.test(code)){
   const line=code.toUpperCase();title='Identificação · '+line;
   intro='Localize '+line+' entre '+p+' e '+q+'. '+connection;
   why='As linhas ACC chegam à interface do acessório. Cada uma tem seus próprios pads. A animação separa as duas para facilitar a comparação.';
   watch='O desenho mostra a conectividade disponível. Ele não decodifica o acessório nem reproduz mensagens do cabo.';
  }else if(/^cc/.test(code)){
   const line=code.toUpperCase();title='Orientação USB-C · '+line;
   intro='Siga o contato '+line+' entre '+p+' e '+q+'.';
   why=code==='cc1'?'No USB-C, os contatos de configuração ajudam a reconhecer a conexão e a orientação do cabo. Compare a posição de CC1 com a de CC2.':
    'CC2 é o outro contato de configuração. Ao inverter o plugue, muda o contato que participa da detecção.';
   watch='A sequência apresenta as duas alternativas de orientação. Ela não representa duas negociações simultâneas.';
  }else if(code==='aux'||code==='protect'){
   title=code==='aux'?'Alimentação da interface':'Ramo RVP';
   intro='Encontre o ramo '+net+' entre '+p+' e '+q+'. '+connection;
   why=code==='aux'?'Esta é a linha de alimentação associada à interface do cabo. Ela tem identidade própria no mapa.':
    'O ramo RVP tem um nome diferente da entrada VBUS. Compare o lado do transistor que compartilha a rede com a interface USB.';
   watch='O mapa identifica conexões. Ele não informa se o transistor conduz nem qual é a tensão em funcionamento.';
  }else if(code==='valid'){
   title='Validação de VBUS';
   intro=part==='a'?a+' indica a validação do cabo. Siga o sinal de '+p+' até '+q+'.':
    'Observe onde o sinal de validação chega ao CI de carga em '+q+', vindo de '+p+'.';
   why='A alimentação e o sinal que informa sua validação são redes diferentes. Observe a distância entre os respectivos pads.';
   watch=connection||'Localize o pad de validação e compare com os contatos de potência da entrada.';
  }else if(code==='limit'){
   title='Seleção do limite';
   intro='Observe o controle ILIM_HIGH no trecho de '+p+' a '+q+'.';
   why='A interface e o carregador têm uma linha de seleção de limite de corrente. É um comando separado da energia que entra por VBUS.';
   watch=connection||'O nome identifica a função de controle. Para saber o limite efetivo seriam necessários dados de operação.';
  }else if(code==='detect'){
   title='Aviso à gestão de energia';
   intro=a+' sinaliza a detecção de VBUS. Acompanhe o trecho entre '+p+' e '+q+'.';
   why='O nome da rede identifica a detecção da entrada e a interrupção para a gestão de energia. Acompanhe como o foco passa do carregador ao circuito que recebe o aviso.';
   watch='Compare este aviso com a validação. Observe de qual CI parte cada um.';
  }else if(code==='alive'){
   title='Estado do sistema';
   intro='Acompanhe SYSTEM_ALIVE entre '+p+' e '+q+'.';
   why='A gestão de energia sinaliza o estado do sistema numa linha compartilhada. O estudo isola a ramificação ligada ao carregador.';
   watch='Outros componentes podem compartilhar a linha. A ordem de apresentação não estabelece uma condição de partida.';
  }else if(code.startsWith('bridge-')){
   const scl=code==='bridge-clock';
   title='Interface U2470 · '+(scl?'SCL':'SDA');
   intro='Localize '+(scl?'o relógio':'os dados')+' no lado 1V8, entre '+p+' e '+q+'. '+connection;
   why='O mapa identifica redes distintas nos dois lados de U2470. Compare os pads '+(scl?'3 e 4':'2 e 5')+' do CI. O sufixo 1V8 faz parte do nome da rede.';
   watch=part==='a'?'Observe a mudança de rede ao passar pelo componente em série.':'A mesma rede também chega ao conector da bateria. O tutorial vai mostrar esse ramo mais à frente.';
  }else if(['clock','data','gauge-clock','gauge-bus','gauge-data'].includes(code)){
   const scl=code.includes('clock')||code==='gauge-bus',gauge=code.startsWith('gauge');
   const label=scl?'SCL':'SDA';
   title=(gauge?(code==='gauge-bus'?'Controle da bateria':'Bateria'):'Comunicação')+' · '+label;
   intro=(scl?'Localize a linha de relógio':'Acompanhe a linha de dados')+' entre '+p+' e '+q+'.';
   why=scl?'No barramento I²C, SCL marca quando cada bit pode ser lido. Compare seus contatos com os da linha de dados.':
    'No barramento I²C, SDA transporta dados e confirmações. Conforme a etapa da conversa, circuitos diferentes podem atuar sobre a linha.';
   watch=connection||(gauge?'Siga o nome da rede até o terminal indicado. Os dados da bateria não estão sendo lidos durante o exercício.':'A animação localiza as conexões do barramento. Endereços e pacotes reais exigiriam uma captura.');
  }else if(code.startsWith('phase')){
   const i=code.slice(-1);title='Conversão · fase '+i;
   intro='Compare os pads de comutação de '+a+' com o pad '+to.pad+' da bobina '+b+'.';
   why='A linha LX liga o estágio de comutação à bobina. Cada fase tem sua própria rede e um conjunto de pads na placa.';
   watch='O movimento serve para localizar a fase '+i+'. Não representa a frequência nem a forma de onda de comutação.';
  }else if(code==='output'){
   title='Saída do conversor';
   intro='Encontre a saída do carregador entre '+p+' e '+q+'.';
   why='A rede de saída também reúne os terminais de saída das bobinas nesta revisão. Compare com os nós LX vistos nas fases anteriores.';
   watch='Compare os dois lados de cada bobina. Eles pertencem a redes com nomes diferentes.';
  }else if(code==='choke'){
   title='Controle entre os CIs';
   intro='Siga o aviso CHOKE_L do circuito de bateria em '+p+' ao carregador em '+q+'.';
   why='A linha de controle é uma ligação independente. A bateria também tem conexões de potência e de leitura.';
   watch='O nome registra o sentido entre os circuitos. O estudo não presume que o aviso esteja ativo.';
  }else if(code.startsWith('feedback')){
   const sign=code.endsWith('p')?'+':'−';title='Leitura de corrente · '+sign;
   intro='Acompanhe o ramo ISNS '+sign+' entre '+p+' e '+q+'.';
   why='Este ramo leva uma referência de medição ao carregador. O sinal positivo ou negativo identifica o lado da medição.';
   watch='A animação mostra a ligação de leitura sem atribuir valor ou polaridade à corrente da bateria.';
  }else if(code.startsWith('cell')){
   const sign=code.endsWith('p')?'+':'−';title='Leitura da célula · '+sign;
   intro='Veja como o contato '+p+' compartilha o ramo de leitura com '+q+'.';
   why='Esta conexão permite localizar um dos lados da leitura da célula. Compare seu pad com o contato de alimentação da bateria.';
   watch='Os sinais + e − diferenciam referências de leitura. Nenhuma tensão é calculada pelo mapa.';
  }else if(code==='battery'){
   const sense=net.includes('_SENSE');
   title=fragment==='lógica'?'Bateria no interposer':sense?'Referência da bateria':'Conector da bateria';
   intro=sense?'Localize a referência da bateria entre '+p+' e '+q+'.':
    fragment==='lógica'?'O trecho da placa lógica termina em '+q+', no interposer.':'Finalize no contato da bateria em '+q+', ligado à mesma rede que '+p+'.';
   why=sense?'Esta revisão chama a linha de SENSE. O estudo mantém esse nome e mostra a conexão com a bateria sem convertê-la numa saída de potência.':
    'A rede da bateria é independente das linhas de comunicação. Seus contatos indicam onde o caminho chega nesta placa.';
   watch=fragment?'Abra a placa principal completa para acompanhar os dois lados do interposer.':'A continuidade no arquivo não confirma corrente de carga, saúde da célula ou estado de um aparelho real.';
  }else throw Error('Etapa de carga não reconhecida');
  if(probable){
   intro='Função provável por comparação. Confira a ligação '+p+' — '+q+' em '+net+'.';
   why=f.evidence.note;
   watch='A numeração de um pad pode se repetir em circuitos diferentes. O mapa confirma a ligação entre os contatos, mas a função da rede continua em estudo.';
  }
  const pages=f.evidence.pages;
  return {title:(probable?'Hipótese · ':'')+title+split,summary:intro.trim(),explanation:why,mechanism:watch,
   observation:probable?'A animação preserva o nome da rede e deixa os dois pontos sem seta.':pages.length?'Nome da rede no esquema local, p. '+pages.join(', ')+'. Os pads vêm do mapa.':f.evidence.note};
 }
 function story(data,doc,provided){
  const lesson=provided||study(data,doc),meta=state.get(lesson);
  if(!meta||meta.data!==data||meta.revision!==data.nexusRevision||!match(data,doc))return null;
  if(lookup.has(lesson))return lookup.get(lesson);
  const steps=lesson.flows.map((f,i)=>{
   const {id,from,to,kind,netName,netId,evidence}=f,ends=[from,to];
   const ref=to.direction?to:from.direction?from:ends.find(e=>e.componentId===lesson.defaultComponentId)||to;
   const terminals=ends.map(e=>({pinId:e.pinId,componentId:e.componentId,component:e.componentName,sourceComponent:e.component,
    pad:e.pad,pinLabel:e.pinLabel,direction:e.direction,netId,netName,flowIds:[id],evidence}));
   const ids=ends.map(e=>e.pinId);
   return {id,kind,code:f.code,order:i+1,available:true,probable:f.probable,...f.lesson,missingFlowIds:[],pages:evidence.pages,
    focusComponents:ends.map(e=>({id:e.componentId,name:e.componentName,sourceName:e.component})),focusComponentNames:ends.map(e=>e.componentName),
    focusComponentIds:ends.map(e=>e.componentId),referenceComponentId:ref.componentId,referenceComponentName:ref.componentName,
    directionReferenceComponentName:ref.componentName,directionReferenceComponentId:ref.componentId,flowIds:[id],
    flowRoles:[{flowId:id,direction:ref.direction,evidence}],focusPinIds:ids,endpointPinIds:ids,terminals,
    signals:[{flowId:id,netId,netName,from:address(from),to:address(to),fromPinId:from.pinId,toPinId:to.pinId,direction:ref.direction}],
    connections:[{flowId:id,netId,netName,from,to,directionScope:f.directionScope,evidence}],evidence,
    dependencies:[lesson.modelLabel+' · '+netName,'As pausas e a ordem são didáticas. O pontilhado indica um trajeto ilustrativo.']};
  });
  const result={id:lesson.modelId+'-wired-charge',version:1,dataRevision:120,modelId:lesson.modelId,tutorial:true,
   title:'Carga por cabo · '+lesson.modelLabel,summary:lesson.summary,caveat:lab,sourcePages:lesson.sourcePages,steps,
   available:steps.length>0,missingStepIds:lesson.missingFlowIds.slice()};
  lookup.set(lesson,result);return result;
 }
 function topics(lesson){
  const meta=state.get(lesson);if(!meta)return {sources:[],topics:[]};
  const entries=[['port','Identificação do cabo'],['power','Entrada e alimentação'],['control','Controle e validação'],
   ['bus','Comunicação I²C'],['conversion','Fases do conversor'],['battery','Bateria e leitura']];
  const topics=[];
  for(const [kind,title] of entries){
   const flows=lesson.flows.filter(f=>f.kind===kind);if(!flows.length)continue;
   const first=flows[0],reference=[first.from,first.to].find(e=>e.component===lesson.reference.name)||first.to;
   const summary=flows.every(f=>f.probable)?'Hipótese por comparação com '+unique(flows.map(f=>f.evidence.comparison)).join(' e ')+'. Os contatos pertencem ao mapa aberto.':first.lesson.explanation;
   topics.push({id:kind,title,available:true,referenceComponentName:reference.componentName,
    summary,mechanism:unique(flows.map(f=>f.lesson.mechanism)).slice(0,2),flowIds:flows.map(f=>f.id),
    pages:unique(flows.flatMap(f=>f.evidence.pages)),componentNames:unique(flows.flatMap(f=>[f.from.componentName,f.to.componentName]))});
  }
  return {sources:[],topics};
 }
 root.NexoCharge120=Object.freeze({study,story,topics});
})(globalThis);
