/* Names and exact printed positions of electrical nets, separate from references. */
(() => {
 'use strict';
 const base=new URL('.',document.currentScript.src),cache=new Map();let manifest;
 const nameOrder=new Intl.Collator('pt-BR',{numeric:true}).compare;
 const normalize=value=>String(value||'').trim().toUpperCase();
 function likelyNet(value,known=new Set(),components=new Set()){
  const name=normalize(value);if(components.has(name))return false;if(known.has(name))return true;
  return /^(?:PP[A-Z0-9]*|IO|I2C\d*|I2S\d*|SPI\d*|UART\d*|RFFE\d*|PCIE\d*|USB\d*|MIPI\d*|CLK|RESET|INT|GPIO\d*|VDD[A-Z0-9]*|VCC[A-Z0-9]*|VIO[A-Z0-9]*|VREF[A-Z0-9]*|SDRAM|NAND|AP|BB|CON_DETECT|ACC|\d{2,3})_[A-Z0-9_./+\[\]-]+$/.test(name);
 }
 function create(rows=[]){
  const byPage=new Map(),byName=new Map(),seen=new Set();let serial=0,sorted=null;
  const catalog={byPage,byName,complete:false,ready:null,error:null};
  catalog.add=rows=>{sorted=null;for(const row of rows){const [value,page,x,y,w,h,angle=0]=row,name=normalize(value);if(!name||name.length>180||!Number.isInteger(page)||page<1||![x,y,w,h,angle].every(Number.isFinite)||w<=0||h<=0||w>1||h>1)continue;const key=[name,page,x,y,w,h].join('|');if(seen.has(key))continue;seen.add(key);const record={record:'net-'+(++serial),identifier:name,page,rect_normalized:[x,y,w,h],angle,kind:'net'};if(!byPage.has(page))byPage.set(page,[]);byPage.get(page).push(record);if(!byName.has(name))byName.set(name,[]);byName.get(name).push(record);}};
  catalog.search=(value,exact=false)=>{const q=normalize(value);if(!q)return [];const names=[...byName.keys()].filter(name=>exact?name===q:name.includes(q)).sort((a,b)=>Number(b===q)-Number(a===q)||Number(b.startsWith(q))-Number(a.startsWith(q))||nameOrder(a,b));return names.flatMap(name=>byName.get(name));};
  catalog.names=value=>{const q=normalize(value);if(!q)return sorted||=(Array.from(byName.keys()).sort(nameOrder));return [...byName.keys()].filter(name=>!q||name.includes(q)).sort((a,b)=>Number(b===q)-Number(a===q)||Number(b.startsWith(q))-Number(a.startsWith(q))||nameOrder(a,b));};
  catalog.add(rows);return catalog;
 }
 function preload(){
  return manifest||=fetch(new URL('schematics-nets/manifest.json',base)).then(r=>r.ok?r.json():null).catch(()=>null);
 }
 // The packaged iPhone 8 Qualcomm index divided unrotated coordinates by
 // rotated sheet dimensions. A new index or another PDF must never rotate twice.
 function qualcomm8(index){
  const sha='0130afab63c157e380582632f012aead3cc48f8bad7f66156cb92a4c00eca6dc';
  return index.pdf_sha256===sha&&window.JCID_CURRENT_SCHEMATIC?.pdf_sha256===sha&&
   index.pages?.length===77&&index.pages.every((p,i)=>p.page===i+1&&
    (i===0?p.rotation===0:p.rotation===90&&p.width===842&&p.height===595.22));
 }
 async function readLabels(response,index,entry){
  if(!qualcomm8(index)||entry.index!=='schematics-nets/0130afab63c157e3.json')return response.json();
  const bytes=await response.arrayBuffer(),data=JSON.parse(new TextDecoder().decode(bytes));
  if(data.version!==1||data.pdf_sha256!==index.pdf_sha256||bytes.byteLength!==299431||
     data.labels?.length!==4369||data.labels[0]?.[3]!==1.08563688)return data;
  if(globalThis.crypto?.subtle){
   const hash=new Uint8Array(await crypto.subtle.digest('SHA-256',bytes));
   if(Array.from(hash,v=>v.toString(16).padStart(2,'0')).join('')!==
     'd7ffaf74345e8f4822cdd2ff8e4115ba516b11adcc7b8811d72ab42c23ca21e2')return data;
  }
  // Width of each vertical text style in points. The old width included
  // only the part to the right of the baseline. Keep the printed right edge.
  const widths={764:2.416,967:3.06,1043:3.302,1171:3.705,1196:3.785,1228:3.722,1466:3.758};
  data.labels=data.labels.map(([label,p,x,y,w,h,a])=>{
   const vertical=a===180,right=1-y*595.22/842;
   const width=vertical?widths[Math.round(h*595220)]/842:h*595.22/842;
   return [label,p,right-width,x*842/595.22,width,w*842/595.22,vertical?-90:0];
  });
  return data;
 }
 // Labels at these exact positions were unreadable because of two missing
 // character maps. The localized PDF restores them. Never infer a pin or wire.
 function addPrintedLabels(catalog,index){
  if(!qualcomm8(index))return;
  const labels=[
   ['PP1V8_CAM_TELE_VDDIO_CONN',27,700.916,101.8664,60.8173,5.1468],
   ['COIL_TO_SPKRAMP_TOP_VSENSE_P_CONN',30,407.9796,270.5658,80.2778,5.1468],
   ['COIL_TO_SPKRAMP_TOP_VSENSE_P_CONN',30,543.537,129.1477,80.2768,5.1466],
   ['PP1V8_TOUCH_CONN',39,553.281,109.2845,38.9231,5.1468],
   ['PP5V1_TOUCH_VDDH_CONN',39,550.8479,114.1266,51.0952,5.1468],
   ['TOUCH_TO_AP_INT_L_CONN',39,550.8479,118.9688,53.5281,5.1468],
   ['TOUCH_TO_AP_INT_L_CONN',39,454.1454,246.0943,50.53,5.46],
   ['SPI_AP_TO_TOUCH_CS_L',39,553.1335,124.1942,48.6539,5.1468],
   ['TP_GALILEO_PHOTON_PIFA_CONN',39,552.3144,138.8979,65.6827,5.1468],
   ['I2C_DISP_EEPROM_SDA_CONN',39,739.5383,89.8401,58.3846,5.1468],
   ['I2C_DISP_EEPROM_SCL_CONN',39,741.3104,95.3824,58.3846,5.1468],
   ['I2C_TOUCH_TO_MAMBA_SCL_R',39,742.3364,104.912,58.3846,5.1468],
   ['SPI_TOUCH_TO_AP_MISO_CONN',39,737.6081,114.6645,60.8173,5.1468]
  ];
  for(const [name,page,x,y,w,h]of labels){
   const present=catalog.byName.get(name)?.some(r=>r.page===page&&
    Math.abs(r.rect_normalized[0]*842-x)<2&&Math.abs(r.rect_normalized[1]*595.22-y)<2);
   if(!present)catalog.add([[name,page,x/842,y/595.22,w/842,h/595.22,0]]);
  }
 }
 function printedComponents(index){
  if(!qualcomm8(index))return [];
  const names=new Set(index.regions.map(r=>r.identifier.toUpperCase()));
  let record=index.regions.reduce((max,r)=>Math.max(max,Number(r.record)||0),0);
  return [
   ['R4005',30,122.5079,216.5749,15.5466,6.6041],
   ['C4006',30,153.4451,228.7649,15.5466,6.6042],
   ['FL5668',39,85.9372,303.126,17.8947,6.6042],
   ['FL5780',39,85.9372,332.383,17.8947,6.6042]
  ].filter(([name])=>!names.has(name)).map(([identifier,page,x,y,w,h])=>({
    identifier,page,record:++record,rect_normalized:[x/842,y/595.22,w/842,h/595.22],
    marker_tokens:[identifier],source:'pdf_text_label'
  }));
 }
 async function prepare(index,{onUpdate,pauseLookup}={}){
  const digest=index.pdf_sha256||window.JCID_CURRENT_SCHEMATIC?.pdf_sha256||'',key=digest||window.JCID_CURRENT_SCHEMATIC?.pdf;
  if(cache.has(key))return cache.get(key);
  const catalog=create();cache.set(key,catalog);
  try{
   const entry=(await preload())?.documents?.[digest];
   if(entry){const response=await fetch(new URL(entry.index,base));if(response.ok){
    if(pauseLookup)await pauseLookup();
    const data=await readLabels(response,index,entry);
    if(pauseLookup)await pauseLookup();
    if(data.version===1&&data.pdf_sha256===digest&&Array.isArray(data.labels)){catalog.add(data.labels);addPrintedLabels(catalog,index);catalog.complete=true;catalog.ready=Promise.resolve(catalog);return catalog;}}}
  }catch{}
  const source=window.JCID_CURRENT_SCHEMATIC;
  if(index.reference_only===true||source?.type==='reference'&&!index.regions?.length&&
      index.pages.every(p=>p.text_characters===0)){
   catalog.complete=true;catalog.ready=Promise.resolve(catalog);return catalog;
  }
  // Unknown/imported PDFs retain search and copy without uploading or changing them.
  catalog.ready=(async()=>{
   try{
    const pdf=await window.JCIDPdfPages.prepare(),components=new Set((index.regions||[]).map(r=>normalize(r.identifier))),known=new Set();
    try{const data=window.parent!==window?window.parent.JCID_BOARD:window.opener?.JCID_BOARD;for(const net of data?.nets||[])known.add(normalize(net.name));}catch{}
    for(let number=1;number<=pdf.numPages;number++){
     const page=await pdf.getPage(number),viewport=page.getViewport({scale:1}),content=await page.getTextContent(),rows=[];
     for(const item of content.items){
      const name=normalize(item.str);if(!likelyNet(name,known,components))continue;
      const [a,b,,d,e,f]=item.transform,unit=viewport.userUnit||1;
      const size=(Math.hypot(a,b)||Math.abs(d))*unit,advance=item.width*unit;
      // Use the same screen axes for the baseline and its origin. Apply the
      // page rotation once, including on imported documents with no index.
      const dir=(viewport.rotation||0)-Math.atan2(b,a)*180/Math.PI,turn=Math.round(dir/90);
      if(Math.abs(dir-turn*90)>.9||!size)continue;
      const angle=[0,90,180,-90][(turn%4+4)%4],vertical=Math.abs(angle)===90;
      const [ox,oy]=viewport.convertToViewportPoint(e,f);
      const width=vertical?size:advance,height=vertical?advance:size;
      const x=ox-(vertical?(angle<0 ? .85 : .15)*size:angle===180?advance:0);
      const y=oy-(vertical?(angle<0?advance:0):(angle===180 ? .15 : .85)*size);
      rows.push([name,number,x/viewport.width,y/viewport.height,width/viewport.width,height/viewport.height,angle]);
     }
     catalog.add(rows);onUpdate?.(catalog,number,pdf.numPages);
     await new Promise(resolve=>setTimeout(resolve,0));
    }
   }catch(error){catalog.error=error;}
   addPrintedLabels(catalog,index);catalog.complete=true;onUpdate?.(catalog);return catalog;
  })();return catalog;
 }
 window.JCIDSchematicNets94=Object.freeze({create,prepare,likelyNet,normalize,preload,printedComponents});
})();
