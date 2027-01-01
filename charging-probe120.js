/* Practice in the original 2D map orientation. Reuse the viewer's copper
   paths. Buttons also work alone if the cached drawing is unavailable. */
(function(root){
 'use strict';
 const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
 const nearRow=(a,b)=>Math.abs(a.y-b.y)<4;
 const valid=b=>Array.isArray(b)&&b.length===4&&b.every(Number.isFinite);
 const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
 const byId=(items,id)=>items[id]?.id===id?items[id]:items.find(o=>o.id===id);
 function footprint(data,options){
  const component=options[0]?.end.componentId,part=data&&byId(data.components,component);
  if(!part||!valid(part.bbox))return null;
  const drawing=root.NexusRenderCache64?.get(data);
  if(!drawing?.pinPaths)return null;
  const pads=part.pins.map(id=>byId(data.pins,id)).filter(p=>p&&!p.via&&p.part===component&&valid(p.bbox)&&
   Number.isFinite(p.x)&&Number.isFinite(p.y)&&p.copper?.length&&drawing.pinPaths.has(p.id));
  const locations=options.map(({end,path})=>pads.find(p=>p.id===end.pinId&&p.net===path.netId&&p.name===end.pad&&p.x===end.x&&p.y===end.y));
  if(!locations.every(Boolean)||new Set(locations).size!==locations.length)return null;
  const extent=part.bbox.slice();
  for(const {bbox:b} of pads){
   extent[0]=Math.min(extent[0],b[0]);extent[1]=Math.min(extent[1],b[1]);
   extent[2]=Math.max(extent[2],b[2]);extent[3]=Math.max(extent[3],b[3]);
  }
  if(extent[2]<=extent[0]||extent[3]<=extent[1])return null;
  // An interposer can be hundreds of pads wide. Fit the local group
  // with surrounding contacts and visibly label the cropped drawing.
  const crop=part.pins.length>450;
  if(crop){
   const margin=Math.max(...locations.map(({bbox:[x,y,X,Y]})=>Math.max(X-x,Y-y)))*2.5;
   for(const n of [0,1]){
    const coords=locations.map(p=>p.bbox);
    extent[n]=Math.min(...coords.map(b=>b[n]))-margin;
    extent[n+2]=Math.max(...coords.map(b=>b[n+2]))+margin;
   }
  }
  return {part,pads,locations,extent,drawing,crop};
 }

 // Try both margins. The choices are never ordered by correctness.
 // Penalize crossed leaders and passing too close to another target.
 function layout(centers,w,h,bw,bh){
  const cross=(a,b,c)=>(b.x-a.x)*(c.y-a.y)-(b.y-a.y)*(c.x-a.x);
  const across=(a,b,c,d)=>cross(a,b,c)*cross(a,b,d)<0&&cross(c,d,a)*cross(c,d,b)<0;
  const near=(p,a,b)=>{
   const dx=b.x-a.x,dy=b.y-a.y;
   const t=clamp(((p.x-a.x)*dx+(p.y-a.y)*dy)/(dx*dx+dy*dy||1),0,1);
   return Math.hypot(p.x-a.x-dx*t,p.y-a.y-dy*t);
  };
  let best=null;
  for(let mask=1;mask<(1<<centers.length)-1;mask++){
   const groups=[[],[]],places=[];
   centers.forEach((p,i)=>groups[(mask>>i)&1].push({...p,i}));
   let cost=0;
   for(const [right,g] of groups.entries()){
    g.sort((p,q)=>p.y-q.y);
    const gap=bh+8,space=(g.length-1)*gap;
    const middle=clamp(g.reduce((s,p)=>s+p.y,0)/g.length,(space+bh)/2+5,h-(space+bh)/2-5);
    g.forEach((p,i)=>{
     const y=middle+i*gap-space/2,edge=right?w-5-bw:5+bw;
     const a={x:edge,y};
     for(const {a:b,p:q} of places.filter(Boolean))if(across(a,p,b,q))cost+=500;
     for(const other of centers)if(distance(p,other)>.1)cost+=Math.max(0,9-near(other,a,p))*19;
     cost+=distance(a,p);
     places[p.i]={a,p,x:right?edge:5,y:y-bh/2};
    });
   }
   if(!best||cost<best.cost)best={cost,places};
  }
  return best?.places;
 }
 function mount(box,list){
  const doc=box.ownerDocument,win=doc.defaultView;
  const canvas=box.querySelector('canvas'),pen=canvas.getContext('2d');
  let view=null,buttons=[],spots=[],focus=-1;
  function reset(){
   view=null;spots=[];focus=-1;canvas.style.cursor='';
   box.classList.remove('has-pads');canvas.hidden=true;
   for(const b of buttons)b.style.cssText='';
   buttons=[];
  }
  function select(options){
   reset();
   view=pen&&footprint(root.JCID_BOARD,options);
   if(!view)return;
   box.nextElementSibling.textContent=(view.crop?'Recorte do mapa':'Mapa 2D')+' · '+view.part.name+' · Escolha um pad marcado ou seu botão.';
   buttons=Array.from(list.children);
   buttons.forEach((b,i)=>{
    b.setAttribute('aria-label',view.part.name+' · Pad '+view.locations[i].name);
    b.classList.toggle('short-pad',view.part.name.length>7);
    b.onpointerenter=b.onfocus=()=>{if(focus!==i){focus=i;paint();}};
    b.onpointerleave=b.onblur=()=>{if(focus===i){focus=-1;paint();}};
   });
   canvas.hidden=false;box.classList.add('has-pads');paint();
  }
  function paint(){
   if(!view||!box.isConnected||!box.clientWidth)return;
   const {pads,locations,extent,drawing,part}=view;
   const w=box.clientWidth,h=box.clientHeight;
   if(w<198||h<100){reset();return;}
   const bw=clamp(Math.floor(w*.164),48,74),bh=clamp(Math.floor(h*.26),36,49);
   const ratio=Math.max(1.5,Math.min(2.5,win.devicePixelRatio||1));
   canvas.width=Math.round(w*ratio);canvas.height=Math.round(h*ratio);
   pen.setTransform(canvas.width/w,0,0,canvas.height/h,0,0);
   const [l,b,r,t]=extent;
   const s=Math.min((w-2*bw-40)/(r-l),(h-24)/(t-b));
   if(!(s>0)){reset();return;}
   const cx=(r+l)/2,cy=(b+t)/2;
   const project=p=>({x:w/2+(p.x-cx)*s,y:h/2-(p.y-cy)*s});
   spots=locations.map(project);
   const places=layout(spots,w,h,bw,bh);
   if(!places){reset();return;}
   const answer=buttons.findIndex(x=>x.dataset.answer==='right');
   const activeNet=answer<0?null:locations[answer].net;
   // The plate underneath is a neutral drawing surface, never copper.
   const bg=pen.createLinearGradient(0,0,w,h);
   bg.addColorStop(0,'#ecf5f8');bg.addColorStop(1,'#e2eef4');
   pen.fillStyle=bg;pen.fillRect(0,0,w,h);
   pen.save();
   if(view.crop){pen.beginPath();pen.rect(bw+14,1,w-2*bw-28,h-2);pen.clip();}
   pen.translate(w/2-s*cx,h/2+s*cy);pen.scale(s,-s);
   const outline=drawing.partPaths?.get(part.id);
   pen.lineJoin='round';
   for(const stroke of outline?.strokes||[]){
    pen.lineWidth=(stroke.orientation?1.45:.8)/s;
    pen.strokeStyle=stroke.orientation?'#275d72':'#b2cbd5';pen.stroke(stroke.path);
   }
   for(const p of pads){
    const path=drawing.pinPaths.get(p.id),match=activeNet!=null&&p.net===activeNet;
    pen.fillStyle=match?'#079676':'#c29343';pen.fill(path);
    pen.strokeStyle=match?'#006658':'#946623';pen.lineWidth=.55/s;pen.stroke(path);
    if(drawing.holePaths?.has(p.id)){
     pen.fillStyle='#e6f1f6';pen.fill(drawing.holePaths.get(p.id));
    }
   }
   pen.restore();
   const colors=buttons.map((el,i)=>({right:'#00775d',wrong:'#b85a06',other:'#738b9b'})[el.dataset.answer]||
    (focus===i?'#004879':['#136887','#725488','#445dae'][i]));
   pen.lineCap='round';
   places.forEach(({x,y,p,a},i)=>{
    const button=buttons[i];
    const style='left:'+x+'px;top:'+y+'px;width:'+bw+'px;height:'+bh+'px;--pin-ink:'+colors[i];
    if(button.getAttribute('style')!==style)button.setAttribute('style',style);
    pen.beginPath();pen.moveTo(a.x,a.y);
    // A steeper final stroke separates adjacent targets on the same row.
    if(spots.some(q=>q!==spots[i]&&distance(p,q)<24&&nearRow(p,q))){
     const d=p.y-a.y,offset=clamp(Math.abs(d)*.64,0,17);
     pen.lineTo(p.x+Math.sign(a.x-p.x)*offset*.55,p.y-Math.sign(d)*offset);
    }
    pen.lineTo(p.x,p.y);
    pen.strokeStyle='rgba(255,255,255,.89)';pen.lineWidth=3.7;pen.stroke();
    pen.strokeStyle=colors[i];pen.lineWidth=focus===i?2.1:1.3;pen.stroke();
   });
   for(const [i,p] of spots.entries()){
    const d=Math.min(...spots.filter(v=>v!==p).map(q=>distance(p,q)));
    const radius=clamp(d*.38,2.3,focus===i?8:6.6);
    pen.beginPath();pen.arc(p.x,p.y,radius,0,2*Math.PI);
    pen.fillStyle='#fff';pen.fill();
    pen.strokeStyle=colors[i];pen.lineWidth=focus===i?2.4:1.6;pen.stroke();
    pen.beginPath();pen.arc(p.x,p.y,radius*.47,0,2*Math.PI);
    pen.fillStyle=colors[i];pen.fill();
   }
  }
  function candidate(e){
   const rect=canvas.getBoundingClientRect(),point={x:e.clientX-rect.left,y:e.clientY-rect.top};
   let closest=-1,margin=13;
   for(const [i,p] of spots.entries()){
    const d=distance(p,point);if(d<margin){closest=i;margin=d;}
   }
   return closest;
  }
  canvas.onclick=e=>{const b=buttons[candidate(e)];if(b&&!b.disabled)b.click();};
  canvas.onpointermove=e=>{
   const i=candidate(e);
   if(i!==focus){focus=i;canvas.style.cursor=i>=0&&!buttons[i].disabled?'pointer':'';paint();}
  };
  canvas.onpointerleave=()=>{if(focus!==-1){focus=-1;paint();}};
  const resize=new win.ResizeObserver(paint);resize.observe(box);
  function remove(){resize.disconnect();reset();}
  return {select,paint,remove};
 }
 root.NexoChargeProbe120=Object.freeze({mount});
})(globalThis);
