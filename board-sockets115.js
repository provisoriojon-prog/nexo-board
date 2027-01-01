// Physical details shared by the vector drawing and both 3D finishes.
// Source pin IDs are retained on every contact, including split blades.
const sides=[-1,1],ink='#181e29',resin='#343947',tin='#c7c9c8',gold='#dfad51',bright='#f3d98b';
export function supply(params,lands){
 const {part,length:l,width:w,h,base,plan:{socket},unit}=params;
 const power=socket.code==='B',pins=lands.filter(p=>socket.fingers.includes(p.id));
 const rim=w*.061,stop=.468*l,flank=w*.316;
 const run=Math.min(stop-1.38*rim,Math.max(...pins.map(p=>Math.abs(p.x)+.5*p.w))+.119*w);
 const shoulder=stop-run,colour=power?gold:tin;
 part('shell','plastic',ink,0,0,2*stop,w*.754,h*.18,base,true);
 part('shell','plastic','#101620',0,0,l*.84,w*.586,h*.06,base+h*.175);
 // On APB the terminal is a folded blade with a dark gap between the
 // two jaws. The centre guide sits lower than both spring crowns.
 part('shell','plastic',resin,0,0,2*run-.13*w,w*(power?.132:.157),h*.564,base+h*.204,true);
 for(const sign of sides){
  const k=sign;
  part('shell','plastic',ink,0,k*flank,run*2.016,rim*1.27,h*.64,base+h*.192,true);
  const mount=lands.find(p=>k*p.x>0&&Math.abs(p.y)<w*.13);
  part('shell','metal',tin,k*(stop-rim*.5),0,rim,w*.75,h*.79,base+h*.166,true,mount?.id);
  part('shell','plastic','#343c4c',k*(run+shoulder*.423),0,shoulder*.733,w*.49,h*.614,base+h*.205,true);
  part('finger','contact',bright,k*(stop-rim*1.08),0,rim*.42,w*.31,h*.234,base+h*.725,false,mount?.id);
  for(const side of sides){
   const anchor=lands.find(p=>p.x*k>0&&p.y*side>w*.23&&!pins.includes(p));
   const x=k*(run+shoulder*.468);
   part('shell','metal',colour,x,side*flank,shoulder*1.085,rim,h*.775,base+h*.197,true,anchor?.id);
   part('finger','contact',gold,x,side*w*.217,shoulder*.474,w*.061,h*.346,base+h*.503,false,anchor?.id);
   part('shell','plastic','#242c3c',k*(run+rim*.203),side*w*.198,rim*.627,w*.22,h*.515,base+h*.281,true);
  }
 }
 for(const p of pins){
  const k=Math.sign(p.y),blade=socket.blades.includes(p.id);
  const finish=blade?bright:gold;
  // Only a wide current-carrying pad is split. Sense contacts stay narrow.
  const pieces=blade?(p.w>2.28*unit?3:2):1;
  const step=p.w/pieces;
  for(let i=0;i<pieces;i++){
   const x=p.x+(i-(pieces-1)*.5)*step* .937,span=step*(blade?.748:.798);
   part('finger','contact',blade?'#c78e3c':gold,x,k*w*.293,span,w*.234,h*.45,base+h*.101,false,p.id);
   part(k>0?'springUp':'springDown','contact',finish,x,k*w*.181,span,w*.219,h*.723,base+h*.226,false,p.id);
   if(blade){
    part('finger','contact',gold,x,k*w*.106,span*.964,w*.054,h*.473,base+h*.348,false,p.id);
    part('finger','contact',bright,x,k*w*.221,span*.974,w*.031,h*.17,base+h*.809,false,p.id);
   }
  }
 }
}
export function staggered(params,lands){
 const {part,length:l,width:w,h,base,plan:{socket}}=params;
 const pins=lands.filter(p=>socket.fingers.includes(p.id)),run=Math.max(...pins.map(p=>Math.abs(p.x)))+w*.117;
 const edge=.467*l,reach=edge-run,outer=w*.342;
 part('shell','plastic',ink,0,0,l*.936,w*.809,h*.233,base,true);
 part('shell','plastic','#101622',0,0,2*run,w*.623,h*.071,base+h*.221);
 part('shell','plastic',resin,0,0,run*1.995,w*.212,h*.547,base+h*.25,true);
 for(const sign of sides){
  part('shell','plastic',resin,0,sign*outer,2*run,w*.084,h*.693,base+h*.215,true);
  part('shell','metal',tin,sign*(edge-.036*w),0,w*.072,w*.769,h*.815,base+h*.166,true);
  const mid=lands.find(p=>sign*p.x>0&&Math.abs(p.y)<w*.083);
  part('shell','plastic',ink,sign*(run+.41*reach),0,.79*reach,.56*w,h*.516,base+h*.249,true);
  part('finger','metal',tin,sign*(run+.48*reach),0,.586*reach,.28*w,h*.226,base+h*.691,false,mid?.id);
  for(const s of sides){
   const t=lands.find(p=>p.x*sign>0&&p.y*s>w*.25&&!pins.includes(p));
   part('shell','contact',gold,sign*(run+.47*reach),s*outer,reach*1.085,w*.078,h*.727,base+h*.225,true,t?.id);
   part('finger','contact',bright,sign*(run+.219*reach),s*.24*w,w*.074,w*.163,h*.566,base+h*.322,false,t?.id);
  }
 }
 // Four real rows. Two terminate near the centre, staggered by half
 // the longitudinal pitch. Do not fan out the pads to invented positions.
 for(const p of pins){
  const k=Math.sign(p.y),inner=Math.abs(p.y)<w*.22;
  const span=Math.min(p.w*.794,w*.069);
  part('finger','metal',inner?gold:tin,p.x,k*w*(inner?.085:.35),span*.88,w*(inner?.096:.181),h*.451,base+h*.136,false,p.id);
  part((k>0)!==inner?'springUp':'springDown','contact',inner?gold:bright,p.x,k*w*(inner?.142:.262),
    span,w*.118,h*.612,base+h*(inner?.265:.317),false,p.id);
 }
}
export function tray(params,lands){
 const {part,length:l,width:w,h,base,plan}=params;
 const model=plan.simFamily,modern=model==='p16',wide=model==='p15v';
 const xs=modern?[.074,.285,.601,.82]:wide?[.264,.644]:[.241,.668];
 const rows=modern?[.308,.465,.623]:wide?[.289,.438,.579]:[.33,.485,.639];
 const byName=new Map(lands.map(p=>[p.n,p.id]));
 const place=(shape,mat,color,x,y,dx,dy,dz,z,hi=false,id=null)=>
  part(shape,mat,color,l*(x-.5),w*(.5-y),l*dx,w*dy,h*dz,base+h*z,hi,id);
 // Contacts run to the actual solder group. No extra electrical pins
 // are created for the stamped guide or the card-detection spring.
 const ids=modern?[[1,2,3],[7,8,10],[5,6,4],[9,11,12]]:[[1,2,3],[5,6,4]];
 // U7400 sits beneath J_SIM_E on the 16 Pro / Max and RF-only maps.
 // Raise the insulating deck on the original posts without moving the
 // solder joints, the spring tips or the top of the stamped cover.
 const floor=modern?.308:.118,deck=modern?.071:.192;
 for(const p of lands)part('finger','metal',tin,p.x,p.y,p.w*.8,p.d*.79,h*(modern?.33:.225),.041,false,p.id);
 place('ic','body','#252a30',.503,.497,.949,.953,deck,floor,true);
 for(const k of sides){
  place('shell','plastic',ink,.5,.5+k*.457,.902,.039,.562,.269,true);
  place('shell','metal','#b4babe',.48,.5+k*.473,.887,.012,.595,.303,true);
  place('shell','plastic',ink,.5+k*.467,.51,.023,.831,.566,.269,true);
 }
 for(const [j,x] of xs.entries())for(const [i,y]of rows.entries()){
  const k=j<xs.length/2?-1:1,id=byName.get(ids[j][i]);
  place('shell','plastic','#101620',x,y,modern?.139:.202,.121,.167,.313);
  place(k>0?'leaf':'leafReverse','contact',gold,x-k*.006,y,modern?.131:.212,.064,.277,.415,false,id);
  place('finger','contact',bright,x+k*.013,y,.063,.045,.046,.709,false,id);
 }
 const guide=modern?.438:.86;
 place('shell','plastic',ink,guide,.52,.058,.714,.291,.311,true);
 place('finger','metal',tin,guide,.533,.023,.589,.14,.568);
 place('finger','contact',gold,guide,.193,.036,.112,.154,.567,false,byName.get(14));
 place('sim-'+model,'steel','#c3c5c8',.5,.5,1,1,.09,.888,true);
}
