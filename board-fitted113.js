// Additional mounted shapes shared by the 2D assembly drawing and WebGL.
// No Three.js import here. A user opening only the bitmap never pays for it.
import {microDetail} from './board-micro114.js?v=115';
const tin='#bebfbd',gold='#dfb153';
const micro=new Set(['micro-btb','rf-flex','sim-deck']);
const special=new Set([...micro,'chip','dual-coil','feedthrough','common-mode','ferrite','tvs','rectifier','crystal','balun','rf-filter','mosfet','esd-array','nano-sim','rf-btb','wireless','coax','rf-switch']);
export const detailed=p=>special.has(p.packageStyle);
const signs=[-1,1];
function land(p,{cx,cy,cos,sin}){
 const x=p.x-cx,y=p.y-cy,b=p.bbox,w=b[2]-b[0],d=b[3]-b[1];
 return {x:x*cos+y*sin,y:y*cos-x*sin,w:Math.abs(cos)*w+Math.abs(sin)*d,d:Math.abs(sin)*w+Math.abs(cos)*d};
}
// Formed SIM cages in local coordinates. A mirrored board needs a reflected
// stamping (including the through holes), not an opaque mirrored artwork.
const readers={
 m13:{rows:[.317,.47,.623],left:.343,right:.738},
 p13:{rows:[.33,.485,.639],left:.241,right:.668},
 p15v:{rows:[.289,.438,.579],left:.264,right:.644},
 p16:{rows:[.308,.465,.623],left:.074,right:.601},
 se2:{rows:[.332,.472,.612],left:.426,mid:.663,right:.846},
 se3:{rows:[.298,.451,.603],left:.338,mid:.634,right:.804},
 x:{rows:[.338,.493,.648],left:.366,right:.728},
 xm:{rows:[.27,.414,.558],left:.383,right:.786},
 m12:{rows:[.329,.486,.643],left:.359,right:.747},
 p11:{rows:[.269,.411,.553],left:.378,right:.774},
 '6': {rows:[.342,.5,.658],left:.336,mid:.591,right:.783},
 '6s':{rows:[.327,.492,.657],left:.372,mid:.627,right:.806},
 '78':{rows:[.278,.421,.564],left:.381,mid:.605,right:.785}
};
export function simProfile(flipped=false,family='6'){
 const path=points=>points.map(([x,y])=>[flipped?.5-x:x-.5,.5-y]);
 const slots=[],{left,mid,right,rows}=readers[family];
 function window(x,y,w,h,r){
  const pts=[];
  for(let i=0;i<4;i++)for(let k=0;k<=4;k++){
   const a=(i+k/4)*Math.PI/2;
   pts.push([x+(i===0||i===3?1:-1)*(w/2-r)+r*Math.cos(a),y+(i<2?1:-1)*(h/2-r)+r*Math.sin(a)]);
  }
  slots.push(path(pts));
 }
 if(family==='m13'){
  const outline=path([[.026,.021],[.906,.021],[.932,.054],[.932,.156],[.989,.208],
   [.989,.754],[.944,.802],[.944,.947],[.86,.978],[.069,.978],[.069,.93],[.016,.93],[.016,.115]]);
  for(const y of rows)for(const x of [left,right])window(x,y,.147,.082,.037);
  window(.158,.377,.049,.359,.022);window(.16,.714,.075,.073,.026);
  window(.541,.879,.264,.022,.01);
  return [outline,...slots];
 }
 if(family==='p13'||family==='p15v'||family==='p16'){
  const modern=family==='p16',wide=family==='p15v';
  const outline=path(wide?
   [[.016,.039],[.037,.017],[.99,.017],[.99,.926],[.941,.966],[.212,.966],[.212,.82],[.052,.82],[.016,.786]]:
   [[.006,.117],[.023,.094],[.119,.094],[.119,.012],[.935,.012],[.935,.048],[.986,.048],
    [.986,.955],[.951,.955],[.951,.982],[.118,.982],[.118,.862],[.036,.862],[.006,.833]]);
  for(const y of rows)for(const x of modern?[left,.285,right,.82]:[left,right])
   window(x,y,modern?.118:wide?.139:.116,modern?.124:wide?.078:.066,modern?.028:.031);
  if(modern)window(.285,.777,.119,.057,.024);
  return [outline,...slots];
 }
 if(family==='se2'||family==='se3'){
  const se3=family==='se3';
  const outline=path([[.018,.021],[.935,.021],[.952,.049],[.988,.049],[.988,.829],
   [.926,.829],[.885,.859],[.885,.971],[.089,.971],[.062,.944],[.016,.944]]);
  for(const y of rows)for(const x of [left,right])window(x,y,se3?.119:.167,se3?.064:.09,se3?.031:.043);
  window(mid,rows[1],se3?.145:.151,.481,.037);
  window(se3?.127:.147,se3?.389:.408,.118,.143,.057);
  if(se3){
   window(.591,.893,.237,.022,.009);window(.579,.951,.222,.016,.007);
  }else{
   window(.14,.612,.155,.026,.011);window(.14,.788,.155,.026,.011);
   window(.658,.905,.216,.024,.01);
  }
  return [outline,...slots];
 }
 if(family==='m12'){
  // U1 steps back between the SIM signal group 6–8 and the adjacent J2.
  // Follow the outside of the mounting outline, including the angled corner.
  const outline=path([[.004,.942],[.004,.004],[.905,.004],[.935,.038],[.935,.151],
   [.997,.222],[.997,.399],[.951,.399],[.932,.421],[.932,.895],[.842,.996],
   [.048,.996],[.041,.985],[.041,.946]]);
  for(const y of rows)for(const x of [left,right])window(x,y,.147,.082,.038);
  window(.146,.377,.051,.382,.024);
  window(.169,.686,.087,.066,.027);
  window(.558,.89,.259,.022,.01);
  return [outline,...slots];
 }
 if(family==='p11'){
  const outline=path([[.011,.03],[.027,.012],[.878,.012],[.89,.037],[.963,.037],[.988,.061],
   [.988,.796],[.972,.826],[.793,.826],[.793,.98],[.179,.98],[.154,.959],[.012,.959]]);
  for(const y of rows)for(const x of [left,right])window(x,y,.153,.091,.044);
  window(.582,.371,.206,.626,.023);
  return [outline,...slots];
 }
 if(family==='xm'||family==='x'){
  const dual=family==='xm';
  const outline=path(dual?
   [[.036,.015],[.948,.015],[.986,.052],[.986,.843],[.889,.843],[.868,.864],
    [.868,.971],[.837,.99],[.045,.99],[.045,.877],[.026,.831],[.026,.048]]:
   [[.058,.018],[.893,.018],[.942,.044],[.963,.068],[.973,.128],[.973,.884],
    [.945,.929],[.903,.963],[.839,.979],[.149,.979],[.115,.952],[.06,.952],[.043,.912],[.043,.073]]);
  for(const y of rows)for(const x of [left,right])window(x,y,dual?.156:.142,dual?.09:.085,.042);
  if(!dual){
   window(.148,.362,.049,.358,.021);
   window(.157,.692,.081,.062,.026);
  }
  return [outline,...slots];
 }
 if(family==='6'){
  const outline=path([[.111,.022],[.957,.022],[.958,.092],[.986,.098],[.986,.175],
   [.956,.187],[.941,.273],[.941,.732],[.956,.817],[.986,.824],[.986,.915],
   [.958,.923],[.956,.978],[.118,.978],[.117,.772],[.138,.749],[.17,.744],
   [.177,.708],[.177,.596],[.156,.478],[.119,.329]]);
  for(const y of rows){
   for(const x of [left,right])window(x,y,.115,.073,.028);
   window(mid,y,.159,.115,.024);
  }
  return [outline,...slots];
 }
 const wide=family==='78';
 const outline=path(wide?
  [[.018,.026],[.87,.026],[.896,.05],[.949,.05],[.982,.088],[.982,.794],[.95,.84],
   [.862,.84],[.805,.865],[.788,.886],[.788,.97],[.104,.97],[.08,.955],[.018,.955]]:
  [[.03,.024],[.929,.024],[.965,.046],[.978,.093],[.978,.908],[.961,.968],[.87,.98],
   [.847,.963],[.155,.963],[.126,.981],[.026,.981],[.018,.948],[.018,.057]]);
 for(const y of rows)for(const x of [left,right])window(x,y,wide?.157:.126,.087,.041);
 window(mid,rows[1],wide?.139:.154,wide?.477:.466,.037);
 window(wide?.142:.139,wide?.36:.361,wide?.13:.106,wide?.139:.163,wide?.063:.031);
 if(wide){
  window(.15,.57,.155,.026,.011);
  window(.15,.84,.155,.026,.011);
  window(.588,.893,.212,.024,.01);
  window(.661,.933,.059,.029,.008);
 }
 return [outline,...slots];
}
function pads(params){
 const {pins,part,h}=params;
 for(const p of pins){
  const q=land(p,params);
  part('termination','metal',tin,q.x,q.y,q.w*.88,q.d*.88,h*.104,0,false,p.id);
 }
}
function sim(params){
 const {part,length:l,width:w,pins,plan,h,base}=params,flip=plan.reverse?-1:1;
 const f=plan.simFamily||'6',old=f==='6',se=f==='se2'||f==='se3',wide=f==='78'||se;
 const {rows,left,mid,right}=readers[f];
 const piece=(shape,mat,color,x,y,dx,dy,rise,z,hi=false,id=null,tilt=0)=>
   part(shape,mat,color,(x-.5)*l*flip,(.5-y)*w,l*dx,w*dy,rise*h,base+z*h,hi,id,tilt*flip);
 pads(params);
 piece('ic','body','#171c22',.49,.5,.955,.962,.127,.06,true);
 piece('ic','body','#101319',.54,.5,.8,.76,.06,.186);
 for(const y of [.066,.934]){
  piece('shell','plastic','#2c2b32',.51,y,.92,.065,.63,.17,true);
  // Keep the long rails out of the batch of tiny solder terminations.
  // Its longest member determines the detail needed while orbiting.
  piece('shell','metal','#a4a7ad',.51,y===.066?.023:.977,.82,.013,.64,.21,true);
 }
 piece('shell','plastic','#232630',.051,.50,.064,.878,.56,.19,true);
 for(const y of [...rows.map(y=>y-.077),rows[2]+.077])piece('shell','plastic','#30323b',.56,y,.675,.022,.216,.226);
 const contacts=new Map(pins.map(p=>[Number(p.name),p.id]));
 const [vcc,reset,clock,ground,aux,io,detect]=plan.readerPins||[1,2,3,5,6,7,8];
 for(let i=0;i<3;i++){
  const y=rows[i];
  piece('shell','plastic','#d3cfbf',mid,y,.086,.11,.166,.248);
  for(const k of signs){
   const id=contacts.get((k<0?[clock,reset,vcc]:[io,aux,ground])[i]),x=k<0?left:right;
   piece('finger','contact','#ab8648',mid+k*.043,y+(old?0:k*-.026),.059,.027,.124,.344,false,id);
   piece(k*flip>0?'leaf':'leafReverse','contact',gold,x-k*.034,y,.213,.065,.418,.294,false,id);
   piece('finger','contact','#ecd182',x+k*.022,y,.047,.042,.067,.636,false,id);
  }
 }
 if(old){
  // Eject spring with a single inclined span between the two stamped bends.
  for(const [x,y,dx,dy] of [[.068,.78,.011,.225],[.08,.679,.033,.014],[.092,.638,.012,.08],[.126,.603,.076,.014],[.075,.18,.013,.14]])
   piece('finger','contact','#c6a260',x,y,dx,dy,.099,.733);
  const dx=.085*l,dy=.378*w;
  piece('finger','contact','#c6a260',.115,.41,.013,Math.hypot(dx,dy)/w,.103,.733,false,null,Math.atan2(dx,dy));
 }else{
  // Tray detection spring. Pins are the original IDs, including the detector.
  const slotY=f==='se2'?.408:f==='se3'?.389:.36;
  piece('shell','plastic','#161a24',.139,slotY,.153,.183,.31,.21);
  for(const [x,y,dx,dy] of [[.119,.323,.013,.087],[.135,.36,.042,.012],[.151,.376,.014,.056]])
   piece('finger','contact','#deb765',x,y+slotY-.36,dx,dy,.094,.582,false,contacts.get(detect));
  if(wide){
   for(const y of [.57,.84])piece('shell','metal','#a7a9a4',.15,y,.151,.02,.087,.748);
   piece('shell','metal','#91918d',.827,.924,.091,.04,.12,.671);
  }
 }
 piece('sim-'+f,'steel',old?'#c2c1bb':'#bfc1c7',.5,.5,1,1,.119,.827,true);
 return pins.length;
}
function coax(params){
 const {part,length:l,width:w,pins,plan,h,base}=params,sw=plan.packageStyle==='rf-switch',d=w*(sw?.75:.79);
 pads(params);
 if(plan.coaxShield){
  const outer=w*.684;
  part('ic','body','#59585c',0,0,l*.922,w*.951,h*.353,base,true);
  part('shell','steel','#c6bda9',0,0,l*.88,w*.858,h*.108,base+h*.341);
  for(const pin of pins){
   const p=land(pin,params);
   const signal=+pin.name<3;
   part('termination','metal',signal?'#d8cdab':tin,p.x*.921,p.y*.932,p.w*.83,p.d*.81,h*.396,base+h*.061,false,pin.id);
   if(!signal)part('finger','steel','#d4d1c5',p.x*.965,p.y*.791,l*.168,w*.282,h*.104,base+h*.419);
  }
  part('rfPin','plastic','#252735',0,0,outer*.91,outer*.91,h*.122,base+h*.429);
  part('rfRing','steel','#dfd7bd',0,0,outer*1.151,outer*1.151,h*.282,base+h*.432,true);
  part('rfRing','steel','#dcdad8',0,0,outer,outer,h*.412,base+h*.578,true);
  part('rfPin','contact','#bf9651',0,0,outer*.316,outer*.316,h*.095,base+h*.524);
  return pins.length;
 }
 const id=pins.find(p=>String(p.name)==='1').id;
 part('shell','plastic',sw?'#e6e1cd':'#dbd9cf',0,0,l*.83,w*.91,h*.48,base,true);
 for(const i of signs)for(const j of signs)
  part('termination','metal',tin,i*l*.345,j*w*.35,l*.23,w*.285,h*.128,base+h*.4);
 part('rfPin','plastic','#1b1e29',0,0,d*.86,d*.86,h*.12,base+h*.47);
 part('rfRing','steel',sw?'#d5ceb6':'#d2b36a',0,0,d,d,h*.53,base+h*.47,true);
 part('rfPin','contact','#e7b94b',0,0,d*(sw?.442:.274),d*(sw?.442:.274),h*(sw?.142:.354),base+h*.58,false,id);
 return pins.length;
}
function receptacle(params){
 const {part,length:l,width:w,pins,plan,h,base}=params,rf=plan.packageStyle==='rf-btb';
 const electrical=pins.filter(p=>plan.electricalPads?plan.electricalPads.includes(+p.name):+p.name<=(rf?5:4));
 // On JLAT the contact row sits across the centre. The solder tails emerge
 // along only one edge. J3500 instead has two power contacts on each side.
 const shift=rf?-Math.sign(land(electrical[0],params).y)*w*.061:0;
 const dy=rf?.728:.9;
 pads(params);
 part('shell','plastic','#1b2133',0,shift,l*.96,w*dy,h*.25,base,true);
 for(const k of signs){
  part('shell','plastic','#434c63',0,shift+k*w*(dy-.09)*.5,l*.878,w*.1,h*.68,base+h*.225,true);
  part('shell','plastic','#394159',l*k*.423,shift,l*.099,w*(dy-.092),h*.674,base+h*.218,true);
  part('termination','metal','#c3c1ba',l*k*.439,shift,l*.067,w*(dy-.204),h*.13,base+h*.862,true);
  if(rf)part('finger','contact','#cdb785',0,shift+k*w*.304,l*.82,w*.021,h*.052,base+h*.893,true);
  else for(const sign of signs)part('termination','metal',tin,l*k*.358,sign*w*.398,l*.12,w*.108,h*.41,base+h*.518);
 }
 part('shell','plastic','#4c5368',0,shift,l*(rf?.61:.48),w*(rf?.34:.18),h*.566,base+h*.249,true);
 for(const pin of electrical){
  const {x,y}=land(pin,params);
  if(rf){
   part('finger','contact','#d9b662',x,shift,l*.055,w*.071,h*.115,base+h*.775,false,pin.id);
  }else{
   const s=Math.sign(y);
   part('finger','contact','#b68842',x,s*w*.22,l*.154,w*.196,h*.171,base+h*.3,false,pin.id);
   for(const k of signs)part('finger','contact',gold,x+k*l*.042,s*w*.208,l*.057,w*.151,h*.305,base+h*.447,false,pin.id);
   part('finger','contact','#e1b24b',x,s*w*.326,l*.153,w*.046,h*.22,base+h*.558,false,pin.id);
  }
 }
 return pins.length;
}
export function buildDetail(params){
 const {plan,pins,length:l,width:w,part,h,base}=params,s=plan.packageStyle;
 if(micro.has(s))return microDetail(params);
 if(s==='nano-sim')return sim(params);
 if(s==='coax'||s==='rf-switch')return coax(params);
 if(s==='rf-btb'||s==='wireless')return receptacle(params);
 if(s==='dual-coil'){
  pads(params);
  part('coil','body','#51555a',0,0,l,w,h*.922,base+h*.065,true);
  part('shell','plastic','#303439',0,0,l*1.006,w*1.006,h*.071,base+h*.078);
  const p=land(pins.find(p=>String(p.name)==='1'),params),q=Math.min(l,w)*.121;
  part('finger','metal','#a5a6a4',p.x*.74,p.y*.69,q,q,h*.018,base+h*.984);
 }else if(s==='chip'){
  // Body is visible but the visual reference does not identify a value.
  const end=l*.166;
  part('smd','body',plan.coating||'#5b6171',0,0,l*.745,w*.949,h*.943,base+h*.025,true);
  for(const pin of pins){
   const q=land(pin,params);
   part('termination','metal',tin,Math.sign(q.x)*(l-end)*.5,0,end,w,h,base,false,pin.id);
  }
 }else if(s==='feedthrough'){
  // Opposed end electrodes (1/3), independent side connections to ground
  // (2/4). The centres and orientation follow this particular PCB.
  part('smd','ceramic',Number(plan.componentId)%2?'#bda57c':'#a59072',0,0,l*.75,w*.95,h*.948,base+h*.026,true);
  for(const pin of pins){
   const p=land(pin,params),end=plan.endPads?plan.endPads.includes(String(pin.name)):Number(pin.name)===1||Number(pin.name)===3;
   part('termination','metal',tin,end?Math.sign(p.x)*l*.416:0,end?0:Math.sign(p.y)*w*.407,
     end?l*.168:l*.235,end?w:w*.186,h,base,false,pin.id);
  }
 }else if(s==='common-mode'){
  part('smd','body','#384251',0,0,l*.983,w*.96,h*.92,base+h*.04,true);
  for(const pin of pins){
   const p=land(pin,params);
   part('termination','metal',tin,Math.sign(p.x)*l*.361,Math.sign(p.y)*w*.326,l*.279,w*.347,h,base,false,pin.id);
  }
 }else if(s==='ferrite'||s==='tvs'||s==='rectifier'){
  const ferrite=s==='ferrite',t=ferrite?.204:.14;
  part('smd','body',plan.coating||(ferrite?'#424450':s==='tvs'?'#20212a':'#292833'),0,0,l*(ferrite?.66:.90),w*.962,h*.965,base,true);
  for(let i=0;i<2;i++)part('termination','metal',tin,signs[i]*l*(1-t)*.5,0,l*t,w,h*(ferrite?1:.43),base,false,pins[i].id);
  if(s==='rectifier'&&plan.band)part('termination','metal','#c4beb5',plan.band*l*.268,0,l*.105,w*.88,h*.04,base+h*.955);
 }else{
  const crystal=s==='crystal',red=s==='balun',filter=s==='rf-filter',feet=Math.min(.079,h*.23);
  for(const pin of pins){
   const p=land(pin,params);
   part('termination','metal',tin,p.x,p.y,p.w*.86,p.d*.86,feet,0,false,pin.id);
  }
  const color=crystal?'#c8beab':red?'#913939':filter?(plan.coating||'#555059'):'#242633';
  part('smd','body',color,0,0,l,w,h-feet*.6,feet*.6,true);
  if(crystal){
   part('termination','metal','#a9a8a1',0,0,l*.953,w*.953,h*.174,h*.787,true);
   part('termination','metal','#dddcd1',0,0,l*.874,w*.842,h*.156,h*.865,true);
  }
 }
 return pins.length;
}
