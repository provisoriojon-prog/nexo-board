/* Names and exact printed positions of electrical nets, separate from references. */
(() => {
 'use strict';
 const base=new URL('.',document.currentScript.src),cache=new Map();let manifest;
 const normalize=value=>String(value||'').trim().toUpperCase();
 function likelyNet(value,known=new Set(),components=new Set()){
  const name=normalize(value);if(components.has(name))return false;if(known.has(name))return true;
  return /^(?:PP[A-Z0-9]*|IO|I2C\d*|I2S\d*|SPI\d*|UART\d*|RFFE\d*|PCIE\d*|USB\d*|MIPI\d*|CLK|RESET|INT|GPIO\d*|VDD[A-Z0-9]*|VCC[A-Z0-9]*|VIO[A-Z0-9]*|VREF[A-Z0-9]*|SDRAM|NAND|AP|BB|CON_DETECT|ACC|\d{2,3})_[A-Z0-9_./+\[\]-]+$/.test(name);
 }
 function create(rows=[]){
  const byPage=new Map(),byName=new Map(),seen=new Set();let serial=0;
  const catalog={byPage,byName,complete:false,ready:null,error:null};
  catalog.add=rows=>{for(const row of rows){const [value,page,x,y,w,h,angle=0]=row,name=normalize(value);if(!name||name.length>180||!Number.isInteger(page)||page<1||![x,y,w,h,angle].every(Number.isFinite)||w<=0||h<=0||w>1||h>1)continue;const key=[name,page,x,y,w,h].join('|');if(seen.has(key))continue;seen.add(key);const record={record:'net-'+(++serial),identifier:name,page,rect_normalized:[x,y,w,h],angle,kind:'net'};if(!byPage.has(page))byPage.set(page,[]);byPage.get(page).push(record);if(!byName.has(name))byName.set(name,[]);byName.get(name).push(record);}};
  catalog.search=(value,exact=false)=>{const q=normalize(value);if(!q)return [];const names=[...byName.keys()].filter(name=>exact?name===q:name.includes(q)).sort((a,b)=>Number(b===q)-Number(a===q)||Number(b.startsWith(q))-Number(a.startsWith(q))||a.localeCompare(b,undefined,{numeric:true}));return names.flatMap(name=>byName.get(name));};
  catalog.names=value=>{const q=normalize(value);return [...byName.keys()].filter(name=>!q||name.includes(q)).sort((a,b)=>Number(b===q)-Number(a===q)||Number(b.startsWith(q))-Number(a.startsWith(q))||a.localeCompare(b,undefined,{numeric:true}));};
  catalog.add(rows);return catalog;
 }
 async function prepare(index,{onUpdate}={}){
  const digest=index.pdf_sha256||window.JCID_CURRENT_SCHEMATIC?.pdf_sha256||'',key=digest||window.JCID_CURRENT_SCHEMATIC?.pdf;
  if(cache.has(key))return cache.get(key);
  const catalog=create();cache.set(key,catalog);
  try{
   manifest ||= fetch(new URL('schematics-nets/manifest.json',base)).then(r=>r.ok?r.json():null).catch(()=>null);
   const entry=(await manifest)?.documents?.[digest];
   if(entry){const response=await fetch(new URL(entry.index,base));if(response.ok){const data=await response.json();if(data.version===1&&data.pdf_sha256===digest&&Array.isArray(data.labels)){catalog.add(data.labels);catalog.complete=true;catalog.ready=Promise.resolve(catalog);return catalog;}}}
  }catch{}
  // Unknown/imported PDFs retain search and copy without uploading or changing them.
  catalog.ready=(async()=>{
   try{
    const pdf=await window.JCIDPdfPages.prepare(),components=new Set((index.regions||[]).map(r=>normalize(r.identifier))),known=new Set();
    try{const data=window.parent!==window?window.parent.JCID_BOARD:window.opener?.JCID_BOARD;for(const net of data?.nets||[])known.add(normalize(net.name));}catch{}
    for(let number=1;number<=pdf.numPages;number++){
     const page=await pdf.getPage(number),viewport=page.getViewport({scale:1}),content=await page.getTextContent(),rows=[];
     for(const item of content.items){const name=normalize(item.str);if(!likelyNet(name,known,components))continue;const [a,b,,d,e,f]=item.transform,size=Math.hypot(a,b)||Math.abs(d),angle=-Math.atan2(b,a)*180/Math.PI;if(Math.abs(angle%90)>.9||!size)continue;
      const origin=viewport.convertToViewportPoint(e,f),vertical=Math.abs(b)>Math.abs(a),width=vertical?size:item.width,height=vertical?item.width:size;
      const x=vertical?origin[0]-size*.85:origin[0],y=vertical?(angle<0?origin[1]-height:origin[1]):origin[1]-size*.85;
      rows.push([name,number,x/viewport.width,y/viewport.height,width/viewport.width,height/viewport.height,angle]);
     }
     catalog.add(rows);onUpdate?.(catalog,number,pdf.numPages);
     await new Promise(resolve=>setTimeout(resolve,0));
    }
   }catch(error){catalog.error=error;}
   catalog.complete=true;onUpdate?.(catalog);return catalog;
  })();return catalog;
 }
 window.JCIDSchematicNets94=Object.freeze({create,prepare,likelyNet,normalize});
})();
