/* Solder land counts include shields, retention clips and power contacts.
 * Signal counts are the manufacturer contact rows on the actual socket.
 * Keep the distinction even where the board numbers the clips first. */
(function(root){
 'use strict';
 const base={
  J3200:['battery',4,10,.65,'B2B-BATT-RCPT'],
  J3500:['power',4,12,.65,'AA36D-S04VA1'],
  J3900:['camera',26,32,.65,'AA26DK-S026VA1'],
  J4000:['camera',26,32,.65,'AA26DK-S026VA1'],
  J4200:['sensor',18,24,.60,'BB35K-RA18-3A'],
  J4300:['power',10,18,.65,'AA36D-S010VA1'],
  J4500:['power',10,18,.65,'AA36D-S010VA1'],
  J4530:['sensor',18,24,.60,'BB35K-RA18-3A'],
  J4600:['camera',28,34,.65,'AA26DK-S028VA1'],
  J5700:['bm28',34,38,.60,'BM28P0.6-34DS/2-0.35V'],
  J5800:['camera',28,34,.65,'AA26DK-S028VA1'],
  J6400:['bm28',44,48,.60,'BM28P0.6-44DS-0.35V']
 };
 const upper=['mm3729',12,25,.78,'MM3729-2702A12'],lower=['mm3729',16,30,.78,'MM3729-2702A16'];
 const xs={
  ...base,J4300:['power',12,20,.65,'AA36D-S012VA1'],
  J6400:['bm28',44,48,.60,'BM28PS-44DS-2-0.35V'],
  JLAT_A:['mm3531',20,32,.72,'MM3531-2700A20'],
  J_UAT1:['mm3531',14,26,.72,'MM3531-2700A14'],
  J_UAT2:['mlf',6,17,.72,'MLF06']
 };
 const xr={
  J3200:base.J3200,J3500:base.J3500,J3900:base.J3900,
  J4200:['sensor',18,24,.60,'BB35AA-RA18-3A'],
  J4300:['power',14,22,.65,'AA38D-S014VA1'],
  J4500:base.J4500,J4530:base.J4530,
  J4600:['camera',28,34,.65,'AA28DK-S028VA1'],
  J5700:['camera',26,32,.65,'AA28DK-S026VA1'],
  J5800:['sensor',18,24,.60,'BB35AA-RA18-3A'],
  J6500:['bm28',40,44,.60,'BM28P0.6-40DS-2-0.35V'],
  J_PSIM_B2B:['bm28',10,14,.60,'BM28P0.6-10DS-0.35V'],
  JLAT_A:lower,JUAT_A:upper
 };
 // SE has a different battery pitch, two six-way tuner rows and the
 // older display/camera receptacles. No vendor PN is given with these maps.
 const se2={
  J1000:['power',14,22,.65],J1001:['camera',24,30,.65],J1002:['sensor',36,42,.6],
  J1004:['sensor',50,56,.6],J1005:['battery',4,10,.65],J1006:['sensor',40,46,.6],
  J1007:['sensor',24,30,.6],TUNFX:['tuner',6,10,.7]
 };
 const se3={J147:se2.J1000,J149:se2.J1001,J151:se2.TUNFX,J153:se2.J1002,
  J170:se2.J1004,J172:se2.J1005,J1744:se2.J1006,J1766:se2.J1007};
 const e11={
  J7000:['battery',4,10,.65,'B2B-BATT-HP-RCPT-2CP'],
  J7100:['battery',4,10,.65,'B2B-BATT-HP-RCPT'],
  J7200:base.J3900,J7400:['camera',22,28,.65,'AA26DK-S22VA2'],
  J7600:['camera',36,42,.65,'AA25DK-S36VA1'],
  J7700:['power',12,20,.65,'AA38D-S12VA1'],
  J7800:['camera-power',10,20,.65,'AA35DK-S010VA1'],
  J7900:['split-centre',16,26,.60,'BB35AB-RA16-3A'],
  J8000:base.J3900,J8100:['sensor',20,26,.60,'BB35K-RA20-3A'],
  J8200:['dock-split',34,44,.60,'BB35AF-RA34-3A'],
  J_UAT_K:['mm3531',18,30,.72,'MM3531-2700A18'],
  J_ARROW_R:xs.J_UAT2,J_LAT_K:['mm3531',10,21,.72,'MM3531-2700A10'],
  J_SIM_K:xr.J_PSIM_B2B
 };
 const pro={
  J7010:e11.J7000,J7200:xr.J5700,J7300:xr.J5700,J7400:e11.J7400,
  J7600:base.J4200,J7700:['camera-power',12,22,.65,'AA36DK-SVA1'],
  J7800:['power',10,18,.65,'AA38D-S10VA1'],J7830:xr.J4200,J7900:xr.J4600,
  J8000:['sensor',36,42,.60,'245858036211829'],
  J8100:['camera',20,26,.65,'AA28DK-20VA1'],
  J8200:['bk13',56,62,.80,'BK13P0.8-56DS2-0.35V'],
  JLAT:e11.J_LAT_K,JUAT:['mm3531',22,32,.72,'MM3531-2700A22']
 };
 // 12 and 12 Pro share a layout. J10600 and the mmWave jack are
 // mutually exclusive on the two photographed assemblies in this library.
 const twelve={
  J10000:['battery',4,10,.65,'APB4-RC-3A'],J10100:['apb7',8,14,.65,'APB7-RC-3A'],
  J10400:['mk',26,34,.65,'AA25MK-S026VA1'],J10500:['mk',44,52,.65,'AA27MK-S044-VA5'],
  J10700:['bk13-gold',16,22,.80,'BK13P0.8-16DS2-0.35V'],
  J10800:['at',18,24,.60,'BB35AT6-RA18-3A'],J10900:['at',12,18,.80,'BB35AT8-RA12-3A'],
  J11000:['bk13-gold',26,32,.80,'BK13P0.8-26DS2-0.35V'],
  J11100:['bk13-gold',12,18,.60,'BK13P0.6-12DS2-0.35V'],
  J11200:['mk',40,48,.65,'AA26MK-S040VA1'],J11500:['display',34,40,.60,'2089750341'],
  J11600:['at',18,24,.60,'BB35AT6-RA18-3A'],
  JUAT1:['mm3531',22,34,.72,'MM3531-2700A22'],JUAT2:['mm3531',8,19,.72,'MM3531-2700A08'],
  JLAT:['mm3531',22,34,.72,'MM3531-2700A22'],J_SIM_E:['bk13-gold',10,16,.80,'BK13P0.8-10DS2-0.35V']
 };
 const t12={...twelve,J_SMYR_E:['mm3631',16,40,.75,'MM3631-2701A16']};
 const tp={...twelve,J10600:['mk-power',14,26,.65,'AA25MH-S014VA1']};
 const tx={
  J10000:tp.J10000,J10100:tp.J10100,J10200:['mk',22,30,.65,'AA25MK-S022VA1'],
  J10500:tp.J10500,J10600:tp.J10600,J10700:tp.J10700,J10800:tp.J10800,
  J10900:tp.J10900,J11000:tp.J11000,J11100:['bk11',10,20,.60,'BK11P0.6-10DS6-0.35V'],
  J11200:['mk',48,56,.65,'AA26MK-S048VA1'],J11800:['display',52,58,.60,'2089750521'],
  JUAT1:tp.JUAT1,JUAT2:tp.JUAT2,JLAT:['mm3531',12,24,.72,'MM3531-2700A12'],
  J_SIM_E:['bm57',10,16,.60,'BM57P0.6-10DS-2-0.3V']
 };
 // Mini has no indexed parts list. Use measured lands and finish only.
 const tm={
  J2:['haptic',8,16,.85],J4:['mm3531',22,34,.72],J6:['mk',36,44,.65],
  J9:['battery',4,10,.65],J10:['display',50,56,.60],J14:['mk',22,30,.65],J15:['mk',22,30,.65],
  J10100:['apb7',8,14,.65],J10700:['bk13-gold',16,22,.8],J10800:['at',18,24,.6],
  J10900:['at',12,18,.8],J11000:['mk-gold',26,34,.65],J11100:['bk13-gold',12,18,.6],
  JUAT:['mm3531',22,34,.72],JUAT2:['mm3531',8,19,.72],J_SMYR_E:['mm3631',16,40,.75]
 };
 const tables={tm,t12,tp,tx,xq:{...base,JUAT1_E:upper,JLAT1_E:lower},xi:{...base,JUAT1_K:upper,JLAT1_K:lower},xs,xm:xs,xr,se2,se3,e11,epro:pro,emax:pro};
 function fit(row,pins,bounds,unit){
  const s=tables[row.key]?.[row.ref];
  if(!Array.isArray(s)||pins.length!==s[2]||!bounds||!Number.isFinite(unit)||unit<=0)return;
  const [style,contacts,,heightMm,partNumber=null]=s,labels=new Set(pins.map(p=>Number(p.name)));
  // JUAT on the Pro boards ends at 33/34. Positions 31 and 32
  // do not exist in either drawing.
  const skip=row.ref==='JUAT'&&s===pro.JUAT;
  // J10100 numbers the six fine terminals 1,2,4..7. The coil occupies
  // the two broad central lands 8 and 9, not the small solder anchors.
  const coil=style==='apb7',last=coil?9:contacts;
  for(let i=1;i<=pins.length;i++)if(!labels.has(skip&&i>=31?i+2:coil&&i>=3?i+1:i))return;
  const tall=bounds.size[0]<bounds.size[1],size=tall?bounds.size.slice().reverse():bounds.size.slice();
  const angleRad=bounds.angleRad+(tall?Math.PI/2:0),cos=Math.cos(angleRad),sin=Math.sin(angleRad);
  const [l,w]=size;
  if(!(l>0&&w>0)||pins.some(p=>!p.bbox||p.hole))return;
  const pts=pins.map(p=>{
   const x=p.x-bounds.center[0],y=p.y-bounds.center[1];
   return {x:cos*x+sin*y,y:cos*y-sin*x,n:+p.name};
  });
  if(pts.some(p=>!(Math.abs(p.x)<l*.525&&Math.abs(p.y)<w*.545)))return;
  for(const sign of [-1,1]){
   const side=pts.filter(p=>p.n<=last&&p.y*sign>0).sort((a,b)=>a.x-b.x);
   if(side.length!==contacts/2||side.some(p=>Math.abs(p.y)<w*(style==='mm3631'?.17:.26)))return;
   if(coil){
    if(side.filter(p=>p.n>=8).length!==1||side.some(p=>(p.n>=8)!==(Math.abs(p.x)<unit*.3)))return;
    const fine=side.filter(p=>p.n<8);
    if(fine.some(p=>Math.abs(p.x)/unit<.91||Math.abs(p.x)/unit>1.42)||
       !fine.some((p,i)=>i&&Math.abs((p.x-fine[i-1].x)/unit-.35)<.036))return;
    continue;
   }
   if(style==='battery'){
    const fine=row.key==='xq'||row.key==='xi'||row.key==='xs'||row.key==='xm'||row.key==='xr';
    if(Math.abs((side[1].x-side[0].x)/unit-(fine?.95:1.19))>.105)return;
   }else{
    for(let i=1;i<side.length;i++){
     const step=style==='split-centre'&&i===4?2.77:style==='bm57'?.30:.35;
     if(Math.abs((side[i].x-side[i-1].x)/unit-step)>.042)return;
    }
    if(style==='split-centre'||style==='dock-split'||style==='camera-power'||style==='mk-power'||style==='bk11'){
     const extra=pts.filter(p=>p.n>contacts&&p.n<=contacts+4&&p.y*sign>0);
     if(extra.length!==2||extra.some(p=>Math.abs(p.y)<w*.26||
       (style==='split-centre')!==(Math.abs(p.x)<Math.abs(side[0].x))))return;
    }
   }
  }
  const socket={style,contacts,partNumber,height:heightMm,series:114};
  if(style==='battery'||coil){
   socket.powerPads=coil?[8,9]:row.key==='se3'?[2,3]:[1,4];
   for(const pin of pins.filter(p=>Number(p.name)<=last)){
    const width=Math.abs(cos)*(pin.bbox[2]-pin.bbox[0])+Math.abs(sin)*(pin.bbox[3]-pin.bbox[1]);
    if(socket.powerPads.includes(+pin.name)!==(width>unit*.7))return;
   }
  }
  return {angleRad,size,partNumber,heightMm,socket};
 }
 const api=Object.freeze({fit});
 root.NexoPorts114=api;
 if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(globalThis);
