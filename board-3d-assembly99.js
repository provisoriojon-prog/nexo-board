import * as THREE from './vendor/three/three.module.min.js';
import {studioMaterial} from './board-3d-studio99.js';

// Optional two-PCB inspection. No permanent pairing, net changes or fitted
// components are inferred here. A matched contact number means a geometric
// correspondence only. Some source files give the two pads different net IDs.
const key=String, dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
const flip=[-1,0,0,1,0,0];
const determinant=m=>m[0]*m[3]-m[1]*m[2];
const name=c=>c.sourceComponentName??c.name;
const mean=pts=>pts.reduce((t,p)=>[t[0]+p[0]/pts.length,t[1]+p[1]/pts.length],[0,0]);
function reflection(a,b,unit,model) {
 if(a.length<24||a.length!==b.length)return null;
 const A=mean(a),B=mean(b);
 let dot=0,cross=0;
 for(let i=0;i<a.length;i++){
  const x=a[i][0]-A[0],y=a[i][1]-A[1],u=B[0]-b[i][0],v=b[i][1]-B[1];
  dot+=u*x+v*y;cross+=u*y-v*x;
 }
 const len=Math.hypot(dot,cross);
 if(len<unit*unit)return null;
 const c=dot/len,s=cross/len;
 const matrix=[-c,-s,-s,c,A[0]+c*B[0]+s*B[1],A[1]+s*B[0]-c*B[1]];
 let max=0;
 for(let i=0;i<a.length;i++)max=Math.max(max,dist(a[i],model.point(matrix,b[i]))/unit);
 return max<.02?{matrix,max}:null;
}
function inner(component,owner,pairs){
 const id=owner.components.get(key(component.id));
 const pair=pairs.find(p=>p.frontId===id||p.backId===id);
 if(!pair)return null;
 return pair.frontId===id?
  {pair,id,inner:pair.frontTransform,outer:pair.backTransform,outerId:pair.backId}:
  {pair,id,inner:pair.backTransform,outer:pair.frontTransform,outerId:pair.frontId};
}
function outlineSegments(component){
 const lines=[];
 for(const o of component.outlines||[]){
  if(o.role!=='explicit_footprint_graphic')continue;
  if(o.arc){
   const [cx,cy,ax,ay,bx,by,r]=o.arc,start=Math.atan2(ay-cy,ax-cx),end=Math.atan2(by-cy,bx-cx);
   const step=((end-start+Math.PI*3)%(Math.PI*2))-Math.PI;
   const line=[[ax,ay]];
   for(let i=1;i<8;i++)line.push([cx+r*Math.cos(start+step*i/8),cy+r*Math.sin(start+step*i/8)]);
   line.push([bx,by]);lines.push(line);
  }else if(o.points?.length>=2)lines.push(o.closed?[...o.points,o.points[0]]:[...o.points]);
 }
 return lines;
}
// Certain supplied contours contain collinear strokes whose ends overlap.
// Join the actual spans only. A gap or a parallel non-collinear line is
// never bridged, so an incomplete drawing still yields no frame.
function joinOverlaps(segments,eps){
 for(let i=0;i<segments.length;i++){
  const segment=segments[i];
  if(segment.length!==2)continue;
  const [a,b]=segment,l=dist(a,b);
  if(l<=eps)continue;
  const ux=(b[0]-a[0])/l,uy=(b[1]-a[1])/l;
  for(let j=i+1;j<segments.length;j++){
   const line=segments[j];
   if(line.length!==2||line.some(p=>Math.abs((p[0]-a[0])*uy-(p[1]-a[1])*ux)>eps))continue;
   const points=line.map(p=>[p,(p[0]-a[0])*ux+(p[1]-a[1])*uy]).sort((v,w)=>v[1]-w[1]);
   if(Math.min(l,points[1][1])-Math.max(0,points[0][1])<=eps)continue;
   segments[i]=[points[0][1]<0?points[0][0]:a,points[1][1]>l?points[1][0]:b];
   segments.splice(j,1);i--;break;
  }
 }
}
function loopsFor(c,unit){
 const segments=outlineSegments(c),loops=[],eps=unit*.003;
 if(!segments.length||segments.length>300)return [];
 joinOverlaps(segments,unit*.00002);
 while(segments.length){
  const loop=segments.pop();
  while(dist(loop[0],loop.at(-1))>eps){
   const i=segments.findIndex(q=>dist(q[0],loop.at(-1))<eps||dist(q.at(-1),loop.at(-1))<eps);
   if(i<0)return [];
   const [seg]=segments.splice(i,1);
   if(dist(seg[0],loop.at(-1))>eps)seg.reverse();
   loop.push(...seg.slice(1));
  }
  loop.pop();if(loop.length<3)return [];
  loops.push(loop);
 }
 const area=l=>Math.abs(l.reduce((s,a,i)=>{const b=l[(i+1)%l.length];return s+a[0]*b[1]-a[1]*b[0];},0));
 loops.sort((l,r)=>area(r)-area(l));
 if(loops.length<2||loops.length>16||area(loops[0])<unit*unit)return [];
 return loops;
}

