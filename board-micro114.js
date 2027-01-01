// The same local geometry is used for the component drawing and the two
// WebGL finishes. All centre lines are in board coordinates. Heights are
// estimates in mm. The relation to the original pin never changes.
import {supply,staggered,tray} from './board-sockets115.js';
const tin='#bfc3c5',gold='#e1b657',bright='#eed18b',ink='#191d29',resin='#303846',sides=[-1,1];
function land(p,{cx,cy,cos,sin}){
 const x=p.x-cx,y=p.y-cy,b=p.bbox,w=b[2]-b[0],d=b[3]-b[1];
 return {x:x*cos+y*sin,y:y*cos-x*sin,w:Math.abs(cos)*w+Math.abs(sin)*d,
  d:Math.abs(sin)*w+Math.abs(cos)*d,n:+p.name,id:p.id};
}
function feet(params){
 const {pins,part,h}=params,lands=pins.map(p=>land(p,params));
 const z=Math.min(.074,h*.122);
 for(const p of lands)part('termination','metal',tin,p.x,p.y,p.w*.9,p.d*.89,z,0,false,p.id);
 return lands;
}
// The larger RF shields end in a drawn U. A recessed central ground strip,
// matching rows and hold-downs are distinct from the signal contacts.
function coaxRows(params,lands){
 const {part,length:l,width:w,h,base,plan:{socket:{style,contacts}}}=params;
 const wide=style==='mm3729',short=style==='mlf';
 const signal=lands.filter(p=>p.n<=contacts);
 const half=Math.max(...signal.map(p=>Math.abs(p.x)))+w*(wide?.092:.122);
 const rim=w*(wide?.094:.090),outer=l*.449,reach=outer-half;
 part('shell','plastic',ink,0,0,l*.906,w*.802,h*.237,base,true);
 part('shell','plastic','#374151',0,0,l*.79,w*.655,h*.17,base+h*.222,true);
 for(const sign of sides){
  part('shell','plastic','#1b2130',0,sign*w*.337,2*half,w*.115,h*.657,base+h*.222,true);
  const x=sign*(outer-rim*.5);
  part('shell','metal',tin,x,0,rim,w*.731,h*.844,base+h*.139,true);
  part('finger','contact','#b38f49',x-sign*rim*.48,0,rim*.19,w*.537,h*.557,base+h*.311);
  for(const side of sides){
   part('shell','metal','#ced0d2',sign*(half+reach*.46),side*w*.331,reach*.99,w*.096,h*.819,base+h*.167,true);
   part('finger','contact',gold,sign*(half+reach*.326),side*w*.233,reach*.53,w*.045,h*.38,base+h*.315);
  }
 }
 if(wide){
  part('shell','plastic','#222937',0,0,half*2.06,w*.433,h*.254,base+h*.34,true);
  part('finger','metal','#c2c1b7',0,0,l*.746,w*.026,h*.463,base+h*.426);
  const tabs=lands.filter(p=>p.n>contacts&&Math.abs(p.y)<.05*w&&Math.abs(p.x)<.4*l);
  for(const t of tabs)part('finger','contact',gold,t.x,0,t.w*.95,w*.039,h*.411,base+h*.518,false,t.id);
 }else{
  part('shell','plastic','#434a59',0,0,half*1.69,w*.244,h*.487,base+h*.354,true);
  part('shell','plastic','#151c28',0,0,half*1.43,w*.116,h*.13,base+h*.72);
  const n=short?1:contacts>14?3:2;
  for(const k of sides)for(let i=1;i<=n;i++)
   part('finger','contact',i===1?bright:tin,k*i*half*.593/n,0,w*.045,w*.061,h*.303,base+h*.595);
 }
 for(const p of signal){
  const sign=Math.sign(p.y),width=p.w*(wide?.71:.932);
  if(wide){
   part('finger','contact',bright,p.x,sign*w*.242,width*.64,w*.03,h*.53,base+h*.178,false,p.id);
   part('finger','contact',gold,p.x,sign*w*.119,width,w*.048,h*.352,base+h*.57,false,p.id);
  }else{
   part('finger','metal',tin,p.x,sign*w*.224,width,w*.153,h*.523,base+h*.249,false,p.id);
   part(sign>0?'springUp':'springDown','contact',bright,p.x,sign*w*.208,width*.84,w*.143,h*.496,base+h*.438,false,p.id);
  }
 }
}
// The 16-way mmWave receptacle uses two staggered rows in a shield.
// Each round tip remains selectable with the same pin as its solder foot.
function mmWave(params,lands){
 const {part,length:l,width:w,h,base}=params;
 part('shell','plastic','#212632',0,0,l*.936,w*.885,h*.276,base,true);
 part('shell','plastic','#443e37',0,0,l*.877,w*.721,h*.159,base+h*.263,true);
 part('shell','plastic','#252c37',0,0,l*.591,w*.934,h*.294,base+h*.367,true);
 part('shell','plastic','#465165',0,0,l*.423,w*.147,h*.32,base+h*.571,true);
 for(const side of sides){
  part('shell','metal',tin,side*l*.468,0,l*.046,w*.83,h*.79,base+h*.169,true);
  part('finger','contact',gold,side*l*.432,0,l*.029,w*.505,h*.443,base+h*.398);
  for(const k of sides){
   part('shell','metal','#d5d3cf',side*l*.381,k*w*.401,l*.197,w*.087,h*.811,base+h*.172,true);
   part('finger','contact','#ac8947',side*l*.374,k*w*.341,l*.137,w*.034,h*.443,base+h*.439);
  }
 }
 for(const p of lands){
  if(params.plan.socket.series===115?!params.plan.socket.fingers.includes(p.id):p.n>16)continue;
  const sign=Math.sign(p.y),outer=Math.abs(p.y)>w*.209;
  const y=sign*w*(outer?.296:.135),diam=w*(outer?.081:.073);
  part('shell','plastic','#111826',p.x,y,diam*1.39,diam*1.71,h*.201,base+h*.635,true);
  part('finger','contact','#b9995b',p.x,y,diam*.795,diam*1.046,h*.431,base+h*.46,false,p.id);
  part('rfPin','contact',bright,p.x,y,diam*.827,diam*.827,h*.131,base+h*.855,false,p.id);
 }
}
// FPC receptacles. The tongue and end stamping are dimensioned from the
// actual run of terminals, not a fixed percentage of total connector length.
function receptacle(params,lands){
 const {part,length:l,width:w,h,base,plan:{socket:{style,contacts}}}=params;
 const tuner=style==='tuner';
 const coil=style==='apb7',battery=style==='battery'||coil,bk=style==='bk13';
 const gilded=style==='bk13-gold'||style==='bk11'||style==='bm57'||style==='bm55'||style==='mk-gold';
 const island=style==='at',haptic=style==='haptic',display=style==='display',mk=style==='mk'||style==='mk-power';
 const hirose=style==='bm28'||bk||gilded;
 const centre=style==='split-centre',double=centre||style==='dock-split';
 const power=style==='power'||style==='camera-power'||style==='mk-power'||style==='bk11'||style==='bm55'||double;
 const camera=style==='camera'||style==='camera-power';
 const fingers=params.plan.socket.fingers;
 const row=lands.filter(p=>fingers?fingers.includes(p.id):p.n<=contacts+(coil?1:power?4:0));
 const run=Math.max(...row.map(p=>Math.abs(p.x)+p.w*.5));
 const outer=l*.5-w*(hirose||mk||display?.019:haptic?.034:power?.029:.083);
 const wall=w*(battery?.058:double?.061:power?.085:hirose?.066:.073);
 const flank=w*(battery?.307:double?.323:hirose?.344:power?.365:.337);
 const stop=outer-wall*.5;
 const neck=Math.min(run+w*.054,outer-wall*1.65);
 const span=outer-neck;
 const spine=island?w*.174:haptic?w*.192:mk?w*.124:tuner?w*.201:battery||hirose?w*.128:double?w*.132:power?w*.234:camera?w*.153:w*.143;
 part('shell','plastic',ink,0,0,outer*2.008,2*flank+wall,h*.19,base,true);
 part('shell','plastic','#121721',0,0,2*(outer-wall),2*flank-wall,h*.089,base+h*.172);
 part('shell','plastic',resin,0,0,2*(neck-w*.02),spine,h*.709,base+h*.209,true);
 for(const k of sides){
  part('shell','plastic',resin,0,k*flank,2*neck,wall,h*.69,base+h*.163,true);
  const formed=battery||gilded||display?'contact':'metal',color=battery||gilded||display?gold:'#c6c9c9';
  // Raised end stops with the return folded down both side walls.
  part('shell',formed,color,k*stop,0,wall,flank*2+wall,h*.821,base+h*.146,true);
  part('shell','plastic',resin,k*(outer-span*.56),0,span*.774,flank*1.26,h*.54,base+h*.216,true);
  for(const side of sides){
   part('shell',formed,color,k*(neck+span*.466),side*flank,span*.959,wall,h*.84,base+h*.144,true);
   part('finger','contact',battery?bright:'#a9894d',k*(neck+wall*.363),side*(flank-wall*.658),
    wall*.812,wall*.623,h*.43,base+h*.426);
  }
  if(tuner){
   part('shell','plastic','#222939',k*(neck+span*.408),0,span*.82,w*.447,h*.195,base+h*.608,true);
   for(const side of sides)part('finger','contact',bright,k*(outer-wall*1.22),side*flank*.747,
    span*.246,w*.093,h*.519,base+h*.444);
  }else if(bk){
   // End clips on the 56-position dock connector include a second,
   // shorter folded contact inside the outer steel retainer.
   const tab=lands.find(p=>p.n>contacts&&Math.abs(p.y)<w*.1&&p.x*k>0);
   for(const side of sides)part('finger','contact',side<0?bright:gold,k*(neck+span*(.444+side*.127)),
    0,span*.173,w*.453,h*.552,base+h*.411,false,tab?.id);
   for(const side of sides)part('finger','metal',tin,k*(neck+span*.435),side*w*.251,
    span*.562,w*.054,h*.503,base+h*.427,false,tab?.id);
  }else if(haptic||mk||island||display){
   // Folded mounting ears on the camera and sensor variants. The mini
   // has a deeper central well and two large latching tabs on each end.
   const x=k*(neck+span*.493),y=haptic?.252:island?.284:.258;
   part('shell','plastic','#19212b',x,0,span*.77,w*y*1.73,h*.282,base+h*.522,true);
   for(const side of sides){
    const shoulder=lands.filter(p=>p.n>contacts+(power?4:0)&&p.x*k>0&&p.y*side>0)
     .sort((a,b)=>Math.abs(a.x)-Math.abs(b.x))[0];
    part('finger',formed,display?bright:tin,x,side*w*y,span*.637,w*(haptic?.104:.074),h*.57,base+h*.368,false,shoulder?.id);
    part('finger',formed,color,k*(neck+span*.218),side*w*y*.815,span*.145,w*y*.56,h*.557,base+h*.416,false,shoulder?.id);
    if(haptic)part('finger','metal','#dae0e4',x,side*flank,span*.702,wall*1.34,h*.191,base+h*.794,false,shoulder?.id);
   }
   if(display)part('finger','contact',gold,x,0,span*.647,w*.416,h*.173,base+h*.789,true);
   else if(island)part('shell','metal','#969ca6',k*(neck+span*.125),0,span*.67,w*.112,h*.249,base+h*.632,true);
   else part('shell','metal','#888e98',k*(neck+span*.771),0,span*.119,w*.389,h*.32,base+h*.572,true);
  }else if(hirose){
   part('finger','contact',gold,k*(neck+span*.445),0,span*.571,w*.53,h*.488,base+h*.474,true);
   part('finger','contact',bright,k*(neck+span*.344),0,span*.224,w*.445,h*.15,base+h*.847);
  }else if(camera){
   const tab=lands.find(p=>p.n>contacts&&Math.abs(p.y)<w*.1&&p.x*k>0);
   part('finger','metal','#e3dbcc',k*(neck+span*.447),0,span*.59,w*.2,h*.574,base+h*.36,false,tab?.id);
   part('finger','contact',gold,k*(neck+span*.408),0,span*.229,w*.178,h*.161,base+h*.796,false,tab?.id);
  }else if(battery){
   const terminal=lands.find(p=>p.n>contacts&&Math.abs(p.y)<w*.1&&p.x*k>0);
   part('finger','contact',bright,k*(stop-wall*.466),0,wall*.57,w*.179,h*.716,base+h*.253,false,terminal?.id);
   if(coil)for(const side of sides)
    part('finger','metal','#bdc4cb',k*(neck+span*.359),side*w*.151,span*.52,w*.133,h*.22,base+h*.637,false,terminal?.id);
   part('shell','plastic','#283244',k*(neck+span*.39),0,span*.7,w*.44,h*.226,base+h*.586,true);
  }else if(double){
   part('shell','plastic','#293349',k*(neck+span*.451),0,span*.707,w*.483,h*.289,base+h*.523,true);
   part('shell','plastic','#434f65',k*(neck+span*.214),0,span*.298,w*.294,h*.156,base+h*.704,true);
  }else if(!power){
   part('shell','plastic','#232b39',k*(neck+span*.344),0,span*.622,w*.42,h*.204,base+h*.61,true);
  }
 }
 for(const pad of row){
  const k=Math.sign(pad.y),blade=power&&(params.plan.socket.blades?.includes(pad.id)??(pad.n>contacts)),split=double&&blade||battery&&params.plan.socket.powerPads.includes(pad.n);
  // Each high-current land feeds two broad blades. The battery of
  // the SE 3 uses 2/3 for power even though the SE 2020 uses 1/4.
  // The offset sense terminals use one narrow spring each.
  const width=split?pad.w*.323:pad.w*(blade?.802:tuner?.92:.768);
  for(const dx of split?[-pad.w*.227,pad.w*.227]:[0]){
   const x=pad.x+dx;
   const inner=spine*.436,edge=flank-wall*.168;
   part('finger','contact',split||blade?'#e1a943':'#b59153',x,k*(Math.abs(pad.y)+edge)*.5,
    width*.883,Math.abs(pad.y)-edge+wall*.324,h*.618,base+h*.049,false,pad.id);
   part(k>0?'springUp':'springDown','contact',split||blade?bright:gold,x,k*(inner+edge)*.5,
    width,edge-inner,h*.702,base+h*.239,false,pad.id);
  }
 }
}
function reader(params,lands){
 const {part,length:l,width:w,h,base,plan}=params;
 const small13=plan.simFamily==='m13',mini=small13||plan.simFamily==='m12',pro=plan.simFamily==='p11',dual=plan.simFamily==='xm'||pro,floor=dual?.082:.496;
 const deck=dual?.18:.085,slot=1-floor-deck;
 const byName=new Map(lands.map(p=>[p.n,p.id]));
 const place=(shape,material,color,x,y,dx,dy,dz,z,hi=false,id=null)=>
  part(shape,material,color,l*(x-.5),w*(.5-y),l*dx,w*dy,h*dz,base+h*z,hi,id);
 // Leave space for the RF packages below the X / XS reader. Support posts
 // descend only at the perimeter, on the real solder positions.
 for(const p of lands)part('finger','metal',tin,p.x,p.y,p.w*.72,p.d*.73,(floor+deck)*h,.049,false,p.id);
 place('ic','body','#242a31',mini?.466:.511,.5,mini?.874:.913,.949,deck,floor,true);
 for(const y of [.046,.954]){
  place('shell','plastic','#353744',mini?.449:.514,y,mini?.816:.891,.038,slot*.86,floor+deck*.88,true);
  place('shell','metal','#b2b6b9',mini?.446:.508,y<.5?.021:.979,mini?.799:.856,.014,slot*.89,floor+deck*.765,true);
 }
 for(const x of mini?[.044,.886]:[.074,.95])place('shell','plastic','#1c212e',x,.5,.034,mini?.827:.896,slot*.84,floor+deck*.9,true);
 const rows=small13?[.317,.47,.623]:mini?[.329,.486,.643]:pro?[.269,.411,.553]:dual?[.27,.414,.558]:[.338,.493,.648];
 const xs=small13?[.343,.738]:mini?[.359,.747]:pro?[.378,.774]:dual?[.383,.786]:[.366,.728];
 const contacts=small13?[[14,13,12],[7,8,9]]:mini?[[8,4,2],[1,6,7]]:pro?[[7,9,11],[13,5,12]]:dual?[[8,3,2],[1,9,10]]:[[1,2,3],[5,6,7]];
 if(pro){
  place('shell','plastic','#252b3e',.582,.371,.238,.677,slot*.328,floor+deck*.951,true);
  place('shell','metal','#ccced1',.842,.922,.058,.134,slot*.134,1-slot*.307,true);
 }
 for(let i=0;i<3;i++){
  const y=rows[i];
  for(let j=0;j<2;j++){
   const x=xs[j],k=j?1:-1,id=byName.get(contacts[j][i]);
   place('shell','plastic','#101723',x,y,.204,.124,slot*.237,floor+deck*.937);
   place(j?'leaf':'leafReverse','contact',gold,x-k*.017,y,.22,.069,slot*.471,floor+deck+slot*.081,false,id);
   place('finger','contact',bright,x+k*.022,y,.063,.048,slot*.088,floor+deck+slot*.489,false,id);
  }
 }
 // Formed guide rail and eject spring beside the tray.
 place('shell','plastic','#141b25',.148,.494,.073,.726,slot*.55,floor+deck*.904,true);
 place('finger','metal',tin,.145,.432,.024,.551,slot*.196,floor+deck+slot*.44);
 place('finger','contact',gold,.176,.698,.068,.021,slot*.176,floor+deck+slot*.448,false,byName.get(small13?11:mini?3:pro?14:dual?6:8));
 place('sim-'+plan.simFamily,'steel','#c3c5c8',.5,.5,1,1,slot*.152,1-slot*.178,true);
}
export function microDetail(params){
 const {plan,part,length:l,width:w,h,base}=params,lands=feet(params);
 if(plan.packageStyle==='rf-flex'){
  part('ic','body','#51413a',0,0,l,w,h*.805,base+h*.166,true);
 }else if(plan.packageStyle==='sim-deck'&&plan.tray115&&plan.simFamily!=='m13')tray(params,lands);
 else if(plan.packageStyle==='sim-deck')reader(params,lands);
 else if(plan.socket.series===115&&['battery','charging'].includes(plan.socket.style))supply(params,lands);
 else if(plan.socket.style==='staggered')staggered(params,lands);
 else if(plan.socket.style==='mm3631')mmWave(params,lands);
 else if(['mm3729','mm3531','mlf'].includes(plan.socket.style))coaxRows(params,lands);
 else receptacle(params,lands);
 return lands.length;
}
