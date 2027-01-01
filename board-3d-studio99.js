import * as THREE from './vendor/three/three.module.min.js';

// Encapsulamentos instanciados. O volume útil continua dentro da caixa do plano.
// Uma faixa de normais em cada chanfro arredonda as quinas mesmo em escala macro.
export function roundedPackage(radius, bevel, cap, steps=3) {
 const p=[],n=[],ix=[];
 const sections=[
  [-.5,bevel,-Math.PI/2],[-.5+cap*.29,bevel*.29,-Math.PI/4],[-.5+cap,0,0],
  [.5-cap,0,0],[.5-cap*.29,bevel*.29,Math.PI/4],[.5,bevel,Math.PI/2]
 ];
 const count=4*(steps+1);
 for(const [z,inset,angle] of sections) {
  for(let k=0;k<4;k++){
   for(let j=0;j<=steps;j++){
    const a=(k+j/steps)*Math.PI/2,dx=Math.cos(a),dy=Math.sin(a),r=radius-inset;
    p.push((k===0||k===3?1:-1)*(.5-radius)+r*dx,(k<2?1:-1)*(.5-radius)+r*dy,z);
    n.push(dx*Math.cos(angle),dy*Math.cos(angle),Math.sin(angle));
   }
  }
 }
 for(let t=0;t<sections.length-1;t++)for(let i=0;i<count;i++){
  const a=t*count+i,b=t*count+(i+1)%count;
  ix.push(a,b,b+count,a,b+count,a+count);
 }
 const last=(sections.length-1)*count;
 for(let i=1;i<count-1;i++)ix.push(0,i+1,i,last,last+i,last+i+1);
 const g=new THREE.BufferGeometry();
 g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));
 g.setAttribute('normal',new THREE.Float32BufferAttribute(n,3));
 g.setIndex(ix);
 return g;
}

