import * as THREE from './vendor/three/three.module.min.js';

// Material opcional. A camada 2D não é ativada nem tem seu estado alterado.
// Cada rosto de CI recebe só a parte correspondente do desenho já cadastrado.
const validBounds=b=>Array.isArray(b)&&b.length===4&&b.every(Number.isFinite)&&b[2]>b[0]&&b[3]>b[1];
const identity=[1,0,0,1,0,0],clamp=(x,a,b)=>Math.max(a,Math.min(x,b));
function resourceURL(path) {
 if(typeof path!=='string'||!path)return null;
 const u=new URL(path,document.baseURI);
 if(u.origin!==location.origin||u.username||u.password)return null;
 if(u.protocol==='blob:')return u;
 if(!/^https?:$/.test(u.protocol)||!/\.(png|jpe?g|webp)$/i.test(u.pathname))return null;
 return u;
}
async function openImage(source,signal){
 if(source.ready?.naturalWidth&&source.ready.naturalHeight)return {image:source.ready,release(){}};
 let blob;
 if(source.load)blob=await source.load();
 else{
  const url=resourceURL(source.url);
  if(!url)return null;
  const r=await fetch(url,{signal,mode:'same-origin',redirect:'error'});
  if(!r.ok)return null;
  blob=await r.blob();
 }
 if(signal.aborted||!(blob instanceof Blob)||!blob.size||blob.size>48*1024*1024)return null;
 const image=new Image(),url=URL.createObjectURL(blob);
 try{
  image.src=url;
  await image.decode();
  if(signal.aborted||!image.naturalWidth||!image.naturalHeight||image.naturalWidth*image.naturalHeight>80e6){
   image.removeAttribute('src');return null;
  }
  return {image,release(){image.removeAttribute('src');}};
 }finally{URL.revokeObjectURL(url);}
}

// Shelf packing with a guard on each edge for trilinear filtering. The large
// document image stays on the CPU. Only the compact, selected lids go to WebGL.
function pack(plans,pixelsPerUnit,limit) {
 const tiles=plans.map(plan=>({plan})).sort((a,b)=>b.plan.size[1]-a.plan.size[1]);
 const gap=4;
 for(let k=1;k>.025;k*=.82){
  let x=0,y=0,row=0,max=0;
  for(const t of tiles){
   const [w,h]=t.plan.size,factor=Math.min(pixelsPerUnit*k,(limit*.79)/Math.max(w,h));
   t.w=Math.max(5,Math.round(w*factor));t.h=Math.max(5,Math.round(h*factor));
   if(x+t.w+gap*2>limit){y+=row;x=0;row=0;}
   t.x=x+gap;t.y=y+gap;x+=t.w+gap*2;row=Math.max(row,t.h+gap*2);max=Math.max(max,x);
  }
  if(y+row<=limit)return {tiles,width:max,height:y+row};
 }
 return null;
}
function lidMap({image,bounds,transform,drawing,lids,unit},plans,limit){
 const W=bounds[2]-bounds[0],H=bounds[3]-bounds[1];
 const ppu=drawing?45/unit:Math.min(image.naturalWidth/W,image.naturalHeight/H);
 const valid=plans.filter(p=>p.kind==='ic'&&p.size?.every(n=>Number.isFinite(n)&&n*ppu>8));
 if(!valid.length)return null;
 const packed=pack(valid,ppu,limit);
 if(!packed)return null;
 const {tiles,width,height}=packed,canvas=document.createElement('canvas');
 canvas.width=width;canvas.height=height;
 const ctx=canvas.getContext('2d',{willReadFrequently:true,alpha:false}),entries=new Map();
 ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';
 ctx.fillStyle='#262a30';ctx.fillRect(0,0,width,height);
 for(const {plan,x,y,w,h} of tiles){
  // image pixels -> board world -> edited face -> package basis -> atlas.
  // The X reflection required by InstancedMesh is applied only by the UV lookup.
  const [cx,cy]=plan.center,[dx,dy]=plan.size;
  ctx.save();ctx.beginPath();ctx.rect(x,y,w,h);ctx.clip();
  ctx.translate(x+w/2,y+h/2);
  if(drawing&&(!lids||lids.has(plan.sourceName||plan.name))){
   // Draw directly into the small lid atlas. No intermediate board-size photo.
   ctx.scale(w/dx,h/dy);
   drawing.paintLid(ctx,plan);
  }else{
   ctx.scale(w/dx,-h/dy);ctx.rotate(-plan.angleRad);ctx.translate(-cx,-cy);
   ctx.transform(...transform);ctx.translate(bounds[0],bounds[3]);ctx.scale(1,-1);
   ctx.drawImage(image,0,0,W,H);
  }
  ctx.restore();
  const pad=Math.min(Math.round(Math.min(w,h)*.022)+1,Math.floor(Math.min(w,h)*.14));
  const sx=x+pad,sy=y+pad,tw=w-2*pad,th=h-2*pad;
  // Do not print blank backgrounds / unregistered tiles on a package.
  const data=ctx.getImageData(sx,sy,tw,th).data;
  let midtones=0,pixels=0;
  for(let n=0;n<data.length;n+=4*Math.max(1,Math.floor(tw*th/1373))){
   const lum=.25*data[n]+.55*data[n+1]+.2*data[n+2];
   if(lum>23&&lum<244&&(data[n]!==38||data[n+1]!==42||data[n+2]!==48))midtones++;
   pixels++;
  }
  if(midtones<pixels*.38)continue;
  entries.set(String(plan.componentId),[(sx+.5)/width,(sy+.5)/height,(tw-1)/width,(th-1)/height]);
  // Repeat the rim outwards instead of blending into an adjacent package.
  ctx.drawImage(canvas,sx,sy,tw,1,sx,y-3,tw,pad+3);
  ctx.drawImage(canvas,sx,sy+th-1,tw,1,sx,sy+th,tw,pad+3);
  ctx.drawImage(canvas,sx,y-3,1,h+6,x-3,y-3,pad+3,h+6);
  ctx.drawImage(canvas,sx+tw-1,y-3,1,h+6,sx+tw,y-3,pad+3,h+6);
 }
 if(!entries.size){canvas.width=canvas.height=1;return null;}
 const texture=new THREE.CanvasTexture(canvas);
 texture.colorSpace=THREE.SRGBColorSpace;texture.flipY=false;texture.anisotropy=2;
 return {texture,entries,dispose(){texture.dispose();canvas.width=canvas.height=1;}};
}

