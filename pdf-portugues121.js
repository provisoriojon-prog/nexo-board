(() => {
 'use strict';
 const $=id=>document.getElementById(id),svgNS='http://www.w3.org/2000/svg';
 const open=$('pt121Open'),toggle=$('pt121Toggle'),panel=$('pt121Panel'),close=$('pt121Close');
 const body=$('pt121Body'),title=$('pt121Title'),query=$('pt121Query'),count=$('pt121Count');
 const narrow=matchMedia('(max-width:779px)');
 const fold=s=>String(s).normalize('NFKD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
 // BEGIN PT121_SEARCH
 // Busca por grandeza e valor, sem confundir "5,7 V" com "−5,7 V" ou com "15,7 V".
 // A equivalência vale para a pesquisa. A grafia original permanece intacta no resultado.
 const measureUnit={ohm:'ω',ohms:'ω',kohm:'kω',kohms:'kω','\u4f0f':'v','\u4f0f\u7279':'v','\u6beb\u4f0f':'mv','\u6beb\u5b89':'ma','\u5b89\u57f9':'a','\u6b27':'ω','\u6b27\u59c6':'ω','\u5343\u6b27\u59c6':'kω','\u5343\u6b27':'kω','\u5146\u8d6b':'mhz','\u5146\u8d6b\u5179':'mhz','\u5343\u8d6b':'khz','\u5343\u8d6b\u5179':'khz','\u8d6b\u5179':'hz'};
 function valueOfReading(raw,sign,unit){
  const parts=raw.split(/[.,]/);
  const value=parts[0].replace(/^0+(?=\d)/,'')+'.'+(parts[1]||'').replace(/0+$/,'');
  return (sign==='-'||sign==='−'||sign==='\u8d1f'?'-':'')+value+unit;
 }
 function readings(s,query=false){
  if(query&&s.length>512)return [];
  const values=[];
  for(const v of s.matchAll(/([+\-−\u6b63\u8d1f]?)(\s*)(\d+(?:[.,]\d+)?)\s*(khz|mhz|ghz|hz|mv|ma|v|a|k?ω|k?ohms?|\u6beb\u4f0f|\u4f0f\u7279?|\u6beb\u5b89|\u5b89\u57f9|\u5343?\u6b27\u59c6?|[\u5343\u5146]\u8d6b\u5179?|\u8d6b\u5179)(?![a-z0-9_ω])/g)){
   const start=v.index+(v[1]?0:v[2].length),end=v.index+v[0].length;
   const before=s.slice(0,start);
   // Keep measurements separate from identifiers such as PP3V3 and C9310.
   if(/[a-z\d_+\-−.,]$/.test(before)&&!/[,:]\s*$/.test(before))continue;
   if(/(?:\d[.,]|[−\-\u8d1f])\s*$/.test(before))continue;
   if(query&&(start&&!/\s$/.test(before)||end<s.length&&!/^\s/.test(s.slice(end))))continue;
   // In "70 a 80 mA" both limits use mA. In "antenas 1 a 4" neither
   // number is a current. Preserve the entire interval in the highlight.
   if(v[4]==='a'&&!/^\s*(?:$|[.,·;:•()[\]])/.test(s.slice(end)))continue;
   const unit=measureUnit[v[4]]||v[4];
   const keys=[valueOfReading(v[3],v[1],unit)];
   const bound=before.match(/(?:^|[^a-z0-9_+\-−.,])(([+\-−]?)(\d+(?:[.,]\d+)?)\s+(?:a|ate)\s+)$/);
   if(bound)keys.unshift(valueOfReading(bound[3],bound[2],unit));
   values.push({start:bound?start-bound[1].length:start,end,keys});
  }
  return values;
 }
 const searchSigns=text=>text.replace(/[−‐‑]/g,'-');
 const expandedTerm=new Map([['alim.','alimentacao'],['ref.','referencia'],['amplif.','amplificador'],['mic.','microfone']]);
 function searchTerms(s){
  s=searchSigns(s);
  const nums=readings(s,true),res=[];
  let start=0;
  for(const v of nums){res.push(s.slice(start,v.start));start=v.end}
  res.push(s.slice(start));
  return {
   measures:[...new Set(nums.flatMap(v=>v.keys))],
   words:[...new Set(res.join(' ').split(/\s+/).filter(Boolean).map(t=>expandedTerm.get(t)||t))]
  };
 }
 function hitRanges(line,{words,measures},source=false,literal=''){
  const parts=[];
  if(words.length||measures.length){
   // Mark matches after folding accents, preserving all original code points.
   let folded='',from=[],to=[];
   for(let k=0;k<line.length;k++){
    const token=line[k].normalize('NFKD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
    if(source&&/^[\s□]+$/.test(token))continue;
    folded+=searchSigns(token);for(let l=0;l<token.length;l++){from.push(k);to.push(k+1)}
   }
   if(measures.length)for(const v of readings(folded))if(v.keys.some(key=>measures.includes(key)))parts.push([from[v.start],to[v.end-1]]);
   if(source&&literal&&folded.includes(literal)){
    const at=folded.indexOf(literal);parts.push([from[at],to[at+literal.length-1]]);
   }
   const phrase=words.join(' ');
   const tokens=(!source&&words.length>1&&folded.includes(phrase))?[phrase]:words;
   for(const q of tokens){
    if(!source&&tokens.length>1&&/^(?:a|o|as|os|de|do|da|dos|das|na|no|e|em)$/.test(q)&&tokens.some(t=>t.length>3))continue;
    for(let at=folded.indexOf(q);at>=0;at=folded.indexOf(q,at+q.length))parts.push([from[at],to[at+q.length-1]]);
   }
   parts.sort((a,b)=>a[0]-b[0]||b[1]-a[1]);
  }
  const nonoverlapping=[];
  for(const span of parts){
   if(span[0]<(nonoverlapping.at(-1)?.[1]??0))continue;
   nonoverlapping.push(span);
  }
  return nonoverlapping;
 }
 // END PT121_SEARCH
 const node=(tag,cls,text)=>{
  const el=document.createElement(tag);
  if(cls)el.className=cls;if(text!=null)el.textContent=text;return el;
 };
 const svg=(tag,attrs)=>{
  const el=document.createElementNS(svgNS,tag);
  for(const [k,v]of Object.entries(attrs))el.setAttribute(k,String(v));
  return el;
 };
 let active=false,data=null,model=null,hooks=null,page=1,selected=null,results=null,problem=false,prepared=null;
 const isStudy=()=>!!data?.guide;
 async function unpack(buf,doc){
  const stream=new Blob([buf]).stream().pipeThrough(new DecompressionStream('gzip'));
  const obj=await new Response(stream).json();
  if(obj.v!==1||obj.sha!==doc.pdf_sha256||!obj.pages)throw Error();
  return obj;
 }
 const hash=async bytes=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),v=>v.toString(16).padStart(2,'0')).join('');
 let portablePrint=null,portableLesson=null;
 function fromBase64(value){
  if(typeof Uint8Array.fromBase64==='function')return Uint8Array.fromBase64(value);
  const text=atob(value),result=new Uint8Array(text.length);
  for(let i=0;i<text.length;i++)result[i]=text.charCodeAt(i);
  return result;
 }
 async function portable(index){
  const value=index.portuguese121,poster=index.previa121,update=index.copia121,extra=index.detalhe121,worksheet=index.ficha121;
  delete index.portuguese121;delete index.previa121;delete index.copia121;delete index.detalhe121;delete index.ficha121;
  if(prepared||!model.checkedReader121||typeof value!=='string'||!value||value.length>400000||!globalThis.crypto?.subtle||
    !model.pdf_sha256||index.pdf_sha256!==model.pdf_sha256)return;
  try{
   // Validate the compressed layer before decoding portable data.
   const bytes=fromBase64(value);
   const digest=await hash(bytes);
   const approved=(await import('./pdf-traducoes121.js?v=121')).default;
   if(!approved.has(digest))return;
   prepared=await unpack(bytes,model);problem=false;
   const [expected,copy,zoom,lesson,onlyFrame]=approved.get(digest);
   if(lesson&&typeof worksheet==='string'&&worksheet.length===Math.ceil(lesson[1]/3)*4)portableLesson=[worksheet,...lesson];
   if(copy&&typeof update==='string'&&update.length<=3200000)portablePrint=[update,...copy];
   if(!expected||model.reader121)return;
   const decode=fromBase64;
   const picture=(bytes,w,h)=>{
    const url=URL.createObjectURL(new Blob([bytes],{type:'image/webp'}));
    addEventListener('pagehide',e=>{if(!e.persisted)URL.revokeObjectURL(url)});
    return [url,w,h];
   };
   const plan={sha:prepared.sha,covers:{}};
   if(onlyFrame)plan.onlyFrame=onlyFrame;
   // Only read embedded drawing instructions after matching the complete
   // payload to the trusted digest for this exact translation and PDF.
   if(zoom&&typeof extra==='string'&&extra.length<3000000&&await hash(new TextEncoder().encode(extra))===zoom){
    const {photo,bytes,raster,covers,vectors}=JSON.parse(extra);
    if(photo){
     plan.covers[1]=picture(decode(photo[0]),photo[1],photo[2]);plan.native={1:photo[1]};
    }else{
     plan.bytes=bytes;
     if(raster){
      plan.raster=raster;
      for(const [n,[value,w,h]]of Object.entries(covers))plan.covers[n]=picture(decode(value),w,h);
     }
     if(vectors){
      plan.vectors={};
      for(const [n,[value,sha]]of Object.entries(vectors))plan.vectors[n]=[decode(value).buffer,sha];
     }
    }
   }
   if(!plan.covers[1]&&typeof poster==='string'&&poster.length<=306668){
    const image=decode(poster);
    if(await hash(image)===expected[0])plan.covers[1]=picture(image,expected[1],expected[2]);
   }
   if(plan.covers[1])model.reader121=plan;
  }catch{/* Older or foreign board exports remain usable in the original language. */}
 }
 let primed=null;
 function prime(doc){
  const path=doc.reader121?.pt;
  if(path&&doc.pdf_sha256&&doc.pdf_sha256===doc.reader121.sha){
   primed={path,sha:doc.pdf_sha256,promise:readLanguage(path,doc).catch(()=>null)};
  }
 }
 async function start(doc){
  model=doc;
  const path=doc.reader121?.pt;
  const earlier=primed;primed=null;
  if(!path||!doc.pdf_sha256||doc.pdf_sha256!==doc.reader121.sha)return;
  try{
   if(earlier?.path===path&&earlier.sha===doc.pdf_sha256)prepared=await earlier.promise;
   else prepared=await readLanguage(path,doc);
   if(!prepared)problem=true;
  }catch{problem=true}
 }
 async function readLanguage(path,doc){
  const ctrl=new AbortController(),deadline=setTimeout(()=>ctrl.abort(),3800);
  try{
   if(!/^leitor121\/pt-[a-f0-9]{20}\.bin$/.test(path))throw Error();
   const res=await fetch(path,{mode:'same-origin',redirect:'error',signal:ctrl.signal});
   if(!res.ok)throw Error();
   const buf=await res.arrayBuffer();if(buf.byteLength>2500000)throw Error();
   if(globalThis.crypto?.subtle){
    const digest=await hash(buf);
    if(!path.includes(digest.slice(0,20)))throw Error();
   }
   return await unpack(buf,doc);
  }finally{clearTimeout(deadline)}
 }
 function omit(number){
  const list=active&&data?.pages[number]?.hide;
  return list?.length?list:null;
 }
 // Five mixed photo/vector diagrams place the translated text across
 // fine traces. Match the complete ordered character stream before hiding
 // a single glyph. Only isolated showText operations may be skipped.
 const preparedFilters=new WeakMap();
 const hasOperators=n=>!!(active&&data?.pages[n]?.operators&&globalThis.crypto?.subtle);
 function letterFilter(n,sheet,ops){
  if(!hasOperators(n)||!ops)return null;
  if(preparedFilters.has(sheet))return preparedFilters.get(sheet);
  const [expected,runs]=data.pages[n].operators;
  const filter=(async()=>{
   const {fnArray,argsArray}=await sheet.getOperatorList();
   const indices=[];let chars='';
   for(let j=0;j<fnArray.length;j++){
    if(fnArray[j]!==ops.showText)continue;
    const glyphs=argsArray[j]?.[0],next=fnArray[j+1];
    if(!Array.isArray(glyphs)||glyphs.length!==1||next!==ops.setLeadingMoveText&&next!==ops.endText)return null;
    const symbol=glyphs[0]?.unicode?.trim();
    if(symbol){indices.push(j);chars+=symbol}
   }
   if(!indices.length||await hash(new TextEncoder().encode(chars))!==expected)return null;
   const omitted=new Set();let index=0;
   for(let j=0;j<runs.length;j++){
    const end=index+runs[j];
    if(!Number.isInteger(end)||end<index||end>indices.length)return null;
    if(j%2)for(let k=index;k<end;k++)omitted.add(indices[k]);
    index=end;
   }
   return index===indices.length&&omitted.size?(op=>!omitted.has(op)):null;
  })().catch(()=>null);
  preparedFilters.set(sheet,filter);
  return filter;
 }
 const sizes=new Map();
 function annotate(n,target){
  if(selected?.page===n)mark(target,selected);
 }
 // Compose the Portuguese text once per finished image, never during wheel
 // frames. Only the visible slice is redrawn at the final device resolution.
 function paint(n,ctx,w,h,crop,clean){
  const layer=active&&data?.pages[n],meta=sizes.get(n);
  if(!layer||!meta)return;
  const k=crop?.ratio||1,kx=w*k/meta.width,ky=h*k/meta.height;
  const dx=(crop?.x||0)*k,dy=(crop?.y||0)*k;
  const l=(dx-1)/kx,r=(dx+ctx.canvas.width+1)/kx,t=(dy-1)/ky,b=(dy+ctx.canvas.height+1)/ky;
  ctx.save();
  try{
   ctx.setTransform(kx,0,0,ky,-dx,-dy);ctx.globalAlpha=1;
   for(const [x,y,width,height,col,always]of layer.masks||[]){
    if((clean&&!always)||x>r||y>b||x+width<l||y+height<t||width<=0||height<=0)continue;
    ctx.fillStyle='#'+col;ctx.fillRect(x,y,width,height);
   }
   // A handful of scanned captions cross the edge of a flowchart shape.
   for(const [fill,stroke,thick,xy]of layer.shapes||[]){
    ctx.beginPath();ctx.moveTo(xy[0],xy[1]);
    for(let j=2;j<xy.length;j+=2)ctx.lineTo(xy[j],xy[j+1]);
    ctx.closePath();ctx.fillStyle='#'+fill;ctx.fill();
    if(stroke){ctx.lineWidth=thick;ctx.strokeStyle='#'+stroke;ctx.stroke()}
   }
   ctx.textBaseline='alphabetic';ctx.textAlign='left';
   let last=-1;
   for(const a of layer.rows||[]){
    const [x,y,width,size,label,col,bold]=a;
    if(x>r||y-size>b||x+width<l||y+size*.34<t||!label)continue;
    if(last!==bold){ctx.font=(bold?'700':'400')+' 100px "Segoe UI",Arial,sans-serif';last=bold}
    const natural=a[7]||=(Math.max(.1,ctx.measureText(label).width));
    ctx.setTransform(kx*width/natural,0,0,ky*size/100,kx*x-dx,ky*y-dy);
    ctx.fillStyle='#'+col;ctx.fillText(label,0,0);
   }
  }finally{ctx.restore()}
 }
 // A caption can span several lines and be wider than the source comment.
 // Only the outline and the view change. The index and hit boxes stay intact.
 function captionFrame(box,rows,notes,captionRows){
  const [x,y,w,h]=box,margin=Math.min(5,Math.max(1.5,h*.21));
  const original=[x-margin,y-margin,w+2*margin,h+2*margin,margin];
  if(!rows?.length)return original;
  const frame=lines=>{
   const left=Math.min(...lines.map(r=>r[0])),top=Math.min(...lines.map(r=>r[1]-r[3]));
   const right=Math.max(...lines.map(r=>r[0]+r[2])),bottom=Math.max(...lines.map(r=>r[1]+r[3]*.32));
   const pad=Math.min(4,Math.max(1.5,...lines.map(r=>r[3]*.2)));
   return [left-pad,top,right-left+2*pad,bottom-top,pad];
  };
  const index=notes?.findIndex(r=>r[1]===x&&r[2]===y&&r[3]===w&&r[4]===h);
  if(!(index>=0))return original;
  // The compositor binds each caption to its note once, including
  // multi-line captions, highlights in tables and reordered columns.
  const ids=captionRows?.[index]??(rows.length===notes.length?index:null);
  const group=Array.isArray(ids)?ids:[ids];
  const lines=group.map(i=>Number.isInteger(i)&&rows[i]);
  return lines.length&&lines.every(Boolean)?frame(lines):original;
 }
 // In dense tables even an expanded border could cross the next label.
 // Keep the coloured fill but omit the stroke in those cases.
 function borderCrosses(frame,rows){
  if(!rows?.length)return false;
  const [x,y,w,h]=frame;
  return rows.some(([a,b,len,size])=>{
   const t=b-.91*size,r=a+len,d=b+.25*size;
   return x<r&&x+w>a&&y<d&&y+h>t&&(x>a||x+w<r||y>t||y+h<d);
  });
 }
 function mark(target,item){
  if(!item)return;
  const frame=active?item.printed:item.original;
  const [x,y,width,height,r]=frame;
  const style=active&&item.dense?'pt121-target pt121-dense':'pt121-target';
  target.append(svg('rect',{x,y,width,height,rx:r,class:style,'pointer-events':'none','vector-effect':'non-scaling-stroke'}));
 }
 function selection(n,box){
  if(!box)return null;
  const layer=!isStudy()&&data?.pages[n];
  const rows=(layer?.hide?.length||layer?.operators)&&layer.rows;
  const original=captionFrame(box);
  if(!rows)return {page:n,original,printed:original,focus:box};
  const printed=captionFrame(box,rows,layer.notes,layer.captionRows);
  // Both captions must fit the screen when switching languages, even on
  // a narrow display. Preserve the original position when zooming by hand.
  const [a,b,w,h]=printed,[u,v,l,d]=original,x=Math.min(a,u),y=Math.min(b,v);
  const focus=[x,y,Math.max(a+w,u+l)-x,Math.max(b+h,v+d)-y];
  return {page:n,original,printed,focus,dense:borderCrosses(printed,rows)};
 }
 function showPanel(on){
  panel.hidden=!on;open.setAttribute('aria-expanded',String(on));
  if(on){if(!body.children.length||String(page)!==body.dataset.page&&!query.value.trim())refresh()}
  else open.focus({preventScroll:true});
 }
 function choose(n,box){
  const num=Number(n)||1;
  if(narrow.matches)showPanel(false);
  for(const old of document.querySelectorAll('.pt121-target'))old.remove();
  selected=selection(num,box);
  hooks.focusNote(num,selected?.focus);
  const target=document.querySelector('.schema-page[data-page="'+num+'"] > svg');
  if(target&&!target.querySelector('.pt121-target'))mark(target,selected);
 }
 // Link only a complete, unique designator at the start of a positioned
 // note. Never guess from a similar name or from a fragment of running text.
 let stepIndex;
 function studySteps(){
  if(!data.guide)return [];
  if(stepIndex)return stepIndex;
  const locations=new Map();
  for(const [number,layer]of Object.entries(data.pages)){
   for(const [i,[label,x,y,w,h]]of (layer.notes||[]).entries()){
    const code=label.split(' · ',1)[0];
    if(!/^(?:[A-Z]{1,6}\d{1,6}(?:_[A-Za-z0-9]+)*|[A-Z]{1,6}(?:_[A-Za-z0-9]+)+)$/.test(code)||
       layer.review?.includes(i)||!(w>0&&h>0))continue;
    if(!locations.has(code))locations.set(code,[]);
    locations.get(code).push({page:Number(number),box:[x,y,w,h]});
   }
  }
  stepIndex=(data.guide.steps||[]).map(([heading,text,n,area])=>{
   const parts=[],targets=[];
   let last=0;
   for(const hit of text.matchAll(/[A-Za-z0-9_]+/g)){
    const matches=locations.get(hit[0]);
    if(!matches)continue;
    const nearby=matches.filter(point=>point.page===n);
    const target=nearby.length===1?nearby[0]:matches.length===1?matches[0]:null;
    if(!target)continue;
    parts.push(text.slice(last,hit.index),{...target,code:hit[0]});
    last=hit.index+hit[0].length;
    if(target.page===n)targets.push(target.box);
   }
   parts.push(text.slice(last));
   // A map can mention components on opposite edges of the board. Preserve
   // its central region and include the labels in the overview of that step.
   let box=area;
   if(area&&targets.length&&data.pages[n]?.notes?.[0]?.[0]?.startsWith('G-LON / WikiMobi')){
    const group=[area,...targets];
    const x=Math.min(...group.map(r=>r[0])),y=Math.min(...group.map(r=>r[1]));
    box=[x,y,Math.max(...group.map(r=>r[0]+r[2]))-x,Math.max(...group.map(r=>r[1]+r[3]))-y];
   }
   return {heading,text,n,box,parts};
  });
  return stepIndex;
 }
 function stepParagraph(parts){
  const p=node('p');
  for(const part of parts){
   if(typeof part==='string'){p.append(part);continue}
   const jump=node('button','pt121-designator',part.code);jump.type='button';
   jump.title='Localizar '+part.code+' na página '+part.page;
   jump.setAttribute('aria-label',jump.title);
   jump.addEventListener('click',()=>choose(part.page,part.box));p.append(jump);
  }
  return p;
 }
 // A local report links to a note by its translation version, page and
 // 1-based index. Only coordinates supplied by this exact document are used.
 let linked=null;
 function openAnchor(fragment){
  if(!active||!data||!fragment||fragment.length>48)return;
  const hit=/^#nota=([a-f0-9]{20})\.([1-9]\d{0,3})\.([nse])([1-9]\d{0,3})$/.exec(fragment);
  if(!hit)return;
  const previous=hit[1]===data.priorNotes;
  const earlier=Array.isArray(data.sameNotes)?data.sameNotes.includes(hit[1]):data.sameNotes===hit[1];
  if(!previous&&!earlier&&model.reader121?.pt!=='leitor121/pt-'+hit[1]+'.bin')return;
  const n=Number(hit[2]);
  let kind=hit[3],i=Number(hit[4])-1;
  if(!sizes.has(n))return;
  const layer=data.pages[n];
  // All previous locations are bound to this PDF by the signed layer.
  // sameNotes keeps the order. Only priorNotes may need remapping if a
  // label was reclassified as a page-only note without coordinates.
  if(previous&&layer?.priorIndex){
   const moved=layer.priorIndex[i];
   if(kind!=='n'||!Number.isInteger(moved)||!moved)return;
   kind=moved>0?'n':'s';i=Math.abs(moved)-1;
  }
  let text,box=null,review=false;
  if(kind==='e'){
   const step=studySteps()[i];
   if(!step||step.n!==n||!step.box)return;
   text=step.heading+' — '+step.text;box=step.box;
  }else if(kind==='s')text=layer?.unplaced?.[i];
  else{
   const note=layer?.notes?.[i];if(!note)return;
   text=note[0];box=note.slice(1,5);review=layer.review?.includes(i)||false;
  }
  if(!text)return;
  linked={n,text,box,review,kind};
  page=n;
  if(!narrow.matches){showPanel(true);refresh()}
  choose(n,box);
  if(!box&&narrow.matches)showPanel(true);
 }
 function linkedNote(frag){
  const {n,text,box,review,kind}=linked;
  const section=node('section','pt121-linked');
  section.append(node('strong','',kind==='e'?'Etapa selecionada':'Nota selecionada'));
  section.append(resultButton([n,text,...(box||[null,null,null,null]),review],false));
  const back=node('button','pt121-dismiss',kind==='e'?'Ver estudo completo':'Ver todas as notas da página');
  back.type='button';back.onclick=()=>{linked=null;refresh()};
  section.append(back);frag.append(section);
 }
 function pageNotes(layer){
  if(!layer)return [];
  const watched=new Set(layer.review||[]),priority=[],other=[];
  for(const [idx,note]of (layer.notes||[]).entries()){
   const marked=watched.has(idx);
   (marked?priority:other).push([...note,marked]);
  }
  return [...priority,...(layer.unplaced||[]).map(text=>[text,null,null,null,null,false]),...other];
 }
 // Fold only while searching. The page and the saved copy use the original
 // text and coordinates. Cache one set of measures per unique translated line.
 const valuesByText=new Map();
 function matchesNote(line,terms){
  if(!terms.words.every(q=>line.includes(q)))return false;
  if(!terms.measures.length)return true;
  let values=valuesByText.get(line);
  if(!values){
   values=readings(line).flatMap(v=>v.keys);
   valuesByText.set(line,values);
  }
  return terms.measures.every(k=>values.includes(k));
 }
 function matchedText(line,terms){
  if(!terms)return node('span','',line);
  const span=node('span');
  let cursor=0;
  for(const [start,end]of hitRanges(line,terms)){
   span.append(line.slice(cursor,start),node('mark','pt121-match',line.slice(start,end)));
   cursor=end;
  }
  span.append(line.slice(cursor));return span;
 }
 function resultButton([n,text,x,y,w,h,review],multi,terms=null){
  if(x===null){
   const note=node('div','pt121-unplaced');
   note.append(node('strong','','Página '+n+' · sem posição no desenho'),matchedText(text,terms));
   if(multi){
    const link=node('button','pt121-page-only','Ir à página '+n+' ↗');link.type='button';
    link.addEventListener('click',()=>choose(n,null));note.append(link);
   }
   return note;
  }
  const btn=node('button','pt121-result');btn.type='button';
  btn.title='Localizar na página '+n;
  if(multi)btn.append(node('span','pt121-page',String(n)));
  if(review){
   btn.classList.add('pt121-review');
   const icon=node('span','pt121-star','*');icon.setAttribute('aria-label','Conferir no desenho');btn.append(icon);
  }
  btn.append(matchedText(text,terms));
  btn.addEventListener('click',()=>choose(n,[x,y,w,h]));
  return btn;
 }
 function allNotes(){
  if(!results){
   results=[];
   for(const [n,layer]of Object.entries(data.pages)){
    for(const note of pageNotes(layer))results.push([Number(n),...note,searchSigns(fold(note[0]))]);
   }
   // The less abbreviated descriptions in each study are useful search terms.
   for(const {heading:caption,text:detail,n,box}of studySteps()){
    if(!n||!box)continue;
    const text='Etapa · '+caption+' — '+detail;
    results.push([n,text,...box,false,searchSigns(fold(text))]);
   }
  }
  return results;
 }
 let answerShown=false;
 function guide(fragment){
  const g=data.guide;
  const hero=node('section','pt121-intro');
  hero.append(node('div','pt121-kicker',g.model),node('h3','',g.title),node('p','',g.intro));fragment.append(hero);
  if(g.pages?.length>1){
   const nav=node('div','pt121-pager');
   for(const [i,name]of g.pages.entries()){
    const btn=node('button','',name);btn.type='button';
    if(i+1===page)btn.setAttribute('aria-current','page');
    btn.addEventListener('click',()=>choose(i+1,null));nav.append(btn);
   }
   fragment.append(nav);
  }
  const ol=node('ol','pt121-steps');
  for(const {heading,parts,n,box}of studySteps()){
   const li=node('li');
   if(n){
    const btn=node('button','pt121-link',heading+' ↗');btn.type='button';
    btn.addEventListener('click',()=>choose(n,box));li.append(btn);
   }else li.append(node('strong','',heading));
   li.append(stepParagraph(parts));ol.append(li);
  }
  fragment.append(ol);
  if(g.table?.length){
   const table=node('table','pt121-table');
   for(const [i,values]of g.table.entries()){
    const tr=node('tr');
    for(const cell of values)tr.append(node(i?'td':'th','',cell));
    table.append(tr);
   }
   fragment.append(table);
  }
  if(g.caution)fragment.append(node('p','pt121-caution',g.caution));
  if(g.quiz){
   const drill=node('details','pt121-quiz');
   drill.open=answerShown;drill.addEventListener('toggle',()=>{answerShown=drill.open});
   drill.append(node('summary','',g.quiz[0]),node('p','',g.quiz[1]));fragment.append(drill);
  }
  if(g.source)fragment.append(node('p','pt121-source',g.source));
  if(g.notice)fragment.append(node('p','pt121-source',g.notice));

 }
 let relatedOpen=false;
 function related(fragment){
  const params=new URLSearchParams(location.search);
  const requested=params.get('model');
  const board=model.scope_board_id||params.get('board')||model.board_ids?.[0]||'';
  const modelId=model.modelIds?.includes(requested)?requested:
    window.JCID_DEVICES?.models?.find(m=>model.modelIds?.includes(m.id)&&m.children.some(c=>c.id===board))?.id||
    (model.modelIds?.length===1?model.modelIds[0]:null);
  if(!modelId)return;
  const docs=window.NexusDocumentScope?.forBoard(window.JCID_SCHEMATICS?.documents||[],modelId,board)||[];
  const list=docs.filter(d=>d.type==='reference'&&d.id!==model.id);
  if(!list.length)return;
  const details=node('details','pt121-related');details.open=relatedOpen;
  details.addEventListener('toggle',()=>{if(details.isConnected)relatedOpen=details.open});
  details.append(node('summary','',list.length===1?'1 estudo deste modelo':list.length+' estudos deste modelo'));
  for(const d of list){
   const a=node('a','',d.label||d.title||'Estudo');
   a.href='esquema.html?'+new URLSearchParams({schematic:d.id,model:modelId});
   a.title='Abrir em outra janela · '+(d.title||a.textContent);
   a.target='_blank';a.rel='noopener';details.append(a);
  }
  fragment.append(details);
 }
 function refresh(){
  if(panel.hidden||!data)return;
  const raw=fold(query.value),terms=raw?searchTerms(raw):null;
  const frag=document.createDocumentFragment(),searching=!!terms;
  const anchored=!searching&&linked?.n===page;
  if(anchored)linkedNote(frag);
  else if(!searching&&isStudy())guide(frag);
  else if(!searching)related(frag);
  const list=searching?allNotes().filter(r=>matchesNote(r.at(-1),terms)):pageNotes(data.pages[page]).map(v=>[page,...v]);
  count.textContent=searching?list.length+(list.length===1?' ocorrência':' ocorrências')+' no documento':isStudy()?'Guia de leitura · página '+page:'Página '+page+' · '+list.length+(list.length===1?' nota':' notas');
  if(anchored){
   count.textContent='Página '+page+' · '+(linked.kind==='e'?'estudo':'tradução');
   if(linked.review)frag.append(node('p','pt121-warning','O asterisco indica uma ressalva da tradução. Confira o sinal e o pino no desenho.'));
   body.replaceChildren(frag);body.dataset.page=String(page);body.scrollTop=0;
   return;
  }
  if(!searching&&isStudy()&&list.length)frag.append(node('h3','pt121-sub','Legendas da página'));
  if(!list.length&&(searching||!isStudy())){
   const message=model.reader121?.onlyFrame?.includes(page)?'A página '+page+' contém apenas a moldura e a identificação no PDF original.':'Esta página não tem notas traduzidas. Digite um termo para pesquisar o documento inteiro.';
   frag.append(node('p','pt121-empty',searching?'Nenhum resultado. Tente uma palavra, um código ou uma medida, como 0,032 V. Para tensões negativas, inclua o sinal de menos.':message));
  }
  if(list.length){
   if(!searching&&data.pages[page]?.review?.length){
    frag.append(node('p','pt121-warning','O asterisco indica uma ressalva da tradução. Confira o sinal e o pino no desenho. Selecione a nota para localizar a legenda.'));
   }
   const items=node('div','pt121-list');
   let cursor=0;
   const more=node('button','pt121-more','Mostrar mais');more.type='button';
   function next(){
    for(const item of list.slice(cursor,cursor+80))items.append(resultButton(item,searching,terms));
    cursor+=80;more.hidden=cursor>=list.length;
   }
   next();more.addEventListener('click',next);frag.append(items,more);
  }
  if(!isStudy())frag.append(node('p','pt121-source','Notas traduzidas do esquema. As indicações de reparo são do autor. Confira a revisão da placa e consulte o PDF de origem em caso de dúvida.'));
  body.replaceChildren(frag);body.dataset.page=String(page);body.scrollTop=0;
 }
 function showPage(value){
  if(!data||value===page)return;
  page=value;
  if(linked&&linked.n!==value)linked=null;
  if(!query.value.trim()){
   if(isStudy()){
    const pos=body.scrollTop;refresh();body.scrollTop=pos;
   }else refresh();
  }
 }
 // The optional download composes two verified local streams. Do not retain
 // a second copy of the PDF or allocate the output during normal reading.
 async function studyCopy(signal){
  if(model.reader121?.lesson){
   const {fichaDoEstudo}=await import('./pdf-ficha121.js?v=121');
   return fichaDoEstudo(model.reader121,signal);
  }
  const [encoded,sha,size]=portableLesson;
  const file=fromBase64(encoded);
  if(file.byteLength!==size||await hash(file)!==sha)throw Error();
  return new Blob([file],{type:'application/pdf'});
 }
 async function schematicCopy(print,signal){
   const [source,digest,finalHash,size]=print||portablePrint;
   if(print&&!/^leitor121\/impressao-[a-f0-9]{20}\.bin$/.test(source))throw Error();
   const read=async url=>{
    const res=await fetch(url,{mode:'same-origin',signal,redirect:'error'});
    if(!res.ok)throw Error();return res.arrayBuffer();
   };
   const packed=print?await read(source):fromBase64(source);
   if(packed.byteLength>2400000||await hash(packed)!==digest)throw Error();
   const original=await read(model.pdf);
   if(original.byteLength>=size||size-original.byteLength>3000000||await hash(original)!==data.sha)throw Error();
   const stream=new Blob([packed]).stream().pipeThrough(new DecompressionStream('gzip'));
   const appendix=await new Response(stream).arrayBuffer();
   const result=new Blob([original,appendix],{type:'application/pdf'});
   if(result.size!==size||await hash(await result.arrayBuffer())!==finalHash)throw Error();
   return result;
 }
 function saveButton(){
  if(!globalThis.crypto?.subtle||!globalThis.DecompressionStream)return;
  const study=isStudy(),print=model.reader121?.print;
  if(study?!model.reader121?.lesson&&!portableLesson:!print&&!portablePrint)return;
  const button=node('button','pt121-save',study?'Salvar ficha ↓':'Salvar PDF ↓');button.type='button';
  const annex=Object.values(data.pages).some(p=>p.extended?.length||p.review?.length||p.unplaced?.length);
  button.title=study?'Salvar o estudo em PDF com a ficha de revisão preenchível':annex?'Salvar o esquema em português com as notas no final':'Salvar uma cópia do esquema em português';
  button.setAttribute('aria-label',button.title);
  const status=node('span','pt121-status');status.setAttribute('role','status');status.hidden=true;
  close.before(button);count.after(status);
  button.addEventListener('click',async()=>{
   if(button.disabled)return;
   button.disabled=true;status.hidden=false;status.textContent=study?'Preparando a ficha em português…':'Preparando o esquema em português…';
   const ctrl=new AbortController(),timer=setTimeout(()=>ctrl.abort(),30000);
   try{
    const result=await (study?studyCopy(ctrl.signal):schematicCopy(print,ctrl.signal));
    const link=document.createElement('a'),url=URL.createObjectURL(result);
    const file=String(study?data.guide.model+' - '+data.guide.title:model.title||model.id).replace(/[^a-zA-Z0-9À-ÿ .()_-]/g,' ').replace(/\s+/g,' ').trim().slice(0,110);
    link.download=(file||'Nexo Board')+' - PT-BR.pdf';link.href=url;
    document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),60000);
    status.textContent=study?'Ficha em PDF pronta. Preencha as anotações na última página.':annex?'PDF em português pronto. As notas estão no final do arquivo.':'PDF em português pronto.';
   }catch{status.textContent='Não foi possível verificar a cópia em português. Tente novamente ou abra o PDF original.'}
   finally{button.disabled=false;clearTimeout(timer)}
  });
 }
 function connect(index,actions){
  hooks=actions;
  if(problem&&model.reader121?.sha===index.pdf_sha256){
   open.hidden=false;open.textContent='Tentar PT-BR';open.title='A tradução não carregou. Reabrir o documento.';
   open.addEventListener('click',()=>location.reload());return;
  }
  if(!prepared||index.pdf_sha256!==prepared.sha)return;
  data=prepared;active=true;results=null;valuesByText.clear();stepIndex=undefined;
  query.placeholder='Nota, código ou medida…';
  query.title='Pesquise uma medida como 0,032 V ou 0.032V. Para tensões negativas, inclua o sinal de menos.';
  for(const meta of index.pages)sizes.set(meta.page,meta);
  open.hidden=false;open.textContent=isStudy()?'Estudo':'Notas';
  open.title=isStudy()?'Abrir estudo em português':'Pesquisar notas em português';
  toggle.hidden=!Object.values(data.pages).some(p=>p.rows?.length);
  title.textContent=isStudy()?'Estudo em português':'Notas em português';
  saveButton();
  if(isStudy()){
   document.body.classList.add('pt121-study');
   const path=model.reader121?.caderno;
   if(path&&/^leitor121\/caderno-[a-f0-9]{20}\.pdf#page=\d{1,4}$/.test(path)){
    const a=node('a','pt121-book','Caderno ↗');
    a.title='Abrir este estudo no caderno em português';a.setAttribute('aria-label',a.title);
    a.href=path;a.target='_blank';a.rel='noopener';
    const group=node('span','pt121-count-line');count.before(group);group.append(count,a);
   }
   if(!index.regions.length&&!model.board_ids?.length)document.body.classList.add('pt121-reference');
   query.placeholder='Nota, etapa ou medida…';
   query.setAttribute('aria-label','Buscar nas notas e etapas do estudo');
  }
  toggle.addEventListener('click',()=>{
   active=!active;toggle.setAttribute('aria-pressed',String(active));toggle.textContent=active?'PT-BR':'Original';
   toggle.title=active?'Ver texto de origem':'Mostrar tradução em português';
   hooks.redrawTranslation();
  });
  open.addEventListener('click',()=>showPanel(panel.hidden));
  close.addEventListener('click',()=>showPanel(false));
  query.addEventListener('input',refresh);
  query.addEventListener('keydown',e=>{
   if(e.key==='Enter'){e.preventDefault();body.querySelector('.pt121-result,.pt121-page-only')?.click()}
   if(e.key==='Escape'&&query.value){e.preventDefault();e.stopPropagation();query.value='';refresh()}
  });
  document.addEventListener('keydown',e=>{
   if(e.key==='Escape'&&!panel.hidden){e.stopPropagation();showPanel(false)}
  });
  if(isStudy()&&innerWidth>=920)showPanel(true);
 }
 window.NexoPT121=Object.freeze({prime,start,portable,omit,annotate,paint,showPage,connect,hasOperators,letterFilter,openAnchor});
})();
