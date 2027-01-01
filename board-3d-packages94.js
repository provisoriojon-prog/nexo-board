import {partKit,passive,coil,integrated,socket,simCover,leafSpring,simSocket,contactSpring} from './board-3d-parts99.js?v=115';
import * as THREE from './vendor/three/three.module.min.js';
import {detailed,buildDetail,simProfile} from './board-fitted113.js?v=115';

/* Estimated populated packages. The classifier decides whether a position exists;
 * this module never infers population or connector type from a reference name.
 * XY is copied from the board; heights are estimated in mm, not measured CAD. */
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const finite=n=>typeof n==='number'&&Number.isFinite(n);
const point=(m,x,y)=>[m[0]*x+m[2]*y+m[4],m[1]*x+m[3]*y+m[5]];
const key=id=>String(id);
const identity=[1,0,0,1,0,0];
const PALETTE={ceramic:'#b79769',resistor:'#252b31',inductor:'#424b50',ic:'#20272c',silver:'#a4aaae',gold:'#c8a65a',polymer:'#343b40',cavity:'#171d21',marker:'#8b9296'};
const SUPPORTED=new Set(['capacitor','resistor','inductor','ic','fpc','sim','filter','transistor','diode','crystal','rf','passive']);
function legacySimCover(mirrored,family){
 const [edge,...windows]=simProfile(mirrored,family);
 const points=path=>path.map(([x,y])=>new THREE.Vector2(x,y));
 const plate=new THREE.Shape(points(edge));
 for(const hole of windows)plate.holes.push(new THREE.Path(points(hole)));
 const geometry=new THREE.ExtrudeGeometry(plate,{depth:.92,steps:1,bevelEnabled:true,bevelSize:.0019,bevelThickness:.04,bevelSegments:2});
 geometry.translate(0,0,-.46);
 return geometry;
}
function rfRing(){
 const profile=[[.38,-.5],[.49,-.5],[.5,-.36],[.5,.35],[.485,.475],[.45,.5],[.395,.5],[.37,.39],[.37,-.36],[.38,-.5]];
 return new THREE.LatheGeometry(profile.map(([r,z])=>new THREE.Vector2(r,z)),24).rotateX(Math.PI/2);
}
function moduleBody(outline,mirrored){
 const path=new THREE.Shape(outline.map(([x,y])=>new THREE.Vector2(mirrored?-x:x,y)));
 const body=new THREE.ExtrudeGeometry(path,{depth:.88,steps:1,bevelEnabled:true,bevelSize:.002,bevelThickness:.06,bevelSegments:2});
 return body.translate(0,0,-.44);
}

export function estimatedHeightMm(kind,lengthMm,widthMm,style=''){
 const w=Math.min(lengthMm,widthMm),l=Math.max(lengthMm,widthMm);
 if(kind==='capacitor')return clamp(w*.72,.13,1.05);
 if(kind==='resistor')return clamp(w*.34,.10,.45);
 if(kind==='inductor')return style==='power-inductor'?clamp(w*.60,.65,1.65):clamp(w*.58,.20,1.2);
 if(kind==='ic')return clamp(.38+Math.sqrt(Math.max(.01,l*w))*.035,.42,1.0);
 if(kind==='fpc')return .60;
 if(kind==='sim')return 1.22;
 return 0;
}

function footprint(plan,component){
 const b=plan.bbox||component?.bbox;
 if(!Array.isArray(b)||b.length!==4||!b.every(finite))return null;
 const explicit=Array.isArray(plan.size)&&plan.size.length===2&&plan.size.every(n=>finite(n)&&n>0);
 const center=Array.isArray(plan.center)&&plan.center.every(finite)?plan.center:[(b[0]+b[2])/2,(b[1]+b[3])/2];
 const size=explicit?plan.size:[b[2]-b[0],b[3]-b[1]],angle=explicit&&finite(plan.angleRad)?plan.angleRad:0;
 return size.every(n=>n>0)&&center.length===2?{center,size,angle}:null;
}

/**
 * Plans: {componentId,kind,bbox,center?,size?,angleRad?,heightMm?,pins?,
 *         packageStyle?,populated?}. Coordinates and size use source board units.
 * z is the exterior PCB surface in scene units. side is 'front' or 'back'.
 * Returned meshes are children of group. Raycast them along with the opaque PCB
 * and use pick(hit) only for the nearest hit, so hidden backside parts cannot win.
 */