// Estúdio em espaço de câmera. As fontes retangulares produzem brilho estreito
// nas soldas e difuso na resina. Não depende de HDR, rede, relógio ou pós-processo.
const vertex=`
varying vec3 vN;
varying vec3 vView;
varying vec3 vBase;
varying vec3 vLocal;
varying vec3 vPoint;
varying vec2 vUv;
varying float vMark;
#ifdef INSTANCED_PART
 attribute float focusPart;
 #ifdef LID
  attribute vec4 artRect;
  varying vec3 vArt;
 #endif
#endif
void main(){
 vec4 p=vec4(position,1.0);
 vLocal=position;
 vMark=0.0;
 vBase=vec3(1.0);
 vUv=uv;
 #ifdef INSTANCED_PART
   p=instanceMatrix*p;
   mat3 basis=mat3(instanceMatrix);
   vec3 dims=max(vec3(length(basis[0]),length(basis[1]),length(basis[2])),vec3(.00001));
   // The bevel normals encode angles independently of the aspect ratio.
   vN=normalMatrix*(basis*(normal/dims));
   vBase=instanceColor;
   vMark=focusPart;
   #ifdef LID
     vArt=vec3(artRect.xy+vec2(position.x+.5,.5-position.y)*artRect.zw,step(.0001,abs(artRect.z)));
   #endif
 #else
   vN=normalMatrix*normal;
   #ifdef CUT_EDGE
     vBase=color;
   #endif
 #endif
 vPoint=p.xyz;
 vec4 mv=modelViewMatrix*p;
 vView=mv.xyz;
 gl_Position=projectionMatrix*mv;
}`;
const fragment=`
varying vec3 vN;
varying vec3 vView;
varying vec3 vBase;
varying vec3 vLocal;
varying vec3 vPoint;
varying vec2 vUv;
varying float vMark;
uniform vec3 response;
#ifdef SPACER
 uniform float spacerDepth;
#endif
uniform float inspection;
uniform sampler2D atlas;
#ifdef LID
 varying vec3 vArt;
#endif
float grain(vec2 p){
 vec3 v=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));
 v+=dot(v,v.yzx+33.33);
 return fract((v.x+v.y)*v.z);
}
float panel(vec2 q,vec2 b,float blur){
 vec2 d=abs(q)-b;
 return 1.-smoothstep(-blur,blur,length(max(d,vec2(0.)))+min(max(d.x,d.y),0.));
}
void main(){
 vec3 N=normalize(vN);
 #if defined(SUBSTRATE) || defined(CUT_EDGE)
   if(N.z<0.)N=-N;
 #endif
 vec3 c=vBase;
 float metal=response.x,blur=response.y,amount=response.z;
 float opacity=1.;
 #ifdef SPACER
   float margin=.5-abs(vLocal.z)/spacerDepth;
   float filterWidth=max(.002,fwidth(margin)*.62);
   float facingEdge=smoothstep(.001,.004,margin);
   float edgeBand=1.-smoothstep(.009-filterWidth,.009+filterWidth,abs(margin-.026));
   float second=1.-smoothstep(.006-filterWidth,.006+filterWidth,abs(margin-.089));
   float stripe=clamp(edgeBand+second*.54,0.,1.)*facingEdge;
   c=mix(c,vec3(.52,.23,.067),stripe);
   metal=mix(.10,.73,stripe);
   amount=mix(.035,.38,stripe);
 #endif
 float rim=pow(1.-clamp(N.z,0.,1.),3.);
 #ifdef SUBSTRATE
   vec4 tex=texture2D(atlas,vUv);
   if(tex.a<.02) discard;
   c=tex.rgb;
   opacity=tex.a;
   float plated=smoothstep(.115,.50,max(max(c.r,c.g),c.b));
   metal=mix(metal,.72,plated);
   blur=mix(blur,.29,plated);
   amount=mix(amount,.32,plated);
 #endif
 #ifdef LID
   if(vArt.z>.5&&vLocal.z>.49){
     vec3 photo=texture2D(atlas,vArt.xy).rgb;
     float light=dot(photo,vec3(.21,.72,.07));
     c=photo*vec3(.68,.73,.84)+vec3(.002,.004,.008);
     float tin=smoothstep(.27,.64,light);
     amount=mix(amount,.38,tin);
     metal=mix(metal,.69,tin);
   }
 #endif
 vec3 V=normalize(vec3(-vView.xy/114.,1.));
 vec3 R=reflect(-V,N);
 #ifdef STEEL
   // Rolled sheet has a slightly bowed stamping and a fine horizontal brush.
   float brushed=vLocal.y*1030.+vLocal.x*2.6;
   float micro=(grain(vec2(floor(brushed),floor(vLocal.x*3.)))-.5)*(1.-smoothstep(.8,4.,fwidth(brushed)));
   R.xy+=vec2(.055*vLocal.x,.075*vLocal.y+.018*micro);
   c*=.97+.035*sin(vLocal.y*8.+vLocal.x*3.)+.13*micro;
 #endif
 vec2 a=R.xy;
 vec2 q=mat2(.8944,.4472,-.4472,.8944)*a;
 #ifdef STEEL
   q.y*=.69;
 #endif
 float front=smoothstep(-.4,.3,R.z);
 float key=panel(q-vec2(-.41,.36),vec2(.235,.78),blur)*front;
 float strip=panel(q-vec2(.74,-.21),vec2(.11,.68),blur*.7)*front;
 float edge=panel(q-vec2(.16,-.82),vec2(.82,.12),blur)*front;
 float sky=exp(-3.8*dot(a-vec2(.04,.51),a-vec2(.04,.51)))*front;
 float gold=pow(max(dot(R,normalize(vec3(.95,-.05,-.26))),0.),8.);
 vec3 diffuse=vec3(.275,.305,.354)
   +vec3(.72,.71,.67)*max(dot(N,normalize(vec3(-.44,.63,.77))),0.)
   +vec3(.175,.197,.251)*max(dot(N,normalize(vec3(.69,-.26,.53))),0.);
 vec3 reflection=vec3(.98,.97,.96)*key+vec3(.65,.81,1.)*strip*.90+
   vec3(1.,.79,.55)*edge*.74+vec3(.58,.73,1.)*sky*.33+vec3(1.,.43,.20)*gold*.68;
 vec3 tint=mix(vec3(1.),min(c*1.72+vec3(.055),vec3(1.)),metal);
 float facing=smoothstep(-.10,.74,N.z);
 vec3 lit=c*diffuse*(1.-.20*metal);
 lit+=tint*(amount*(.65+.35*facing)+rim*.23)*reflection;
 lit+=tint*(rim*.036+metal*.024)*vec3(.79,.9,1.);
 #ifdef INSTANCED_PART
   float contact=.48+.52*smoothstep(-.50,.22,vLocal.z);
   lit*=contact;
   if(vMark>.0){
     vec2 width=clamp(2.3*fwidth(vLocal.xy),vec2(.004),vec2(.15));
     vec2 frame=smoothstep(vec2(.5)-width,vec2(.5),abs(vLocal.xy));
     lit=mix(lit,vec3(.018,.68,.77),vMark*(.041+.78*max(frame.x,frame.y)));
   }
 #endif
 // Soft shoulder for the brightest reflections on tin and gold.
 vec3 peak=max(lit-.69,vec3(0.));
 lit=min(lit,vec3(.69))+.31*peak/(.31+peak);
 vec2 samplePos=(vPoint.xy+vec2(.63,.71)*vPoint.z)*47.;
 float footprint=max(length(dFdx(samplePos)),length(dFdy(samplePos)));
 float detail=1.-smoothstep(.48,2.5,footprint);
 lit*=1.+(grain(floor(samplePos))-.5)*.143*detail;
 lit=mix(lit,lit*vec3(.095,.125,.157)+vec3(.004,.009,.013),inspection);
 gl_FragColor=vec4(lit,opacity);
 #include <colorspace_fragment>
}`;
const responses={
 body:[.09,.47,.045], lid:[.14,.34,.067], ceramic:[.08,.47,.095],
 metal:[.81,.24,.62], steel:[.78,.21,.53], contact:[.87,.165,.54], plastic:[.1,.38,.072],
 board:[.04,.75,.010], edge:[.58,.4,.34], solder:[.72,.30,.59]
};
export function studioMaterial(kind,{texture=null,side=THREE.FrontSide,detail=false,spacerDepth=0}={}){
 const defines={};
 if(spacerDepth>0)defines.SPACER=1;
 if(kind==='steel')defines.STEEL=1;
 if(kind==='board')defines.SUBSTRATE=1;
 else if(kind==='edge')defines.CUT_EDGE=1;
 else {defines.INSTANCED_PART=1;if(kind==='lid')defines.LID=1;}
 return new THREE.ShaderMaterial({
  name:'NEXO '+kind,vertexShader:vertex,fragmentShader:fragment,defines,
  uniforms:{spacerDepth:{value:spacerDepth},response:{value:new THREE.Vector3(...responses[kind])},atlas:{value:texture},inspection:{value:0}},
  vertexColors:kind==='edge',side,transparent:detail,depthWrite:!detail,toneMapped:false
 });
}