export function matchAssembly(data,pairs,model,unit){
 if(pairs.length<2||!(unit>0))return null;
 const connectors=[['J_INT_BOT','J_INT_TOP'],['J_INT_CG','J_INT_BG'],['J_INT_LOFT','J_INT_MAIN']];
 const matches=connectors.map(labels=>labels.map(label=>data.components.filter(c=>name(c)===label)))
  .filter(halves=>halves.every(a=>a.length===1));
 if(matches.length!==1)return null;
 const halves=matches[0];
 const [bottom,top]=halves.map(a=>a[0]),owner=model.ownership(data);
 const a=inner(bottom,owner,pairs),b=inner(top,owner,pairs);
 if(!a||!b||a.pair===b.pair)return null;
 if([a,b].some(v=>determinant(v.inner)*determinant(v.outer)>=0))return null;
 const pins=new Map(data.pins.map(p=>[key(p.id),p]));
 const [pa,pb]=[bottom,top].map(c=>(c.pins||[]).map(id=>pins.get(key(id))));
 if([...pa,...pb].some(p=>!p||p.via||!p.name||!Number.isFinite(p.x)||!Number.isFinite(p.y)))return null;
 const byId=new Map(pb.map(p=>[key(p.name),p]));
 if(byId.size!==pb.length||pa.length!==pb.length||new Set(pa.map(p=>key(p.name))).size!==pa.length||pa.some(p=>!byId.has(key(p.name))))return null;
 const xy=p=>[p.x,p.y],fit=reflection(pa.map(xy),pa.map(p=>xy(byId.get(key(p.name)))),unit,model);
 if(!fit)return null;
 const reverse=determinant(a.outer)<0?flip:model.identity();
 const topInner=model.compose(reverse,a.inner),topOuter=model.compose(reverse,a.outer);
 const lowInner=model.compose(topInner,fit.matrix),lowOuter=model.compose(lowInner,model.compose(model.inverse(b.inner),b.outer));
 const layers=[
  {frontId:a.outerId,backId:a.id,frontTransform:topOuter,backTransform:topInner},
  {frontId:b.id,backId:b.outerId,frontTransform:lowInner,backTransform:lowOuter}
 ];
 const loops=loopsFor(bottom,unit);
 const frame=loops.length&&loops.slice(1).every(l=>model.inPolygon(l[0][0],l[0][1],loops[0]))?loops:[];
 return {layers,frame,pads:pa,transform:topInner,count:pa.length,maxOffsetMm:fit.max};
}

// Illustrative spacer for the exploded view only. Its perimeter and windows
// come from the explicit artwork; thickness and finish are estimates.
// The spacer stays outside the fitted-component catalog and all pick results.
export function makeSpacer(match,origin,ratio,depth,model) {
 if(!match.frame.length)return null;
 const toVec=p=>{
  const [x,y]=model.point(match.transform,p);
  return new THREE.Vector2((x-origin[0])*ratio,(y-origin[1])*ratio);
 };
 const shape=new THREE.Shape(match.frame[0].map(toVec));
 for(const loop of match.frame.slice(1))shape.holes.push(new THREE.Path(loop.map(toVec)));
 const g=new THREE.ExtrudeGeometry(shape,{depth,steps:1,bevelEnabled:false});
 g.translate(0,0,-depth/2);
 const colors=[],ink=new THREE.Color('#27302f'),cut=new THREE.Color('#39332f');
 for(let j=0;j<g.attributes.position.count;j++){
  const color=Math.abs(g.attributes.normal.getZ(j))>.8?ink:cut;
  colors.push(color.r,color.g,color.b);
 }
 g.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
 const mesh=new THREE.Mesh(g,studioMaterial('edge',{side:THREE.DoubleSide,spacerDepth:depth}));
 mesh.name='nexo-spacer-estimate';
 const round=match.pads.filter(p=>p.copper?.[0]?.kind==='circle'&&p.copper[0].width>0);
 if(round.length){
  const pad=new THREE.CylinderGeometry(.49,.5,1,12);pad.rotateX(Math.PI/2);
  const group=new THREE.InstancedMesh(pad,new THREE.MeshPhongMaterial({color:'#e5be76',specular:'#ffedc4',shininess:40}),round.length*2);
  let j=0;
  for(const p of round){
   const q=toVec([p.x,p.y]),d=p.copper[0].width*ratio,h=Math.min(d*.14,depth*.08);
   for(const k of [-1,1])group.setMatrixAt(j++,new THREE.Matrix4().makeScale(d,d,h).setPosition(q.x,q.y,k*(depth+h)/2));
  }
  mesh.add(group);
 }
 return {mesh,dispose(){mesh.traverse(o=>{o.geometry?.dispose();o.material?.dispose();if(o.isInstancedMesh)o.dispose();});mesh.removeFromParent();}};
}
