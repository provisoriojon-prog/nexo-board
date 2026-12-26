/* Project each 3D trace only when the camera or the circuit changes.
   A separate transparent surface moves the small lights on the idle PCB. */
import * as THREE from './vendor/three/three.module.min.js';
import {clamp} from './study-geometry105.js';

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
function glider(ctx,line,d,color,scale){
 const p=linePoint(line,d),a=linePoint(line,d-3),b=linePoint(line,d+3);
 const angle=Math.atan2(b.y-a.y,b.x-a.x);
 // Undercut the slim open tip and draw a tapered, route-following tail.
 const length=Math.min(33*scale,d);
 ctx.strokeStyle=color;
 for(let k=0;k<6;k++){
  const x=d-length+length*k/6,y=d-length+length*(k+1)/6;
  const m=linePoint(line,x),n=linePoint(line,(x+y)*.5),o=linePoint(line,y);
  ctx.globalAlpha=(k+1)/8;ctx.lineWidth=(.6+k*.35)*scale;
  ctx.beginPath();ctx.moveTo(m.x,m.y);ctx.lineTo(n.x,n.y);ctx.lineTo(o.x,o.y);ctx.stroke();
 }
 ctx.globalAlpha=1;
 ctx.save();ctx.translate(p.x,p.y);ctx.rotate(angle);ctx.scale(scale,scale);
 ctx.fillStyle=color+'23';ctx.beginPath();ctx.ellipse(-4,0,10,6,0,0,Math.PI*2);ctx.fill();
 ctx.beginPath();ctx.moveTo(-8.2,-4.7);ctx.quadraticCurveTo(-5.4,-1.25,0,0);ctx.quadraticCurveTo(-5.4,1.25,-8.2,4.7);
 ctx.lineWidth=4.25;ctx.strokeStyle='#fffffffa';ctx.stroke();
 ctx.lineWidth=2.2;ctx.strokeStyle=color;ctx.stroke();
 ctx.beginPath();ctx.moveTo(-9.2,0);ctx.lineTo(-1.6,0);ctx.lineWidth=1.2;ctx.stroke();
 ctx.restore();
}
function project(path,screen,isFront){
 const vertices=[],lengths=[],segments=[],vias=[];
 let length=0;
 for(const leg of path.legs){
  const visible=isFront(leg.from)||isFront(leg.to);
  const stroke=new Path2D(),start=length;
  for(let i=0;i<leg.points.length;i++){
   const q=screen(leg.points[i]),prev=vertices.at(-1);
   if(!i)stroke.moveTo(q.x,q.y);else stroke.lineTo(q.x,q.y);
   const len=prev?distance(q,prev):0;
   if(!prev||len>.0001){
    length+=len;vertices.push(q);lengths.push(length);
   }
  }
  if(leg.kind==='view-transition'&&length-start>5)vias.push({a:screen(leg.points[0]),b:screen(leg.points.at(-1))});
  if(length-start>.0001)segments.push({stroke,kind:leg.kind,start,end:length,visible});
 }
 return {path,color:colors(path),vertices,lengths,segments,length,vias,
   a:screen(path.from.point),b:screen(path.to.point),showA:isFront(path.from.face),showB:isFront(path.to.face)};
}
function ink(ctx,line,many){
 const solid=new Path2D(),missing=new Path2D(),through=new Path2D(),far=new Path2D();
 for(const s of line.segments){
  const target=!s.visible?far:s.kind==='bridge'?missing:s.kind==='view-transition'?through:solid;
  target.addPath(s.stroke);
 }
 const paint=(p,width,color,dash=[])=>{
  ctx.setLineDash(dash);ctx.lineWidth=width;ctx.strokeStyle=color;ctx.stroke(p);
 };
 const color=line.color;
 ctx.globalAlpha=many?.42:1;
 paint(far,2.2,'#ffffff91',[1.6,4.6]);
 paint(far,1,color+'97',[1.6,4.6]);
 for(const [p,dash,via] of [[solid,[],false],[missing,[2.2,4.6],false],[through,[],true]]){
  if(!many)paint(p,via?6:5.5,color+'1c',dash);
  paint(p,many?2.2:3.6,'#fffffff0',dash);
  paint(p,many?1:via?1.7:1.55,color,dash);
 }
 ctx.setLineDash([]);ctx.globalAlpha=1;
 if(!many){
  for(const via of line.vias){beacon(ctx,via.a,color,true);beacon(ctx,via.b,color,true);}
  if(line.showA)beacon(ctx,line.a,color);
  if(line.showB)beacon(ctx,line.b,color);
 }
}
function tag(ctx,p,end,color,used,w,h,partner,route,type){
 if(p.x<0||p.y<0||p.x>w||p.y>h)return;
 const small=w<600||h<345,fs=type.size;
 const name=end.component,number=end.pad?' · '+end.pad:'';
 const detail=end.side+number;
 ctx.font=type.font;
 const width=Math.ceil(Math.max(ctx.measureText(name).width,ctx.measureText(detail).width)+18);
 const height=Math.round(fs*2.6+7);
 const offset=small?13:27,above=small?15:24;
 let best=null;
 const right=p.x>partner.x?1:-1,down=p.y>partner.y?1:-1;
 const choices=[[right,down],[right,-down],[-right,down],[-right,-down],[0,down],[0,-down],[right,0],[-right,0]];
 for(const [dx,dy] of choices){
  const l=p.x+(dx===0?-width/2:dx>0?offset:-offset-width),t=p.y+(dy===0?-height/2:dy>0?above:-above-height);
  const x=clamp(l,6,Math.max(6,w-width-6)),y=clamp(t,6,Math.max(6,h-height-6));
  const box={x,y,w:width,h:height};
  const overlaps=b=>x<b.x+b.w+6&&x+width+6>b.x&&y<b.y+b.h+5&&y+height+5>b.y;
  const blocked=[p,partner].some(q=>overlaps({x:q.x-8,y:q.y-8,w:16,h:16}));
  let crossing=0;
  for(let s=0;s<route.length;s+=Math.max(6,route.length/300)){
   const q=linePoint(route,s);
   if(q.x>x-7&&q.x<x+width+7&&q.y>y-7&&q.y<y+height+7)crossing++;
  }
  const score=Math.abs(x-l)+Math.abs(y-t)+Number(blocked)*1000+(used.some(overlaps)?3000:0)
   +Math.min(370,crossing*70)+(!dx||!dy?13:0);
  if(!best||score<best.score)best={box,score};
 }
 if(best.score>=1000)return;
 const {x,y}=best.box;used.push(best.box);
 const ex=clamp(p.x,x+6,x+width-6),ey=clamp(p.y,y+6,y+height-6);
 const angle=Math.atan2(ey-p.y,ex-p.x);
 ctx.beginPath();ctx.moveTo(p.x+6*Math.cos(angle),p.y+6*Math.sin(angle));ctx.lineTo(ex,ey);
 ctx.lineWidth=2.45;ctx.strokeStyle='#ffffffe1';ctx.stroke();
 ctx.lineWidth=1;ctx.strokeStyle=color;ctx.stroke();
 ctx.beginPath();
 if(ctx.roundRect)ctx.roundRect(x+.5,y+.5,width,height,3);else ctx.rect(x+.5,y+.5,width,height);
 ctx.fillStyle='#fbfdff';ctx.fill();ctx.strokeStyle=color+'bd';ctx.lineWidth=1;ctx.stroke();
 ctx.textBaseline='middle';ctx.fillStyle='#223d4f';
 ctx.fillText(name,x+9,y+height*.31);
 ctx.fillStyle=caption[route.path.role]||caption.neutral;
 ctx.fillText(detail,x+9,y+height*.70);
}

