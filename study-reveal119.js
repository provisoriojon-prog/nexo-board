/* The only animated geometry here is an existing mounted package. The PCB,
   copper, pads and original picker stay in their own coordinate system.
   The same renderer first captures the stationary board in the trace canvas,
   then draws just the small moving batch in front of it. */
import * as THREE from './vendor/three/three.module.min.js';
import {clamp} from './study-geometry105.js?v=120';

const V=THREE.Vector3,M=THREE.Matrix4,hidden=new M().makeScale(0,0,0);
const smooth=t=>{t=clamp(t,0,1);return t*t*t*(10+t*(6*t-15));};
const ramp=(value,a,b)=>smooth((value-a)/(b-a));
const bounds=points=>{
 let x=Infinity,y=Infinity,r=-Infinity,b=-Infinity;
 for(const p of points){x=Math.min(x,p.x);y=Math.min(y,p.y);r=Math.max(r,p.x);b=Math.max(b,p.y);}
 return {x,y,w:r-x,h:b-y};
};
const contains=(box,p,m=0)=>p.x>=box.x-m&&p.x<=box.x+box.w+m&&p.y>=box.y-m&&p.y<=box.y+box.h+m;
const intersection=(a,b)=>Math.max(0,Math.min(a.x+a.w,b.x+b.w)-Math.max(a.x,b.x))*
 Math.max(0,Math.min(a.y+a.h,b.y+b.h)-Math.max(a.y,b.y));

// A directed chain can show only its final receiver. A single neutral
// pair in the guided lab can also expose the IC at the second point for
// inspection. This is a camera choice and never changes signal direction.
export function revealIC(paths){
 const directed=paths.filter(p=>p.directed);
 const sources=new Set(directed.map(p=>p.from.partId));
 const inspect=paths.length===1&&paths[0].inspectPair&&!paths[0].directed;
 const ends=inspect?paths:directed.filter(p=>!sources.has(p.to.partId));
 if(!ends.length||new Set(ends.map(p=>p.to.partId)).size!==1)return null;
 const {face,partId}=ends[0].to,mounted=face.mounted;
 // Trust the mounted model, not a reference prefix. Only an actual IC
 // with a mapped terminal can leave the board. R, C, L and sockets stay put.
 if(!mounted?.group.visible||mounted.getPlan(partId)?.kind!=='ic')return null;
 const items=mounted.instancesFor(partId);
 if(!items.some(i=>i.kind==='ic'&&i.pinId===ends[0].to.id))return null;
 return {path:ends[0],items,mounted};
}
function destination(lines,width,height){
 const chip=revealIC(lines.map(l=>l.path));
 if(!chip)return null;
 const line=lines.find(l=>l.path===chip.path);
 if(!line.showB||line.length<=.1||line.b.x<=0||line.b.x>=width||line.b.y<=0||line.b.y>=height)return null;
 return {line,items:chip.items,mounted:chip.mounted};
}

