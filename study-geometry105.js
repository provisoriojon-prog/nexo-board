/* Geometria do estudo. Cada ponto parte do mapa e usa a transformação
   da própria face. Abrir as faces só muda a apresentação da cena. */
import * as THREE from './vendor/three/three.module.min.js';

const V=THREE.Vector3;
export const clamp=(value,min,max)=>Math.max(min,Math.min(max,value));
export const sideLabel=face=>(face.studyDeck?face.studyDeck+' · ':'')+(face.side==='front'?'Frente':'Verso');

// Open all participating decks in one continuous scene. Reparent the
// existing meshes, including the wall and the mounted packages. Folding
// restores their original local transforms and the assembly's separation.
function unfoldDecks(board,compact,aspect){
 const {group,faces,walls,assembly,ratio,origin,data,model}=board;
 const program=window.NexusFunctionStudies77.getStudy();
 const owners=model.ownership(data).pins,needed=new Set(program.flows.flatMap(f=>[f.from.pinId,f.to.pinId])
  .map(id=>owners.get(String(id))));
 const decks=assembly.layers.map((layer,i)=>{
  const pair=faces.filter(f=>f.level===i),box=pair[0].face.bbox;
  const center=new V(((box[0]+box[2])/2-origin[0])*ratio,((box[1]+box[3])/2-origin[1])*ratio,walls[i].position.z);
  const width=(box[2]-box[0])*ratio,height=(box[3]-box[1])*ratio;
  const used=needed.has(layer.frontId)||needed.has(layer.backId);
  return {i,pair,center,width,height,used,label:layer.label||['Lógica','RF','Lift'][i]};
 });
 const visible=decks.filter(d=>d.used),frames=[],copies=[];
 const gap=compact?5.8:8,tilt=compact?.16:.235;
 // Adjacent ends of a sandwich face one another. Wide screens can show
 // both books side by side. Portrait displays get two shorter rows.
 const row=visible.reduce((n,d)=>n+2*d.width+2*gap,0);
 const column=visible.reduce((n,d)=>n+d.height+gap,0);
 const tallest=Math.max(...visible.map(d=>d.height));
 const single=!compact&&row<aspect*(tallest+gap)*1.14;
 let x=-(row-gap)/2,y=(column-gap)/2;
 for(const deck of decks){
  const {i,used,width,height,pair,center}=deck,wall=walls[i];
  const copy=wall.clone(false);copies.push(copy);
  const start=single?x:-width-gap/2,cy=single?0:y-height/2;
  for(const [j,f] of pair.entries()){
   const frame=new THREE.Group(),front=f.side==='front';
   frame.name='study-'+i+'-'+f.side;frame.visible=used;
   f.studyDeck=deck.label;frame.rotation.y=front?tilt:Math.PI-tilt;
   const cx=start+width/2+j*(width+gap);
   frame.position.set(cx,cy,0).sub(center.clone().applyEuler(frame.rotation));
   group.add(frame);
   for(const node of [front?wall:copy,f.mesh,f.mounted?.group,f.detail?.mesh])if(node)frame.add(node);
   frame.updateMatrix();frames.push(frame);
  }
  if(used){x+=2*(width+gap);y-=height+gap;}
 }
 return ()=>{
  for(const copy of copies)copy.removeFromParent();
  for(const f of faces)delete f.studyDeck;
  for(const frame of frames){
   for(const node of frame.children.slice())group.add(node);
   frame.removeFromParent();
  }
 };
}

