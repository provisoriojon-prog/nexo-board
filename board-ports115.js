/* Physical sockets of the 13–17 drawings. Each entry is keyed by a
 * checked layout, reference, contact pattern and TOTAL lands. For example
 * H14/26 has 14 signal springs, four broad contacts and eight anchors.
 * The entries describe footprints rather than an inferred order code. */
(function(root){
 'use strict';
 const rows={
  m13:'J1:T8/16 J2039:A22/30 J2040:A22/30 J2042:H24/36 J2044:T10/16 J2046:R6/17 J2050:R22/34 J2052:K16/22 J2053:K16/22 J2055:R16/28 J2057:B6/12 J2059:D52/58 J2061:A38/46 J2063:P8/14 X2067:R14/26',
  i13:'J10000:B6/12 J10100:P8/14 J10200:A22/30 J10300:A22/30 J10700:K16/22 J10800:H24/36 J11000:K16/22 J11100:T10/16 J11200:A38/46 J11800:D52/58 JLAT:R14/26 JUAT1:R22/34 JUAT2:R16/28 J_AOA:R6/17 J_SIM_ARC:A22/30',
  p13:'J10000:B6/12 J10100:P8/14 J10200:A22/30 J10500:A46/54 J10600:H14/26 J10700:K16/22 J10800:H24/36 J11000:K16/22 J11100:K12/18 J11200:A44/52 J11800:D60/66 JLAT:R12/24 JUAT1:R22/34 JUAT2:R16/28 J_AOA:R6/17',
  i14:'J10400:B6/12 J10500:P20/26 J10600:A22/30 J10700:A22/30 J10900:A14/22 J11000:A26/34 J11100:K16/22 J11300:D28/34 J11500:C2/14 J11800:D48/54 JLAT:R14/26 JUAT1:R22/34 JUAT2:R12/24 J_SIM_ARC:A22/30',
  p14:'J10400:B6/12 J10500:P12/18 J10600:A22/30 J10700:A46/54 J10800:H14/26 J10900:K14/20 J11000:K26/32 J11100:K16/22 J11200:K16/22 J11300:A44/52 J11800:D50/56 JLAT:R12/24 JUAT1:R22/34 JUAT2:R16/28',
  i15:'J10200:B4/10 J10400:P20/26 J10500:A22/30 J10600:A22/30 J10900:C14/26 J11000:A32/40 J11100:K12/18 J11300:A44/52 J11500:C2/14 J11800:D48/54 JLAT:R14/26 JUAT1:R22/34 JUAT2:R16/28 J_SIM_ARC:A22/30',
  p15:'J10200:B6/12 J10300:T16/22 J10400:P24/30 J10500:A18/26 J10600:A22/30 J10700:A26/34 J10800:H16/28 J10900:K14/20 J11000:A32/40 J11100:K12/18 J11300:A52/60 J11800:D50/56 J1600:W18/44 JLAT:R12/24 JUAT1:R28/40 JUAT2:R8/19',
  p15v:'J10200:B6/12 J10300:T16/22 J10400:P24/30 J10500:A18/26 J10600:A22/30 J10700:A26/34 J10800:H16/28 J10900:K14/20 J11000:A32/40 J11100:K12/18 J11300:A52/60 J11800:D50/56 J1000:W18/44 JLAT:R12/24 JUAT1:R28/40 JUAT2:R8/20',
  e16:'J10400:B6/12 J10500:P20/26 J10600:A22/30 J10900:A14/22 J11000:A26/34 J11100:K16/22 J11300:A30/38 J11500:C2/14 J11800:D48/54 JLAT:R14/26 JUAT1:R22/34 JUAT2:R12/24 J_SIM_ARC:A22/30',
  i16:'J10200:B4/10 J10300:C12/24 J10301:C2/14 J10400:P20/26 J10500:A22/30 J10600:A22/30 J10900:A14/22 J11000:C26/38 J11100:C10/22 J11300:A42/50 J11800:Q48/54 JLAT:F12/34 JUAT1:F20/40 JUAT2:F12/34 J_SIM_ARC:A22/30',
  p16:'J10200:B6/12 J10300:C12/24 J10301:C2/14 J10400:P24/30 J10500:A20/28 J10600:A44/52 J10800:H16/28 J10900:C14/26 J11000:C26/38 J11100:C10/22 J11300:A50/58 J11800:Q52/58 JLAT:F16/38 JUAT1:R22/34 JUAT2:R12/24',
  a17:'J_BATTERY:B4/10 J_BG:A30/38 J_BUTTON:C2/14 J_DISPLAY:Q52/58 J_DOCK:A32/40 J_FCAM:C16/28 J_FDEPTH:A24/32 J_LAT1:F6/28 J_LAT2:F10/32 J_RCAM_W:A22/30 J_SENSOR:C10/22 J_TRITIUM:C12/24 J_UAT1:F10/32 J_UAT2:F6/28 J_UAT3:C4/16',
  i17:'J200:A42/50 J201:A22/30 J202:F12/34 J203:B4/10 J204:P20/26 J205:F20/40 J206:C2/14 J207:F12/34 J208:A16/24 J209:A22/30 J210:C12/24 J211:C18/30 J212:A22/30 J3219:C8/20 J3220:Q52/58',
  p17:'J_BATT:B6/12 J_BUTTON:C2/14 J_DISPLAY:Q52/58 J_DOCK:Q64/70 J_FCAM:C16/28 J_FDEPTH:C22/34 J_IRONMAN:P8/14 J_LAT:F16/36 J_RDEPTH:H16/28 J_SENSOR:C14/26 J_SWIDE:A18/26 J_TELE:A22/30 J_TRITIUM:C10/22 J_WIDE:A20/28'
 };
 const families={
  A:['mk',.65],H:['mk-power',.65],K:['bk13-gold',.73],T:['at',.62],
  D:['display',.60],Q:['staggered',.56],R:['mm3531',.72],F:['mm3729',.68],
  W:['mm3631',.72],B:['battery',.65],P:['charging',.66],C:['bm55',.55]
 };
 const aliases={x13:'p13',x17:'p17',v17:'e16',e17:'e16',k16:'p16',z16:'p16'};
 const tables={};
 for(const [group,names] of Object.entries(rows)){
  tables[group]=new Map();
  for(const descriptor of names.split(' ')){
   const [,name,code,contacts,lands]=/^(.+):([A-Z])(\d+)\/(\d+)$/.exec(descriptor);
   tables[group].set(name,{code,contacts:+contacts,lands:+lands});
  }
 }
 function fit(row,pins,bounds,u){
  const {group,ref}=row;
  const cfg=tables[aliases[group]||group]?.get(ref);
  if(!cfg||!bounds||pins.length!==cfg.lands||pins.some(p=>!p.bbox||p.hole)||
     new Set(pins.map(p=>p.id)).size!==pins.length)return;
  const {code,contacts}=cfg,[style,heightMm]=families[code];
  const turn=bounds.size[0]<bounds.size[1],size=turn?[bounds.size[1],bounds.size[0]]:bounds.size;
  const angleRad=bounds.angleRad+(turn?Math.PI/2:0),cos=Math.cos(angleRad),sin=Math.sin(angleRad);
  const [l,w]=size.map(v=>v/u);
  if(l<2.7||l>13.9||w<1.36||w>3.52||!Number.isFinite(l*w))return;
  const lands=pins.map(p=>{
   const x=(p.x-bounds.center[0])/u,y=(p.y-bounds.center[1])/u;
   const width=(Math.abs(cos)*(p.bbox[2]-p.bbox[0])+Math.abs(sin)*(p.bbox[3]-p.bbox[1]))/u;
   return {x:cos*x+sin*y,y:cos*y-sin*x,width,n:String(p.name),id:p.id};
  });
  if(lands.some(p=>Math.abs(p.x)>l*.534||Math.abs(p.y)>w*.554))return;
  const high=code==='P'||code==='B',bridged=code==='H'||code==='C';
  // Coil and battery footprints have intentional numbering gaps. The
  // wider blades lie on opposite rails, with either two or four sense
  // contacts on battery sockets. The Air bridge uses A/B pin labels.
  const rowPins=lands.filter(p=>{
   if(high)return Math.abs(p.y)>.3&&Math.abs(p.x)<l/2-.92&&(p.width>.8||p.width<.38);
   if(code==='W')return +p.n>=18&&+p.n<=35; // shield terminals use the outer rows
   if(ref==='J_BG')return /^[AB]\d+$/.test(p.n);
   return +p.n>0&&+p.n<=contacts+(bridged?4:0);
  });
  const blades=high?rowPins.filter(p=>p.width>.8):bridged?rowPins.filter(p=>+p.n>contacts):[];
  if(rowPins.length!==contacts+(bridged?4:0)||new Set(rowPins.map(p=>p.n)).size!==rowPins.length||
     blades.length!==(high?2:bridged?4:0))return;
  for(const sign of [-1,1]){
   const side=rowPins.filter(p=>p.y*sign>.036).sort((a,b)=>a.x-b.x);
   if(side.length*2!==rowPins.length||blades.filter(p=>p.y*sign>0).length*2!==blades.length)return;
   if(high&&!side.some(p=>Math.abs(p.x)<.41&&p.width>.8))return;
   if(code==='Q'&&side.filter(p=>Math.abs(p.y)<.36).length*2!==side.length)return;
   for(let i=1;i<side.length;i++){
    const step=side[i].x-side[i-1].x;
    if(!(step>(code==='Q'?.085:.175))||step>(high?2.1:bridged?.87:.47))return;
   }
  }
  const socket={style,contacts,series:115,height:heightMm,code,unitsPerMm:u,
   fingers:rowPins.map(p=>p.id),blades:blades.map(p=>p.id)};
  return {angleRad,size,heightMm,socket};
 }
 const api=Object.freeze({fit});
 root.NexoPorts115=api;
 if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(globalThis);