function isolate(items,scene){
 const root=new THREE.Group(),layer=new THREE.Scene(),batches=new Map();
 root.matrixAutoUpdate=false;layer.add(root);
 for(const obj of scene.children)if(obj.isLight)layer.add(obj.clone());
 for(const item of items){
  if(!batches.has(item.mesh))batches.set(item.mesh,[]);
  batches.get(item.mesh).push(item);
 }
 const replicas=[];
 for(const [mesh,rows] of batches){
  const shape=mesh.geometry.clone(),attrs=[];
  // Each isolated batch has a new, dense instance index. Preserve its actual
  // lid UVs and selection flag even when the atlas arrives after opening 3D.
  for(const key of ['focusPart','artRect']){
   const original=mesh.geometry.getAttribute(key);
   if(!original)continue;
   const n=original.itemSize,copy=new THREE.InstancedBufferAttribute(new Float32Array(n*rows.length),n);
   shape.setAttribute(key,copy);attrs.push({original,copy,n});
  }
  const piece=new THREE.InstancedMesh(shape,mesh.material,rows.length);
  piece.frustumCulled=false;
  rows.forEach((item,i)=>piece.setMatrixAt(i,item.matrix));
  replicas.push({piece,attrs,rows,mesh});root.add(piece);
 }
 const box=new THREE.Box3().setFromObject(root),corners=[];
 for(const x of [box.min.x,box.max.x])for(const y of [box.min.y,box.max.y])for(const z of [box.min.z,box.max.z])corners.push(new V(x,y,z));
 const color=new THREE.Color();
 function sync(){
  for(const {piece,attrs,rows,mesh} of replicas){
   rows.forEach((item,i)=>{
    mesh.getColorAt(item.index,color);piece.setColorAt(i,color);
    for(const {original,copy,n} of attrs){
     const src=original.array,off=item.index*n;
     for(let j=0;j<n;j++)copy.array[i*n+j]=src[off+j];
    }
   });
   piece.instanceColor.needsUpdate=true;
   for(const {copy} of attrs)copy.needsUpdate=true;
  }
 }
 function mask(on){
  for(const [mesh,rows] of batches){
   for(const item of rows)mesh.setMatrixAt(item.index,on?hidden:item.matrix);
   mesh.instanceMatrix.needsUpdate=true;
  }
 }
 function drawBoard(render){
  // No animation may outlive the draw that hid the original instances.
  try{mask(true);render();}finally{mask(false);}
 }
 function dispose(){
  for(const {piece} of replicas){piece.dispose();piece.geometry.dispose();}
  root.clear();layer.clear();batches.clear();
 }
 return {root,layer,center:box.getCenter(new V()),corners,sync,drawBoard,dispose,
  matches:next=>items.length===next.length&&items.every((item,i)=>item===next[i])};
}

