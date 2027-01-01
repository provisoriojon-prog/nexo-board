/* Desenha somente contornos estáticos verificados. O módulo não lê scripts,
   fontes, links ou XML do PDF. Outros documentos continuam no PDF.js. */
'use strict';
const chunks=new Map();
const check=ok=>{if(!ok)throw Error('Contornos indisponíveis')};
// A few WebKit builds have no worker canvas and can exit during a large
// DecompressionStream on the UI thread. Decode the verified chapter in one
// reusable worker. In this path only the drawing runs on the visible page.
let decoder=null,nextJob=0;
async function readHere(source){
 let data;
 if(typeof Worker==='function'){
  try{
   const work=decoder||=new Worker(new URL('pdf-inflate121.js?v=121',self.location));
   data=await new Promise((resolve,reject)=>{
    const id=++nextJob;
    const remove=()=>{clearTimeout(timer);work.removeEventListener('message',receive);work.removeEventListener('error',fail)};
    const receive=e=>{
     if(e.data?.id!==id)return;
     remove();
     if(e.data.plain)resolve(e.data.plain);else reject(Error('Não foi possível descompactar a folha.'));
    };
    const fail=e=>{e?.preventDefault();remove();if(decoder===work){work.terminate();decoder=null}reject(Error())};
    const timer=setTimeout(fail,5200);
    work.addEventListener('message',receive);work.addEventListener('error',fail);
    try{work.postMessage({id,bytes:source})}catch{fail()}
   });
  }catch{/* Some WebViews permit scripts in the document only. */}
 }
 if(!data){
  await import('./pdf-inflate121.js?v=121');
  data=window.NexoInflate121.gzip(source);
 }
 return JSON.parse(new TextDecoder().decode(data));
}
async function expand(source){
 if(typeof document!=='undefined')return readHere(source);
 const stream=new Blob([source]).stream().pipeThrough(new DecompressionStream('gzip'));
 return new Response(stream).json();
}
async function chapter([name,sha]){
 check(/^leitor121\/folhas-[a-f0-9]{16}\.bin$/.test(name)&&name.includes(sha.slice(0,16)));
 if(chunks.has(sha)){
  const c=chunks.get(sha);chunks.delete(sha);chunks.set(sha,c);return c;
 }
 const response=await fetch(new URL(name,self.location),{mode:'same-origin',redirect:'error'});
 check(response.ok);
 const source=await response.arrayBuffer();check(source.byteLength<3650000);
 const h=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',source)),v=>v.toString(16).padStart(2,'0')).join('');
 check(h===sha);
 const [codes,pages]=await expand(source);
 const block={codes,pages,paths:[],boxes:[]};
 if(chunks.size>=2)chunks.delete(chunks.keys().next().value);
 chunks.set(sha,block);
 return block;
}
// Bound the full Bézier control polygon, not just line ends. An unrecognized
// command disables culling for its shape instead of dropping any stroke.
function bounds(code){
 const all=[-Infinity,-Infinity,Infinity,Infinity];
 if(!code||/[^MLHVCQZSTeE0-9., +\-]/.test(code))return all;
 const parts=code.match(/[MLHVCQZST]|[-+]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][-+]?\d+)?/g);
 if(!parts)return all;
 let l=Infinity,t=Infinity,r=-Infinity,b=-Infinity,cmd='',hor=true;
 for(const item of parts){
  const v=Number(item);
  if(!Number.isFinite(v)){cmd=item;hor=cmd!=='V';continue}
  if(hor){if(v<l)l=v;if(v>r)r=v}
  else{if(v<t)t=v;if(v>b)b=v}
  if(cmd!=='H'&&cmd!=='V')hor=!hor;
 }
 return Number.isFinite(l+t+r+b)?[l,t,r,b]:all;
}
// Some plotting tools draw junctions as round, zero-length strokes. A
// Canvas Path2D can discard them entirely. Paint their exact circular cap.
function dot(code){
 if(code.length>144)return null;
 const m=/^M([-+.\d]+)[ ,]([-+.\d]+)([VHL])([-+.\d]+)(?:[ ,]([-+.\d]+))?$/.exec(code);
 if(!m||m[3]!=='L'&&m[5]!=null)return null;
 const x=+m[1],y=+m[2],kind=m[3],end=+m[4];
 if(kind==='V'?end!==y:kind==='H'?end!==x:end!==x||+m[5]!==y)return null;
 return [x,y];
}
async function render(block,{page,width,height,w,h,x,y,scale,hide},target,active){
 const [pw,ph,styles,ops]=block.pages[page],{codes,paths,boxes}=block;
 check(width>0&&height>0&&width*height<=7900000&&scale>0);
 const circles=block.circles||=([]);
 const omit=hide&&new Uint8Array(ops.length/4);
 if(omit)for(let j=0;j<hide.length;j+=2)omit.fill(1,hide[j],hide[j]+hide[j+1]);
 const canvas=target||new OffscreenCanvas(width,height);
 let deadline=target?performance.now()+9:0;
 const ctx=canvas.getContext('2d',{alpha:false,willReadFrequently:true});
 ctx.fillStyle='#fff';ctx.fillRect(0,0,width,height);
 const kx=w*scale/pw,ky=h*scale/ph,dx=x*scale,dy=y*scale;
 const clip=width<w*scale-2||height<h*scale-2;
 const l=(dx-3)/kx,t=(dy-3)/ky,r=(dx+width+3)/kx,b=(dy+height+3)/ky;
 let last=-1,depth=0,ink=0,cache=[],flat=[];
 for(let i=0;i<ops.length;i+=4){
  // On older WebKit the worker has no canvas. Yield between groups of
  // paths so a newer gesture can interrupt an obsolete crop.
  if(target&&!(i%2048)&&performance.now()>deadline){
   if(!active())return null;
   if(globalThis.scheduler?.yield)await scheduler.yield();
   else await new Promise(done=>setTimeout(done,0));
   if(!active())return null;
   deadline=performance.now()+9;
  }
  if(omit?.[i/4])continue;
  const index=ops[i];
  if(index<0){check(depth>0);ctx.restore();depth--;last=-1;continue}
  const id=ops[i+1],u=ops[i+2]/1000,v=ops[i+3]/1000;
  const style=styles[index],a=style[0],c=style[1],e=style[2],f=style[3],color=style[4],rule=style[5];
  if(clip&&color!==null){
   const table=cache[index]||=([]);let area=table[id];
   if(!area){
    const box=boxes[id]||=(bounds(codes[id]));
    const cx=(box[2]+box[0])*.5,cy=(box[3]+box[1])*.5;
    const pad=typeof color==='string'?0:color[1]*Math.max(1,color[5])*.55;
    const rx=(box[2]-box[0])*.5+pad,ry=(box[3]-box[1])*.5+pad;
    const mx=cx*a+cy*e,my=cx*c+cy*f,mw=rx*Math.abs(a)+ry*Math.abs(e),mh=rx*Math.abs(c)+ry*Math.abs(f);
    area=table[id]=[l-mx-mw,t-my-mh,r-mx+mw,b-my+mh];
   }
   if(u<area[0]||v<area[1]||u>area[2]||v>area[3])continue;
  }
  const shape=paths[id]||=(new Path2D(codes[id]));
  ctx.setTransform(kx*a,ky*c,kx*e,ky*f,kx*u-dx,ky*v-dy);
  if(color===null){ctx.save();ctx.clip(shape,rule);depth++;continue}
  if(last!==index){
   ctx.globalAlpha=style[6];
   if(typeof color==='string')ctx.fillStyle=color;
   else{
    ctx.strokeStyle=color[0];
    // A zero-width glyph outline is a hairline in output pixels. Giving
    // its white outline a whole pixel can erase the inside of small text.
    const hairline=color[7]==='glyph' ? .19 : .72;
    ctx.lineWidth=color[1]||hairline/Math.max(.001,Math.hypot(kx*a,ky*c));
    ctx.lineCap=color[2];ctx.lineJoin=color[3];ctx.setLineDash(color[4]||flat);ctx.miterLimit=color[5];ctx.lineDashOffset=color[6]||0;
   }
   last=index;
  }
  if(typeof color==='string')ctx.fill(shape,rule);
  else{
   if(color[2]==='round'){
    if(circles[id]===undefined)circles[id]=dot(codes[id]);
    const pos=circles[id];
    if(pos){
     ctx.fillStyle=color[0];ctx.beginPath();ctx.arc(pos[0],pos[1],ctx.lineWidth*.5,0,Math.PI*2);ctx.fill();
     ink++;continue;
    }
   }
   ctx.stroke(shape);
  }
  ink++;
 }
 check(depth===0);
 if(target)return {ink,total:ops.length/4};
 const bitmap=canvas.transferToImageBitmap();
 canvas.width=canvas.height=1;
 return {bitmap,ink,total:ops.length/4};
}
if(typeof document==='undefined')self.onmessage=async({data})=>{
 try{
  const block=await chapter(data.asset);
  const result=await render(block,data);
  self.postMessage({id:data.id,...result},[result.bitmap]);
 }catch{self.postMessage({id:data.id})}
};
else window.NexoPathSheet121=async(canvas,options,active)=>{
 const block=await chapter(options.asset);
 if(!active())return null;
 const ctx=canvas.getContext('2d');
 ctx.save();
 try{return await render(block,options,canvas,active)}
 finally{ctx.restore()}
};
