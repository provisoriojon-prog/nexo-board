import * as THREE from './vendor/three/three.module.min.js';
import {roundedPackage,studioMaterial} from './board-3d-studio99.js?v=115';

// Réguas de contatos seguem as posições fornecidas. O índice de variação é
// determinístico, sem atribuir códigos, part numbers ou orientações novos.
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const pick=(p,list)=>{
 let hash=17;
 for(const v of String(p.componentId))hash=(hash*31+v.charCodeAt(0))>>>0;
 return list[hash%list.length];
};
const tin='#bbbdbb',gold='#e0af52';
export function partKit(){
 const geometries={
  box:new THREE.BoxGeometry(1,1,1),ball:new THREE.SphereGeometry(.5,8,5),
  smd:roundedPackage(.145,.075,.13,2),termination:roundedPackage(.19,.11,.12,2),
  coil:roundedPackage(.097,.046,.08),ic:roundedPackage(.024,.008,.082),
  micro:roundedPackage(.069,.023,.12,2),shell:roundedPackage(.086,.049,.078,2),
  finger:roundedPackage(.17,.075,.16,2)
 };
 const materials=Object.fromEntries(['body','metal','steel','lid','ceramic','plastic','contact','solder'].map(k=>[k,studioMaterial(k)]));
 return {geometries,materials};
}
export function passive({plan,part,length:l,width:w,h,base,terminal:t}){
 const core=l-2*t;
 if(plan.kind==='capacitor'){
  const shade=pick(plan,['#9e8966','#aa9168','#9b8562','#b5a082','#938060','#c5ad86','#ac997c']);
  part('smd','ceramic',plan.coating||shade,0,0,core+t*.28,w*.955,h*.948,base+h*.026,true);
 }else{
  part('smd','ceramic','#bab9ae',0,0,core+t*.31,w*.957,h*.79,base+h*.045,true);
  part('smd','body',plan.coating||pick(plan,['#202329','#2c3031','#14171d']),0,0,core+t*.15,w*.92,h*.17,base+h*.80,true);
 }
 for(const k of [-1,1])part('termination','metal',tin,k*(l-t)/2,0,t,w,h,base);
}
export function coil({plan,part,length:l,width:w,h,base}){
 const power=plan.packageStyle==='power-inductor',foot=Math.min(.1,h*.23);
 for(const k of [-1,1])part('termination','metal',tin,k*l*.35,0,l*.28,w*.9,foot,base);
 part('coil','body',plan.coating||pick(plan,power?['#52595f','#626769','#535358','#45474b']:['#323b45','#3c4451','#514f51']),0,0,l*.965,w*.965,h-foot*.5,base+foot*.5,true);
 if(power)part('coil','plastic','#363c40',0,0,l*.978,w*.978,h*.105,base+foot*.55);
}
export function integrated({plan,part,length:l,width:w,h,stand,bodyHeight:body,unit}){
 const kind=Math.min(l,w)>unit*2.4?'ic':'micro',skirt=Math.min(.085,body*.21);
 if(plan.terminalStyle==='balls'&&kind==='ic'){
  part('ic','body','#223b38',0,0,l,w,skirt,stand,true);
  part('ic','lid',pick(plan,['#2d343c','#353844','#343942','#393a40']),0,0,l*.992,w*.992,body-skirt,stand+skirt,true);
 }else{
  part(kind,'lid',pick(plan,['#293242','#383b42','#293449','#192436','#373e46','#202432']),0,0,l,w,body,stand,true);
 }
}
// A stamped ribbon bent back over itself. Both variants are symmetric in X,
// so the instancing transform can reflect either face without flipping normals.
export function contactSpring(up){
 const shape=new THREE.Shape();
 const section=[[.5,-.5],[.5,-.36],[.38,-.36],[.35,.14],[.28,.27],[.13,.42],
  [-.03,.49],[-.20,.5],[-.34,.47],[-.45,.37],[-.5,.19],[-.5,-.22],
  [-.36,-.22],[-.36,.16],[-.31,.27],[-.18,.33],[-.05,.33],[.07,.28],
  [.18,.18],[.22,.08],[.22,-.41],[.29,-.5]];
 section.forEach(([y,z],i)=>shape[i?'lineTo':'moveTo'](up?y:-y,z));
 shape.closePath();
 const g=new THREE.ExtrudeGeometry(shape,{depth:1,bevelEnabled:false,steps:1});
 g.applyMatrix4(new THREE.Matrix4().set(0,0,1,-.5, 1,0,0,0, 0,1,0,0, 0,0,0,1));
 return g;
}
export function socket({part,pins,length:l,width:w,h,base,cx,cy,cos,sin,unit}){
 const wall=Math.min(w*.14,unit*.145),floor=h*.185,yEdge=w/2-wall/2;
 const shell='#333743',inside='#141922',rib='#45485a';
 part('shell','plastic',shell,0,0,l,w,floor,base,true);
 part('shell','plastic',inside,0,0,l-wall*2,w-2*wall,h*.032,base+floor);
 part('shell','plastic',rib,0,0,l-wall*4,w*.215,h*.68,base+floor,true);
 for(const k of [-1,1]){
  part('shell','plastic',shell,0,k*yEdge,l-wall*1.9,wall,h-floor,base+floor,true);
  part('shell','plastic',rib,k*(l-wall*1.73)/2,0,wall*1.65,w-wall*.65,h-floor,base+floor,true);
  // End retainers sit outside the contact channel.
  part('shell','metal',tin,k*(l-wall*.58)/2,0,wall*.52,w*.78,h*.91,base);
  for(const j of [-1,1])part('finger','metal',tin,k*(l-wall*1.9)/2,j*(w-wall*.62)/2,wall*1.73,wall*.60,h*.89,base);
 }
 const pads=pins.filter(p=>p.bbox).map(p=>{
  const dx=p.x-cx,dy=p.y-cy,b=p.bbox;
  return {pin:p,x:dx*cos+dy*sin,y:-dx*sin+dy*cos,minor:Math.min(b[2]-b[0],b[3]-b[1])};
 });
 const median=pads.map(p=>p.minor).sort((a,b)=>a-b)[Math.floor(pads.length/2)];
 for(const p of pads){
  const anchor=p.minor>median*1.65;
  const cw=clamp(p.minor*(anchor?.81:.74),unit*.034,unit*(anchor?.52:.16));
  const x=clamp(p.x,-l*.5+wall+cw*.5,l*.5-wall-cw*.5),k=Math.sign(p.y||1);
  const y=(w*.5-wall*.86+w*.115)*.5;
  part('finger','contact',gold,x,k*y,cw,w*.5-wall*.68-w*.115,h*(anchor?.68:.50),base+floor,true,p.pin.id);
  part('finger','contact','#f4cb71',x,k*(w*.5-wall*1.19),cw,wall*.8,h*(anchor?.24:.29),base+h*(anchor?.67:.58),true,p.pin.id);
  // Each plated tail lies over its source land, including wider retaining pads.
  part('finger','solder',tin,x,p.y,cw,wall*1.15,h*.29,base,false,p.pin.id);
 }
 return pads.length;
}