// In this orthographic viewer the camera axes are fixed. Rotate in real
// world space about a hinge perpendicular to travel. Select the landing
// pose in screen space so that the pad and approach to it remain visible.
function arrange(part,target,lines,camera,width,height,reserved){
 const {mounted,items,line}=target,terminal=line.path.to;
 const world=mounted.group.matrixWorld,center=part.center.clone().applyMatrix4(world);
 const offsets=part.corners.map(c=>c.clone().applyMatrix4(world).sub(center));
 const normal=new V(0,0,terminal.face.side==='front'?1:-1).transformDirection(world);
 if(normal.z<.2)return null;
 const pp=height*camera.zoom/(camera.top-camera.bottom);
 const at=p=>{const a=p.clone().project(camera);return {x:(1+a.x)*width/2,y:(1-a.y)*height/2};};
 const c=at(center),home=bounds(offsets.map(v=>at(v.clone().add(center))));
 const {w,h}=home,span=Math.hypot(w,h);
 const padding=clamp(span*.12,13,30);
 const centerShift=new M().makeTranslation(-center.x,-center.y,-center.z).multiply(world);
 const pins=lines.flatMap(l=>[l.a,l.b]);
 const points=lines.flatMap(l=>l.vertices.filter((p,i)=>i%Math.ceil(l.vertices.length/90)===0));
 const receiver=line.b,contact=items.find(i=>i.pinId===terminal.id);
 const terminalPoint=new V().setFromMatrixPosition(contact.matrix);
 const contacts=items.filter(item=>item.pinId!=null).length;
 const edge=Math.min(10,Math.min(width,height)*.02);
 const view={x:edge,y:edge,w:width-edge*2,h:height-edge*2};
 let best=null;
 for(let i=0;i<24;i++){
  const a=i*Math.PI/12,dx=Math.cos(a),dy=Math.sin(a);
  const axis=new V(dy,dx,0),slope=Math.atan2(normal.x*dx-normal.y*dy,normal.z);
  // The BGA array (or land grid) is part of the same rigid assembly.
  const turn=clamp(2.36-slope,1.65,2.84);
  const pose=new M().makeRotationAxis(axis,turn);
  const projected=offsets.map(o=>o.clone().applyMatrix4(pose));
  const box=bounds(projected.map(v=>at(v.clone().add(center))));
  const req=(w+box.w)/2+padding,reqY=(h+box.h)/2+padding;
  const side=Math.min(req/(Math.abs(dx)||.0001),reqY/(Math.abs(dy)||.0001));
  // A macro view can be much smaller than the chip. Leave the pad and
  // its local route clear even when only a corner of the lifted IC fits.
  const margin=(Math.abs(dx)*box.w+Math.abs(dy)*box.h)*.5;
  const pinDistance=(receiver.x-c.x)*dx+(receiver.y-c.y)*dy+margin+padding;
  const lengths=[side,Math.max(37,side*.79,pinDistance),Math.max(35,side*.56,pinDistance)];
  for(const length of lengths){
   const X=box.w<view.w?clamp(dx*length,edge-box.x,width-edge-box.w-box.x):dx*length;
   const Y=box.h<view.h?clamp(dy*length,edge-box.y,height-edge-box.h-box.y):dy*length;
   const end={...box,x:box.x+X,y:box.y+Y};
   const constrained=Math.hypot(dx*length-X,dy*length-Y)/Math.max(1,span);
   const area=Math.max(1,end.w*end.h),outside=1-intersection(view,end)/area;
   const overlap=intersection(home,end)/Math.max(1,Math.min(w*h,area));
   const issue=pins.some(p=>contains(end,p,13));
   const crossing=points.filter(p=>contains(end,p,6)).length;
   const score=(issue?5000:0)+outside*370+overlap*150+constrained*22+
    (reserved?intersection(end,reserved)/area*240:0)+Math.min(400,crossing*21)+
    length/Math.max(30,span)*8+(1+dy)*5+Math.abs(slope)*2;
   if(!best||score<best.score)best={axis,turn,X,Y,end,score};
  }
 }
 if(!best||contains(best.end,receiver,8))return null;
 const {axis,turn,X,Y,end}=best,rotation=new M(),shift=new V(),tmp=new V(),pivot=new V();
 const originalLow=Math.min(...offsets.map(p=>p.dot(normal)));
 const lift=clamp(span*.20,11,48),zRise=clamp(span*.35,23,90);
 const bowHeight=clamp(Math.min(home.y,end.y)*.38,0,lift*.72);
 function place(t){
  const travel=ramp(t,.05,1),angle=turn*ramp(t,.125,.99),bow=Math.sin(Math.PI*t);
  rotation.makeRotationAxis(axis,angle);
  shift.set((X*travel+normal.x*bow*lift)/pp,(-Y*travel+(.28*normal.y*lift+bowHeight)*bow)/pp,0);
  // Keep the nearest corner above the actual face throughout the turn.
  let low=Infinity;
  for(const v of offsets)low=Math.min(low,tmp.copy(v).applyMatrix4(rotation).dot(normal));
  const clear=originalLow-low-shift.dot(normal)+(lift*.65*t+zRise*bow)/pp;
  shift.z=Math.max(zRise*t/pp,clear/normal.z);
  rotation.setPosition(pivot.copy(center).add(shift));
  part.root.matrix.multiplyMatrices(rotation,centerShift);
  part.root.matrixWorldNeedsUpdate=true;
  return at(tmp.copy(terminalPoint).applyMatrix4(part.root.matrix));
 }
 return {line,home,end,contacts,span,place};
}

