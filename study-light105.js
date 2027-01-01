/* Project each 3D trace only when the camera or the circuit changes.
   A separate transparent surface moves the small lights on the idle PCB. */
import * as THREE from './vendor/three/three.module.min.js';
import {clamp} from './study-geometry105.js?v=120';
import {createPadZoom} from './study-pad-zoom120.js?v=120';
import {createReveal} from './study-reveal119.js?v=120';

// The same trace crosses dark components and a light workbench.
const palette={in:'#00865c',out:'#d33251',neutral:'#2769bb'};
const caption={in:'#006c4d',out:'#b3314a',neutral:'#2453a2'};
const colors=path=>palette[path.role]||palette.neutral;
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
function linePoint(line,d){
 const {vertices,lengths}=line;
 d=clamp(d,0,line.length);
 let lo=1,hi=lengths.length-1;
 while(lo<hi){
  const m=(lo+hi)>>1;
  if(lengths[m]<d)lo=m+1;else hi=m;
 }
 const a=vertices[lo-1],b=vertices[lo],t=(d-lengths[lo-1])/(lengths[lo]-lengths[lo-1]||1);
 return {x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t};
}

function disc(ctx,p,size,color,stroke=0){
 ctx.beginPath();ctx.arc(p.x,p.y,size,0,Math.PI*2);
 if(stroke){ctx.strokeStyle=color;ctx.lineWidth=stroke;ctx.stroke();}
 else{ctx.fillStyle=color;ctx.fill();}
}
function beacon(ctx,p,color,small=false){
 const r=small?3.1:5;
 disc(ctx,p,r+1.75,'#fbfdffef');
 disc(ctx,p,r,color,small?1:1.35);
 disc(ctx,p,small?1.3:2.2,color);
}
function glider(ctx,line,d,color,scale,segment){
 const p=linePoint(line,d),a=linePoint(line,d-3),b=linePoint(line,d+3);
 const angle=Math.atan2(b.y-a.y,b.x-a.x);
 // Undercut the slim open tip and draw a tapered, route-following tail.
 const length=Math.min(54*scale,d);
 ctx.strokeStyle=color;
 // Keep the moving tail on the exact polyline. Never draw a shortcut
 // through a bend, or a solid streak over a gap or an illustrated arc.
 for(let k=0;k<9;k++){
  const x=d-length+length*k/9,y=d-length+length*(k+1)/9;
  const m=linePoint(line,x),o=linePoint(line,y),mid=(x+y)*.5;
  const leg=line.segments.find(s=>s.start<=mid&&mid<=s.end);
  if(!leg?.visible)continue;
  ctx.globalAlpha=(k+1)/10;
  if(leg.kind==='bridge'||leg.kind==='view-transition'||x<leg.start||y>leg.end){
   disc(ctx,linePoint(line,mid),(.7+k*.13)*scale,color);continue;
  }
  ctx.lineWidth=(.8+k*.33)*scale;
  ctx.beginPath();ctx.moveTo(m.x,m.y);
  for(let j=1;j<line.lengths.length&&line.lengths[j]<y;j++)
   if(line.lengths[j]>x)ctx.lineTo(line.vertices[j].x,line.vertices[j].y);
  ctx.lineTo(o.x,o.y);ctx.stroke();
 }
 ctx.globalAlpha=1;
 ctx.save();ctx.translate(p.x,p.y);ctx.rotate(angle);ctx.scale(scale,scale);
 ctx.fillStyle=color+'28';ctx.beginPath();ctx.ellipse(-4,0,12,8,0,0,Math.PI*2);ctx.fill();
 if(segment?.kind==='bridge'||segment?.kind==='view-transition'){
  ctx.beginPath();ctx.arc(-3,0,9,0,Math.PI*2);ctx.fillStyle='#ffffffbc';ctx.fill();
 }
 ctx.beginPath();ctx.moveTo(-8.2,-4.7);ctx.quadraticCurveTo(-5.4,-1.25,0,0);ctx.quadraticCurveTo(-5.4,1.25,-8.2,4.7);
 ctx.lineWidth=4.25;ctx.strokeStyle='#fffffffa';ctx.stroke();
 ctx.lineWidth=2.2;ctx.strokeStyle=color;ctx.stroke();
 ctx.beginPath();ctx.moveTo(-9.2,0);ctx.lineTo(-1.6,0);ctx.lineWidth=1.2;ctx.stroke();
 ctx.restore();
}
function project(path,screen,isFront){
 const vertices=[],lengths=[],segments=[],vias=[],contacts=[];
 let length=0;
 for(const leg of path.legs){
  const visible=isFront(leg.from)&&(leg.to===leg.from||isFront(leg.to));
  // Coincident coordinates on different layers have no length to dash.
  // This is an unresolved contact, not an additional physical via.
  if(visible&&leg.kind==='bridge'&&leg.reason==='unresolved-layer-contact')contacts.push(screen(leg.points[0]));
  const stroke=new Path2D(),start=length;
  for(let i=0;i<leg.points.length;i++){
   const q=screen(leg.points[i]),prev=vertices.at(-1);
   if(!i)stroke.moveTo(q.x,q.y);else stroke.lineTo(q.x,q.y);
   const len=prev?distance(q,prev):0;
   if(!prev||len>.0001){
    length+=len;vertices.push(q);lengths.push(length);
   }
  }
  if(visible&&leg.kind==='view-transition'&&length-start>5)vias.push({a:screen(leg.points[0]),b:screen(leg.points.at(-1))});
  if(length-start>.0001)segments.push({stroke,kind:leg.kind,start,end:length,visible});
 }
 return {path,color:colors(path),vertices,lengths,segments,length,vias,contacts,
   a:screen(path.from.point),b:screen(path.to.point),showA:isFront(path.from.face),showB:isFront(path.to.face)};
}
function ink(ctx,line,many){
 const solid=new Path2D(),missing=new Path2D(),through=new Path2D(),far=new Path2D();
 line.ink={solid,missing,through};
 for(const s of line.segments){
  if(!s.visible&&s.kind!=='copper')continue;
  const target=!s.visible?far:s.kind==='bridge'?missing:s.kind==='view-transition'?through:solid;
  target.addPath(s.stroke);
 }
 const paint=(p,width,color,dash=[])=>{
  ctx.setLineDash(dash);ctx.lineWidth=width;ctx.strokeStyle=color;ctx.stroke(p);
 };
 const color=line.color;
 ctx.globalAlpha=many?.42:1;
 paint(far,2.2,'#ffffff80');
 paint(far,1,color+'52');
 for(const [p,dash,via] of [[solid,[],false],[missing,[.7,4.8],false],[through,[8,5],true]]){
  if(!many)paint(p,via?6:5.5,color+'1c',dash);
  paint(p,many?2.2:3.6,'#fffffff0',dash);
  paint(p,many?1:via?1.75:p===missing?2:1.55,color,dash);
 }
 ctx.setLineDash([]);ctx.globalAlpha=1;
 if(!many){
  for(const via of line.vias){beacon(ctx,via.a,color,true);beacon(ctx,via.b,color,true);}
  if(line.showA)beacon(ctx,line.a,color);
  if(line.showB)beacon(ctx,line.b,color);
 }
 for(const p of line.contacts){
  const r=many?3:Math.min(distance(p,line.a),distance(p,line.b))<12?3.7:5;
  ctx.beginPath();ctx.moveTo(p.x,p.y-r);ctx.lineTo(p.x+r,p.y);ctx.lineTo(p.x,p.y+r);ctx.lineTo(p.x-r,p.y);ctx.closePath();
  ctx.lineWidth=3.7;ctx.strokeStyle='#fff';ctx.stroke();
  ctx.fillStyle='#ffedc3';ctx.fill();ctx.lineWidth=1.6;ctx.strokeStyle='#9b5607';ctx.stroke();
 }
}
function tag(ctx,p,end,color,used,w,h,partner,route,type,foreground,footprint,compact=false){
 if(p.x<0||p.y<0||p.x>w||p.y>h)return;
 const small=w<600||h<345,fs=type.size;
 const number=end.pad?' · '+end.pad:'';
 const stack=(w<475||h<285)&&end.side.includes(' · ');
 const name=end.component+(stack||compact?number:'');
 const detail=compact?'':end.side+(stack?'':number);
 ctx.font=type.font;
 const pad=w<=370?6:9;
 const width=Math.ceil(Math.max(ctx.measureText(name).width,ctx.measureText(detail).width)+2*pad);
 const height=Math.round(fs*(compact?1.36:2.6)+(w<=370?4:7));
 const offset=small?17:27,above=small?16:24;
 let best=null;
 const right=p.x>partner.x?1:-1,down=p.y>partner.y?1:-1;
 const choices=[[right,down],[right,-down],[-right,down],[-right,-down],[0,down],[0,-down],[right,0],[-right,0]];
 for(const extra of foreground?[0,22,48,84,130,185,245,330]:[0])for(const [dx,dy] of choices){
  if(extra&&best?.score<extra*1.4)continue;
  const l=p.x+(dx===0?-width/2:dx>0?offset+extra:-offset-width-extra);
  const t=p.y+(dy===0?-height/2:dy>0?above+extra:-above-height-extra);
  const x=clamp(l,6,Math.max(6,w-width-6)),y=clamp(t,6,Math.max(6,h-height-6));
  const box={x,y,w:width,h:height};
  const overlaps=b=>x<b.x+b.w+6&&x+width+6>b.x&&y<b.y+b.h+5&&y+height+5>b.y;
  const blocked=[p,partner].some(q=>overlaps({x:q.x-8,y:q.y-8,w:16,h:16}));
  let crossing=0;
  for(let s=0;s<route.length;s+=Math.max(6,route.length/300)){
   const q=linePoint(route,s);
   if(q.x>x-7&&q.x<x+width+7&&q.y>y-7&&q.y<y+height+7)crossing++;
  }
  const score=extra*1.4+Math.abs(x-l)+Math.abs(y-t)+Number(blocked)*1000+(used.some(overlaps)?3000:0)
   +Math.min(370,crossing*70)+(!dx||!dy?13:0)+(footprint&&overlaps(footprint)?485:0);
  if(!best||score<best.score)best={box,score};
 }
 // Tight phone panels sometimes have two neighbouring pads and a lifted
 // chip directly above them. Try free edges and corners before shortening
 // a caption. Keep both terminal names even when there is only one row.
 if(best.score>=1000){
  const xs=[6,w-width-6,p.x-width/2,p.x-width-17,p.x+17,...used.flatMap(b=>[b.x-width-8,b.x+b.w+8])];
  const ys=[6,h-height-6,p.y-height/2,p.y-height-17,p.y+17,...used.flatMap(b=>[b.y-height-7,b.y+b.h+7])];
  for(const x of xs)for(const y of ys){
   if(x<5||y<5||x+width>w-5||y+height>h-5)continue;
   const overlaps=b=>x<b.x+b.w+5&&x+width+5>b.x&&y<b.y+b.h+4&&y+height+4>b.y;
   if([p,partner].some(q=>overlaps({x:q.x-8,y:q.y-8,w:16,h:16}))||used.some(overlaps))continue;
   let crossing=0;
   for(let s=0;s<route.length;s+=Math.max(7,route.length/100)){
    const q=linePoint(route,s);
    if(q.x>x-6&&q.x<x+width+6&&q.y>y-6&&q.y<y+height+6)crossing++;
   }
   const score=Math.min(380,Math.hypot(x+width/2-p.x,y+height/2-p.y))+
    Math.min(210,crossing*45)+(footprint&&overlaps(footprint)?345:0);
   if(score<best.score)best={score,box:{x,y,w:width,h:height}};
  }
 }
 if(best.score>=1000&&!compact)return tag(ctx,p,end,color,used,w,h,partner,route,type,foreground,footprint,true);
 if(best.score>=1000)return;
 const {x,y}=best.box;used.push(best.box);
 if(foreground){ctx=foreground(best.box,p);ctx.font=type.font;}
 const ex=clamp(p.x,x+6,x+width-6),ey=clamp(p.y,y+6,y+height-6);
 const angle=Math.atan2(ey-p.y,ex-p.x);
 ctx.beginPath();ctx.moveTo(p.x+6*Math.cos(angle),p.y+6*Math.sin(angle));ctx.lineTo(ex,ey);
 ctx.lineWidth=2.45;ctx.strokeStyle='#ffffffe1';ctx.stroke();
 ctx.lineWidth=1;ctx.strokeStyle=color;ctx.stroke();
 ctx.beginPath();
 if(ctx.roundRect)ctx.roundRect(x+.5,y+.5,width,height,3);else ctx.rect(x+.5,y+.5,width,height);
 ctx.fillStyle='#fbfdff';ctx.fill();ctx.strokeStyle=color+'bd';ctx.lineWidth=1;ctx.stroke();
 ctx.textBaseline='middle';ctx.fillStyle='#223d4f';
 ctx.fillText(name,x+pad,y+height*(compact?.5:.31));
 ctx.fillStyle=caption[route.path.role]||caption.neutral;
 ctx.fillText(detail,x+pad,y+height*.70);
}

