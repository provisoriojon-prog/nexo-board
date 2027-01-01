// Isolated visual study. Only the shared Three materials, package primitives
// and the measured locations on the four plates are used here. This module
// has no access to the component dictionary, measurements or board editor.
import * as T from './vendor/three/three.module.min.js';
import {partKit,passive,contactSpring} from './board-3d-parts99.js?v=115';
import {studioMaterial} from './board-3d-studio99.js?v=115';
import {faces,joints,sections} from './board-study18-data115.js';

const outlines=[
 [[32,39],[48,21],[99,21],[106,26],[196,26],[205,20],[667,20],[678,26],[764,26],[774,20],
  [804,20],[827,25],[844,45],[848,63],[848,211],[854,234],[872,251],[893,253],
  [1330,253],[1347,262],[1339,286],[1350,300],[1370,303],[1391,314],[1409,337],[1411,371],
  [1391,400],[1320,471],[1299,486],[1274,490],[801,490],[783,497],[771,511],[770,555],
  [724,612],[192,612],[183,606],[119,606],[119,469],[107,456],[46,456],[32,445],[32,380],
  [38,368],[32,353]],
 [[30,32],[41,17],[97,17],[104,25],[195,25],[204,17],[667,17],[677,25],[759,25],[770,17],
  [808,17],[830,31],[842,52],[842,203],[847,228],[869,248],[1326,248],[1344,257],[1339,284],
  [1348,301],[1381,307],[1402,329],[1409,355],[1403,377],[1386,396],[1304,478],[1275,491],
  [1044,491],[1032,503],[871,503],[861,491],[804,491],[785,497],[777,519],[777,560],
  [722,615],[131,615],[103,609],[97,615],[47,615],[30,606],[30,380],[36,371],[30,353]]
];
const bores=[[90,401,25,42],[794,68,12,31],[1353,356,21,39]];
const signs=[-1,1],base=6.5,gold='#d7b563',silver='#bdbfc2',dark='#202631';
const xy=(x,y)=>[317-y,x-713];
function edge(shape,h,frame=false){
 const g=new T.ExtrudeGeometry(shape,{depth:h,steps:1,bevelEnabled:true,bevelSize:.67,bevelThickness:.38,bevelSegments:2,curveSegments:24});
 g.translate(0,0,-h*.5);
 const n=g.attributes.normal,colors=[];
 const cut=new T.Color(frame?'#83623e':'#745d43');
 const flat=new T.Color(frame?'#514538':'#243031');
 const rim=new T.Color('#bc9452');
 for(let i=0;i<n.count;i++){
  const z=Math.abs(n.getZ(i));
  const c=z>.99?flat:z<.1?cut:rim;
  colors.push(c.r,c.g,c.b);
 }
 g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
 return new T.Mesh(g,studioMaterial('edge',{side:T.DoubleSide,spacerDepth:frame?h:0}));
}
function outline(pts,curve){
 const s=new T.Shape();
 const v=pts.map(p=>new T.Vector2(...xy(...p)));
 const a=v[0].clone().lerp(v.at(-1),.5);
 s.moveTo(a.x,a.y);
 for(const [i,b]of v.entries()){
  const p=v[(i+v.length-1)%v.length],n=v[(i+1)%v.length];
  const mix=q=>b.clone().lerp(q,Math.min(.43,curve/Math.max(1,q.distanceTo(b))));
  const u=mix(p),t=mix(n);
  s.lineTo(u.x,u.y);s.quadraticCurveTo(b.x,b.y,t.x,t.y);
 }
 s.closePath();return s;
}
function socket(add,side,[x,y,len,w,vertical,kind,count]){
 const long=kind==='quad',supply=kind==='power',rf=kind==='rf',rail=kind==='rail';
 const shell=rail||supply?gold:silver;
 const a=vertical?Math.PI*.5:0,ca=Math.cos(a),sa=Math.sin(a);
 const draw=(shape,material,color,u,v,l,d,h,z)=>add(side,shape,material,color,x+u*ca-v*sa,y+u*sa+v*ca,l,d,h,z,a);
 const body=(...p)=>draw('shell',...p);
 const stop=Math.min(w*(rf?.22:supply?.296:.32),len*.15);
 const step=(len-stop*2)/count,run=step*count;
 body('plastic',dark,0,0,len*.993,w*.922,3,.2);
 body('plastic','#12181e',0,0,run,w*.7,1.5,3);
 body('plastic',rf?'#444a50':'#303647',0,0,run,w*(supply?.12:.18),6.8,3);
 for(const k of signs){
  body('plastic','#343949',0,k*w*.393,run,w*.105,7.7,3);
  body('metal',shell,k*(len-stop)*.5,0,.88*stop,w*.863,8.7,2.9);
  body('plastic','#1a2026',k*(len*.5-stop*.68),0,.527*stop,w*.502,1.5,10.5);
  for(const j of signs)body('metal',shell,k*(len*.5-stop*.675),j*w*.354,stop*.927,w*.124,2.1,10);
  for(let i=0;i<count;i++){
   const u=step*(i-(count-1)*.5),power=supply&&count===3&&i===1;
   const width=step*(supply?.75:rf?.62:.492);
   draw('finger','metal',silver,u,k*.444*w,width,.21*w,2.75,.06);
   const t=power?2:1;
   for(let z=0;z<t;z++){
    const xx=u+(z-(t-1)/2)*(width/t);
    draw(k===side?'up':'down','contact',gold,xx,k*w*(long?.306:.234),width/t*.926,w*(long?.128:.235),6.27,4.72);
    if(long)draw(k===side?'down':'up','contact','#edc969',u+step*.31,k*w*.136,width*.942,w*.114,5.87,4.14);
   }
  }
 }
}
// One transparent lettering atlas for each board. Only designators or
// generic functions explicitly printed inside the four drawings are used.
function labels(rows,font){
 if(!rows.length)return;
 const canvas=document.createElement('canvas'),cols=4;
 canvas.width=1024;canvas.height=96*Math.ceil(rows.length/cols);
 const g=canvas.getContext('2d'),pos=[],uv=[],ix=[];
 g.textAlign='center';g.textBaseline='middle';
 for(let i=0;i<rows.length;i++){
  const [side,x,y,w,h,t,metal]=rows[i],j=i%cols,k=Math.floor(i/cols),lines=t.split('|');
  g.fillStyle=metal?'#393e43':'#c7c6b9';g.font='550 '+(lines.length===2?32:41)+'px '+font;
  lines.forEach((s,m)=>g.fillText(s,j*256+128,k*96+48+(m-(lines.length-1)*.5)*36,230));
  const [cx,cy]=xy(x,y),a=Math.min(h*.49,w*1.218);
  for(const [dx,dy]of [[-1,-1],[1,-1],[1,1],[-1,1]]){
   pos.push(cx+dx*a*side,cy+dy*a*.375,side*(base+rows[i][7]+.32));
   uv.push((j+(dx+1)/2)/cols,1-(k+(1-dy)/2)*96/canvas.height);
  }
  const off=i*4;ix.push(off,off+1,off+2,off,off+2,off+3);
 }
 const geo=new T.BufferGeometry();
 geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(ix);
 const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;
 const mat=new T.MeshBasicMaterial({map:tex,transparent:true,depthWrite:false});
 return new T.Mesh(geo,mat);
}
function batch(group,kit,z0){
 const bags=new Map(),stamp=[];
 function add(side,shape,mat,col,x,y,l,w,h,start=0,a=0){
  const k=shape+'/'+mat;
  let bag=bags.get(k);if(!bag){bag=[];bags.set(k,bag);}
  bag.push([side,col,x,y,l,w,h,start,a]);
 }
 function flush(){
  for(const [key,bag]of bags){
   const [shape,mat]=key.split('/'),g=kit.geometries[shape].clone();
   g.setAttribute('focusPart',new T.InstancedBufferAttribute(new Float32Array(bag.length),1));
   const mesh=new T.InstancedMesh(g,kit.materials[mat],bag.length);
   const matrix=new T.Matrix4(),turn=new T.Matrix4().makeRotationX(Math.PI);
   const scale=new T.Vector3(),color=new T.Color();
   for(const [i,[s,col,x,y,l,w,h,z,a]]of bag.entries()){
    // Bore rings already contain the three centres in plate coordinates.
    // Their symmetric extrusion is translated to either surface, not flipped.
    if(shape==='ring'||shape==='rim')matrix.identity();
    else{
     matrix.makeRotationZ(Math.PI*.5+a);
     if(s<0)matrix.multiply(turn);
    }
    matrix.scale(scale.set(l,w,h)).setPosition(...xy(x,y),s*(z0+z+h*.5));
    mesh.setMatrixAt(i,matrix);mesh.setColorAt(i,color.set(col));
   }
   mesh.name='estudo-'+key;group.add(mesh);
  }
  const marks=stamp.length&&labels(stamp,getComputedStyle(document.body).fontFamily);
  if(marks)group.add(marks);
 }
 return {add,stamp,flush};
}
function packageHeight(w,h,k){
 return k==='L'?Math.min(16,Math.min(w,h)*.54):k==='Y'?9:w>115?16:w>68?13:10.7;
}
// The visual lesson points at the same surfaces as the renderer. A drawing
// label must resolve unambiguously. No pin, net or component ID is created.
export function visualTarget(name){
 const matches=[];
 for(const [index,face] of faces.slice(0,2).entries()){
  const side=index?-1:1;
  const collect=(x,y,w,h,depth)=>{
   const z=side*(base+depth);
   const point=(i,j)=>new T.Vector3(...xy(x+i*w/2,y+j*h/2),z);
   matches.push({name,side,page:index+1,center:point(0,0),corners:[point(-1,-1),point(-1,1),point(1,1),point(1,-1)]});
  };
  for(const [x,y,w,h,k,ref] of face.parts)if(name===ref)collect(x,y,w,h,packageHeight(w,h,k));
  for(const [x,y,l,b,vertical,,,ref] of face.ports)if(name===ref)collect(x,y,vertical?b:l,vertical?l:b,12);
 }
 return matches.length===1?matches[0]:null;
}
function faceAssembly(bag,view){
 const source=faces[view],side=view%2?-1:1;
 const add=(...v)=>bag.add(side,...v);
 for(const [x,y,w,h,k,name]of source.parts){
  const power=k==='L',silverTop=k==='N'||k==='M'||k==='Y',processor=name==='U1000';
  const height=packageHeight(w,h,k);
  const shape=power?'coil':'ic';
  const color=processor?'#373b4e':silverTop?k==='Y'?'#bdbfc4':'#adb0ac':power?'#5d625f':name.startsWith('U_')?'#263b4d':'#282e35';
  add('ic','body','#131b20',x,y,w,h,1,.05);
  add(shape,silverTop?'steel':'body',color,x,y,.982*w,.987*h,height-1,1);
  if((!power||w>27)&&k!=='Y'){
   const r=Math.min(w,h)*.05;
   add('disc','metal',silverTop?'#696a6c':'#afb0a9',x-w*.394,y-h*.394,r,r,.26,height);
  }
  if(name){
   const caption=processor?'AP|U1000':k==='N'?'NAND|U3000':name==='U_WLAN_W'?'Wi-Fi|U_WLAN_W':name;
   bag.stamp.push([side,x,y,w,h,caption,silverTop,height]);
  }
 }
 for(const [x,y,width,depth,kind]of source.smd){
  const length=Math.max(width,depth),w=Math.min(width,depth),a=width>depth?0:Math.PI*.5;
  const h=Math.min(11,w*(kind==='c'?.82:.43));
  const plan={componentId:x+'-'+y,kind:kind==='c'?'capacitor':'resistor'};
  const part=(shape,mat,col,dx,dy,L,W,H,z)=>add(shape,mat,col,x+Math.cos(a)*dx,y+Math.sin(a)*dx,L,W,H,z,a);
  passive({plan,part,length,width:w,h,base:.13,terminal:w*.38});
 }
 for(const p of source.ports)socket(bag.add,side,p);
 for(const [type,arr]of source.pads){
  for(const [x,y,w,h]of arr)add(type==='circle'?'disc':'micro','metal',type==='gold'?gold:silver,x,y,w,h,1.1);
 }
 if(view===1||view===2)for(const [x,y]of joints)add('disc','solder',silver,x,y,9,9,1.28);
 add('ring','metal','#b8b6ad',713,317,1,1,1.2);
 add('rim','contact',gold,713,317,1,1,.31);
}
function plating(rim){
 const shapes=bores.map(([x,y,inner,outer])=>{
  const ring=new T.Shape(),hole=new T.Path(),c=xy(x,y);
  ring.absarc(...c,rim?outer+2:outer,0,Math.PI*2);
  hole.absarc(...c,rim?outer:inner,0,Math.PI*2,true);
  ring.holes.push(hole);return ring;
 });
 const tube=new T.ExtrudeGeometry(shapes,{depth:1,steps:1,curveSegments:22,bevelEnabled:false});
 return tube.translate(0,0,-.5);
}
export function createStudy(){
 const kit=partKit(),root=new T.Group(),plates=[new T.Group(),new T.Group()],frame=new T.Group();
 Object.assign(kit.geometries,{up:contactSpring(true),down:contactSpring(false),ring:plating(false),rim:plating(true),
  disc:new T.CylinderGeometry(.5,.5,1,14).rotateX(Math.PI/2)});
 root.add(...plates,frame);
 for(const [i,plate]of plates.entries()){
  const shape=outline(outlines[i],14);
  for(const [x,y,r]of bores){
   const path=new T.Path();
   path.absarc(...xy(x,y),r,0,Math.PI*2,true);shape.holes.push(path);
  }
  plate.add(edge(shape,2*base));
  const bag=batch(plate,kit,base);
  faceAssembly(bag,i*2);faceAssembly(bag,i*2+1);
  bag.flush();
 }
 const depth=32.6;
 for(const perimeter of sections)frame.add(edge(outline(perimeter,3.2),depth,true));
 const rim=batch(frame,kit,depth/2);
 for(const s of signs)for(const [x,y]of joints)rim.add(s,'disc','contact',s===1?gold:silver,x,y,9.1,9.1,1.11);
 rim.flush();
 for(const g of Object.values(kit.geometries))g.dispose();
 function dispose(){
  root.traverse(o=>{
   if(!o.isMesh)return;
   o.geometry.dispose();if(o.isInstancedMesh)o.dispose();
   if(!o.isInstancedMesh){o.material.map?.dispose();o.material.dispose();}
  });
  for(const m of Object.values(kit.materials))m.dispose();
  root.clear();
 }
 // Centres at rest leave room for the two opposing plated pads.
 return {root,plates,frame,dispose,closedGap:base+depth/2+1.28+1.11};
}
