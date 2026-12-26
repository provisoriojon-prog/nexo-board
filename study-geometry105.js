/* Geometria do estudo. Cada ponto parte do mapa e usa a transformação
   da própria face. Abrir as faces só muda a apresentação da cena. */
import * as THREE from './vendor/three/three.module.min.js';

const V=THREE.Vector3;
export const clamp=(value,min,max)=>Math.max(min,Math.min(max,value));
export const sideLabel=face=>face.side==='front'?'Frente':'Verso';

export function unfold(group,faces,wall,ratio,compact){
 if(faces.length!==2||!wall)return null;
 const width=Math.max(...faces.map(f=>(f.face.bbox[2]-f.face.bbox[0])*ratio));
 const tilt=compact?.20:.32,distance=width*(Math.cos(tilt)+(compact?.28:.58))*.5;
 // The second edge reuses the PCB geometry and material. The faces and
 // populated meshes are moved, never cloned. No user alignment is saved.
 const other=wall.clone(false),frames=[];
 for(const f of faces){
  const front=f.side==='front',frame=new THREE.Group();
  frame.name='study-'+f.side;
  frame.position.x=(front?-1:1)*distance;
  frame.rotation.y=front?tilt:Math.PI-tilt;
  group.add(frame);
  for(const node of [front?wall:other,f.mesh,f.mounted?.group,f.detail?.mesh])if(node)frame.add(node);
  frame.updateMatrix();frames.push(frame);
 }
 return ()=>{
  other.removeFromParent();
  for(const frame of frames){
   for(const node of frame.children.slice())group.add(node);
   frame.removeFromParent();
  }
 };
}

export function geometry({data,faces,model,origin,ratio,group}){
 const byId=new Map(faces.map(f=>[String(f.face.id),f]));
 const owners=model.ownership(data).pins;
 const names=new Map(data.components.map(c=>[c.id,c.name]));
 const nets=new Map(data.nets.map(n=>[n.id,n.name]));
 const lookup=id=>data.pins[id]?.id===id?data.pins[id]:data.pins.find(p=>p.id===id);
 function position(f,xy,height=0){
  const q=model.point(f.face.transform,xy);
  const p=new V((q[0]-origin[0])*ratio,(q[1]-origin[1])*ratio,f.mesh.position.z+(f.side==='front'?height:-height));
  if(f.mesh.parent!==group)p.applyMatrix4(f.mesh.parent.matrix);
  return p;
 }
 function terminal(id){
  const pin=lookup(id),f=byId.get(String(owners.get(String(id))));
  if(!f||!pin)return null;
  return {id,face:f,component:names.get(pin.part)||'',pad:String(pin.name??pin.number??''),
   side:sideLabel(f),point:position(f,[pin.x,pin.y])};
 }
 function owner(point,prior){
  const inside=f=>{
   const b=f.surface.bounds;
   return point[0]>=b[0]-.01&&point[0]<=b[2]+.01&&point[1]>=b[1]-.01&&point[1]<=b[3]+.01;
  };
  return prior&&inside(prior)?prior:faces.find(inside);
 }
 function trace(r){
  const a=terminal(r.fromPinId),b=terminal(r.toPinId);
  if(!a||!b||!r.endpointsVerified||!r.continuous)return null;
  let f=a.face,passes=0;
  const legs=[];
  for(const leg of r.legs){
   if(!leg.points?.length)continue;
   const p=leg.points[0],q=leg.points.at(-1),from=owner(p,f),to=owner(q,from);
   if(!from||!to)return null;
   f=to;
   const kind=leg.kind;
   if(kind==='view-transition'){
    // Both anchors are the mapped via. The raised arc only connects the
    // two views of that via. It must never be presented as another trace.
    const start=position(from,p),end=position(to,q),points=[start];
    const span=start.distanceTo(end);
    if(span>2){
     const lift=clamp(span*.31,4,21),rise=clamp(span*.28,4,16);
     const offset=passes%2===0?1:-1;
     for(let i=1;i<40;i++){
      const t=i/40,arc=4*t*(1-t),v=start.clone().lerp(end,t);
      v.z+=arc*rise;
      v.y+=arc*lift*offset;
      points.push(v);
     }
    }
    points.push(end);
    legs.push({kind,from,to,points});passes++;
   }else{
    if(from!==to)return null;
    const points=leg.points.map(pt=>position(from,pt));
    legs.push({kind,from,to,points});
   }
  }
  if(!legs.length||f!==b.face)return null;
  return {id:r.id,role:r.flowRole,directed:r.directed,name:nets.get(r.net)||r.netName||'Linha',
   from:a,to:b,legs,passes,bridges:r.bridgeCount||0};
 }
 function bounds(f){
  const [l,d,r,u]=f.face.bbox;
  return [[l,d],[l,u],[r,d],[r,u]].map(p=>new V((p[0]-origin[0])*ratio,(p[1]-origin[1])*ratio,f.mesh.position.z))
   .map(p=>f.mesh.parent===group?p:p.applyMatrix4(f.mesh.parent.matrix));
 }
 return {trace,bounds,terminal};
}

// Framing is calculated in the same rotated space as the orthographic
// camera, including the highest point on each illustrated connection.
export function framing({faces,geometry,paths,mode,width,height,opened,terminal}){
 const focus=terminal||(mode==='from'?paths[0]?.from:mode==='to'?paths[0]?.to:null);
 const all=mode==='both'||!paths.length||paths.length>8;
 const facing=focus?.face||paths[0]?.from.face||faces[0];
 const narrow=width/height<.95;
 const yaw=opened?0:(facing.side==='back'?Math.PI:0)+(focus?-.42:.32);
 const pitch=opened?(narrow?.22:.34):focus?.45:.34;
 const rotate=new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(pitch,yaw,0,'XYZ'));
 const box=new THREE.Box3(),temp=new V();
 const add=p=>box.expandByPoint(temp.copy(p).applyMatrix4(rotate));
 if(focus)add(focus.point);
 else{
  if(all)for(const f of faces)geometry.bounds(f).forEach(add);
  for(const route of paths)for(const leg of route.legs)leg.points.forEach(add);
 }
 const mid=box.getCenter(new V()),size=box.getSize(new V());
 const aspect=width/Math.max(1,height);
 const min=focus?14:all?90:26;
 const freeWidth=clamp(1-2*clamp(width*.1,30,117)/width,.65,.90);
 const freeHeight=clamp(1-2*clamp(height*.115,30,84)/height,.55,.89);
 const fit=all?Math.max((size.y+1)/freeHeight,(size.x+2)/aspect/freeWidth):
   Math.max((size.y+9)/freeHeight,(size.x+9)/aspect/freeWidth);
 const viewHeight=Math.max(min,min*.94/aspect,fit);
 return {yaw,pitch,zoom:clamp(115/viewHeight,.40,20),pan:[-mid.x,-mid.y]};
}