// Substrato laminado. As faixas são acabamento visual, sem codificar níveis
// elétricos. A perfuração só atravessa o substrato quando coincide nos dois lados.
function insideLoop(loop,[x,y],radius) {
 let inside=false;
 for(let i=0,j=loop.length-1;i<loop.length;j=i++){
  const [ax,ay]=loop[j],[bx,by]=loop[i];
  const dx=bx-ax,dy=by-ay;
  const u=Math.max(0,Math.min(1,((x-ax)*dx+(y-ay)*dy)/(dx*dx+dy*dy||1)));
  if(Math.hypot(x-ax-u*dx,y-ay-u*dy)<=radius)return false;
  if((ay>y)!==(by>y)&&x<ax+(y-ay)*dx/dy)inside=!inside;
 }
 return inside;
}
export function findBores(faces,unit,point,data) {
 const extra=globalThis.NexoSeries115?.profile(data)?.views===16;
 const [a,b]=faces.map(f=>{
  const holes=f.pins.filter(p=>p.hole>=unit*.14&&!p.via).map(p=>({
   center:point(f.transform,p.x,p.y),radius:p.hole/2
  }));
  // 17e stores these as negative board contours, never as drilled
  // copper. Require the same round opening on the reverse face too.
  if(extra)for(const piece of data.boards){
   if(Number(piece.id)>=0||piece.points?.length!==37)continue;
   const [x,y,r,t]=piece.bbox,cx=(x+r)/2,cy=(y+t)/2,radius=(r-x)/2;
   if(radius<.85*unit||radius>1.2*unit||
      !piece.points.every(p=>Math.abs(Math.hypot(p[0]-cx,p[1]-cy)-radius)<.01*unit))continue;
   const center=point(f.transform,cx,cy);
   if(insideLoop(f.contour,center,radius))holes.push({center,radius});
  }
  return holes;
 });
 const paired=[];
 for(const h of a){
  const same=b.find(q=>Math.abs(q.radius-h.radius)<.015*unit&&Math.hypot(q.center[0]-h.center[0],q.center[1]-h.center[1])<.025*unit);
  if(!same||paired.some(q=>Math.hypot(q.center[0]-h.center[0],q.center[1]-h.center[1])<=q.radius+h.radius))continue;
  if(faces.every(f=>insideLoop(f.contour,h.center,h.radius+.002*unit)))paired.push({...h,radius:Math.min(h.radius,same.radius)});
 }
 return paired;
}
export function contours(face,origin,ratio,bores){
 const toLocal=(p,i)=>(p[i]-origin[i])*ratio;
 const shape=new THREE.Shape(face.contour.map(p=>new THREE.Vector2(toLocal(p,0),toLocal(p,1))));
 for(const {center,radius} of bores){
  const path=new THREE.Path();
  path.absarc(toLocal(center,0),toLocal(center,1),radius*ratio,0,2*Math.PI,true);
  shape.holes.push(path);
 }
 return shape;
}
// Very low relief on the measured, round interposer lands. This layer has no
// pick targets. The 2D source determines pin selection and net visibility.
export function contactFinish(face,origin,ratio,unit,sign,point,classifier,series){
 const ids=new Set();let lift;
 for(const c of face.components){
  const n=c.sourceComponentName??c.name;
  if(/^J_INT_(BOT|TOP|CG|BG|MAIN|LOFT)$/.test(n)||
     series==='m13'&&/^(J_TOP|J4)$/.test(n)&&c.pins.length===565||
     series==='v17'&&/^J1000(-1)?$/.test(n)&&[832,928].includes(c.pins.length)||
     series==='a17'&&/^(U_LIFT|J1)$/.test(n)&&c.pins.length===392){
   ids.add(c.id);
   if(series==='a17'&&n==='J1')lift=c.id;
  }
 }
 if(!ids.size)return null;
 const pads=face.pins.filter(p=>ids.has(p.part)&&!p.via&&!p.hole&&p.copper?.[0]?.kind==='circle'&&p.copper[0].width>.08*unit);
 if(!pads.length||pads.length>2500)return null;
 const ring=[new THREE.Vector2(.5,-.5),new THREE.Vector2(.495,.02),new THREE.Vector2(.435,.38),new THREE.Vector2(.352,.46),new THREE.Vector2(.14,.494),new THREE.Vector2(0,.5)];
 const geometry=new THREE.LatheGeometry(ring,14);geometry.rotateX(Math.PI/2);
 geometry.setAttribute('focusPart',new THREE.InstancedBufferAttribute(new Float32Array(pads.length),1));
 const body=new THREE.InstancedMesh(geometry,studioMaterial('contact'),pads.length);
 body.name='nexo-contact-finish';
 const tin=new THREE.Color('#bebdbc'),gold=new THREE.Color('#dfb775');
 for(let i=0;i<pads.length;i++){
  const pad=pads[i],p=point(face.transform,pad.x,pad.y),ball=pad.part===lift&&lift!=null;
  const d=pad.copper[0].width*ratio*(ball?.85:.988),h=ball?.153*unit*ratio:Math.min(d*.105,unit*ratio*.027);
  const m=new THREE.Matrix4().makeScale(d,d,h);
  if(sign<0)m.makeRotationX(Math.PI).scale(new THREE.Vector3(d,d,h));
  m.setPosition((p[0]-origin[0])*ratio,(p[1]-origin[1])*ratio,sign*h*.51);
  body.setMatrixAt(i,m);body.setColorAt(i,!ball&&classifier.kind(pad)==='signal'?gold:tin);
 }
 return {body,update(options){
  const {state,isolation,netColors}=options;
  // Let the selectable texture carry all selections and user-defined colors.
  body.visible=!!(state.objects?.components!==false&&state.objects?.pads!==false&&
    !isolation?.enabled&&!netColors.size&&state.net==null&&state.pin==null);
 },dispose(){body.removeFromParent();body.dispose();geometry.dispose();body.material.dispose();}};
}
export function boardEdge(faces,origin,ratio,thickness,bores,unit,point){
 const pos=[],colors=[],normals=[];
 const palette=new Map();
 function color(hex){if(!palette.has(hex))palette.set(hex,new THREE.Color(hex));return palette.get(hex);}
 function tri(a,b,c,hex,normal){
  const m=color(hex);
  for(const v of [a,b,c]){pos.push(...v);colors.push(m.r,m.g,m.b);normals.push(...normal);}
 }
 const local=(p,z)=>[(p[0]-origin[0])*ratio,(p[1]-origin[1])*ratio,z];
 const wall=(loop,z1,z2,hex)=>{
  for(let i=0;i<loop.length;i++){
   const a=loop[i],b=loop[(i+1)%loop.length],x=b[0]-a[0],y=b[1]-a[1],l=Math.hypot(x,y);
   if(l<1e-6)continue;
   const n=[y/l,-x/l,0],p=local(a,z1),q=local(b,z1),r=local(b,z2),s=local(a,z2);
   tri(p,q,r,hex,n);tri(p,r,s,hex,n);
  }
 };
 const bands=[[0,'#243432'],[.07,'#e3a562'],[.135,'#78422b'],[.26,'#bc7846'],[.302,'#75452e'],[.46,'#482c25'],[.54,'#875039'],[.69,'#bd774b'],[.735,'#724229'],[.865,'#dfa76b'],[.93,'#203839'],[1]];
 for(let i=0;i<bands.length-1;i++)wall(faces[0].contour,thickness*(bands[i][0]-.5),thickness*(bands[i+1][0]-.5),bands[i][1]);
 const circle=(center,r,n=32)=>Array.from({length:n},(_,j)=>[center[0]+r*Math.cos(j*2*Math.PI/n),center[1]+r*Math.sin(j*2*Math.PI/n)]);
 for(const {center,radius} of bores)wall(circle(center,radius,24),-thickness/2,thickness/2,'#a76a40');
 // Anéis de fixação documentados no próprio mapa. Um ringslot unilateral
 // indica um rebaixo superficial, sem inventar um furo no circuito oposto.
 let rings=0;
 for(const [index,face] of faces.entries()){
  const names=new Map(face.components.map(c=>[c.id,c.sourceComponentName??c.name]));
  const round=face.pins.filter(p=>!p.via&&p.copper?.[0]?.kind==='circle'&&p.copper[0].width>unit*.45);
  const sign=index?-1:1;
  const seats=[];
  for(const p of round.filter(p=>/^ringslot\d*$/i.test(names.get(p.part)))){
   const pad=round.find(q=>q.copper[0].width>p.copper[0].width*1.06&&Math.hypot(q.x-p.x,q.y-p.y)<unit*.085);
   if(pad)seats.push({pad,inner:p.copper[0].width/2});
  }
  for(const pad of face.pins){
   const land=pad.copper?.[0];
   if(pad.net!=null||pad.via||land?.kind!=='oval'||Math.abs(land.width-land.height)>unit*.002)continue;
   if(land.width>1.1*unit&&pad.hole>0&&pad.hole<land.width*.65)seats.push({pad,inner:pad.hole/2,recess:true});
  }
  for(const {pad,inner,recess} of seats){
   const center=point(face.transform,pad.x,pad.y),outer=pad.copper[0].width/2;
   if(!insideLoop(face.contour,center,outer*.98))continue;
   const ring=(r,z)=>circle(center,r,48).map(v=>local(v,sign*(thickness/2+z*unit*ratio)));
   const profile=recess?[
    [outer,.003,'#7e5939'],[outer*.966,.043,'#daa96b'],[outer*.927,.060,'#f2d494'],
    [outer*.799,.060,'#c58a47'],[outer*.761,.051,'#704430'],[outer*.708,.016,'#43352b'],
    [outer*.666,.011,'#222322'],[inner*1.19,.011,'#945434'],[inner,.022,'#5b4330'],[inner,.003]
   ]:[[outer,.001,'#926442'],[outer*.95,.046,'#e0ad69'],[outer*.88,.058,'#ecd29c'],[inner*1.06,.058,'#d39956'],[inner,.032,'#784231'],[inner*.97,.004]];
   for(let i=0;i<profile.length-1;i++){
    const a=ring(...profile[i]),b=ring(...profile[i+1]),hex=profile[i][2];
    for(let j=0;j<a.length;j++){
     const k=(j+1)%a.length,qt=(j+.5)*2*Math.PI/a.length,dz=(profile[i+1][1]-profile[i][1])*unit,dr=profile[i][0]-profile[i+1][0],l=Math.hypot(dz,dr);
     const n=[Math.cos(qt)*dz/l,Math.sin(qt)*dz/l,sign*dr/l];
     if(sign===1){tri(a[j],a[k],b[k],hex,n);tri(a[j],b[k],b[j],hex,n);}
     else{tri(a[k],a[j],b[k],hex,n);tri(b[k],a[j],b[j],hex,n);}
    }
   }
   rings++;
  }
 }
 const g=new THREE.BufferGeometry();
 g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
 g.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
 g.setAttribute('normal',new THREE.Float32BufferAttribute(normals,3));
 const body=new THREE.Mesh(g,studioMaterial('edge',{side:THREE.DoubleSide}));
 body.userData.details={rings,bores:bores.length};
 return body;
}