export async function applyArtwork(data,faces,source,limit,signal) {
 if(!source||!faces.length||signal.aborted)return 0;
 const groups=new Map(),parts=data.nexusComposition?.parts;
 for(const f of faces){
  if(!f.mounted||!f.plan.plans.some(p=>p.kind==='ic'))continue;
  const part=parts?.find(p=>p.boardIds?.some(id=>String(id)===String(f.face.id)));
  if(parts&&!part?.imageSource)continue;
  const key=part?.id??'__board';
  if(!groups.has(key))groups.set(key,{part,faces:[]});
  groups.get(key).faces.push(f);
 }
 let mapped=0;
 for(const {part,faces:targets} of groups.values()){
  const bounds=part?.imageBounds||data.nexusGeometry?.imageBounds||data.bounds;
  if(!validBounds(bounds)||signal.aborted)continue;
  let handle;
  try{
   let descriptor=source;
   if(part){
    const active=window.JCID_ACTIVE_BOARD;
    const item=window.JCID_DEVICES?.models?.find(m=>m.id===active?.modelId)?.children?.find(i=>i.id===active?.id);
    if(!item||!window.NexusLibrary?.loadImageAsset)continue;
    if(!resourceURL(part.imageSource)&&!item.nexus_package)continue;
    descriptor={load:()=>window.NexusLibrary.loadImageAsset(item,part.imageSource)};
   }
   const art=!part&&(source.drawings||source.mixedLids)?await import('./board-drawings112.js?v=115'):null;
   const lids=art&&source.mixedLids?art.lidReferences(data):null;
   const drawing=(lids||source.drawings)?art:null;
   handle=drawing&&!lids?{release(){}}:await openImage(descriptor,signal);
   if(!handle||signal.aborted)continue;
   for(const f of targets){
    const transform=data.nexusGeometry?.boardTransforms?.[String(f.face.id)]||identity;
    if(!Array.isArray(transform)||transform.length!==6||!transform.every(Number.isFinite))continue;
    const map=lidMap({image:handle.image,bounds,transform,drawing,lids,unit:f.plan.scale.unitsPerMm},f.plan.plans,limit);
    if(map){if(!signal.aborted&&f.mounted.setArtwork(map))mapped+=map.entries.size;else map.dispose();}
   }
  }catch{
   // Imported boards may be intentionally supplied without drawings.
  }finally{handle?.release();}
 }
 return mapped;
}
