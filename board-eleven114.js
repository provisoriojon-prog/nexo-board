/* The original iPhone 11 uses the embedded map (no source hash).
 * Verify the exact topology and reference coordinates. Pro and Pro Max
 * share a source digest, but not an image or a schematic. */
(function(root){
 'use strict';
 const proDigest='81a51f23b4219b66fc8c29f972f718a54737a5b6e1b8f60f493f96b55767eb2e';
 const legacy=Object.freeze({key:'e11',id:'iphone-11-motherboard',doc:'iphone-11-schematic',
  image:'fontes-previas/iphone11-placa-principal.jpg',stacked:true});
 const pro=Object.freeze({key:'epro',id:'iphone-11-pro-motherboard',doc:'iphone-11-pro-schematic-10bf61e1',
  image:'board-images/ae5c2a673731.jpg',stacked:true});
 const max=Object.freeze({key:'emax',id:'iphone-11-pro-max-motherboard',doc:'iphone-11-pro-max-schematic-f81f26f3',
  image:'board-images/b2a4c6d7cfcf.jpg',stacked:true});
 const anchors=[
  [37,'J_INT_BOT','0',501,91,2504.527,101089.506],
  [127,'J_INT_TOP','1',501,928,-10699.963,101430.816],
  [1069,'U2600','2',110,5210,70848.071,71029.918],
  [1523,'J8200','2',44,6358,49890.021,2592.07],
  [1528,'J7000','2',10,6530,46041.083,14009.972],
  [1814,'U1000','0',1387,7845,29527.157,89606.176]
 ];
 function profile(data){
  if(!data||data.nexusComposition)return;
  if(data.source?.sha256===proDigest){
   const b=data.id===pro.id?pro:data.id===max.id?max:null;
   if(b&&b.image===(globalThis.NexoArtwork115?.reference(data)??data.imageSource))return b;
   return;
  }
  if(data.source?.sha256||data.version!==2||data.model!=='iPhone 11'||
    data.id&&data.id!==legacy.id||data.boards?.length!==4||data.components?.length!==2047||
    data.pins?.length!==23386||data.nets?.length!==1172)return;
  for(const [idx,name,view,count,first,x,y] of anchors){
   const c=data.components[idx],pin=data.pins[first];
   if(c?.name!==name||String(c.view)!==view||c.pins?.length!==count||
     c.pins[0]!==first||pin?.x!==x||pin.y!==y)return;
  }
  return legacy;
 }
 // Consecutive signal pins on the same row, excluding shields, power lands
 // and the split row of the iPhone 11 sensor connector.
 const regularRows={J7200:26,J7400:22,J7600:36,J7700:12,J7800:10,J8000:26,J8100:20,J8200:34};
 const proRows={J7200:26,J7300:26,J7400:22,J7600:18,J7700:12,J7800:10,
  J7830:18,J7900:28,J8000:36,J8100:20,J8200:56};
 function scale(data,id,pins){
  const rev=profile(data);
  if(!rev||rev.id!==id)return;
  const rows=rev===legacy?regularRows:proRows,samples=new Map();
  for(const c of data.components){
   const name=c.sourceComponentName??c.name,n=rows[name];
   if(!Number.isInteger(n))continue;
   const map=new Map(pins(c).map(p=>[+p.name,p])),steps=[];
   for(let i=1;i<=n-2;i++){
    const a=map.get(i),b=map.get(i+2);
    if(a&&b)steps.push(Math.hypot(a.x-b.x,a.y-b.y));
   }
   if(steps.length!==n-2||steps.some(d=>d<640||d>762))continue;
   samples.set(name,steps.reduce((a,b)=>a+b,0)/steps.length);
  }
  if(samples.size<6)return;
  const values=[...samples.values()].sort((a,b)=>a-b),v=values[values.length>>1];
  const spread=Math.max(...values.map(n=>Math.abs(1-n/v)));
  if(spread>.048)return;
  return {unitsPerMm:Math.round(v/.35),source:'connector-pitch',estimated:true,confidence:'medium',
   sampleCount:samples.size,families:samples.size,relativeSpread:spread,
   examples:Array.from(samples.keys(),component=>({component,package:'0.35 mm'})),
   reason:'Escala estimada pelo passo das fileiras de sinal do iPhone 11.'};
 }
 const api=Object.freeze({profile,scale});
 root.NexoEleven114=api;
 if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(globalThis);
