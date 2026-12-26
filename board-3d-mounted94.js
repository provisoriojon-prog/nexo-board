/* NEXO mounted view: source-scoped evidence, conservative package types and
 * estimated physical dimensions. This module never changes board records.
 * Package references (dimensions are examples of the family, not an Apple BOM):
 * https://corporate.murata.com/en-eu/newsroom/news/notification/notification/2008/0422
 * https://yageogroup.com/content/datasheet/asset/file/PYU-RC_GROUP_51_ROHS_L
 * https://www.coilcraft.com/en-us/products/power/high-voltage-inductors/xfl/xfl2010/
 * https://www.hirose.com/product/series/BM28?lang=en
 */
(function (global) {
  'use strict';
  const finite = Number.isFinite, key = v => String(v ?? ''), clamp = (v,a,b) => Math.min(b,Math.max(a,v));
  const boxValid = b => Array.isArray(b)&&b.length===4&&b.every(finite)&&b[2]>b[0]&&b[3]>b[1];
  const median = values => {const a=values.filter(finite).sort((x,y)=>x-y),n=a.length;return n?(a[(n-1)>>1]+a[n>>1])/2:null;};
  const truth = v => v===true||v===1||v==='true';
  const text = v => String(v ?? '').trim();
  const norm = v => text(v).toUpperCase();
  const validKinds = new Set(['capacitor','resistor','inductor','ic','fpc','sim']);
  // Manual cross-check of the registered package artwork on these two
  // revisions. Never apply this to a different product or an arbitrary footprint.
  function registeredArtwork(boardId,c,name) {
    if(!/^iphone-16-pro(?:-max)?-motherboard$/.test(boardId)||!boxValid(c.bbox))return null;
    const w=c.bbox[2]-c.bbox[0],h=c.bbox[3]-c.bbox[1];
    const same=(x,y)=>Math.abs(w-x)<1&&Math.abs(h-y)<1||Math.abs(h-x)<1&&Math.abs(w-y)<1;
    const source='registered-board-artwork',population='specified';
    if(name==='U_BBPMU_E'&&c.pins?.length===143&&same(9330.64,7415.98))
      return {source,kind:'ic',population,value:'PMX65',confidence:'high'};
    if(name==='J_SIM_E'&&c.pins?.length===38&&same(29152.39,32214.26))
      return {source,kind:'sim',population,confidence:'high'};
    return null;
  }
  const noStuff = /(?:^|[^A-Z])(?:NO[ _-]?STUFF|NOT[ _-]?FITTED|NOT[ _-]?POPULATED|DO[ _-]?NOT[ _-]?POPULATE|DNP|DNI|UNPOPULATED)(?:$|[^A-Z])/i;
  // EIA package codes: length, width, typical MLCC height, typical resistor height (mm).
  const sizes = Object.freeze({
    '008004':[.25,.125,.125,.10], '01005':[.4,.2,.2,.13], '0201':[.6,.3,.3,.23],
    '0402':[1,.5,.5,.35], '0603':[1.6,.8,.8,.45], '0805':[2,1.25,1,.5],
    '1206':[3.2,1.6,1.1,.55], '1210':[3.2,2.5,1.3,.55], '1808':[4.5,2,1.5,.55],
    '1812':[4.5,3.2,1.5,.55], '2010':[5,2.5,1.5,.55], '2512':[6.3,3.1,1.5,.6]
  });
  const indexes = new WeakMap();
  function catalogIndex(catalog) {
    if (!catalog||typeof catalog!=='object') return new Map();
    if(indexes.has(catalog))return indexes.get(catalog);
    const index=new Map(), rows=Array.isArray(catalog)?catalog:(catalog.components||[]);
    for(const row of rows)for(const boardId of row.boardIds||[]) {
      const k=key(boardId)+'\n'+norm(row.component);if(!index.has(k))index.set(k,[]);index.get(k).push(row);
    }
    indexes.set(catalog,index);return index;
  }
  // Keep the transport format compact. A composite board can cite several
  // source models; resolve all of them with the same rules as records().
  const activeCatalogs=new WeakMap();
  function scopedIndex(compact,ctx) {
    const active=new Set();
    for(const c of ctx.data.components||[])active.add(sourceOf(c,ctx));
    const id=JSON.stringify([...active].sort()),cached=activeCatalogs.get(compact);
    if(cached?.id===id)return cached.index;
    const {columns,boardGroups,documents}=compact,groupColumn=columns.indexOf('boardIds');
    const groups=boardGroups.map(group=>group.some(board=>active.has(key(board))));
    const index=new Map();
    for(const row of compact.rows){
      if(!groups[row[groupColumn]])continue;
      const record=Object.fromEntries(columns.map((name,i)=>[name,
        name==='boardIds'?boardGroups[row[i]]:name==='documentId'?documents[row[i]]:row[i]]));
      for(const board of record.boardIds){
        if(!active.has(key(board)))continue;
        const lookup=key(board)+'\n'+norm(record.component);
        if(!index.has(lookup))index.set(lookup,[]);
        index.get(lookup).push(record);
      }
    }
    activeCatalogs.set(compact,{id,index});
    return index;
  }
  function context(data,catalog,options={}) {
    const pins=new Map(),partPins=new Map(),parts=new Map(),componentSources=new Map(),nets=new Map((data.nets||[]).map(n=>[key(n.id),n]));
    for(const p of data.pins||[]) {
      pins.set(key(p.id),p);if(p.via||!finite(p.x)||!finite(p.y))continue;
      const k=key(p.part);if(!partPins.has(k))partPins.set(k,[]);partPins.get(k).push(p);
    }
    for(const p of data.nexusComposition?.parts||[]) {
      parts.set(key(p.id),p);for(const id of p.componentIds||[])componentSources.set(key(id),p.nexusSourceItemId||p.sourceItemId);
    }
    const ctx={data,catalog,options,pins,partPins,parts,componentSources,nets};
    ctx.index=catalog?.compact?scopedIndex(catalog.compact,ctx):catalogIndex(catalog);
    return ctx;
  }
  function sourceOf(c,ctx) {
    const part=ctx.parts.get(key(c.compositionPartId));
    return key(c.nexusSourceItemId||part?.nexusSourceItemId||c.sourceItemId||part?.sourceItemId||ctx.componentSources.get(key(c.id))||ctx.data.sourceItemId||ctx.data.nexusSourceItemId||ctx.options.sourceBoardId||ctx.options.boardId||ctx.data.boardId||ctx.data.id);
  }
  function records(c,ctx) {
    const boardId=sourceOf(c,ctx),name=norm(c.sourceComponentName??c.name),rows=ctx.index.get(boardId+'\n'+name)||[];
    const board=ctx.options.evidence?.boards?.[boardId],evidence=board?.components?.[name]||board?.components?.[c.sourceComponentName??c.name]||null;
    return {boardId,name,rows,evidence:evidence||registeredArtwork(boardId,c,name)};
  }
  function isAbsent(r) {
    if(!r)return false;
    if(r.population==='ambiguous'||r.ambiguous===true)return false;
    return r.populated===false||r.fitted===false||truth(r.dnp)||truth(r.noStuff)||
      noStuff.test([r.population,r.populationNote,r.value,r.partNumber,r.package,r.reason].filter(v=>typeof v==='string').join(' '));
  }
  function omitted(c,code,reason,record) {return {componentId:c.id,name:c.name,sourceBoardId:record?.boardId||null,code,reason};}
  function pinsFor(c,ctx) {
    const pins=(c.pins||[]).map(id=>ctx.pins.get(key(id))).filter(p=>p&&!p.via&&finite(p.x)&&finite(p.y));
    // Older/custom imports can have only the pin.part relationship.
    if(!pins.length)pins.push(...(ctx.partPins.get(key(c.id))||[]));
    return pins;
  }
  function orientedBounds(c,pins) {
    let points=(c.outlines||[]).filter(o=>o.closed&&o.role!=='explicit_orientation_mark').flatMap(o=>o.points||[]).filter(p=>p.length>=2&&finite(p[0])&&finite(p[1]));
    if(!points.length&&boxValid(c.bbox)){const b=c.bbox;points=[[b[0],b[1]],[b[2],b[1]],[b[2],b[3]],[b[0],b[3]]];}
    if(!points.length)return null;
    let angle=finite(c.angle)?c.angle*Math.PI/180:0;
    // A two-terminal package must bridge its own two pads even after mirroring.
    if(pins.length===2&&Math.hypot(pins[1].x-pins[0].x,pins[1].y-pins[0].y)>1e-7)angle=Math.atan2(pins[1].y-pins[0].y,pins[1].x-pins[0].x);
    else if(!finite(c.angle)) {
      let longest=0;for(let i=0;i<points.length;i++){const p=points[i],q=points[(i+1)%points.length],d=Math.hypot(q[0]-p[0],q[1]-p[1]);if(d>longest){longest=d;angle=Math.atan2(q[1]-p[1],q[0]-p[0]);}}
    }
    const co=Math.cos(angle),si=Math.sin(angle),xs=points.map(p=>p[0]*co+p[1]*si),ys=points.map(p=>-p[0]*si+p[1]*co),lo=[Math.min(...xs),Math.min(...ys)],hi=[Math.max(...xs),Math.max(...ys)],x=(lo[0]+hi[0])/2,y=(lo[1]+hi[1])/2;
    const size=[hi[0]-lo[0],hi[1]-lo[1]];if(size.some(v=>!finite(v)||v<=0))return null;
    return {center:[co*x-si*y,si*x+co*y],size,angleRad:angle,bbox:boxValid(c.bbox)?c.bbox.slice():[Math.min(...points.map(p=>p[0])),Math.min(...points.map(p=>p[1])),Math.max(...points.map(p=>p[0])),Math.max(...points.map(p=>p[1]))]};
  }
  function packageDimensions(row) {
    const p=norm(row?.package||row?.packageRaw),kind=row?.type||row?.kind;
    if(sizes[p])return {length:sizes[p][0],width:sizes[p][1],height:kind==='resistor'?sizes[p][3]:sizes[p][2],code:p,source:'EIA-family'};
    if(kind==='inductor') {
      const m=p.match(/^(?:PI[A-Z]{2})?(1608|1614|2012|2016|2117|2520|3225|3020)/);
      if(m)return {length:+m[1].slice(0,2)/10,width:+m[1].slice(2)/10,height:clamp(+m[1].slice(2)/10*.68,.55,1.25),code:p,source:'metric-power-package'};
    }
    return null;
  }
  function bestRow(rows,evidence) {
    const positive=rows.filter(r=>validKinds.has(r.type||r.kind)).sort((a,b)=>Number(Boolean(b.value||b.partNumber))+Number(Boolean(b.package))-Number(Boolean(a.value||a.partNumber))-Number(Boolean(a.package)));
    const row=positive[0]||{};
    // Extracted evidence may add a connector or a missing IC without duplicating the catalog.
    return {...row,...(evidence||{}),type:evidence?.kind||evidence?.type||row.type};
  }
  function scaleFromContext(ctx) {
    const candidates=[],groups=new Map();
    for(const c of ctx.data.components||[]) {
      const rec=records(c,ctx);if(isAbsent(c)||isAbsent(rec.evidence)||rec.rows.some(isAbsent))continue;
      const row=bestRow(rec.rows,rec.evidence),dims=packageDimensions(row);if(!dims||!['capacitor','resistor'].includes(row.type))continue;
      const pins=pinsFor(c,ctx);if(pins.length!==2)continue;
      const geometry=orientedBounds(c,pins);if(!geometry)continue;
      const length=Math.max(...geometry.size),width=Math.min(...geometry.size),ratio=length/dims.length,aspect=length/width,expected=dims.length/dims.width;
      if(!finite(ratio)||ratio<=0||aspect/expected<.6||aspect/expected>1.65)continue;
      // One shape repeated 900 times must not dominate a few other package families.
      const group=String(dims.code)+':'+row.type;
      if(!groups.has(group))groups.set(group,[]);groups.get(group).push(ratio);
      candidates.push({ratio,componentId:c.id,component:c.name,package:dims.code});
    }
    const groupMedians=[...groups.values()].map(median),initial=median(groupMedians);
    if(initial) {
      const retained=candidates.filter(v=>v.ratio/initial>.7&&v.ratio/initial<1.3),balanced=[];
      for(const list of groups.values()){const n=median(list);if(n/initial>.7&&n/initial<1.3)balanced.push(n);}
      const value=median(balanced)||initial,spread=median(balanced.map(v=>Math.abs(v-value)/value))||0;
      return {unitsPerMm:value,source:'package-footprint-median',estimated:true,confidence:retained.length>=8&&balanced.length>=2?'medium':'low',sampleCount:retained.length,families:balanced.length,relativeSpread:spread,reason:'Escala estimada pelos encapsulamentos documentados; o contorno inclui a área de solda.',examples:retained.slice(0,5).map(({component,package:p})=>({component,package:p}))};
    }
    const lengths=[];
    for(const b of ctx.data.boards||[]) {
      const box=boxValid(b.bbox)?b.bbox:(b.points?.length?[Math.min(...b.points.map(p=>p[0])),Math.min(...b.points.map(p=>p[1])),Math.max(...b.points.map(p=>p[0])),Math.max(...b.points.map(p=>p[1]))]:null);
      if(box)lengths.push(Math.max(box[2]-box[0],box[3]-box[1]));
    }
    // Unknown geometry has no trustworthy mm scale. Keep a visible PCB wall,
    // expose the estimate, and do not pretend that this is a measured board.
    return {unitsPerMm:(median(lengths)||100)/50,source:'relative-board-fallback',estimated:true,confidence:'low',sampleCount:0,families:0,relativeSpread:null,reason:'Sem encapsulamento de referência: proporção de 50 mm estimada para a placa.'};
  }
  function classifyInternal(c,ctx,scale) {
    const rec=records(c,ctx),name=rec.name;
    if(isAbsent(c)||isAbsent(rec.evidence)||rec.rows.some(isAbsent))return {omitted:omitted(c,'not-fitted','Posição não montada na documentação.',rec)};
    if(/DEBUG|JTAG|SWD|TEST[ _-]?(?:POINT|CONN)|^J_INT(?:_|$)|^RINGSLOT|^(?:TP|PP|FD|FID)\d/i.test(name))return {omitted:omitted(c,'bare-footprint','Ponto de teste, debug ou interconexão sem corpo de componente.',rec)};
    if(rec.evidence?.population==='ambiguous'||rec.evidence?.ambiguous)return {omitted:omitted(c,'ambiguous-population','Documentação ambígua; posição mantida sem componente.',rec)};
    const row=bestRow(rec.rows,rec.evidence),kind=row.type;
    if(!validKinds.has(kind))return {omitted:omitted(c,'unknown-package','Tipo de peça sem identificação suficiente.',rec)};
    const hasSpec=(row.value!==null&&row.value!==undefined&&text(row.value)!=='')||Boolean(row.partNumber)||rec.evidence?.population==='specified'||rec.evidence?.population==='fitted';
    if(!hasSpec)return {omitted:omitted(c,'unspecified-population','Sem especificação que confirme uma peça nessa posição.',rec)};
    if(kind==='fpc'&&!rec.evidence?.kind&&!/FPC|BTB|BM\d|CONN(?:ECTOR)?/i.test([row.package,row.partNumber,row.value].join(' ')))return {omitted:omitted(c,'connector-unconfirmed','Conector sem confirmação de formato FPC.',rec)};
    const pins=pinsFor(c,ctx);
    if((['capacitor','resistor'].includes(kind)&&pins.length!==2)||(kind==='inductor'&&pins.length<2)||(kind==='ic'&&pins.length<3)||(kind==='fpc'&&(pins.length<4||pins.length>120)))return {omitted:omitted(c,'unsupported-pin-layout','Matriz incompatível com o corpo documentado.',rec)};
    const geometry=orientedBounds(c,pins);if(!geometry)return {omitted:omitted(c,'invalid-geometry','Contorno do componente indisponível.',rec)};
    const dimensions=packageDimensions(row),mm=geometry.size.map(n=>n/scale.unitsPerMm),short=Math.min(...mm),long=Math.max(...mm),packageName=norm(row.package);
    const power=kind==='inductor'&&(/^(?:PI[A-Z]{2}|XFL|XAL|IHLP|DFE|MAMK)/.test(packageName)||pins.some(p=>/BUCK|(?:^|_)LX\d|(?:^|_)SW(?:_|\d)/i.test(ctx.nets.get(key(p.net))?.name||'')));
    let height=dimensions?.height;
    if(kind==='resistor')height=height||clamp(short*.65,.12,.55);
    else if(kind==='capacitor')height=height||clamp(short*.85,.15,1.1);
    else if(kind==='inductor')height=power?clamp(Math.max(height||0,short*.65,.65),.65,1.45):(height||clamp(short*.85,.2,.7));
    else if(kind==='ic')height=long>=8||/NAND|LPDDR|\bMCP\b|CEBU/i.test([row.value,row.partNumber].join(' '))?.9:/WLCSP|CSP/.test(packageName)?.45:/BGA/.test(packageName)?.7:/LGA|QFN|DFN|SON/.test(packageName)?.5:clamp(long*.075,.4,.85);
    else if(kind==='sim')height=1.22;
    else height=.6;
    let size=geometry.size.slice();
    if(dimensions&&['capacitor','resistor'].includes(kind)) {
      const target=[dimensions.length*scale.unitsPerMm,dimensions.width*scale.unitsPerMm];
      // Two-terminal geometry axis is the pad-to-pad direction, not the screen bbox.
      if(size[0]/target[0]<.45||size[0]/target[0]>2.2||size[1]/target[1]<.45||size[1]/target[1]>2.2)return {omitted:omitted(c,'package-geometry-conflict','Encapsulamento incompatível com a geometria; mantido sem corpo.',rec)};
      size=target.map((n,i)=>Math.min(n,size[i]*1.02));
    } else if(!['ic','sim'].includes(kind))size=size.map(v=>v*.94);
    const roundPins=pins.filter(p=>(p.copper||[]).some(s=>s.kind==='circle'||s.kind==='oval')).length;
    const terminalEvidence=kind!=='ic'?null:/LGA|QFN|DFN|SON|BGA|WLCSP|CSP/.test(packageName)?'package':roundPins>=pins.length*.65?'pad-shape':'generic';
    const terminalStyle=kind!=='ic'?null:/LGA|QFN|DFN|SON/.test(packageName)?'lands':/BGA|WLCSP|CSP/.test(packageName)||roundPins>=pins.length*.65?'balls':'lands';
    return {plan:{componentId:c.id,name:c.name,sourceName:c.sourceComponentName??c.name,sourceBoardId:rec.boardId,kind,packageStyle:power?'power-inductor':kind==='inductor'?'chip-inductor':kind,package:row.package||null,partNumber:row.partNumber||null,bbox:geometry.bbox,center:geometry.center,size,angleRad:geometry.angleRad,pins,heightMm:height,terminalStyle,terminalEvidence,estimated:true,evidence:{population:'documented-specification',confidence:rec.evidence?.confidence||'medium',source:rec.evidence?.source||'component-catalog',page:rec.evidence?.page||row.page||null,reason:'Corpo e altura aproximados a partir da especificação; não é uma medição física.'}}};
  }
  function estimateScale(data,catalog,options={}) {return scaleFromContext(context(data,catalog,options));}
  function classify(data,component,catalog,options={}) {const ctx=context(data,catalog,options),scale=options.scale||scaleFromContext(ctx);return classifyInternal(component,ctx,scale);}
  // One transient set of pin and component lookups per build, shared by
  // all faces of a stack. No persistent cache of the source map.
  function planner(data,catalog,options={}) {
    const ctx=context(data,catalog,options);
    const scale=options.scale&&finite(options.scale.unitsPerMm)&&options.scale.unitsPerMm>0?options.scale:scaleFromContext(ctx);
    return {scale,plan:face=>planFace(ctx,face,scale)};
  }
  function plan(data,face,catalog,options={}) {return planner(data,catalog,options).plan(face);}
  function planFace(ctx,face,scale) {
    const {data}=ctx,plans=[],omittedParts=[],counts={};
    for(const c of face?.components||data.components||[]) {const result=classifyInternal(c,ctx,scale);if(result.plan){plans.push(result.plan);counts[result.plan.kind]=(counts[result.plan.kind]||0)+1;}else omittedParts.push(result.omitted);}
    return {version:1,plans,omitted:omittedParts,scale,pcbThicknessMm:.65,pcbThicknessEstimated:true,stats:{mounted:plans.length,omitted:omittedParts.length,types:counts,notFitted:omittedParts.filter(r=>r.code==='not-fitted').length,uncertain:omittedParts.filter(r=>!['not-fitted','bare-footprint'].includes(r.code)).length}};
  }
  const api=Object.freeze({plan,planner,classify,estimateScale,packageDimensions,orientedBounds,version:1});
  global.Nexo3DMounted94=api;if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(typeof globalThis!=='undefined'?globalThis:this);
