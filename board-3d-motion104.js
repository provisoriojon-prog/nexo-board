import * as THREE from './vendor/three/three.module.min.js';

// Full meshes stay authoritative for picking, bounds, labels and idle frames.
// Only the short draw call can substitute a cheaper, screen-size-limited mesh.
function bevel(source){
 const position=source.getAttribute('position'),normal=source.getAttribute('normal');
 // roundedPackage(..., 2) has six rings of twelve vertices. Retain both
 // faces, their two shoulders and the ends of all four rounded corners.
 if(position?.count!==72||normal?.count!==72||source.index?.count!==420)return null;
 const geometry=new THREE.BufferGeometry(),indices=[];
 geometry.setAttribute('position',position);
 geometry.setAttribute('normal',normal);
 const rings=[0,2,3,5].map(z=>[0,2,3,5,6,8,9,11].map(i=>z*12+i));
 for(let k=0;k<3;k++){
  const low=rings[k],high=rings[k+1];
  for(let i=0;i<8;i++){
   const j=(i+1)%8;
   indices.push(low[i],low[j],high[j],low[i],high[j],high[i]);
  }
 }
 for(let i=1;i<7;i++)indices.push(rings[0][0],rings[0][i+1],rings[0][i],rings[3][0],rings[3][i],rings[3][i+1]);
 geometry.setIndex(indices);
 return geometry;
}

function shortcut(mesh){
 if(!mesh.isInstancedMesh||mesh.count<24)return null;
 if(mesh.parent?.name==='nexo-spacer-estimate')return new THREE.CylinderGeometry(.49,.5,1,8).rotateX(Math.PI/2);
 if(mesh.name==='mounted-ball-solder')return new THREE.SphereGeometry(.5,5,3);
 if(mesh.name==='nexo-contact-finish'){
  const profile=[[.50,-.50],[.49,.01],[.39,.44],[0,.50]].map(([x,y])=>new THREE.Vector2(x,y));
  return new THREE.LatheGeometry(profile,8).rotateX(Math.PI/2);
 }
 if(/^mounted-(smd|finger|termination)-/.test(mesh.name))return bevel(mesh.geometry);
 return null;
}

function coarse(mesh){
 if(mesh.parent?.name==='nexo-spacer-estimate')return new THREE.CylinderGeometry(.49,.5,1,5).rotateX(Math.PI/2);
 if(mesh.name==='mounted-ball-solder')return new THREE.OctahedronGeometry(.5);
 if(mesh.name==='nexo-contact-finish')return new THREE.CircleGeometry(.48,8).translate(0,0,.35);
 return new THREE.BoxGeometry(1,1,1);
}

export function motionMeshes(){
 const entries=new Map();
 const material=new THREE.MeshBasicMaterial({vertexColors:true,toneMapped:false});
 let probe=0,delays=0,slow=false,ratio=1;
 const dimensions=new THREE.Vector2();
 // Measure the next display opportunity, not the interval between input
 // events. Moving the pointer slowly must never lower the image quality.
 function watch(){
  if(slow||probe||document.hidden)return;
  const started=performance.now();
  probe=requestAnimationFrame(()=>{
   probe=0;
   delays=!document.hidden&&performance.now()-started>36?delays+1:0;
   if(delays>=2)slow=true;
  });
 }
 function reset(){
  if(probe)cancelAnimationFrame(probe);
  delays=probe=0;slow=false;
 }
 function resize(renderer,w,h,dpr){
  ratio=dpr;
  const size=renderer.getSize(dimensions);
  if(size.x!==w||size.y!==h||renderer.getPixelRatio()!==dpr)renderer.setDrawingBufferSize(w,h,dpr);
 }
 function prepare(group){
  group.traverse(mesh=>{
   if(entries.has(mesh))return;
   const light=shortcut(mesh);
   if(!light)return;
   const full=mesh.geometry;
   for(const key of ['focusPart','artRect']){
    const attr=full.getAttribute(key);
    if(attr)light.setAttribute(key,attr);
   }
   // Matrices are in board units. The largest footprint in a batch sets its
   // limit. A magnified batch keeps the original geometry even during orbit.
   let span2=0;
   const m=mesh.instanceMatrix.array;
   for(let i=0;i<mesh.count*16;i+=16){
    span2=Math.max(span2,m[i]**2+m[i+1]**2+m[i+2]**2,m[i+4]**2+m[i+5]**2+m[i+6]**2);
   }
   entries.set(mesh,{mesh,full,light,span:Math.sqrt(span2)});
  });
 }
 function draw(renderer,scene,camera,moving){
  const {x:w,y:h}=renderer.getSize(dimensions);
  const lite=slow&&moving;
  const density=lite?Math.min(ratio,Math.sqrt(500000/Math.max(1,w*h))):ratio;
  if(renderer.getPixelRatio()!==density)renderer.setDrawingBufferSize(w,h,density);
  const pxPerUnit=h*ratio*camera.zoom/(camera.top-camera.bottom);
  if(moving)watch();
  if(!moving||!entries.size){renderer.render(scene,camera);return;}
  try{
   for(const item of entries.values()){
    const px=item.span*pxPerUnit;
    const source=item.mesh;
    if(!source.visible||!source.parent?.visible)continue;
    if(lite&&px<=36&&!source.material.uniforms?.inspection?.value&&
       !item.full.getAttribute('focusPart')?.array.some(v=>v!==0)){
     const proxy=batchMesh(item,material);
     if(proxy){
      proxy.matrix.copy(source.matrix);
      source.parent.add(proxy);source.visible=false;
      continue;
     }
    }
    if(px<=28)source.geometry=item.light;
   }
   renderer.render(scene,camera);
  }finally{
   for(const item of entries.values()){
    item.mesh.geometry=item.full;
    if(item.batch?.parent){item.batch.removeFromParent();item.mesh.visible=true;}
   }
  }
 }
 function dispose(){
  for(const item of entries.values()){item.light.dispose();item.batch?.geometry.dispose();}
  material.dispose();
  entries.clear();
 }
 return {prepare,draw,dispose,resize,reset};
}