export function lightLayer(stage){
 const create=kind=>{
  const c=document.createElement('canvas');c.className='s3d-layer s3d-'+kind;
  c.setAttribute('aria-hidden','true');stage.append(c);
  return c.getContext('2d');
 };
 const base=create('lines'),dots=create('pulse');
 const reduce=matchMedia('(prefers-reduced-motion: reduce)');
 let width=0,height=0,scale=1,lines=[],phase=0,playing=false,active=false;
 let last=0,request=0,frames=0,projections=0,arrows=0;
 // Read the actual workbench font on layout changes, never per pulse.
 let type;
 function typography(){
  const key=width+':'+height+':'+innerWidth+':'+devicePixelRatio;
  if(type?.key!==key){
   const style=getComputedStyle(stage);
   type={key,size:parseFloat(style.fontSize),font:style.fontWeight+' '+style.fontSize+' '+style.fontFamily};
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
 function paint(){
  if(!active||!width||!height)return;
  const ctx=dots,many=lines.length>8;
  ctx.clearRect(0,0,width,height);
  const visible=p=>p.x>-13&&p.x<width+13&&p.y>-13&&p.y<height+13;
  let count=0;
  for(const line of lines){
   const {length,path,color}=line;
   if(length<.1)continue;
   if(!path.directed){
    // A simultaneous pulse at both ends avoids implying a unique direction.
    if(!many){
     const t=(phase/1700)%1;
     ctx.globalAlpha=.75*(1-t);
     for(const p of [line.showA&&line.a,line.showB&&line.b])if(p&&visible(p))disc(ctx,p,6+t*11,color,1.35);
     ctx.globalAlpha=1;
    }
    continue;
   }
   const n=clamp(Math.ceil(length/(many?250:177)),1,many?3:10);
   const gap=length/n,period=clamp(gap*11,950,2300);
   const step=(phase/period+.49)%1;
   for(let i=0;i<n;i++){
    const d=(i+step)*gap,p=linePoint(line,d);
    if(!visible(p)||!line.segments.some(s=>s.visible&&d>=s.start&&d<=s.end))continue;
    if((distance(p,line.a)<6||distance(p,line.b)<6)&&n>1)continue;
    glider(ctx,line,d,color,(many?.70:width<480?.88:1.05)*clamp(length/19,.52,1));count++;
   }
   if(!many){
    for(const p of [line.showA&&line.a,line.showB&&line.b])if(p&&visible(p)){
     const t=(phase/1800)%1;ctx.globalAlpha=.6*(1-t);disc(ctx,p,6+8*t,color,1.3);ctx.globalAlpha=1;
    }
   }
  }
  arrows=count;frames++;
 }
 function run(t){
  request=0;if(!active||!playing||reduce.matches||document.hidden)return;
  if(!last||t-last>=1000/30-1){
   if(last)phase+=Math.min(90,t-last);
   last=t;paint();
  }
  start();
 }
 function start(){
  if(!request&&active&&playing&&lines.length&&!reduce.matches&&!document.hidden)request=requestAnimationFrame(run);
 }
 function stop(){cancelAnimationFrame(request);request=0;last=0;}
 function visibility(){
  stop();if(!document.hidden){paint();start();}
 }
 const on=()=>{document.addEventListener('visibilitychange',visibility);reduce.addEventListener('change',visibility);};
 const off=()=>{document.removeEventListener('visibilitychange',visibility);reduce.removeEventListener('change',visibility);};
 function projectScene(camera,group,geometryPaths){
  if(!active)return;
  width=stage.clientWidth;height=stage.clientHeight;
  if(!width||!height)return;
  scale=Math.min(2,window.NexusMobileLandscape91?.pixelRatio()||devicePixelRatio||1,Math.sqrt(3200000/(width*height)));
  size(base);size(dots);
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
  const many=lines.length>8;
  for(const line of lines)ink(base,line,many);
  if(lines.length&&lines.length<=8){
   const used=[],type=typography();
   const line=lines[0];
   if(line.length>.001){
    if(line.showA)tag(base,line.a,line.path.from,line.color,used,width,height,line.b,line,type);
    if(line.showB)tag(base,line.b,line.path.to,line.color,used,width,height,line.a,line,type);
   }
  }
  projections++;paint();start();
 }
 function enable(){
  if(active)return;active=true;type=null;on();phase=0;
  for(const ctx of [base,dots])ctx.canvas.hidden=false;
 }
 function disable(){
  stop();off();active=false;lines=[];playing=false;
  for(const ctx of [base,dots]){ctx.canvas.hidden=true;ctx.canvas.width=ctx.canvas.height=1;}
 }
 function play(value){playing=!!value;if(playing)start();else stop();}
 const summary=()=>({frames,projections,arrows,animating:!!request,reduced:reduce.matches,width,height,phase,
  lines:lines.map(l=>({id:l.path.id,from:l.a,to:l.b,visible:[l.showA,l.showB],directed:l.path.directed,
   inside:l.vertices.every(p=>p.x>=0&&p.y>=0&&p.x<=width&&p.y<=height),
   length:l.length,role:l.path.role,passes:l.path.passes,bridges:l.path.bridges}))});
 disable();
 return {enable,disable,projectScene,play,summary,reset:()=>{phase=0;last=0;}};
}