export function lightLayer(stage,focus){
 const zoom=createPadZoom(stage,focus);
 const create=kind=>{
  const c=document.createElement('canvas');c.className='s3d-layer s3d-'+kind;
  c.setAttribute('aria-hidden','true');stage.append(c);
  return c.getContext('2d');
 };
 const base=create('lines'),dots=create('pulse'),lift=createReveal(stage);
 let pose=null;
 // Keep the two labels anchored to the PCB even above the moving package.
 const labels=[];
 function label(index){
  return (box,p)=>{
   if(!labels[index]){
    const canvas=document.createElement('canvas');canvas.className='s3d-tag';
    canvas.setAttribute('aria-hidden','true');stage.append(canvas);
    labels[index]=canvas.getContext('2d');
   }
   const ctx=labels[index],canvas=ctx.canvas;
   const x=Math.floor(Math.min(box.x,p.x))-3,y=Math.floor(Math.min(box.y,p.y))-3;
   const w=Math.ceil(Math.max(box.x+box.w,p.x)-x)+4,h=Math.ceil(Math.max(box.y+box.h,p.y)-y)+4;
   canvas.width=Math.ceil(w*scale);canvas.height=Math.ceil(h*scale);
   Object.assign(canvas.style,{left:x+'px',top:y+'px',width:w+'px',height:h+'px'});
   const sx=canvas.width/w,sy=canvas.height/h;
   ctx.setTransform(sx,0,0,sy,-x*sx,-y*sy);canvas.hidden=false;
   return ctx;
  };
 }
 let width=0,height=0,scale=1,lines=[],progress=0,active=false,reduced=false;
 let frames=0,projections=0,arrows=0;
 // Read the actual workbench font on layout changes, never per pulse.
 let type;
 function typography(){
  const key=width+':'+height+':'+innerWidth+':'+devicePixelRatio;
  if(type?.key!==key){
   const style=getComputedStyle(stage);
   const size=parseFloat(style.fontSize);
   type={key,size,font:style.fontWeight+' '+size+'px '+style.fontFamily};
  }
  return type;
 }
 function size(ctx){
  const canvas=ctx.canvas,w=Math.max(1,Math.round(width*scale)),h=Math.max(1,Math.round(height*scale));
  if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;}
  ctx.setTransform(w/width,0,0,h/height,0,0);
  ctx.clearRect(0,0,width,height);
  ctx.lineCap='round';ctx.lineJoin='round';
 }
 // The player owns time. Projection, pause and resizing always use the
 // same normalized position; only this transparent layer moves on idle GL.
 function paint(){
  if(!active||!width||!height)return;
  const ctx=dots,many=lines.length>8;
  ctx.clearRect(0,0,width,height);
  const visible=p=>p.x>-16&&p.x<width+16&&p.y>-16&&p.y<height+16;
  lift.paint(ctx,progress,reduced);
  if(pose)zoom.show(lift.amount());
  // Leave time for reading the exposed pad and setting the package down.
  const u=clamp((progress-.075)/(pose ? .60 : .80),0,1);
  const t=reduced||many?.50:u*(.65+.35*u*(3-2*u));
  let count=0;
  for(const line of lines){
   const {length,path,color}=line;
   if(length<.1)continue;
   const reach=clamp(distance(line.a,line.b)*.44-8,3,11);
   const pulse=(point,value)=>{
    if(!point||!visible(point)||value<0||value>=1||many||reduced)return;
    const intensity=1-value;
    ctx.globalAlpha=.19*intensity;disc(ctx,point,9+value*reach,color);
    ctx.globalAlpha=.9*intensity;disc(ctx,point,8+value*reach,'#ffffff',3.2);
    disc(ctx,point,8+value*reach,color,1.55);
    ctx.globalAlpha=1;
   };
   if(!path.directed){
    // Equal emphasis at both ends. A glow varies in place without
    // assigning a direction to a passive or bidirectional connection.
    if(!many&&!reduced){
     const beat=(progress*3)%1;
     pulse(line.showA&&line.a,beat);pulse(line.showB&&line.b,beat);
     ctx.strokeStyle=color;ctx.lineWidth=5;
     ctx.globalAlpha=.22*Math.sin(Math.PI*beat)**2;
     ctx.stroke(line.ink.solid);
     ctx.setLineDash([.7,4.8]);ctx.stroke(line.ink.missing);
     ctx.setLineDash([8,5]);ctx.stroke(line.ink.through);ctx.setLineDash([]);
     ctx.globalAlpha=1;
    }
    continue;
   }
   if(!many){
    pulse(line.showA&&line.a,progress/.27);
    pulse(line.showB&&line.b,pose?(progress-.622)/.235:(progress-.80)/.20);
   }
   const margin=Math.min(10,length*.2),receiving=pose?.line===line;
   const approach=receiving&&!reduced?clamp((progress-.57)/.105,0,1):0;
   const tip=receiving?Math.min(length*.30,Math.max(10,(pose.lands?.diameter||0)*.52+5)):margin;
   const d=margin+(length-margin-tip)*t;
   const leg=line.segments.find(s=>s.visible&&d>=s.start&&d<=s.end);
   if(!leg||!visible(linePoint(line,d)))continue;
   if(!many&&!reduced&&leg.kind==='view-transition'){
    // The two markers belong to the same mapped via, seen from each side.
    const span=leg.end-leg.start;
    if(span>5){
     const f=(d-leg.start)/span;
     pulse(linePoint(line,leg.start),f*4);
     pulse(linePoint(line,leg.end),(1-f)*4);
    }
   }
   glider(ctx,line,d,color,(many?.72:width<480?1.03:1.23)*clamp(length/30,.53,1)*(1-approach*.46),leg);
   count++;
  }
  arrows=count;frames++;
 }
 function position(value,reduce,repaint=true){
  progress=clamp(value,0,1);reduced=reduce;
  if(repaint)paint();
 }
 function projectScene(frame,geometryPaths,reserved,allowReveal,positionOnFace,allowZoom){
  zoom.reset();
  const {camera,group}=frame;
  for(const ctx of labels)ctx.canvas.hidden=true;
  width=stage.clientWidth;height=stage.clientHeight;
  if(!active||!width||!height){lift.release();frame.drawBoard();frame.present();return;}
  scale=Math.min(2,window.NexusMobileLandscape91?.pixelRatio()||devicePixelRatio||1,Math.sqrt(3200000/(width*height)));
  size(dots);
  // Align the stationary pads and labels to physical pixels on dense
  // small displays. Keep the per-frame pulse and moving camera at the
  // original budget. This avoids resampling the same text every frame.
  const density=(devicePixelRatio||1)*(window.NexusMobileLandscape91?.state?.()?.scale||1);
  if(!frame.traveling&&!frame.interacting&&density>2&&density<=3&&width*height*density*density<=2000000)scale=density;
  size(base);
  const matrix=new THREE.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse).multiply(group.matrixWorld);
  const tmp=new THREE.Vector3(),screen=p=>{
   tmp.copy(p).applyMatrix4(matrix);
   return {x:(tmp.x+1)*width*.5,y:(1-tmp.y)*height*.5};
  };
  const facing=new Map();
  const isFront=f=>{
   if(!facing.has(f))facing.set(f,new THREE.Vector3(0,0,f.side==='front'?1:-1).transformDirection(f.mesh.matrixWorld).z>.001);
   return facing.get(f);
  };
  lines=geometryPaths.map(p=>project(p,screen,isFront));
  pose=lift.prepare(frame,base,lines,width,height,reserved,allowReveal);
  if(pose){
   const t=pose.line.path.to;
   pose.lands=t.face.surface.exposedPads(base,t.partId,t.id,xy=>screen(positionOnFace(t.face,xy)));
  }
  const many=lines.length>8;
  for(const line of lines)ink(base,line,many);
  if(lines.length&&lines.length<=8){
   const used=reserved?[reserved]:[],type=typography();
   const line=pose?.line||lines[0];
   if(pose)used.push(pose.end);
   for(const item of lines)for(const p of item.contacts)used.push({x:p.x-5,y:p.y-5,w:10,h:10});
   const occupied=used.length;
   if(line.length>.001){
    if(line.showA)tag(base,line.a,line.path.from,line.color,used,width,height,line.b,line,type,pose&&label(0),pose?.home);
    if(line.showB)tag(base,line.b,line.path.to,line.color,used,width,height,line.a,line,type,pose&&label(1),pose?.home);
   }
   line.labelCount=used.length-occupied;
   if(allowZoom&&pose&&lines.length===1){
    const points=[];
    for(let d=0;d<line.length;d+=Math.max(7,line.length/600))points.push(linePoint(line,d));
    points.push(line.b);
    zoom.prepare({pose,used,width,height,points,project:xy=>screen(positionOnFace(line.path.to.face,xy))});
   }
  }
  projections++;paint();
 }
 function enable(){
  if(active)return;active=true;type=null;progress=0;
  for(const ctx of [base,dots])ctx.canvas.hidden=false;
 }
 function disable(){
  active=false;lines=[];width=height=0;pose=null;lift.release();zoom.release();
  for(const ctx of labels)ctx.canvas.hidden=true;
  for(const ctx of [base,dots]){ctx.canvas.hidden=true;ctx.canvas.width=ctx.canvas.height=1;}
 }
 const summary=()=>({frames,projections,arrows,reduced,width,height,reveal:lift.state(),padZoom:zoom.state(),
  lines:lines.map(l=>({id:l.path.id,from:l.a,to:l.b,labelCount:l.labelCount||0,visible:[l.showA,l.showB],directed:l.path.directed,
   inside:l.vertices.every(p=>p.x>=0&&p.y>=0&&p.x<=width&&p.y<=height),
   length:l.length,role:l.path.role,passes:l.path.passes,bridges:l.path.bridges,layerContacts:l.path.layerContacts,contactMarkers:l.contacts.length}))});
 disable();
 return {enable,disable,projectScene,position,summary};
}