// Software WebGL can spend more time dispatching thousands of tiny instances
// than shading the entire PCB. Batch only during a sustained slow interaction.
// Nothing here participates in measurement, selection or camera fitting.
function batchShape(mesh){
 const temp=coarse(mesh),p=temp.getAttribute('position');
 const unique=new Map(),points=[],indices=[];
 for(let i=0;i<(temp.index?.count||p.count);i++){
  const j=temp.index?temp.index.getX(i):i;
  const x=p.getX(j),y=p.getY(j),z=p.getZ(j),key=[x,y,z].join(',');
  if(!unique.has(key)){unique.set(key,points.length/3);points.push(x,y,z);}
  indices.push(unique.get(key));
 }
 temp.dispose();
 return {points,indices};
}
function batchMesh(item,material){
 const {mesh}=item;
 const version=mesh.instanceMatrix.version+'|'+(mesh.instanceColor?.version||0)+'|'+mesh.count;
 if(item.batch&&item.version===version)return item.batch;
 const m=mesh.instanceMatrix.array,colors=mesh.instanceColor?.array;
 const {points,indices}=batchShape(mesh);
 const vertices=points.length/3*mesh.count;
 if(vertices>320000)return null;
 const positions=new Float32Array(vertices*3),rgb=new Float32Array(positions.length);
 const Index=vertices>65535?Uint32Array:Uint16Array;
 const index=new Index(indices.length*mesh.count);
 const fallback=mesh.material.color||{r:1,g:1,b:1};
 for(let i=0,k=0;i<mesh.count;i++,k+=16){
  const r=colors?colors[i*3]:fallback.r,g=colors?colors[i*3+1]:fallback.g,b=colors?colors[i*3+2]:fallback.b;
  const offset=i*points.length;
  for(let j=0;j<points.length;j+=3){
   const x=points[j],y=points[j+1],z=points[j+2],v=offset+j;
   positions[v]  =m[k]*x+m[k+4]*y+m[k+8]*z+m[k+12];
   positions[v+1]=m[k+1]*x+m[k+5]*y+m[k+9]*z+m[k+13];
   positions[v+2]=m[k+2]*x+m[k+6]*y+m[k+10]*z+m[k+14];
   const shade=.77+.48*z;
   rgb[v]=shade*r;rgb[v+1]=shade*g;rgb[v+2]=shade*b;
  }
  for(let j=0;j<indices.length;j++)index[i*indices.length+j]=indices[j]+offset/3;
 }
 const geo=new THREE.BufferGeometry();
 geo.setAttribute('position',new THREE.BufferAttribute(positions,3));
 geo.setAttribute('color',new THREE.BufferAttribute(rgb,3));
 geo.setIndex(new THREE.BufferAttribute(index,1));
 item.batch?.geometry.dispose();
 const proxy=new THREE.Mesh(geo,material);
 proxy.name='motion-'+mesh.name;
 proxy.frustumCulled=false;
 proxy.matrixAutoUpdate=false;
 item.batch=proxy;item.version=version;
 return proxy;
}
