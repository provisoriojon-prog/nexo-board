// A small, static redraw of the active footprint. Use exactly the same
// projection and paths as the exposed lands. Never synthesize a ball grid.
const intersects=(a,b,d)=>a.x<b.x+b.w+d&&a.y<b.y+b.h+d&&a.x+a.w>b.x-d&&a.y+a.h>b.y-d;
function slot(width,height,w,h,pose,used,points){
 const {home,end}=pose,left=Math.min(home.x,end.x),top=Math.min(home.y,end.y);
 const block={x:left,y:top,w:Math.max(home.x+home.w,end.x+end.w)-left,h:Math.max(home.y+home.h,end.y+end.h)-top};
 const fixed=[block,...used],pad=pose.line.b;
 const right=width-w-10,bottom=height-h-10;
 if(right<10||bottom<10)return null;
 let found=null;
 const xs=[10,right,Math.round(pad.x-w/2),Math.floor(home.x-w-45),Math.ceil(home.x+home.w+45)];
 const ys=[10,bottom,Math.round(pad.y-h/2),Math.floor(home.y-h-52),Math.ceil(home.y+home.h+52)];
 for(const x of xs)for(const y of ys){
  if(x<10||x>right||y<10||y>bottom)continue;
  const box={x,y,w,h};
  if(fixed.some(b=>intersects(box,b,14)))continue;
  if(points.some(p=>p.x>x-15&&p.x<x+w+15&&p.y>y-15&&p.y<y+h+15))continue;
  const distance=Math.hypot(x+w/2-pad.x,y+h/2-pad.y);
  // Prefer an edge position on the same side as the IC. Staying near the
  // chip matters more than showing a lens in a crowded view.
  const score=distance+(x===10||x===right?0:42)+(y===10||y===bottom?0:24);
  if(!found||score<found.score)found={box,score};
 }
 return found&&found.score<Math.max(355,Math.min(width,height)*.91)?found.box:null;
}

export function createPadZoom(stage,focus){
 let button,canvas,info=null;
 function reset(){
  info=null;
  if(button){button.hidden=true;button.disabled=true;}
 }
 function release(){reset();button?.remove();button=canvas=null;}
 function mount(){
  if(button)return;
  button=document.createElement('button');
  button.type='button';button.className='s3d-land120';button.hidden=true;
  button.innerHTML='<canvas aria-hidden="true"></canvas><span><b></b><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10" cy="10" r="6.5"/><path d="m15 15 6 6M7 10h6m-3-3v6"/></svg></span>';
  canvas=button.querySelector('canvas');
  button.addEventListener('pointerdown',e=>e.stopPropagation());
  button.addEventListener('click',e=>{e.stopPropagation();if(info)focus();});
  stage.append(button);
 }
 function prepare({pose,used,width,height,project,points}){
  const chip=pose.line.path.to,color=pose.line.color;
  const small=width<540||height<380;
  const w=small?(width<360?85:98):Math.min(170,Math.max(132,Math.round(height*.22)));
  const h=small?Math.min(w+1,Math.max(76,Math.floor(height*.39))):w+2;
  if(!pose.lands||!pose.lands.count||pose.lands.diameter>4.1||Math.max(pose.home.w,pose.home.h)>w*.64)return;
  const box=slot(width,height,w,h,pose,used,points);
  if(!box)return;
  const [x,y,X,Y]=chip.face.mounted.getPlan(chip.partId).bbox;
  const area=[[x,y],[x,Y],[X,Y],[X,y]].map(project);
  const l=Math.min(...area.map(p=>p.x)),t=Math.min(...area.map(p=>p.y));
  const W=Math.max(...area.map(p=>p.x))-l,H=Math.max(...area.map(p=>p.y))-t;
  const dw=w-10,dh=h-26;
  const ratio=Math.min((dw-20)/W,(dh-20)/H);
  if(!Number.isFinite(ratio)||ratio<1.4)return;
  const local=p=>({x:(p.x-l-W*.5)*ratio+dw/2,y:(p.y-t-H*.5)*ratio+dh/2});
  const center=local(pose.line.b);
  if(center.x<6||center.y<6||center.x>dw-6||center.y>dh-6)return;
  mount();
  const density=Math.min(2.5,Math.max(1.5,devicePixelRatio||1));
  canvas.width=Math.round(dw*density);canvas.height=Math.round(dh*density);
  const ctx=canvas.getContext('2d');
  ctx.setTransform(canvas.width/dw,0,0,canvas.height/dh,0,0);
  const background=ctx.createLinearGradient(0,0,dw,dh);
  background.addColorStop(0,'#485e64');background.addColorStop(1,'#30434a');
  ctx.fillStyle=background;ctx.fillRect(0,0,dw,dh);
  const lands=chip.face.surface.exposedPads(ctx,chip.partId,chip.id,xy=>local(project(xy)));
  if(lands?.count!==pose.lands.count)return;
  const radius=Math.min(Math.max(4.4,lands.diameter*.62+1),center.x-2,center.y-2,dw-center.x-2,dh-center.y-2);
  ctx.beginPath();ctx.arc(center.x,center.y,radius,0,Math.PI*2);
  ctx.strokeStyle='#fbffff';ctx.lineWidth=3.3;ctx.stroke();
  ctx.strokeStyle=color;ctx.lineWidth=1.8;ctx.stroke();
  ctx.beginPath();ctx.arc(center.x,center.y,1.65,0,Math.PI*2);ctx.fillStyle=color;ctx.fill();
  button.style.cssText='left:'+box.x+'px;top:'+box.y+'px;width:'+w+'px;height:'+h+'px;--land:'+color;
  button.querySelector('b').textContent=chip.component+' · '+chip.pad;
  button.ariaLabel=button.title='Pausar e ampliar '+chip.component+', pad '+chip.pad+' · '+lands.count+' pads da placa';
  info={box,pinId:chip.id,component:chip.component,lands:lands.count,center,ratio};
 }
 function show(amount){
  if(!info)return;
  const t=Math.max(0,Math.min(1,(amount-.57)/.43));
  if(t===0&&button.hidden)return;
  button.hidden=!t;button.disabled=t<.4;
  const k=t*t*(3-2*t);
  button.style.opacity=String(k);
  button.style.transform='translateY('+((1-k)*6)+'px) scale('+(.953+.047*k)+')';
 }
 return {reset,release,prepare,show,state:()=>info&&{...info,visible:!button.hidden}};
}
