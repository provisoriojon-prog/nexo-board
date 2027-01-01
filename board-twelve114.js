/* Dimensions and registration of the four iPhone 12 main board maps.
 * Match the board ID as well as the export. 12 and Pro have the same
 * source geometry but different component populations and images. */
(function(root){
 'use strict';
 // Shared by the 2D face filter and lazily loaded 3D modules.
 if(root.NexoTwelve114&&typeof module==='undefined')return;
 const family='9feeaaa1a8045fc48cb89b5de5988ab692fed523190cd0b9c0403d4c4467e171';
 const entries=[
  ['tm','12-mini','e9cc1581aeee4d0ca144be31def9b55e541e058bf9459d3b8b18866fdf9cadb4',2658,'d12a77d5ad63',null,'1','2'],
  ['t12','12',family,2843,'0958013170a6','786b0b58','2','1'],
  ['tp','12-pro',family,2843,'88eab7ee80e0','182322f7','2','1'],
  ['tx','12-pro-max','16c42c96ee451a46decc0a5a04ee6e55cbb84513301c3d399cf0a3ad8ef15f01',2810,'64a66ed21fdb','65ccf2c7','1','0']
 ];
 const maps=new Map(entries.map(([key,label,digest,count,asset,doc,logic,rf])=>{
  const id='iphone-'+label+'-motherboard';
  return [id,Object.freeze({key,id,digest,count,logic,rf,stacked:true,
   image:'board-images/'+asset+'.jpg',doc:doc?'iphone-'+label+'-schematic-'+doc:null})];
 }));
 function profile(data){
  if(!data||data.nexusComposition||data.boards?.length!==6)return;
  const m=maps.get(data.nexusSourceItemId||data.sourceItemId||data.id);
  if(m&&m.digest===data.source?.sha256&&m.image===(globalThis.NexoArtwork115?.reference(data)??data.imageSource)&&m.count===data.components?.length)return m;
 }
 // On the mini the centroid of the cutout falls outside the material.
 // Resolve the two complete pad rings even when c.view is null.
 function ringFace(data,c){
  if(c.pins?.length!==662||profile(data)?.key!=='tm')return;
  if(c.name==='J3')return '1';
  if(c.name==='J1')return '2';
 }
 function scale(data,id,pins){
  const rev=profile(data);
  if(!rev||rev.id!==id)return;
  const rows=new Map();
  for(const c of data.components){
   const name=c.sourceComponentName??c.name;
   if(!/^J(?:10[245789]00|11[012568]00|[46]|1[045]|UAT1?|LAT)$/.test(name))continue;
   const pts=pins(c),d=[];
   for(const a of pts){
    let step=Infinity;
    for(const b of pts)if(a!==b)step=Math.min(step,Math.hypot(b.x-a.x,b.y-a.y));
    if(step>625&&step<780)d.push(step);
   }
   if(d.length>9)rows.set(name,d.sort((a,b)=>a-b)[d.length>>1]);
  }
  if(rows.size<8)return;
  const values=Array.from(rows.values()).sort((a,b)=>a-b),v=values[values.length>>1];
  const spread=Math.max(...values.map(n=>Math.abs(1-n/v)));
  if(spread>.04)return;
  return {unitsPerMm:Math.round(v/3.5)*10,source:'connector-pitch',estimated:true,confidence:'medium',
   sampleCount:rows.size,families:rows.size,relativeSpread:spread,
   examples:Array.from(rows.keys(),component=>({component,package:'0.35 mm'})),
   reason:'Escala estimada pelas fileiras de sinal de 0,35 mm da linha 12.'};
 }
 const api=Object.freeze({profile,ringFace,scale});
 root.NexoTwelve114=api;
 if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(globalThis);
