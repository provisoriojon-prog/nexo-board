/* Visual mounting evidence for the registered 13 to 17 series.
 * This layer only describes the solids. Never add or relabel a pin,
 * upgrade an electrical reading or let a drawing override a DNP marker. */
(function(root){
 'use strict';
 const local=typeof module!=='undefined'&&module.exports;
 const series=local?require('./board-series115.js'):root.NexoSeries115;
 const ports=local?require('./board-ports115.js'):root.NexoPorts115;
 const data=local?require('./board-population-data115.js'):root.NexoPopulationData115;
 const types={chip:'passive','chip-inductor':'inductor','power-inductor':'inductor',
  'dual-coil':'inductor',feedthrough:'capacitor','rf-filter':'filter',balun:'filter',
  'common-mode':'filter',ferrite:'filter',mosfet:'transistor',rectifier:'diode','rf-switch':'rf',
  tvs:'diode','micro-btb':'fpc','sim-deck':'sim'};
 const docs={i13:'13-schematic-8323a5ee',p13:'13-pro-schematic-92bba391',x13:'13-pro-max-schematic-ac6a643e',
  i14:'14-schematic-25620584',p14:'14-pro-schematic-7034219a',i15:'15-schematic-fc56cfac',
  p15:'15-pro-schematic-2f70dc43',i16:'16-schematic-7be99b82',p16:'16-pro-schematic-c7d64bda'};
 let last;
 function scoped(board){
  const rev=series?.profile(board);
  if(!rev)return;
  if(last?.key===rev.key)return last.lookup;
  const {key,group,units,id}=rev;
  const rows=new Map();
  for(const [style,count,pg,names] of data[group]){
   const direct=pg&&docs[group]&&id.startsWith('iphone-'+docs[group].split('-schematic-')[0]+'-motherboard');
   const source=direct?'iphone-'+docs[group]:rev.image||id;
   const method=direct?'schematic':rev.image?'registered-artwork':'layout';
   const entry={style,count,key,group,units,kind:types[style]||style,page:direct?pg:null,source,method};
   if(style==='empty'||style==='excluded')entry.population='not-fitted';
   if(style==='test'||style==='separate')entry.bare=true;
   const add=ref=>{
    if(rows.has(ref))throw Error('Referência duplicada na montagem de '+group);
    rows.set(ref,{...entry,ref});
   };
   for(const token of names.split(' ')){
    const range=/^([^0-9]+)(\d+)\.\.(\d+)(.*)$/.exec(token);
    if(!range){add(token.replaceAll('~',' '));continue;}
    const [,prefix,first,end,suffix]=range;
    for(let i=+first;i<=+end;i++)add(prefix+String(i).padStart(first.length,'0')+suffix);
   }
  }
  const lookup=(source,name)=>series.accepts(rev,source)?rows.get(name):undefined;
  last={key,lookup};
  return lookup;
 }
 function tray(row,bounds,pins,u){
  const {group,ref}=row;
  const mini=group==='m13',wide=group==='p15v',newer=group==='z16'||group==='p16';
  const expected=mini?14:newer?38:wide||group==='p14'?36:28;
  if(ref!==(mini?'X746A':'J_SIM_E')||pins.length!==expected||!pins.some(p=>+p.name===14))return;
  // Pin 14 is on the eject side on the dual readers. In the RF-only
  // drawing the same piece is rotated by 90 degrees. Use pad position,
  // rather than a fixed orientation, after editing either face.
  const pin=n=>pins.find(p=>+p.name===n),mark=mini?pin(7):newer?pin(2):pin(14);
  if(!mark)return;
  // X746A has one closed outline for the right flange, not the cage.
  // Its full envelope spans both banks of through-holes. Use the
  // registered envelope only while those banks still agree with it.
  let center=bounds.center;
  if(mini){
   const [x0,y0,x1,y1]=bounds.bbox;
   if(!pins.every(p=>p.hole>0&&p.x>=x0&&p.y>=y0&&p.x<=x1&&p.y<=y1)||
      Math.max(...pins.map(p=>p.x))-Math.min(...pins.map(p=>p.x))<14*u||
      Math.max(...pins.map(p=>p.y))-Math.min(...pins.map(p=>p.y))<14*u)return;
   center=[(x0+x1)/2,(y0+y1)/2];
   bounds={...bounds,center,size:[x1-x0,y1-y0],angleRad:0};
  }
  const swap=bounds.size[0]>bounds.size[1]&&!mini||bounds.size[0]<bounds.size[1]&&mini;
  const size=swap?bounds.size.slice().reverse():bounds.size.slice();
  let angleRad=bounds.angleRad+(swap?Math.PI/2:0);
  const x=mark.x-bounds.center[0],y=mark.y-bounds.center[1];
  if(Math.cos(angleRad)*x+Math.sin(angleRad)*y<0)angleRad+=Math.PI;
  if(size[0]/u<14.3||size[0]/u>16.8||size[1]/u<15.6||size[1]/u>16.9)return;
  const simFamily=mini?'m13':wide?'p15v':newer?'p16':'p13';
  return {center,size,angleRad,heightMm:mini?2.23:1.72,simFamily,tray115:true,
   coversChips:mini||newer,package:'nano-SIM'};
 }
 function feedthrough(pins,u){
  let a,b,long=0;
  for(const p of pins)for(const q of pins){
   const dist=Math.hypot(p.x-q.x,p.y-q.y)/u;
   if(dist>long){a=p;b=q;long=dist;}
  }
  if(long<.81||long>1.13)return;
  const [p,q]=pins.filter(t=>t!==a&&t!==b);
  const short=Math.hypot(p.x-q.x,p.y-q.y)/u;
  if(short<.31||short>.61||Math.abs((a.x-b.x)*(p.x-q.x)+(a.y-b.y)*(p.y-q.y))>.076*u*u)return;
  return {angleRad:Math.atan2(b.y-a.y,b.x-a.x),size:[1.015*u,.50*u],heightMm:.449,
   endPads:[String(a.name),String(b.name)],package:'0402'};
 }
 function passive(style,bounds,pins,u){
  const [p,q]=pins,step=Math.hypot(p.x-q.x,p.y-q.y)/u;
  if(step<.17||step>2.4)return;
  const [l,w,code]=step<.235?[.25,.125,'008004']:step<.373?[.4,.2,'01005']:
   step<.592?[.6,.30,'0201']:step<.881?[1,.5,'0402']:step<1.245?[1.6,.8,'0603']:[2,1.25,'0805'];
  // Larger capacitors and ground spacers do not all share the same
  // aspect ratio. Limit both dimensions to the registered envelope.
  const size=[Math.min(Math.max(l,step*1.14)*u,bounds.size[0]*.958),Math.min(w*u,bounds.size[1]*.943)];
  const tall=style==='capacitor'||style==='chip-inductor';
  const fit={size,heightMm:Math.min(tall?.87:.38,size[1]/u*(tall?.929:.68)),package:code};
  if(style==='rectifier')fit.band=p.name==='K'?-1:q.name==='K'?1:0;
  return fit;
 }
 function fit(row,pins,bounds,u,net,c){
  const {style,count}=row;
  if(!bounds||row.bare||row.population==='not-fitted'||row.units!==u||count!==pins.length||
    pins.some(p=>!p.bbox||p.hole&&style!=='sim-deck'))return;
  if(style==='micro-btb')return ports.fit(row,pins,bounds,u);
  if(style==='rf-switch'){
   // Air, outer Loft. Two sides of the switched RF path and four shield
   // feet. A centre touch cannot identify which side is conducting.
   if(row.group!=='a17'||row.ref!=='J_ANT6_SW'||count!==6)return;
   const byPad=new Map(pins.map(p=>[Number(p.name),p]));
   if(![1,2,3,4,5,6].every(n=>byPad.has(n)))return;
   if(![3,4,5,6].every(n=>net(byPad.get(n))==='GND'))return;
   const a=byPad.get(1),b=byPad.get(2),span=Math.hypot(b.x-a.x,b.y-a.y)/u;
   if(Math.abs(span-1.532)>.06||!net(a)||!net(b)||net(a)===net(b)||[net(a),net(b)].includes('GND'))return;
   const angleRad=Math.atan2(a.y-b.y,a.x-b.x),co=Math.cos(angleRad),si=Math.sin(angleRad);
   for(let n=3;n<=6;n++){
    const p=byPad.get(n),x=(p.x-bounds.center[0])/u,y=(p.y-bounds.center[1])/u;
    if(Math.abs(Math.abs(x*co+y*si)-.523)>.05||Math.abs(Math.abs(y*co-x*si)-.661)>.05)return;
   }
   return {size:[1.75*u,1.66*u],heightMm:.68,angleRad,package:'RF',coaxShield:true};
  }
  if(style==='sim-deck')return tray(row,bounds,pins,u);
  if(style==='feedthrough')return count===4?feedthrough(pins,u):undefined;
  if(count===2&&style!=='power-inductor'&&style!=='crystal')return passive(style,bounds,pins,u);
  const [l,w]=bounds.size.map(v=>v/u).sort((a,b)=>b-a);
  if(l<.2||w<.12||l>18.6||w>15.9)return;
  const size=bounds.size.map(v=>v*(count>30?.985:.948));
  if(style==='ic'){
   const balls=pins.filter(p=>p.copper?.[0]?.kind==='circle').length>=count*.63;
   const heightMm=count>1000?.89:count>300?.81:count>80?.68:count>19?.56:Math.min(.52,.29+w*.098);
   return {size,heightMm,terminalStyle:balls?'balls':'lands',terminalEvidence:'pad-shape'};
  }
  if(style==='dual-coil'||style==='power-inductor')return {size,heightMm:Math.min(.88,w*.56)};
  return {size,heightMm:style==='crystal'?.48:style==='mosfet'?.398:Math.min(.53,.24+w*.136)};
 }
 const api=Object.freeze({scoped,fit});
 root.NexoPopulation115=api;
 if(local)module.exports=api;
})(globalThis);