export function createMountedGroup({data,face,classifier,plans=[],ratio,origin=[0,0],z=0,side='front',unitsPerMm,realistic=false}){
 if(!finite(ratio)||ratio<=0||!finite(unitsPerMm)||unitsPerMm<=0)throw Error('A escala física é necessária para montar os componentes.');
 const mm=ratio*unitsPerMm,sign=side==='back'?-1:1,transform=face?.transform||identity,group=new THREE.Group();group.name='nexo-mounted-components';
 const components=new Map((data?.components||[]).map(c=>[key(c.id),c])),pinMap=new Map((data?.pins||[]).map(p=>[key(p.id),p])),faceIds=new Set((face?.components||[]).map(c=>key(typeof c==='object'?c.id:c))),buckets=new Map(),records=new Map(),meshes=[];
 const kit=realistic?partKit():null;
 const geometries=kit?.geometries||{box:new THREE.BoxGeometry(1,1,1),ball:new THREE.SphereGeometry(.5,8,5),dot:new THREE.CylinderGeometry(.5,.5,1,12)};
 geometries.dot?.rotateX(Math.PI/2);
 // Diffuse technical blocks: no specular reflection or decorative bevels.
 const materials=kit?.materials||{body:new THREE.MeshLambertMaterial({color:0xffffff}),metal:new THREE.MeshLambertMaterial({color:0xffffff}),plastic:new THREE.MeshLambertMaterial({color:0xffffff})};
 let artwork=null;const owned=[];
 const stats={realistic,markings:0,components:0,componentIds:[],instances:0,drawCalls:0,byKind:{},solderBalls:0,contactPads:0,skipped:[],side,estimated:true,minHeightMm:Infinity,maxHeightMm:0};
 const planMap=new Map();let disposed=false,selected=new Set(),visible=null;
 function add(plan,geometry,material,color,cx,cy,width,depth,height,outward,angle=0,highlight=false,pinId=null){
  if(![cx,cy,width,depth,height,outward,angle].every(finite)||width<=0||depth<=0||height<=0)return;
  const cos=Math.cos(angle),sin=Math.sin(angle),p=point(transform,cx,cy),ex=[transform[0]*cos+transform[2]*sin,transform[1]*cos+transform[3]*sin],ey=[-transform[0]*sin+transform[2]*cos,-transform[1]*sin+transform[3]*cos];
  // InstancedMesh requires a non-negative determinant. Symmetric primitives can
  // reverse this basis. Asymmetric stampings use their reflected geometry.
  const mirrored=(ex[0]*ey[1]-ex[1]*ey[0])*sign<0;
  if(mirrored){ex[0]*=-1;ex[1]*=-1;}
  if(plan.bodyProfile&&(geometry==='ic'||geometry==='box'&&material==='body')){
   geometry='module-'+plan.componentId+(mirrored?'-mirror':'');
   geometries[geometry]??=moduleBody(plan.bodyProfile,mirrored);
  }else if(geometry==='springUp'||geometry==='springDown'){
   geometries[geometry]??=contactSpring(geometry==='springUp');
  }else if(geometry==='simCover'){
   if(mirrored)geometry='simCoverFlipped';
   geometries[geometry]??=simCover(mirrored);
  }else if(geometry.startsWith('sim-')){
   const flip=mirrored!==!!plan.reverse;
   if(flip)geometry+='Reverse';
   geometries[geometry]??=legacySimCover(flip,plan.simFamily);
  }else if(geometry==='rfRing'){
   geometries.rfRing??=rfRing();
  }else if(geometry==='rfPin'){
   geometries.rfPin??=new THREE.CylinderGeometry(.5,.5,1,18).rotateX(Math.PI/2);
  }else if(geometry==='leaf'||geometry==='leafReverse'){
   const flip=mirrored!==(geometry==='leafReverse');
   geometry=flip?'leafFlipped':'leaf';
   geometries[geometry]??=leafSpring(flip);
  }
  const matrix=new THREE.Matrix4().set(ex[0]*width*ratio,ey[0]*depth*ratio,0,(p[0]-origin[0])*ratio,ex[1]*width*ratio,ey[1]*depth*ratio,0,(p[1]-origin[1])*ratio,0,0,sign*height*mm,z+sign*outward*mm,0,0,0,1);
  const bucketKey=geometry+':'+material;if(!buckets.has(bucketKey))buckets.set(bucketKey,{geometry,material,items:[]});
  buckets.get(bucketKey).items.push({componentId:plan.componentId,kind:plan.kind,pinId,matrix,mirrored,color:new THREE.Color(color),highlight});stats.instances++;
 }
 function resolvePins(plan,component){return(plan.pins||component?.pins||[]).map(p=>typeof p==='object'?p:pinMap.get(key(p))).filter(p=>p&&finite(p.x)&&finite(p.y)&&!p.via&&(!p.hole||plan.packageStyle==='sim-deck'));}
 for(const plan of plans){
  const component=components.get(key(plan.componentId)),f=footprint(plan,component);
  if(plan.populated===false||!SUPPORTED.has(plan.kind)||!f||!faceIds.has(key(plan.componentId))){stats.skipped.push(plan.componentId);continue;}
  const [length,width]=f.size,angle=f.angle,[cx,cy]=f.center,cos=Math.cos(angle),sin=Math.sin(angle),pins=resolvePins(plan,component);
  const h=finite(plan.heightMm)&&plan.heightMm>0?clamp(plan.heightMm,.05,5):estimatedHeightMm(plan.kind,length/unitsPerMm,width/unitsPerMm,plan.packageStyle);
  const offset=(x,y)=>[cx+x*cos-y*sin,cy+x*sin+y*cos],part=(geometry,material,color,x,y,l,w,height,bottom,highlight=false,pinId=null,tilt=0)=>{const p=offset(x,y);add(plan,geometry,material,color,p[0],p[1],l,w,height,bottom+height/2,angle+tilt,highlight,pinId);};
  const terminal=Math.min(length*.22,unitsPerMm*.25),base=.025;
  const params={plan,part,length,width,h,base,terminal,pins,cx,cy,cos,sin,unit:unitsPerMm};
  if(detailed(plan)){
   if(!realistic)params.part=(shape,material,...args)=>part(shape.startsWith('sim-')||shape.startsWith('rf')?shape:'box',
    material==='contact'||material==='steel'?'metal':material==='ceramic'?'body':material,...args);
   stats.contactPads+=buildDetail(params);
  }else if(plan.kind==='sim'){
   if(realistic)stats.contactPads+=simSocket(params);
   else part('box','metal',PALETTE.silver,0,0,length,width,h,base,true);
  }else if(realistic&&(plan.kind==='capacitor'||plan.kind==='resistor')){
   passive(params);
  }else if(realistic&&plan.kind==='inductor'){
   coil(params);
  }else if(plan.socket&&globalThis.NexoConnectors112){
   if(!realistic)params.part=(shape,material,...args)=>part(shape.startsWith('spring')?shape:'box',material==='contact'?'metal':material,...args);
   stats.contactPads+=globalThis.NexoConnectors112.build(params);
  }else if(realistic&&plan.kind==='fpc'){
   stats.contactPads+=socket(params);
  }else if(plan.kind==='capacitor'){
   part('box','body',PALETTE.ceramic,0,0,length*.72,width*.95,h,base,true);
   for(const k of [-1,1])part('box','metal',PALETTE.silver,k*(length-terminal)/2,0,terminal,width,h,base);
  }else if(plan.kind==='resistor'){
   part('box','body',PALETTE.resistor,0,0,length*.72,width*.95,h,base,true);
   for(const k of [-1,1])part('box','metal',PALETTE.silver,k*(length-terminal)/2,0,terminal,width,h,base);
  }else if(plan.kind==='inductor'){
   for(const k of [-1,1])part('box','metal',PALETTE.silver,k*length*.36,0,length*.25,width*.91,.10,base);
   part('box','body',PALETTE.inductor,0,0,length*.96,width*.96,h-.06,base+.06,true);
  }else if(plan.kind==='ic'){
   const round=p=>p.copper?.some(q=>q.kind==='circle'||q.kind==='ellipse'||q.kind==='oval');
   const bga=plan.terminalStyle==='lands'?false:plan.terminalStyle==='balls'?true:(plan.packageStyle==='bga'||plan.packageStyle==='wlcsp'||(plan.packageStyle!=='qfn'&&pins.filter(round).length>=Math.max(2,pins.length*.45)));
   const padAreas=pins.map(p=>p.bbox?(p.bbox[2]-p.bbox[0])*(p.bbox[3]-p.bbox[1]):0).filter(n=>n>0).sort((a,b)=>a-b),medianPadArea=padAreas[Math.floor(padAreas.length/2)]||Infinity;
   const stand=clamp(finite(plan.standoffMm)?plan.standoffMm:(bga?.115:.045),.025,.25),bodyHeight=Math.max(.12,h-stand);
   // The IC outline is already the body envelope. Shrinking it exposes outer
   // BGA rows from above; solder must remain under this original envelope.
   if(realistic)integrated({...params,stand,bodyHeight});
   else{
   part('box','body',PALETTE.ic,0,0,length,width,bodyHeight,stand,true);
   const dot=Math.min(length,width)*.052;
   part('dot','plastic',PALETTE.marker,-length*.365,width*.365,dot,dot,.009,stand+bodyHeight+.001);
   }
   for(const p of pins){
    const b=p.bbox,w=b?b[2]-b[0]:0,d=b?b[3]-b[1]:0;if(w<=0||d<=0)continue;
    if(bga&&(round(p)||plan.terminalEvidence==='package')&&w*d<=medianPadArea*4){
     const diameter=Math.min(w,d)*.88;add(plan,'ball',realistic?'solder':'metal',realistic?'#b9c4ca':PALETTE.silver,p.x,p.y,diameter,diameter,stand,stand/2,0,false,p.id);stats.solderBalls++;
    }else{
     add(plan,'box',realistic?'solder':'metal',realistic?'#c6c3bd':PALETTE.silver,p.x,p.y,w*.88,d*.88,stand,stand/2,0,false,p.id);stats.contactPads++;
    }
   }
  }else if(plan.kind==='fpc'){
   const wall=Math.min(width*.19,unitsPerMm*.18),floor=Math.min(.10,h*.18),frameH=Math.max(.10,h-floor),innerWidth=width-2*wall;
   part('box','plastic',PALETTE.polymer,0,0,length,width,floor,base,true);
   part('box','plastic',PALETTE.cavity,0,0,length-wall*2,innerWidth,.012,base+floor);
   for(const k of [-1,1]){
    part('box','plastic',PALETTE.polymer,0,k*(width-wall)/2,length,wall,frameH,base+floor,true);
    part('box','plastic',PALETTE.polymer,k*(length-wall)/2,0,wall,innerWidth,frameH,base+floor,true);
    part('box','metal',PALETTE.silver,k*(length-wall*.8)/2,0,wall*.8,width*.97,Math.max(.04,frameH*.70),base+floor);
   }
   // Contact strips use the real pad positions rather than an invented pin count.
   for(const p of pins){
    const dx=p.x-cx,dy=p.y-cy,lx=dx*cos+dy*sin,ly=-dx*sin+dy*cos,b=p.bbox;
    if(!b)continue;const padWidth=Math.min(b[2]-b[0],b[3]-b[1]),cw=Math.min(Math.max(padWidth*.45,unitsPerMm*.035),unitsPerMm*.16),x=clamp(lx,-length/2+wall,length/2-wall),y=Math.sign(ly||1)*(width/2-wall*.92);
    part('box','metal',PALETTE.gold,x,y,cw,wall*1.6,Math.max(.025,frameH*.55),base+floor);stats.contactPads++;
   }
  }
  stats.components++;stats.componentIds.push(plan.componentId);planMap.set(key(plan.componentId),plan);stats.byKind[plan.kind]=(stats.byKind[plan.kind]||0)+1;stats.minHeightMm=Math.min(stats.minHeightMm,h);stats.maxHeightMm=Math.max(stats.maxHeightMm,h);
 }
 const hiddenMatrix=new THREE.Matrix4().makeScale(0,0,0),cyan=new THREE.Color('#57c1c9');
 for(const bucket of buckets.values()){
  const geometry=realistic?geometries[bucket.geometry].clone():geometries[bucket.geometry];
  if(realistic){
   owned.push(geometry);
   geometry.setAttribute('focusPart',new THREE.InstancedBufferAttribute(new Float32Array(bucket.items.length),1).setUsage(THREE.DynamicDrawUsage));
   if(bucket.material==='lid')geometry.setAttribute('artRect',new THREE.InstancedBufferAttribute(new Float32Array(bucket.items.length*4),4));
  }
  const mesh=new THREE.InstancedMesh(geometry,materials[bucket.material],bucket.items.length);mesh.name='mounted-'+bucket.geometry+'-'+bucket.material;mesh.userData.nexoMounted94=true;mesh.userData.faceId=face?.id;mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);mesh.frustumCulled=true;
  bucket.items.forEach((item,i)=>{mesh.setMatrixAt(i,item.matrix);mesh.setColorAt(i,item.color);item.mesh=mesh;item.index=i;item.visible=true;const id=key(item.componentId);if(!records.has(id))records.set(id,[]);records.get(id).push(item);});
  mesh.userData.instances=bucket.items;mesh.computeBoundingBox();mesh.computeBoundingSphere();group.add(mesh);meshes.push(mesh);
 }
 stats.drawCalls=meshes.length;if(!stats.components)stats.minHeightMm=0;
 function setArtwork(map){
  if(disposed||!realistic||!map)return false;
  artwork?.dispose();artwork=map;materials.lid.uniforms.atlas.value=map.texture;stats.markings=0;
  for(const mesh of meshes){
   const uv=mesh.geometry.getAttribute('artRect');if(!uv)continue;
   for(const item of mesh.userData.instances){
    const tile=map.entries.get(key(item.componentId));
    if(!tile){uv.setXYZW(item.index,0,0,0,0);continue;}
    const [x,y,w,h]=tile;uv.setXYZW(item.index,item.mirrored?x+w:x,y,item.mirrored?-w:w,h);
    stats.markings++;
   }
   uv.needsUpdate=true;
  }
  return true;
 }
 function setSelectedIds(ids){
  if(disposed)return false;const next=new Set(Array.from(ids||[],key)),changed=new Set([...selected].filter(id=>!next.has(id)).concat([...next].filter(id=>!selected.has(id))));if(!changed.size)return false;selected=next;
  for(const cid of changed)for(const item of records.get(cid)||[]){if(!item.highlight)continue;
   if(realistic){const attr=item.mesh.geometry.getAttribute('focusPart');attr.setX(item.index,selected.has(cid)?1:0);attr.needsUpdate=true;continue;}
   const color=item.color.clone();if(selected.has(cid))color.lerp(cyan,.76);item.mesh.setColorAt(item.index,color);item.mesh.instanceColor.needsUpdate=true;}
  return true;
 }
 function setSelected(id){return setSelectedIds(id==null?[]:[id]);}
 function setVisible(ids){
  if(disposed)return false;const next=ids==null?null:new Set(Array.from(ids,key));let changed=false;visible=next;
  for(const mesh of meshes){let count=0,dirty=false;for(const item of mesh.userData.instances){const show=!visible||visible.has(key(item.componentId));if(show)count++;if(show===item.visible)continue;item.visible=show;mesh.setMatrixAt(item.index,show?item.matrix:hiddenMatrix);dirty=changed=true;}mesh.visible=count>0;if(dirty)mesh.instanceMatrix.needsUpdate=true;}
  return changed;
 }
 function update(options={}){let changed=false;if(Object.prototype.hasOwnProperty.call(options,'selectedIds'))changed=setSelectedIds(options.selectedIds)||changed;else if(Object.prototype.hasOwnProperty.call(options,'selectedId'))changed=setSelected(options.selectedId)||changed;if(Object.prototype.hasOwnProperty.call(options,'visibleIds'))changed=setVisible(options.visibleIds)||changed;return changed;}
 function pick(hit){
  if(disposed||!group.visible||!hit?.object?.userData?.nexoMounted94||!meshes.includes(hit.object)||!hit.object.visible)return null;
  const item=hit.object.userData.instances[hit.instanceId];
  if(!item?.visible)return null;
  const result={componentId:item.componentId,faceId:face?.id,kind:item.kind,mounted:true};
  // Only a finger explicitly associated with an electrical signal can
  // select a pin. The polymer guide, mounting tabs and shell select the
  // socket. Do not choose a nearby pin across rows or across a layer.
  if(item.kind==='fpc'&&item.pinId!=null){
   const plan=planMap.get(key(item.componentId)),s=plan?.socket;
   if(s?.series===115&&s.fingers.includes(item.pinId)){
    const pin=plan.pins.find(p=>p.id===item.pinId);
    if(pin&&!pin.via&&pin.part===item.componentId&&classifier?.kind(pin)==='signal')result.pinId=pin.id;
   }
  }
  return result;
 }
 function dispose(){if(disposed)return;disposed=true;group.removeFromParent();group.clear();artwork?.dispose();artwork=null;for(const g of owned)g.dispose();owned.length=0;for(const geometry of Object.values(geometries))geometry.dispose();for(const material of Object.values(materials))material.dispose();for(const mesh of meshes){mesh.dispose();delete mesh.userData.instances;}records.clear();planMap.clear();buckets.clear();meshes.length=0;}
 // The study can isolate an existing package for a draw without changing
 // its population, the canonical transforms or the picker.
 function instancesFor(id){return group.visible?(records.get(key(id))||[]).filter(i=>i.visible&&i.mesh.visible):[];}
 return{group,stats,meshes,pick,update,instancesFor,setArtwork,setSelected,setSelectedIds,setVisible,getPlan:id=>planMap.get(key(id))||null,dispose};
}
