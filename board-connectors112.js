/* Sockets verified per motherboard. The drawing and the WebGL
 * renderer consume the same parts. Names alone never turn test pads into sockets.
 * See docs/iphone-6-connectors.md for references and dimensional conventions. */
(function(root){
 'use strict';
 const model='iphone-6-motherboard';
 // [body, signal contacts, total PCB lands including hold-downs, height in mm]
 const parts={
  J2523:['battery',8,14,.90],
  J0802:['button',6,10,.66],J0801:['button',12,16,.66],
  J1817:['dock',36,42,.68],J1111:['camera',36,42,.67],
  J2118:['home',16,22,.66],J2019:['lcd',30,36,.66],
  J2401:['touch',46,50,.62],J2321:['rear',34,38,.62]
 };
 // N56 has its own touch, display, Home, dock and button sockets. The
 // last four/six lands on each footprint are brackets, not extra springs.
 const plusParts={
  J2523:['battery',6,12,.90,'RCPT-BATT-2BLADES-0.90'],
  J0801:['side',10,14,.65,'AA25D-S010VA1'],J0802:['button',6,10,.65,'505066-0610'],
  J1817:['dock',36,40,.68,'14-5859-036-201-829'],J1111:['camera',36,42,.67,'AA22L'],
  J2118:['home',16,20,.66,'BB35S-RB15-XA'],J2019:['lcd',36,42,.66,'20-5857-036-001-829'],
  J2401:['touch',54,58,.62,'AA21-S054VA1'],J2321:['rear',34,38,.62,'AA21-S034VA1']
 };
 const median=a=>{a.sort((x,y)=>x-y);return (a[(a.length-1)>>1]+a[a.length>>1])/2};
 function spec(board,name,count){
  if(count===12&&(
   /^iphone-6s(-plus)?-motherboard$/.test(board)&&name==='J2400'||
   /^iphone-7(-plus)?-motherboard(-variant-2)?$/.test(board)&&name==='J2201'))
   return {style:'battery',contacts:6,height:.85};
  if(count===10&&name==='J3200'&&/^iphone-(8(-plus)?-motherboard-variant-2|x-motherboard)$/.test(board))
   return {style:'compact',contacts:4,height:.65};
  const table=board===model?parts:board==='iphone-6-plus-motherboard'?plusParts:null;
  const r=table&&Object.hasOwn(table,name)&&table[name];
  if(r&&r[2]===count)return {style:r[0],contacts:r[1],height:r[3],partNumber:r[4]};
 }
 function evidence(board,name,c){
  if(board===model&&name==='J2523'&&c.pins?.length===14)
   return {source:'iphone-6-schematic-646d80f6',page:25,population:'specified',kind:'fpc',partNumber:'RCPT-BATT-2BLADES-0.90',confidence:'high'};
 }
 // The ends of the solder mask are longer than a chip body. Use the centres
 // of adjacent lands in a row instead. Require agreement across distinct FPCs.
 function scale(data,source,pins){
  // The Plus has different hold-downs and contact counts.
  const plus=source==='iphone-6-plus-motherboard'&&data.source?.sha256==='f47246b221484381339713b99b82433fafe1e8f0250f56e9acdea80344909976';
  if((source!==model&&!plus)||data.nexusComposition)return;
  const samples=[],examples=[];
  for(const c of data.components||[]){
   const name=String(c.sourceComponentName||c.name).toUpperCase(),count=c.pins?.length;
   const s=spec(source,name,count);
   if(!s||s.contacts<12)continue;
   const row=new Map(pins(c).map(p=>[Number(p.name),p])),step=[];
   for(let i=1;i<=s.contacts-2;i++){
    const a=row.get(i),b=row.get(i+2);
    if(a&&b)step.push(Math.hypot(a.x-b.x,a.y-b.y));
   }
   if(step.length===s.contacts-2&&step.every(n=>n>=315&&n<=385)){
    samples.push(median(step));examples.push({component:name,package:'0.35 mm'});
   }
  }
  if(samples.length<4)return;
  const pitch=median(samples),spread=Math.max(...samples.map(n=>Math.abs(n/pitch-1)));
  if(spread>.04)return;
  const units=plus&&Math.abs(pitch-350)<3?1000:Math.round(pitch/.35);
  return {unitsPerMm:units,source:'connector-pitch',estimated:true,confidence:'medium',
   sampleCount:samples.length,families:samples.length,relativeSpread:spread,examples,
   reason:'Escala estimada pelo passo dos contatos de conectores de 0,35 mm.'};
 }
 function orient(shape){
  // The recorded angle of a battery connector runs across the two blades.
  if(shape.size[0]<shape.size[1]){
   shape.size.reverse();shape.angleRad+=Math.PI/2;
  }
 }
 function match(board,name,pins,shape){
  const type=spec(board,name,pins.length);
  if(!type||pins.some(p=>p.hole||!p.bbox))return;
  const numbers=new Set(pins.map(p=>Number(p.name)));
  for(let n=1;n<=pins.length;n++)if(!numbers.has(n))return;
  const [l,w]=shape.size[0]<shape.size[1]?shape.size.slice().reverse():shape.size;
  const a=shape.angleRad+(shape.size[0]<shape.size[1]?Math.PI/2:0);
  const row=localPads(pins,...shape.center,Math.cos(a),Math.sin(a)).filter(p=>p.n<=type.contacts);
  if(row.some(p=>Math.abs(p.y)<w*.23||Math.abs(p.y)>w*.55||Math.abs(p.x)>l*.46||!(p.w>0&&p.d>0)))return;
  for(const k of sides){
   const half=row.filter(p=>k*p.y>0);
   if(half.length!==type.contacts/2)return;
   if(type.style==='battery'&&half.filter(p=>Math.abs(p.x)>l*.1).length!==2)return;
   if(type.style==='battery'&&half.some(p=>Math.abs(p.x)>l*.23))return;
  }
  if(type.style==='battery'&&sides.some(k=>row.filter(p=>p.x*k>l*.1).length!==2))return;
  if(!['battery','compact'].includes(type.style)){
   const step=(Math.max(...row.map(p=>p.x))-Math.min(...row.map(p=>p.x)))/(type.contacts/2-1);
   if(step<w*.09||step>w*.24)return;
  }
  return type;
 }
 const resin='#20232d',edge='#2b2f3a',well='#10131b',nickel='#c9c8c1',gold='#d49a40',bright='#ecc272',solder='#b8b9b8';
 const sides=[-1,1];
 function localPads(pins,cx,cy,cos,sin){
  return pins.map(p=>{
   const b=p.bbox,dx=p.x-cx,dy=p.y-cy;
   const width=b?b[2]-b[0]:0,height=b?b[3]-b[1]:0;
   return {n:Number(p.name),id:p.id,x:dx*cos+dy*sin,y:-dx*sin+dy*cos,
    w:Math.abs(width*cos)+Math.abs(height*sin),d:Math.abs(width*sin)+Math.abs(height*cos)};
  });
 }
 function build({plan,part,pins,length:l,width:w,h,base,cx,cy,cos,sin}){
  const {style,contacts}=plan.socket;
  const pads=localPads(pins,cx,cy,cos,sin);
  const shell=(x,y,a,b,z,t,col=resin)=>part('shell','plastic',col,x,y,a,b,h*t,base+h*z,true);
  const metal=(x,y,a,b,z,t,col,id)=>part('finger','contact',col,x,y,a,b,h*t,base+h*z,false,id);
  // Each land gets exactly one solder foot, including the grounded brackets.
  for(const p of pads)metal(p.x,p.y,p.w*.81,p.d*.86,0,.115,solder,p.id);
  if(style==='compact'){
   // J3200 has asymmetric signal and power pads, no through-blades.
   shell(0,0,l*.92,w*.82,.012,.18,well);
   shell(0,0,l*.51,w*.185,.17,.72,edge);
   for(const k of sides){
    shell(k*l*.411,0,l*.076,w*.845,.035,.865);
    shell(0,k*w*.376,l*.82,w*.128,.05,.917);
    shell(k*l*.238,0,l*.049,w*.735,.14,.779);
    const side=pads.find(p=>p.n>8&&p.x*k>0);
    metal(k*l*.432,0,l*.036,w*.745,.085,.89,gold,side?.id);
    for(const j of sides){
     const corner=pads.find(p=>p.n>4&&p.n<=8&&p.x*k>0&&p.y*j>0);
     metal(k*l*.352,j*w*.391,l*.175,w*.070,.43,.551,bright,corner?.id);
     metal(k*l*.308,j*w*.355,l*.047,w*.163,.046,.947,nickel,corner?.id);
    }
   }
   for(const p of pads.filter(p=>p.n<=4)){
    const j=Math.sign(p.y);
    metal(p.x,p.y,p.w*.74,p.d*.87,.065,.314,gold,p.id);
    part(j>0?'springUp':'springDown','contact',bright,p.x,j*w*.227,p.w*.72,w*.264,h*.72,base+h*.157,false,p.id);
   }
   return pads.length;
  }
  if(style==='battery'){
   // Two open windows around an insulated bridge. The PCB can be seen
   // through the frame. There is no floor under either blade.
   const small=contacts===6,bridge=small ? .084 : .148;
   for(const k of sides){
    shell(0,k*w*.432,l*.979,w*.122,.01,.93);
    shell(0,k*w*.351,l*.945,w*.086,.04,.56,well);
    shell(0,k*w*.335,l*.512,w*.172,.03,.97,edge);
    shell(0,k*w*.421,l*.158,w*.102,.06,.88,resin);
    shell(k*l*.437,0,l*.102,w*.82,.01,.86);
    shell(k*l*.403,0,l*.064,w*.257,.02,.66,edge);
    // Bent nickel end caps, centre latch and return tabs.
    const side=pads.find(p=>p.n>contacts&&p.x*k>0&&Math.abs(p.y)<w*.12);
    metal(k*l*.482,0,l*.028,w*(small?.53:.805),.025,.88,nickel,side?.id);
    metal(k*l*.459,0,l*.064,w*.210,.25,small?.568:.724,nickel,side?.id);
    metal(k*l*.435,0,l*.018,w*.190,.2,.55,'#878887',side?.id);
    for(const j of sides){
     const anchor=pads.find(p=>p.n>contacts&&p.x*k>0&&p.y*j>w*.12);
     shell(k*l*.402,j*w*.339,l*.088,w*.171,.02,.91);
     metal(k*l*(small?.416:.444),j*w*.394,l*(small?.054:.091),w*.039,.08,.886,nickel,anchor?.id);
     if(!small)metal(k*l*.403,j*w*.388,l*.022,w*.046,.035,.927,nickel,anchor?.id);
    }
    // Opposing power contacts share a flat, continuous blade.
    const ends=pads.filter(p=>p.n<=contacts&&k*p.x>l*.10);
    const x=ends.reduce((v,p)=>v+p.x,0)/ends.length;
    metal(x,0,l*.032,w*.641,.28,.52,gold);
    metal(x,0,l*.029,w*.542,.784,.037,bright);
    for(const p of ends){
     const j=Math.sign(p.y);
     metal(p.x,j*w*.374,l*.028,w*.263,.10,.17,gold,p.id);
     metal(p.x,j*w*.304,l*.032,w*.086,.18,.63,bright,p.id);
     metal(p.x,j*w*.317,l*.026,w*.104,.661,.353,bright,p.id);
     if(small)metal(p.x,j*w*.412,l*.023,w*.157,.22,.801,gold,p.id);
    }
   }
   shell(0,0,l*bridge,w*.627,.012,.185,well);
   shell(0,0,l*bridge*.97,w*.17,.17,.739,edge);
   for(const k of sides){
    shell(0,k*w*.24,l*bridge*1.04,w*.066,.12,.867);
    for(const j of sides)shell(k*l*bridge*.441,j*w*.155,l*.017,w*.142,.15,.66);
   }
   for(const p of pads.filter(p=>p.n<=contacts&&Math.abs(p.x)<=l*.1)){
    const j=Math.sign(p.y);
    metal(p.x,j*w*.371,l*.014,w*.292,.092,small?.936:.172,gold,p.id);
    part(j>0?'springUp':'springDown','contact',bright,p.x,j*w*.154,l*.031,w*.133,h*.66,base+h*.19,false,p.id);
   }
   return pads.length;
  }
  const button=style==='button',fine=style==='touch'||style==='rear'||style==='side',home=style==='home',camera=style==='camera';
  const row=pads.filter(p=>p.n<=contacts),a=Math.min(...row.map(p=>p.x)),b=Math.max(...row.map(p=>p.x));
  const pitch=(b-a)/(contacts/2-1),span=b-a+pitch*1.20,mid=(a+b)/2;
  const deep=w*(fine?.838:.809),rim=deep*.129,island=deep*(button?.19:camera?.22:style==='lcd'?.262:.178);
  const total=l*(fine?.974:.954),rail=total*.5;
  // The socket is narrower than the solder lands. Its mating slot is recessed.
  shell(mid,0,span+pitch*.38,deep,.01,.158,well);
  shell(mid,0,span+pitch*.15,island,.14,.70,edge);
  for(const k of sides){
   shell(0,k*(deep-rim)/2,total,rim,.025,.936);
   const end=k>0?b+pitch*.60:a-pitch*.60,len=rail-k*end,x=end+k*len/2;
   if(button){
    // Real through openings between the contact block and each end stop.
    shell(end+k*len*.19,0,len*.39,deep*.866,.018,.965);
    shell(k*(rail-len*.151),0,len*.306,deep*.86,.018,.939);
    for(const j of sides){
     shell(x,j*deep*.318,len*.932,deep*.245,.015,.973,edge);
     shell(end+k*len*.402,j*deep*.185,len*.172,deep*.114,.07,.80);
     shell(k*(rail-len*.266),j*deep*.19,len*.16,deep*.097,.07,.80);
    }
    metal(end+k*len*.548,0,len*.049,deep*.49,.18,.49,bright);
    metal(end+k*len*.548,0,len*.077,deep*.22,.41,.30,gold);
   }else{
    shell(x,0,len*1.02,deep*.814,.015,.312,well);
    shell(end+k*pitch*.24,0,pitch*.51,deep*.823,.209,.729);
    shell(k*(rail-pitch*.33),0,pitch*.77,deep*.915,.025,.96,edge);
    shell(x,0,len*.72,deep*.417,.27,fine?.445:.302,resin);
    for(const j of sides)shell(x,j*deep*.385,len*.994,deep*.237,.14,.838);
    const tip=pads.find(p=>p.n>contacts&&k*p.x>0&&Math.abs(p.y)<w*.12);
    metal(k*(rail-pitch*.077),0,pitch*.26,deep*(camera?.76:.69),.06,.87,fine?nickel:'#af9b7e',tip?.id);
    if(tip)metal(tip.x,tip.y,tip.w*.51,tip.d*.73,.043,.34,nickel,tip.id);
   }
  }
  for(const p of pads){
   const j=Math.sign(p.y),k=Math.sign(p.x);
   if(p.n>contacts){
    if(Math.abs(p.y)<w*.12)continue;
    const x=k*Math.min(rail-pitch*.32,Math.abs(p.x));
    const y=j*deep*.414,finish=button?bright:camera||home?nickel:gold;
    metal(p.x,p.y,p.w*.58,p.d*.94,.055,.205,finish,p.id);
    metal(x,y,pitch*(button?.58:.82),deep*.148,.091,.907,finish,p.id);
    metal(x-k*pitch*.22,j*deep*.459,pitch*.96,deep*.067,.75,.257,finish,p.id);
    if(camera||home||button)metal(x-k*pitch*.43,j*deep*.354,pitch*.21,deep*.17,.45,.543,finish,p.id);
    continue;
   }
   const finger=pitch*(button?.54:.51),tail=pitch*.39;
   const tip=j*(island*.5+deep*.024),heel=j*(deep*.5-rim*.42);
   metal(p.x,p.y,tail,p.d*.99,.031,.165,gold,p.id);
   metal(p.x,heel,tail,deep*.094,.08,.72,gold,p.id);
   part(j>0?'springUp':'springDown','contact',fine&&style!=='rear'?'#d3bf93':bright,p.x,(tip+heel)/2,
    finger,Math.abs(heel-tip),h*.72,base+h*.157,false,p.id);
  }
  return pads.length;
 }
 const api=Object.freeze({match,evidence,scale,orient,build,localPads});
 if(typeof module!=='undefined'&&module.exports)module.exports=api;
 if(root)root.NexoConnectors112=api;
})(typeof window!=='undefined'?window:null);