export function unfold(group,faces,wall,ratio,compact,board,aspect){
 if(board?.assembly)return unfoldDecks(board,compact,aspect);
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
  return {id,face:f,partId:pin.part,component:names.get(pin.part)||'',pad:String(pin.name??pin.number??''),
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
  let f=a.face,passes=0,bridges=0,layerContacts=0;
  const legs=[],joints=[];
  for(const leg of r.legs){
   // Never let an unknown or empty leg become a solid straight line.
   // Gaps require continuity on this exact net, and an illustrated
   // crossover requires the two audited views of the same via.
   if(!leg.points?.length)return null;
   if(leg.kind==='bridge'){
    if(leg.proof?.basis!=='same-net-disconnected-islands'||leg.proof.netId!==r.net)return null;
    bridges++;
    if(leg.reason==='unresolved-layer-contact')layerContacts++;
   }else if(leg.kind==='view-transition'){
    if(leg.proof?.kind!=='audited-mirrored-via')return null;
   }else if(leg.kind==='copper'){
    if(!leg.sourceIds?.length)return null;
   }else if(leg.kind!=='internal'||!leg.proof)return null;
   const p=leg.points[0],q=leg.points.at(-1),from=owner(p,f),to=owner(q,from);
   if(!from||!to)return null;
   f=to;
   const kind=leg.kind;
   const joint=kind==='bridge'&&leg.reason==='interposer-contact';
   const illustrative=kind==='bridge'&&leg.reason==='map-endpoints';
   if(joint){
    const pins=leg.pinIds?.map(terminal)||[];
    if(pins.length!==2||!pins[0]||!pins[1]||pins[0].face.level===pins[1].face.level||
       pins.some(t=>t.pad!==leg.proof.pad||lookup(t.id).net!==r.net))return null;
    joints.push(leg.proof.pad);
   }
   if(kind==='view-transition'||joint||illustrative){
    // A mirrored via connects its two views. A dotted interposer arc
    // links corresponding pads only. Neither is a measured copper path.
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
    legs.push({kind,from,to,points,reason:leg.reason});if(kind==='view-transition')passes++;
   }else{
    if(from!==to)return null;
    const points=leg.points.map(pt=>position(from,pt));
    legs.push({kind,from,to,points,reason:leg.reason});
   }
  }
  if(!legs.length||f!==b.face)return null;
  return {id:r.id,role:r.flowRole,directed:r.directed,name:nets.get(r.net)||r.netName||'Linha',
   from:a,to:b,legs,passes,bridges,joints,layerContacts};
 }
 function bounds(f){
  const [l,d,r,u]=f.face.bbox;
  return [[l,d],[l,u],[r,d],[r,u]].map(p=>new V((p[0]-origin[0])*ratio,(p[1]-origin[1])*ratio,f.mesh.position.z))
   .map(p=>f.mesh.parent===group?p:p.applyMatrix4(f.mesh.parent.matrix));
 }
 return {trace,bounds,terminal,position};
}

// Framing is calculated in the same rotated space as the orthographic
// camera, including the highest point on each illustrated connection.
export function framing({faces,geometry,paths,mode,width,height,opened,terminal,receiver,inset=0}){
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
  if(all)for(const f of faces)if(f.mesh.parent.visible)geometry.bounds(f).forEach(add);
  for(const route of paths)for(const leg of route.legs)leg.points.forEach(add);
  // A pad can be close to a corner of a large IC. Frame its footprint as
  // well, keeping the origin/destination close-ups centered on their pin.
  if(receiver&&!all){
   const {face,partId}=receiver.path.to,plan=receiver.mounted.getPlan(partId);
   const [l,b,r,t]=plan.bbox;
   for(const x of [l,r])for(const y of [b,t])add(geometry.position(face,[x,y]));
  }
 }
 const mid=box.getCenter(new V()),size=box.getSize(new V());
 const aspect=width/Math.max(1,height);
 // Adjacent pads (e.g. R3303/R3360) need more separation on screen
 // than cross-board routes. Only the camera changes, never the pad positions.
 const local=!focus&&!all&&paths.length===1&&!paths[0].passes;
 const span=Math.max(size.y,size.x/aspect);
 const min=focus?14:all?90:local?clamp(span*3,clamp(height/66,6.4,12),26):26;
 const padding=local?Math.min(9,min*.45):9;
 const freeWidth=clamp(1-2*clamp(width*.1,30,117)/width,.65,.90);
 const margin=clamp(height*.115,30,84),extra=clamp(inset-margin,0,height*.22);
 const freeHeight=clamp(1-2*margin/height,.55,.89)-extra/height;
 const fit=all?Math.max((size.y+1)/freeHeight,(size.x+2)/aspect/freeWidth):
   Math.max((size.y+padding)/freeHeight,(size.x+padding)/aspect/freeWidth);
 const viewHeight=Math.max(min,min*.94/aspect,fit);
 const zoom=clamp(115/viewHeight,faces.length>2?.08:.40,20);
 return {yaw,pitch,zoom,pan:[-mid.x,-mid.y+extra*.5*115/(height*zoom)]};
}
