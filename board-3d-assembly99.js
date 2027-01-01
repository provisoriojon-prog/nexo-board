import * as THREE from './vendor/three/three.module.min.js';
import {studioMaterial} from './board-3d-studio99.js?v=115';
import './board-x114.js';
import './board-eleven114.js';
import './board-twelve114.js';
import './board-series115.js';
import {seriesAssembly} from './board-registration115.js';

// Optional two-PCB inspection. No permanent pairing, net changes or fitted
// components are inferred here. A matched contact number means a geometric
// correspondence only. Some source files give the two pads different net IDs.
const key=String, dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
const flip=[-1,0,0,1,0,0];
const determinant=m=>m[0]*m[3]-m[1]*m[2];
const name=c=>c.sourceComponentName??c.name;
const mean=pts=>pts.reduce((t,p)=>[t[0]+p[0]/pts.length,t[1]+p[1]/pts.length],[0,0]);
function reflection(a,b,unit,model,tolerance=.02) {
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
 return max<tolerance?{matrix,max}:null;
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

// A stitched JCID outline is one closed path which traverses the
// same edge in both directions to connect the outside and the window.
// Split only an exact reverse seam. A missing edge is never filled in.
function stitchedLoops(component,unit){
 const paths=component.outlines||[];
 if(paths.length!==1||!paths[0].closed)return [];
 const p=paths[0].points||[],n=p.length;
 if(n<80||n>700)return [];
 const seen=new Map(),loops=[];
 for(let i=0;i<n;i++){
  const a=p[i],b=p[(i+1)%n];
  if(dist(a,b)<unit*.3)continue;
  const j=seen.get(b+'|'+a);
  if(j!==undefined)loops.push(p.slice(j+1,i),p.slice(i+1).concat(p.slice(0,j)));
  seen.set(a+'|'+b,i);
 }
 if(loops.length!==2||loops.some(l=>l.length<30))return [];
 const area=l=>Math.abs(l.reduce((s,a,i)=>{const b=l[(i+1)%l.length];return s+a[0]*b[1]-a[1]*b[0]},0));
 return loops.sort((a,b)=>area(b)-area(a));
}

// In these maps 0 is always the inside of the logic board. The XS names
// TOP/BOT are reversed. The extra XS Max radio deck shares the RF base,
// sitting beside the logic board, not above it. Numbers that jump between
// unrelated ground tabs are excluded from the rigid fit, not renumbered.
const mainX=['J_INT_BOT','J_INT_TOP',423,420,420,.02,[]];
const sections={
 xq:[mainX],xi:[mainX],
 xs:[['J_INT_TOP','J_INT_BOT',358,358,356,.11,[153]]],
 xm:[['J_INT_BOT','J_INT_TOP',373,358,332,.21,
       [152,273,274,275,276,277,278,279,280,281,282,283,296,335,339,340,341,342,343,344,345,346,347,348,349,350]],
     ['J_LFT_BOT','J_LFT_TOP',148,168,140,.10,[70,72,74,76,78,79]]]
};
function xAssembly(spec,data,pairs,model,unit){
 if(!spec.stacked||unit<1800||unit>2200)return null;
 const owner=model.ownership(data),pins=new Map(data.pins.map(p=>[key(p.id),p]));
 const layers=[],frames=[];
 let base,lowInner;
 for(const [i,[upper,lower,na,nb,expected,tolerance,skip]] of sections[spec.key].entries()){
  const candidates=[upper,lower].map(n=>data.components.filter(c=>name(c)===n));
  if(!candidates.every(a=>a.length===1))return null;
  const [A,B]=candidates.map(a=>a[0]),a=inner(A,owner,pairs),b=inner(B,owner,pairs);
  if(!a||!b||a.id!==(i?'2':'0')||b.id!=='1'||a.pair===b.pair||
     i&&b.pair!==base||[a,b].some(v=>determinant(v.inner)*determinant(v.outer)>=0))return null;
  const [pa,pb]=[A,B].map(c=>(c.pins||[]).map(id=>pins.get(key(id))));
  if(pa.length!==na||pb.length!==nb||[...pa,...pb].some(p=>!p||p.via||!p.name||
    !Number.isFinite(p.x)||!Number.isFinite(p.y)))return null;
  const byName=new Map(pb.map(p=>[key(p.name),p]));
  if(byName.size!==nb||new Set(pa.map(p=>key(p.name))).size!==na)return null;
  const top=pa.filter(p=>byName.has(key(p.name))&&!skip.includes(+p.name));
  if(top.length!==expected)return null;
  const bottom=top.map(p=>byName.get(key(p.name))),xy=p=>[p.x,p.y];
  const fit=reflection(top.map(xy),bottom.map(xy),unit,model,tolerance);
  if(!fit)return null;
  if(!i){
   base=b.pair;
   const flipUpper=determinant(a.outer)<0?flip:model.identity();
   lowInner=model.compose(model.compose(flipUpper,a.inner),fit.matrix);
  }
  const highInner=model.compose(lowInner,model.inverse(fit.matrix));
  const outer=(t,v)=>model.compose(t,model.compose(model.inverse(v.inner),v.outer));
  layers.push({frontId:a.outerId,backId:a.id,frontTransform:outer(highInner,a),backTransform:highInner,deck:1});
  if(!i)layers.push({frontId:b.id,backId:b.outerId,frontTransform:lowInner,backTransform:outer(lowInner,b),deck:-1});
  const reverse=spec.key==='xs',art=reverse?B:A;
  const frame=spec.key==='xm'?loopsFor(art,unit):stitchedLoops(art,unit);
  if(frame.length!==2||!model.inPolygon(...frame[1][0],frame[0]))return null;
  // Use each side's measured XY for its own finish. The two arrays are
  // drawing references only. No pins/nets are joined or copied into data.
  frames.push({frame,transform:reverse?lowInner:highInner,pads:top,topTransform:highInner,
   opposite:bottom,lowTransform:lowInner,count:top.length,maxOffsetMm:fit.max});
 }
 return {layers,frames,frame:frames[0].frame,reviewed:true,
  count:frames.reduce((sum,f)=>sum+f.count,0),maxOffsetMm:Math.max(...frames.map(f=>f.maxOffsetMm))};
}

// The 12 mini and Pro Max sheet exports have different X/Y calibrations
// on AP and RF. These constants are the least-squares registration from
// the full set of unique pad centres, in the original drawing coordinates.
// They are used for this assembled preview only. Solo and user-configured
// alignments remain rigid. The original pins, identifiers and nets do not
// change. A modified or incomplete match must never be extrapolated.
const twelveCal={
 tm:[662,662,662,2,.085,[-.952562397,-.000328355,-.002008632,.992426880,-9457.3783,798.8939]],
 t12:[720,720,720,3,.002,[-1,0,0,1,-10356.5157,262.8392]],
 tx:[604,613,602,3,.116,[-.998859673,-.003737496,-.001820857,1.011555379,-7742.8408,-1036.2640]]
};
function twelveAssembly(rev,data,pairs,model,unit){
 if(unit<1950||unit>2050)return null;
 const [na,nb,expected,windows,tolerance,base]=twelveCal[rev.key==='tp'?'t12':rev.key];
 const labels=rev.key==='tm'?['J3','J1']:rev.key==='tx'?['J_INT_BOT','J_INT_TOP']:['J_INT_TOP','J_INT_BOT'];
 const [A,B]=labels.map(t=>data.components.find(c=>name(c)===t));
 if(A?.pins?.length!==na||B?.pins?.length!==nb)return null;
 const owners=model.ownership(data),a=inner(A,owners,pairs),b=inner(B,owners,pairs);
 if(!a||!b||a.id!==rev.logic||b.id!==rev.rf||a.pair===b.pair||
    [a,b].some(l=>determinant(l.inner)*determinant(l.outer)>=0))return null;
 const edits=data.nexusGeometry?.boardTransforms||{},u=edits[a.id]||model.identity(),v=edits[b.id]||model.identity();
 if(!model.rigidMatrix(u)||!model.rigidMatrix(v))return null;
 const matrix=model.compose(u,model.compose(base,model.inverse(v)));
 const pins=new Map(data.pins.map(p=>[key(p.id),p]));
 const positions=c=>c.pins.map(i=>pins.get(key(i)));
 const upper=positions(A),lower=positions(B);
 if([...upper,...lower].some(p=>!p||p.via||!Number.isFinite(p.x)||!Number.isFinite(p.y)))return null;
 // Resolve by measured XY, not by label. In the mini even the numbering
 // direction differs. The chosen window is narrower than half the pitch.
 const radius=unit*tolerance,bins=new Map();
 for(const pad of lower){
  const [x,y]=model.point(matrix,pad.x,pad.y),i=Math.floor(x/radius);
  if(!bins.has(i))bins.set(i,[]);
  bins.get(i).push({pad,x,y});
 }
 const pads=[],opposite=[],seen=new Set();
 let max=0;
 for(const p of upper){
  const i=Math.floor(p.x/radius);
  let found=null;
  for(let j=i-1;j<=i+1;j++)for(const q of bins.get(j)||[]){
   const d=Math.hypot(q.x-p.x,q.y-p.y);
   if(d>radius)continue;
   if(found||seen.has(q.pad))return null;
   found=q.pad;max=Math.max(max,d/unit);
  }
  if(!found){
   if(rev.key==='tx'&&['A2','A3'].includes(p.name))continue;
   return null;
  }
  pads.push(p);opposite.push(found);seen.add(found);
 }
 if(pads.length!==expected||lower.some(p=>!seen.has(p)&&
   (rev.key!=='tx'||!(+p.name>=606&&+p.name<=616))))return null;
 const frame=loopsFor(A,unit);
 if(frame.length!==windows||!frame.slice(1).every(l=>model.inPolygon(...l[0],frame[0])))return null;
 const turn=determinant(a.outer)<0?flip:model.identity();
 const topInner=model.compose(turn,a.inner),topOuter=model.compose(turn,a.outer);
 const lowInner=model.compose(topInner,matrix);
 const lowOuter=model.compose(lowInner,model.compose(model.inverse(b.inner),b.outer));
 const layers=[
  {frontId:a.outerId,backId:a.id,frontTransform:topOuter,backTransform:topInner,deck:1},
  {frontId:b.id,backId:b.outerId,frontTransform:lowInner,backTransform:lowOuter,deck:-1,calibrated:!model.rigidMatrix(lowInner)}
 ];
 const section={frame,pads,opposite,transform:topInner,topTransform:topInner,lowTransform:lowInner,
  count:pads.length,maxOffsetMm:max};
 return {layers,frame,frames:[section],count:pads.length,maxOffsetMm:max,reviewed:true};
}
// Apply the verified sheet registration to the complete face, including
// holes, pick coordinates, finish and component instances. Never accept a
// scaled matrix through the public alignment editor or its saved settings.
export function layerFace(data,layer,side,model){
 const id=layer[side+'Id'],m=layer[side+'Transform'];
 if(!layer.calibrated)return model.createFace(data,id,m);
 const f=model.createFace(data,id),[a,b,c,d,e,h]=m,det=determinant(m);
 const inverse=[d/det,-b/det,-c/det,a/det,(c*h-d*e)/det,(b*e-a*h)/det];
 const contour=f.source.points.map(p=>model.point(m,p));
 const xs=contour.map(p=>p[0]),ys=contour.map(p=>p[1]);
 return {...f,contour,transform:m,inverse,bbox:[Math.min(...xs),Math.min(...ys),Math.max(...xs),Math.max(...ys)]};
}

// These 15 designators differ on the two drawings of the same Pro
// joint. They have a unique coincident centre after mirroring. Use the
// correspondence for the spacer mesh only. Keep both electrical records.
const proMates=Object.freeze({
 '209':'209-9','168-1':'169-1','109':'109-1','1':'1-6','1-6':'1-7',
 '1-5':'1-8','1-3':'1-9','6':'7','7':'6','1-2':'1-0','1-1':'1',
 '209-1':'209','109-1':'109','331':'247','317-1':'317'
});
export function matchAssembly(data,pairs,model,unit){
 if(pairs.length<2||!(unit>0))return null;
 const spec=globalThis.NexoX114.profile(data);
 if(spec)return xAssembly(spec,data,pairs,model,unit);
 const twelve=globalThis.NexoTwelve114.profile(data);
 if(twelve)return twelveAssembly(twelve,data,pairs,model,unit);
 const modern=globalThis.NexoSeries115.profile(data);
 if(modern)return seriesAssembly(modern,data,pairs,model,unit,{inner,loopsFor,determinant,flip});
 const connectors=[['J_INT_BOT','J_INT_TOP'],['J_INT_CG','J_INT_BG'],['J_INT_LOFT','J_INT_MAIN']];
 const matches=connectors.map(labels=>labels.map(label=>data.components.filter(c=>name(c)===label)))
  .filter(halves=>halves.every(a=>a.length===1));
 if(matches.length!==1)return null;
 const halves=matches[0];
 const eleven=globalThis.NexoEleven114.profile(data),pro=eleven&&eleven.key!=='e11';
 const [bottom,top]=(pro?halves.slice().reverse():halves).map(a=>a[0]),owner=model.ownership(data);
 const a=inner(bottom,owner,pairs),b=inner(top,owner,pairs);
 if(!a||!b||a.pair===b.pair)return null;
 if([a,b].some(v=>determinant(v.inner)*determinant(v.outer)>=0))return null;
 const pins=new Map(data.pins.map(p=>[key(p.id),p]));
 const [pa,pb]=[bottom,top].map(c=>(c.pins||[]).map(id=>pins.get(key(id))));
 if([...pa,...pb].some(p=>!p||p.via||!p.name||!Number.isFinite(p.x)||!Number.isFinite(p.y)))return null;
 if(eleven&&(pa.length!==(pro?506:501)||unit<1880||unit>2140||a.id!==(pro?'1':'0')||b.id!==(pro?'0':'1')))return null;
 const byId=new Map(pb.map(p=>[key(p.name),p]));
 const opposite=pa.map(p=>byId.get(pro&&Object.hasOwn(proMates,p.name)?proMates[p.name]:key(p.name)));
 if(byId.size!==pb.length||pa.length!==pb.length||new Set(pa.map(p=>key(p.name))).size!==pa.length||
  opposite.some(p=>!p)||new Set(opposite).size!==pb.length)return null;
 const xy=p=>[p.x,p.y],fit=reflection(pa.map(xy),opposite.map(xy),unit,model);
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
 if(eleven){
  if(frame.length!==3||fit.max>.003)return null;
  layers[0].deck=1;layers[1].deck=-1;
  const section={frame,pads:pa,transform:topInner,topTransform:topInner,opposite,
   lowTransform:lowInner,count:pa.length,maxOffsetMm:fit.max};
  return {layers,frame,frames:[section],count:pa.length,maxOffsetMm:fit.max,reviewed:true};
 }
 return {layers,frame,pads:pa,transform:topInner,count:pa.length,maxOffsetMm:fit.max};
}

// Illustrative spacer for the exploded view only. Its perimeter and windows
// come from the explicit artwork; thickness and finish are estimates.
// The spacer stays outside the fitted-component catalog and all pick results.
export function makeSpacer(match,origin,ratio,depth,model) {
 if(!match.frame.length)return null;
 if(match.frames){
  const frames=match.frames.map(f=>makeSpacer(f,origin,ratio,depth,model));
  if(frames.length===1)return frames[0];
  const mesh=new THREE.Group();
  mesh.name='nexo-spacer-pair';
  for(const f of frames)mesh.add(f.mesh);
  return {mesh,dispose(){for(const f of frames)f.dispose();mesh.removeFromParent();}};
 }
 const toVec=p=>{
  const [x,y]=model.point(match.transform,p);
  return new THREE.Vector2((x-origin[0])*ratio,(y-origin[1])*ratio);
 };
 const shape=new THREE.Shape(match.frame[0].map(toVec));
 for(const loop of match.frame.slice(1))shape.holes.push(new THREE.Path(loop.map(toVec)));
 // The 14 Pro maps encode three round drilled pads as equal-axis
 // ovals. Cut both the opening and the annular finish on the two sides.
 const rings=[];
 for(const [i,p] of match.pads.entries()){
  const q=match.opposite?.[i],c=p.copper?.[0],d=q?.copper?.[0];
  if(!q||c?.kind!=='oval'||d?.kind!=='oval'||c.width!==c.height||c.width!==d.width||
    d.width!==d.height||!(p.hole>0&&p.hole<c.width&&p.hole===q.hole))continue;
  const center=toVec(match.transform===match.lowTransform?[q.x,q.y]:[p.x,p.y]);
  const hole=new THREE.Path(),r=p.hole*ratio/2;
  hole.absarc(center.x,center.y,r,0,Math.PI*2,true);
  shape.holes.push(hole);
  rings.push({center,r,outer:c.width*ratio/2});
 }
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
 const circle=p=>p.copper?.[0]?.kind==='circle'&&p.copper[0].width>0;
 const round=match.pads.filter(circle),back=match.opposite?.filter(circle)||round;
 if(round.length){
  const pad=new THREE.CylinderGeometry(.49,.5,1,12);pad.rotateX(Math.PI/2);
  const group=new THREE.InstancedMesh(pad,new THREE.MeshPhongMaterial({color:'#e5be76',specular:'#ffedc4',shininess:40}),round.length+back.length);
  let j=0;
  const matrix=new THREE.Matrix4();
  for(const [list,k,transform] of [[round,1,match.topTransform],[back,-1,match.lowTransform]])for(const p of list){
   const [x,y]=model.point(transform||match.transform,p.x,p.y),d=p.copper[0].width*ratio,h=Math.min(d*.14,depth*.08);
   group.setMatrixAt(j++,matrix.makeScale(d,d,h).setPosition((x-origin[0])*ratio,(y-origin[1])*ratio,k*(depth+h)/2));
  }
  mesh.add(group);
 }
 // Preserve the square index contacts of the 12/12 Pro pad ring.
 // They are kept in a single instanced draw across both sides.
 if(rings.length){
  const finish=new THREE.MeshPhongMaterial({color:'#ddbd7c',specular:'#ffeabd',shininess:36,side:THREE.DoubleSide});
  for(const {center,r,outer} of rings){
   const annulus=new THREE.Mesh(new THREE.RingGeometry(r,outer,32),finish);
   annulus.position.set(center.x,center.y,depth*.504);mesh.add(annulus);
   const lower=annulus.clone();lower.position.z*=-1;mesh.add(lower);
  }
 }
 const index=[];
 for(const [list,k,t] of [[match.pads,1,match.topTransform],[match.opposite||match.pads,-1,match.lowTransform]]){
  for(const p of list){
   const pad=p.copper?.[0];
   if(pad?.kind!=='rect'||!(pad.width>0&&pad.height>0))continue;
   const tf=t||match.transform,[x,y]=model.point(tf,p.x,p.y),a=(pad.angle||0)*Math.PI/180;
   const yaw=Math.atan2(tf[1]*Math.cos(a)+tf[3]*Math.sin(a),tf[0]*Math.cos(a)+tf[2]*Math.sin(a));
   const w=pad.width*ratio,l=pad.height*ratio,h=Math.min(w*.14,l*.14,depth*.08);
   index.push(new THREE.Matrix4().makeRotationZ(yaw).scale(new THREE.Vector3(w,l,h))
    .setPosition((x-origin[0])*ratio,(y-origin[1])*ratio,k*(depth+h)/2));
  }
 }
 if(index.length){
  const face=new THREE.MeshPhongMaterial({color:'#e5be76',specular:'#ffedc4',shininess:40});
  const marks=new THREE.InstancedMesh(new THREE.BoxGeometry(1,1,1),face,index.length);
  index.forEach((matrix,i)=>marks.setMatrixAt(i,matrix));
  mesh.add(marks);
 }
 return {mesh,dispose(){mesh.traverse(o=>{o.geometry?.dispose();o.material?.dispose();if(o.isInstancedMesh)o.dispose();});mesh.removeFromParent();}};
}
