/* Exact source maps only. The latest XS Max readings use the very same
 * geometry. A similar name, imported composition or different revision
 * cannot opt a board into this registration. */
(function(root){
 'use strict';
 const revisions=[
  ['xq','iphone-x-motherboard','e5acbf7ac6374f10e38e92c791ce7ff52a039f31ad29917527ac52a14cf02b58','iphone-x-schematic-qualcomm-5065cc34'],
  ['xi','iphone-x-motherboard-variant-2','b0060ba7213baa37dd5af5700bdd7a0e2cd953ad456d2bc9b0e203122f85c581','iphone-x-schematic-intel-f63f8b3d'],
  ['xs','iphone-xs-motherboard','e2cf964ad9fb606201c25df114be9261cf54f0954eb3106eeb4a029c18bd7c5f','iphone-xs-schematic-009c9906'],
  ['xm','iphone-xs-max-motherboard','7b42e0456a9ce01d1765f407b4ec5d6011ef712a8faded8100331762f402a828','iphone-xs-max-schematic-e55210f3'],
  ['xr','iphone-xr-motherboard','cb4126187aea048017e0be254a6a019ed1e6c2aa77ab8f6364fa92f62e968de1','iphone-xr-schematic-d6018f78']
 ].map(([key,id,digest,doc])=>Object.freeze({key,id,digest,doc,stacked:key!=='xr'}));
 function profile(data){
  if(!data||data.nexusComposition)return;
  return revisions.find(r=>r.digest===data.source?.sha256);
 }
 function physicalPairs(data,pairs,model){
  if(profile(data)?.key!=='xs'||data.boards.length!==6)return pairs;
  // The XS export includes two microscopic, empty outline fragments.
  // Never discard a real board or invalidate the user's alignment.
  const empty=data.boards.filter(b=>['2','5'].includes(String(b.id))&&b.bbox&&
   b.bbox[2]-b.bbox[0]<60&&b.bbox[3]-b.bbox[1]<20);
  if(empty.length!==2)return pairs;
  const ids=new Set(empty.map(b=>String(b.id))),owner=model.ownership(data);
  for(const list of [owner.components,owner.pins])for(const v of list.values())if(ids.has(v))return pairs;
  return pairs.filter(p=>!ids.has(p.frontId)||!ids.has(p.backId));
 }
 const median=list=>{
  const a=list.sort((a,b)=>a-b);
  return (a[a.length>>1]+a[(a.length-1)>>1])/2;
 };
 // Independent estimates from signal rows at 0.35 mm pitch. Never use
 // interposer contacts, power terminals, RF rows or fixation tabs.
 function scale(data,id,pins){
  const r=profile(data);
  if(!r||id!==r.id)return;
  const rows=r.key==='xr'?{J3900:26,J4500:10,J4600:28,J4300:14,J4530:18,J4200:18,J6500:40,J5700:26,J5800:18}:
   {J3900:26,J4000:26,J4500:10,J4600:28,J4530:18,J4200:18,J6400:44,J5700:34,J5800:28};
  const samples=[],examples=[];
  for(const c of data.components){
   const name=c.sourceComponentName??c.name,n=rows[name];
   if(!Number.isInteger(n))continue;
   const map=new Map(pins(c).map(p=>[+p.name,p])),steps=[];
   for(let i=1;i<=n-2;i++){
    const a=map.get(i),b=map.get(i+2);
    if(a&&b)steps.push(Math.hypot(b.x-a.x,b.y-a.y));
   }
   if(steps.length!==n-2||!steps.every(v=>v>=640&&v<=760))continue;
   samples.push(median(steps));examples.push({component:name,package:'0.35 mm'});
  }
  if(samples.length<5)return;
  const pitch=median(samples),spread=Math.max(...samples.map(n=>Math.abs(n/pitch-1)));
  if(spread>.055)return;
  return {unitsPerMm:Math.round(pitch/.35),source:'connector-pitch',estimated:true,confidence:'medium',
   sampleCount:samples.length,families:samples.length,relativeSpread:spread,examples,
   reason:'Escala estimada pelo passo dos contatos de sinal de 0,35 mm.'};
 }
 const api=Object.freeze({profile,physicalPairs,scale});
 root.NexoX114=api;
 if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(globalThis);