// Registered J_SIM_E stamping. Real apertures in the stamped metal keep the
// springs visible at a grazing angle. There is no drawing stretched over a box.
export function simCover(mirrored){
 const at=(x,y)=>new THREE.Vector2((mirrored?-1:1)*(x-.5),.5-y);
 const border=[
  [.012,.009],[.915,.009],[.924,.037],[.98,.046],[.98,.092],[.943,.099],
  [.931,.28],[.987,.293],[.987,.36],[.952,.356],[.947,.78],[.99,.804],
  [.99,.862],[.927,.859],[.925,.968],[.092,.968],[.081,.845],[.012,.84]
 ];
 const shape=new THREE.Shape(border.map(p=>at(...p)));
 const aperture=(x,y,w,h,r)=>{
  const path=new THREE.Path(),points=[];
  for(let k=0;k<4;k++)for(let j=0;j<=5;j++){
   const a=(k+j/5)*Math.PI/2;
   points.push(at(x+(k===0||k===3?1:-1)*(w*.5-r)+r*Math.cos(a),y+(k<2?1:-1)*(h*.5-r)+r*Math.sin(a)));
  }
  path.setFromPoints(points);path.closePath();shape.holes.push(path);
 };
 for(const x of [.087,.817])for(const y of [.292,.449,.605])aperture(x,y,.141,.130,.031);
 for(const x of [.294,.605])aperture(x,.449,.148,.437,.033);
 const g=new THREE.ExtrudeGeometry(shape,{depth:.9,steps:1,bevelEnabled:true,bevelSize:.0025,bevelThickness:.05,bevelSegments:2});
 g.translate(0,0,-.45);
 return g;
}
// Bent phosphor-bronze leaves. Each strip is tied to the numbered contact.
// Cross sections include a rounded nose, stamped shoulders and a rolled edge.
export function leafSpring(mirrored){
 const v=[],ix=[],sections=[
  [-.5,-.44,.44],[-.38,-.30,.5],[-.18,-.045,.5],[.03,.20,.495],
  [.18,.35,.49],[.29,.42,.48],[.36,.41,.46],[.42,.36,.41],
  [.46,.25,.335],[.49,.16,.23],[.50,.08,.07]
 ];
 const cut=[[-.90,.065],[-1,.012],[-1,-.05],[-.9,-.095],[.9,-.095],[1,-.05],[1,.012],[.9,.065]],n=cut.length;
 for(const [x,z,w] of sections)for(const [a,d] of cut)v.push(mirrored?-x:x,a*w,z+d);
 const tri=(a,b,c)=>mirrored?ix.push(a,c,b):ix.push(a,b,c);
 for(let i=0;i<sections.length-1;i++)for(let j=0;j<n;j++){
  const a=n*i+j,b=n*i+(j+1)%n;
  tri(a,b,a+n);tri(b,b+n,a+n);
 }
 const last=n*(sections.length-1);
 for(let i=1;i<n-1;i++){tri(0,i+1,i);tri(last,last+i,last+i+1);}
 const g=new THREE.BufferGeometry();
 g.setAttribute('position',new THREE.Float32BufferAttribute(v,3));g.setIndex(ix);g.computeVertexNormals();
 return g;
}
export function simSocket({part,pins,length:l,width:w,h,base,cx,cy,cos,sin}){
 const z=h*.81+base;
 const piece=(geo,material,color,x,y,wide,deep,rise,start,selected=false,id=null)=>
  part(geo,material,color,(x-.5)*l,(.5-y)*w,l*wide,w*deep,h*rise,base+h*start,selected,id);
 piece('ic','plastic','#151a1e',.493,.50,.965,.966,.18,.01,true);
 piece('ic','body','#0c1214',.49,.492,.892,.86,.065,.19);
 for(const x of [.026,.949])piece('shell','plastic','#282e2c',x,.480,.043,.93,.60,.18,true);
 for(const y of [.041,.915])piece('shell','plastic','#252b29',.495,y,.924,.070,.55,.20,true);
 for(const x of [.179,.46,.719])piece('shell','plastic','#22292a',x,.45,.034,.56,.33,.205);
 for(const y of [.367,.525])for(const x of [.296,.60])piece('shell','plastic','#353b3a',x,y,.14,.054,.28,.22);
 // The two rows of spring contacts follow pads 33–38 of this verified footprint.
 for(const p of pins){
  const dx=p.x-cx,dy=p.y-cy;
  const x=(dx*cos+dy*sin)/l+.5,y=.5-(-dx*sin+dy*cos)/w;
  if(Number(p.name)>=33&&Number(p.name)<=38){
   piece('leaf','contact','#ecc05a',x-.047,y-.021,.125,.048,.375,.295,false,p.id);
  }else if(x>.20&&x<.42){
   piece('finger','contact','#c99945',x,y,.063,.060,.13,.28,false,p.id);
  }else{
   piece('finger','metal','#b4af9a',x,y,.032,.040,.22,.04,false,p.id);
  }
 }
 for(const y of [.074,.319,.827])piece('shell','metal','#a9acae',.978,y,.024,.056,.65,.155,true);
 for(const p of pins){
  if(!['15','17','19','1','16','18','20'].includes(String(p.name)))continue;
  const x=((p.x-cx)*cos+(p.y-cy)*sin)/l+.5;
  const wide=['15','17','19'].includes(String(p.name));
  piece('termination','metal',wide?'#8b8777':'#d3c8a7',x,.966,wide?.142:.062,.023,.41,.25,false,p.id);
 }
 piece('shell','metal','#999b92',.052,.918,.053,.10,.53,.20,true);
 part('simCover','steel','#bdc1c6',0,0,l,w,h*.139,z,true);
 return pins.length;
}