export function createReveal(stage){
 const marker=document.createElement('i');
 marker.className='s3d-ball';marker.setAttribute('aria-hidden','true');marker.hidden=true;stage.append(marker);
 let part=null,pose=null,frame=null,amount=-1,ball=null,draws=0,attempts=0;
 const clear=new THREE.Color();
 function reset(){
  stage.classList.remove('s3d-separated');
  marker.hidden=true;amount=-1;frame=pose=ball=null;
 }
 function release(){reset();part?.dispose();part=null;}
 function prepare(next,ctx,lines,width,height,reserved,allow){
  reset();
  const {renderer,camera,drawBoard,present,scene,interacting,traveling}=next;
  const target=allow&&!traveling&&!interacting&&destination(lines,width,height);
  if(target){
   if(!part?.matches(target.items)){part?.dispose();part=isolate(target.items,scene);}
   pose=arrange(part,target,lines,camera,width,height,reserved);
  }
  if(!pose){
   if(!traveling&&!interacting&&part){part.dispose();part=null;}
   drawBoard();present();return null;
  }
  frame=next;attempts++;
  part.sync();
  part.drawBoard(drawBoard);
  // Capture in the same GL task. The context can discard its back buffer
  // later, without leaving the full board in the per-frame render path.
  ctx.drawImage(renderer.domElement,0,0,width,height);
  stage.classList.add('s3d-separated');
  return pose;
 }
 function paint(ctx,progress,reduced){
  if(!pose)return;
  // The lesson clock can select the next step before a last tick at 1.
  // Reserve the final 6.5% for the seated package, including at 2x.
  const t=reduced?1:ramp(progress,.305,.604)*(1-ramp(progress,.79,.935));
  if(t!==amount){
   amount=t;
   const {renderer,camera,present}=frame;
   ball=pose.place(t);
   const alpha=renderer.getClearAlpha();renderer.getClearColor(clear);
   try{
    renderer.setClearColor(0,0);
    renderer.render(part.layer,camera);present();
   }finally{renderer.setClearColor(clear,alpha);}
   draws++;
   const k=reduced?1:ramp(t,.8,1);
   marker.hidden=k<.005;
   if(!marker.hidden){
    marker.style.transform='translate3d('+ball.x+'px,'+ball.y+'px,0)';
    marker.style.setProperty('--receiver',pose.line.color);
    marker.style.setProperty('--diameter',clamp((pose.lands?.diameter||4)+4,8,28)+'px');
    marker.style.opacity=String(k);
   }
  }
  if(t<=.001)return;
  const {home,end,span,line}=pose;
  const mix=(a,b)=>a+(b-a)*t;
  const x=mix(home.x+home.w*.5,end.x+end.w*.5),y=mix(home.y+home.h*.5,end.y+end.h*.5);
  const w=mix(home.w,end.w),h=mix(home.h,end.h);
  ctx.save();
  // Diffuse cast shadow trails the raised part. Its position is purely
  // illustrative and never participates in picking or in trace geometry.
  ctx.translate(x+Math.min(w*.075,9)*t,y+clamp(span*.085,5,23)*t);
  ctx.scale(Math.max(8,w*.87),Math.max(8,h*.83));
  const shade=ctx.createRadialGradient(0,0,.1,0,0,1);
  shade.addColorStop(0,'rgba(7,22,37,.34)');shade.addColorStop(.47,'rgba(7,22,37,.19)');shade.addColorStop(1,'rgba(7,22,37,0)');
  ctx.globalAlpha=t;ctx.fillStyle=shade;ctx.fillRect(-1,-1,2,2);ctx.restore();
  const pad=line.b,g=ctx.createRadialGradient(pad.x,pad.y,3,pad.x,pad.y,24);
  g.addColorStop(0,line.color+'54');g.addColorStop(1,line.color+'00');
  ctx.save();ctx.globalAlpha=t;ctx.fillStyle=g;ctx.fillRect(pad.x-24,pad.y-24,48,48);ctx.restore();
 }
 function state(){
  if(!pose)return {active:false,draws,attempts};
  const {line,home,end,contacts}=pose,to=line.path.to;
  return {active:true,component:to.component,partId:to.partId,pinId:to.id,route:line.path.id,
   amount,kind:'ic',inspection:!line.path.directed,contacts,home,end,lands:pose.lands,pad:line.b,ball:marker.hidden?null:ball,draws,attempts};
 }
 return {prepare,paint,release,state,amount:()=>amount};
}
