(() => {
 'use strict';
 const base=new URL('.',document.currentScript.src),queue=new Map();
 const desktop=matchMedia('(pointer:fine)').matches;
 // Keep decoding on the CPU if WebGL is sharing the desktop compositor.
 const opts=desktop?{isOffscreenCanvasSupported:false,isImageDecoderSupported:false}:{};
 const context=canvas=>canvas.getContext('2d',{willReadFrequently:true,alpha:false});
 const ratio=()=>Math.min(2,devicePixelRatio||1);
 const metrics={renders:0,reused:0,cancelled:0,detailRenders:0,detailPixels:0,covers:0,bitmap:0,bitmapHits:0,bitmapFallback:0,paths:0,sheets:0,drawn:0,operations:0,sheetFallback:0,decoded:0,regions:0,regionPeak:0,filtered:0,regionHits:0,regionRead:0,regionFallback:0,engine:'PDF.js'};
 let operators,loading,profile=null,active=null,primed=null,primedPath='',tick=0,epoch=0;
 const source=()=>window.JCID_CURRENT_SCHEMATIC;
 function prepare(){
  if(!loading)loading=import(new URL('vendor/pdfjs/pdf.min.js',base).href).then(pdf=>{
   operators=pdf.OPS;
   pdf.GlobalWorkerOptions.workerSrc=new URL('vendor/pdfjs/pdf.worker.min.js',base).href;
   return pdf.getDocument({url:new URL(source().pdf,base).href,standardFontDataUrl:new URL('vendor/pdfjs/standard_fonts/',base).href,
    cMapUrl:new URL('vendor/pdfjs/cmaps/',base).href,cMapPacked:true,iccUrl:new URL('vendor/pdfjs/iccs/',base).href,
    wasmUrl:new URL('vendor/pdfjs/wasm/',base).href,...opts,disableFontFace:true,useSystemFonts:false,isEvalSupported:false,verbosity:0,
    rangeChunkSize:524288}).promise;
  }).catch(e=>{loading=null;throw e});
  return loading;
 }
 const imageFor=url=>{
  const image=new Image();image.decoding='async';image.fetchPriority='high';image.src=new URL(url,base).href;
  // A corrupt or stalled thumbnail must not hold up the next page.
  return new Promise(resolve=>{
   const timer=setTimeout(()=>{image.removeAttribute('src');resolve(null)},5500);
   image.decode().then(()=>resolve(image),()=>resolve(null)).finally(()=>clearTimeout(timer));
  });
 };
 // Decoding can overlap the local library startup. A provisional image
 // is never displayed before the final catalog and index agree on the PDF.
 function prime(doc){
  const plan=doc?.reader121,path=plan?.covers?.[1]?.[0];
  if(!path||plan.sha!==doc.pdf_sha256||!/^leitor121\/(?:foto|folha)-[a-f0-9]{16}\.webp$/.test(path))return;
  if(!primed||primedPath!==path){primedPath=path;primed=imageFor(path)}
 }
 function start(){
  const doc=source(),plan=doc.reader121;
  if(primedPath!==plan?.covers?.[1]?.[0])primed=null;
  if(plan?.covers?.[1]&&plan.sha===doc.pdf_sha256){
   prime(doc);
   // These full-page RGB streams take longer to inflate than the preview.
   // Let the PC start on the first photograph while its text index arrives.
   const raster=plan.raster?.[1];
   if(!plan.mosaic&&desktop&&raster?.some(m=>m[6][3]==='rgb')&&globalThis.Worker&&globalThis.crypto?.subtle&&globalThis.createImageBitmap){
    void decode({number:1,prime:true},raster,null,plan.bytes);
   }
  }else if(!doc.checkedReader121)void prepare().catch(()=>{});
 }
 function configure(index){
  const doc=source(),info=doc.reader121;
  profile=info&&index.pdf_sha256===info.sha&&info.sha===doc.pdf_sha256?info:null;
  if(!profile){primed=null;releaseCache()}
  // Prime PDF.js after the first paint on local multi-page documents only.
  // A later jump does not have to wait for the PDF worker to start up.
  if(desktop&&profile&&!profile.chapters&&!doc.checkedReader121&&index.pages.length>4&&profile.bytes<20000000&&
     index.pages.some(({page})=>!profile.raster?.[page]&&!profile.vectors?.[page]&&!profile.native?.[page])&&
     ['localhost','127.0.0.1','[::1]'].includes(location.hostname)){
   setTimeout(()=>{
    if(document.hidden)return;
    const pending=prepare();
    // Short mixed diagrams have vector text over the conductors. Prepare
    // just the glyph filters between interactions, one page at a time.
    // Keep the PDF text and its digest check as the single source of truth.
    if(index.pages.length<=6&&profile.bytes<1000000&&globalThis.requestIdleCallback&&
       (navigator.deviceMemory||4)>=4&&index.pages.some(p=>window.NexoPT121?.hasOperators(p.page))){
     const remaining=index.pages.map(p=>p.page).filter(n=>window.NexoPT121.hasOperators(n));
     let delayed=0;
     const idle=async()=>{
      if(document.hidden||!remaining.length||delayed>=12)return;
      if(active||queue.size||!metrics.covers){delayed++;setTimeout(()=>requestIdleCallback(idle),75);return}
      const n=remaining.shift();
      try{
       if(window.NexoPT121.hasOperators(n)){
        const sheet=await (await pending).getPage(n);
        await window.NexoPT121.letterFilter(n,sheet,operators);
       }
      }catch{/* A failed preflight never replaces normal on-demand rendering. */}
      if(remaining.length)requestIdleCallback(idle);
     };
     pending.then(()=>requestIdleCallback(idle),()=>{});
    }else pending.catch(()=>{});
   },220);
  }
  // Imported vector documents already reside in the local offline library.
  // During a reading pause, initialize the fallback for later pages. Do not
  // compete with the initial magnification or start a remote download.
  if(doc.checkedReader121&&profile?.vectors&&!profile.chapters&&index.pages.length>4&&
    profile.bytes<18000000&&new URL(doc.pdf,base).pathname.includes('/__nexus_data__/')&&
    (navigator.deviceMemory||4)>=4){
   setTimeout(()=>{
    const warmLocal=()=>{if(!active&&!queue.size&&!document.hidden&&!loading&&metrics.covers>0)void prepare().catch(()=>{})};
    if(window.requestIdleCallback)requestIdleCallback(warmLocal);
    else warmLocal();
   },1050);
  }
 }
 function enqueue(key,priority,paint,eager=false){
  queue.set(key,{priority,paint});
  if(eager&&!active){
   if(tick)cancelAnimationFrame(tick);
   tick=0;void drain();return;
  }
  if(!active&&!tick)tick=requestAnimationFrame(()=>{tick=0;void drain()});
 }
 async function drain(){
  if(active)return;
  try{
   while(queue.size){
    const [key,job]=[...queue].sort((a,b)=>a[1].priority()-b[1].priority())[0];
    queue.delete(key);active=job;await job.paint();
   }
  }finally{active=null}
 }
 // Exactly one full-resolution photographic sheet per viewer. The initial
 // image remains useful while the worker is decoding. Eviction closes every
 // bitmap, including a late result from a page the user already left.
 let cache=null;
 function releaseCache(owner){
  if(!cache||owner&&cache.owner!==owner)return;
  const old=cache;cache=null;clearTimeout(old.retire);old.stop?.();metrics.decoded=0;
  if(old.frames)for(const f of old.frames)f.close?.();
 }
 let reader=null,decodeNumber=0;
 function resetReader(){
  reader?.terminate();reader=null;
  cache?.finish?.(null);
 }
 function decode(owner,items,vector,total=profile.bytes){
  if(cache?.owner===owner){metrics.bitmapHits++;return cache.promise;}
  releaseCache();
  const id=++decodeNumber,entry=cache={owner,id};
  entry.promise=new Promise(resolve=>{
   let timer=0;
   const finish=entry.finish=(frames,drawing)=>{
    clearTimeout(timer);entry.stop=entry.finish=null;
    if(!frames||cache!==entry){frames?.forEach(f=>f.close?.());resolve(null);return}
    entry.frames=frames;entry.drawing=drawing;metrics.bitmap++;metrics.engine=drawing?'Vetores':'Bitmap';
    metrics.decoded=frames.reduce((n,f)=>n+4*f.width*f.height,0);resolve(frames);
   };
   entry.stop=()=>{reader?.postMessage({stop:id});finish(null)};
   try{
    if(!reader){
     const worker=reader=new Worker(new URL('pdf-raster121.js?v=121',base));
     worker.onmessage=({data})=>{
      if(cache?.id===data.id&&cache.finish)cache.finish(data.frames,data.drawing);
      else data.frames?.forEach(f=>f.close?.());
     };
     worker.onerror=e=>{e.preventDefault();if(reader===worker)resetReader()};
    }
    timer=setTimeout(resetReader,7000);
    const compat=!globalThis.OffscreenCanvas?.prototype?.transferToImageBitmap;
    // A whole raw plane transfers without a second bitmap allocation. In
    // the multi-page RGB scans this also avoids a GPU handoff on each jump.
    const raw=!!items&&(!desktop||items.some(m=>{
     const pixels=m[4]*m[5];
     return pixels>9000000||pixels>6000000&&m[6][3]==='rgb'&&items.length===1&&!m[7]&&profile?.raster?.[2];
    }));
    reader.postMessage({id,url:new URL(source().pdf,base).href,items,vector,total,raw,stream:desktop&&!compat,compat});
   }catch{finish(null)}
  });
  return entry.promise;
 }
 addEventListener('pagehide',()=>{releaseCache();resetReader()});
 // Avoid handing multi-megapixel GPU textures between contexts on touch
 // devices during rapid navigation. Transfer the raw plane once,
 // then upload just the visible pixels. Bounded bands include a sampling margin
 // on both sides, with integer output clips to prevent seams at fractional zoom.
 function paintPixels(ctx,frame,x,y,w,h){
  const {width:W,height:H,pixels}=frame,sx=w/W,sy=h/H;
  const bleed=4,left=Math.max(0,Math.floor(-x/sx)-bleed);
  const right=Math.min(W,Math.ceil((ctx.canvas.width-x)/sx)+bleed),width=right-left;
  const limit=Math.min(ctx.canvas.height,Math.ceil(y+h));
  const step=Math.max(1,Math.floor((2000000/width-2*bleed-2)*sy));
  if(width<=0||!Number.isFinite(step))return;
  const layer=document.createElement('canvas');layer.width=width;
  try{
   for(let top=Math.max(0,Math.floor(y));top<limit;top+=step){
    const bottom=Math.min(limit,top+step),first=Math.max(0,Math.floor((top-y)/sy)-bleed);
    const height=Math.min(H,Math.ceil((bottom-y)/sy)+bleed)-first;
    if(height<=0)continue;
    layer.height=height;
    const context=layer.getContext('2d',{willReadFrequently:true});
    if(width===W){
     context.putImageData(new ImageData(pixels.subarray(4*W*first,4*W*(first+height)),W,height),0,0);
    }else{
     const image=context.createImageData(width,height);
     for(let row=0;row<height;row++){
      const offset=((first+row)*W+left)*4;
      image.data.set(pixels.subarray(offset,offset+4*width),row*width*4);
     }
     context.putImageData(image,0,0);
    }
    ctx.save();ctx.beginPath();ctx.rect(0,top,ctx.canvas.width,bottom-top);ctx.clip();
    ctx.drawImage(layer,x+sx*left,y+sy*first,sx*width,sy*height);
    ctx.restore();
   }
  }finally{layer.width=layer.height=1}
 }
 // Draw the original outlines and photographs at the requested crop scale.
 // Outlines are cached for the active sheet only. No SVG document is mounted.
 function paths(ctx,entry,W,H,x,y,k){
  const [pw,ph,d,ops]=entry.drawing,outlines=entry.outlines||=(new Map());
  const skip=entry.skip;let j=0;
  function shape(i){
   if(!outlines.has(i))outlines.set(i,new Path2D(d[i]));
   return outlines.get(i);
  }
  ctx.save();
  try{
   ctx.setTransform(k*W/pw,0,0,k*H/ph,-x*k,-y*k);
   for(const op of ops){
    if(skip?.[j++])continue;
    const [tag,m,id,style,rule,opacity]=op;
    if(tag===1){ctx.restore();continue}
    if(tag===0){
     ctx.save();if(m)ctx.transform(...m);
     if(id){
      const before=ctx.getTransform();if(id[1])ctx.transform(...id[1]);
      ctx.clip(shape(id[0]),id[2]);ctx.setTransform(before);
     }
     continue;
    }
    ctx.save();
    if(m)ctx.transform(...m);
    if(tag===3)ctx.drawImage(entry.frames[id],0,0);
    else{
     const path=shape(id);
     if(opacity!=null)ctx.globalAlpha=opacity;
     if(typeof style==='string'){
      ctx.fillStyle=style;ctx.fill(path,rule);
     }else{
      ctx.strokeStyle=style[0];ctx.lineWidth=style[1];
      ctx.lineCap=style[2];ctx.lineJoin=style[3];ctx.miterLimit=style[5];
      if(style[4].length)ctx.setLineDash(style[4]);
      ctx.stroke(path);
     }
    }
    ctx.restore();
   }
   metrics.paths++;
  }finally{ctx.restore()}
 }
 // A single worker retains at most two verified chapters. No page snapshots
 // are written to disk. Older requests become ineligible on any gesture.
 let pen=null,next=0;
 const drawings=new Map();
 function resetPen(){
  pen?.terminate();pen=null;
  for(const done of [...drawings.values()])done(null);
 }
 function plot(options){
  return new Promise(resolve=>{
   const id=++next;
   const timeout=setTimeout(resetPen,6500);
   function done(value){clearTimeout(timeout);drawings.delete(id);resolve(value)}
   drawings.set(id,done);
   try{
    if(!pen){
     pen=new Worker(new URL('pdf-vetores121.js?v=121',base));
     pen.onerror=event=>{event.preventDefault();resetPen()};
     pen.onmessage=({data})=>{
      const resolve=drawings.get(data.id);
      if(resolve)resolve(data.bitmap?data:null);else data.bitmap?.close();
     };
    }
    pen.postMessage({id,...options});
   }catch{resetPen()}
  });
 }
 addEventListener('pagehide',resetPen);
 function create(number,width,onError,initialPriority=0){
  const element=document.createElement('canvas');
  let detail=document.createElement('canvas');
  element.setAttribute('aria-label',source().title+', página '+number);element.setAttribute('role','img');
  detail.className='pdf-detail';detail.hidden=true;detail.setAttribute('aria-hidden','true');
  const nativeText=window.NexoPT121?.hasOperators?.(number);
  const cover=nativeText?null:profile?.covers?.[number],flat=profile?.native?.[number],bitmap=profile?.raster?.[number],vector=profile?.vectors?.[number];
  let regions=null,skipRegions=false;
  const loader=number===1&&profile?.mosaic&&bitmap&&globalThis.createImageBitmap&&globalThis.crypto?.subtle?
   import(new URL('pdf-recortes121.js?v=121',base).href).catch(()=>null):null;
  const sheetAsset=profile?.chapters?.find(info=>info[2].includes(number))?.slice(0,2);
  const token={id:++epoch,number},priority=()=>rank+(visible?0:100000);
  const hide=window.NexoPT121?.omit(number)||null;
  // On a phone, nearby previews should never evict a zoomed photograph.
  const photo=!!(!desktop&&bitmap&&cover),album=photo&&!!profile?.raster?.[2];
  // Reapplying the language layer remounts a page. Retain its verified
  // buffers briefly so a toggle does not re-read a multi-megabyte stream.
  if(cache?.owner.prime&&number===1)cache.owner=token;
  if(photo&&cache?.retire&&cache.owner.number===number){
   clearTimeout(cache.retire);cache.retire=0;cache.owner=token;
  }
  function leave(){
   regions?.clear();
   if(!photo){releaseCache(token);return}
   nativeImage=null;
   if(cache?.owner===token&&!cache.retire)cache.retire=setTimeout(()=>releaseCache(token),250);
  }
  let nativeImage=null;
  let disposed=false,visible=false,rank=initialPriority,page=null,baseTask=null,detailTask=null;
  let generation=0,detailGeneration=0,painting=null,detailing=null,detailTimer=0,warmTimer=0,baseQueued=false;
  let latest=null,currentWidth=width,painted=0,wanted=null,shown=null,failed=false,idle=true;
  const ready=()=>!disposed&&visible;
  const canDecode=()=>(bitmap||vector&&globalThis.Path2D&&globalThis.DecompressionStream)&&!failed&&globalThis.Worker&&globalThis.createImageBitmap&&globalThis.crypto?.subtle;
  const canPlot=()=>sheetAsset&&!failed&&globalThis.DecompressionStream&&globalThis.crypto?.subtle&&globalThis.Path2D;
  const fetchPage=async()=>page||(page=await (await prepare()).getPage(number));
  function warm(){
   if(loader&&!skipRegions||album||!ready()||rank!==0||warmTimer||!cover||flat||page||failed||canPlot()||canDecode()&&cache?.owner===token)return;
   warmTimer=setTimeout(async()=>{
    warmTimer=0;if(!ready()||!idle||wanted||rank!==0)return;
    try{
     // Only prewarm the current, central image. Adjacent previews must
     // never evict the full sheet underneath a zoom gesture.
     if(canDecode()){
      if(!cache){
       const frames=await decode(token,bitmap,vector);if(!frames&&cache?.owner===token&&ready()){failed=true;metrics.bitmapFallback++;}
      }
     }else if(!bitmap||visible)await fetchPage();
    }catch{}
   },canDecode()?0:15);
  }
  function anticipate(){
   if(album&&ready()&&rank===0&&canDecode()&&!cache)void decode(token,bitmap,vector);
  }
  async function draw(canvas,canvasContext,W,H,crop,guard,save){
   const x=crop?.x||0,y=crop?.y||0,k=crop?.ratio||1;
   const mark=engine=>{canvas.dataset.engine=engine;metrics.engine=engine};
   if(canPlot()){
    const options={asset:sheetAsset,page:number,width:canvas.width,height:canvas.height,w:W,h:H,x,y,scale:k,hide};
    let job;
    try{
     if(globalThis.Worker&&globalThis.OffscreenCanvas?.prototype?.transferToImageBitmap){
      job=await plot(options);
     }else{
      await import(new URL('pdf-vetores121.js?v=121',base).href);
      if(!guard())return;
      job=await window.NexoPathSheet121(canvas,options,guard);
     }
     if(!guard())return;
     if(job){
      if(job.bitmap)canvasContext.drawImage(job.bitmap,0,0);
      metrics.sheets++;metrics.drawn=job.ink;metrics.operations=job.total;mark('Prancha');return !!hide;
     }
    }catch{
     if(guard())canvas.width=canvas.width;
    }finally{job?.bitmap?.close()}
    if(!guard())return;
    failed=true;metrics.sheetFallback++;
   }
   if(flat&&painted===flat&&cover&&painted===cover[1]){
    canvasContext.imageSmoothingEnabled=true;
    canvasContext.drawImage(nativeImage||element,-x*k,-y*k,W*k,H*k);mark('Foto');return;
   }
   if(photo&&crop&&(rank!==0||W*k<=cover[1])){
    const preview=nativeImage||await imageFor(cover[0]);
    if(!guard())return;
    if((rank!==0||W*k<=cover[1])&&preview?.naturalWidth===cover[1]&&preview?.naturalHeight===cover[2]){
     canvasContext.imageSmoothingQuality='high';
     canvasContext.drawImage(preview,-x*k,-y*k,W*k,H*k);
     crop.preview=W*k>cover[1];mark('Prévia');return;
    }
   }
   if(crop&&loader&&!skipRegions&&ready()){
    try{
     if(!regions){
      const module=await loader;if(!guard())return;
      regions=module.regionReader(profile.mosaic,metrics,base);
     }
     await regions.draw(canvasContext,x*k,y*k,W*k,H*k,guard,save);
     if(guard())mark('Recorte');
     return;
    }catch{
     if(!guard())return;
     regions?.clear();regions=null;skipRegions=true;metrics.regionFallback++;
     canvas.width=canvas.width;
    }
   }
   if(canDecode()&&ready()){
    const frames=await decode(token,bitmap,vector);
    if(!guard())return;
    if(frames&&cache?.owner===token&&frames.every(f=>f.width>0)){
     canvasContext.fillStyle='#fff';canvasContext.fillRect(0,0,canvas.width,canvas.height);
     canvasContext.imageSmoothingEnabled=true;canvasContext.imageSmoothingQuality=crop?'medium':'high';
     if(cache.drawing){
      try{
       if(hide&&!cache.skip){
        cache.skip=new Uint8Array(cache.drawing[3].length);
        for(let z=0;z<hide.length;z+=2)cache.skip.fill(1,hide[z],hide[z]+hide[z+1]);
       }
       paths(canvasContext,cache,W,H,x,y,k);mark('Vetores');
       return !!hide
      }
      catch{canvas.width=canvas.width;}
     }else{
     for(const [j,data] of bitmap.entries()){
      const [u,v,w,h]=data;
      const dx=(u*W-x)*k,dy=(v*H-y)*k,dw=w*W*k,dh=h*H*k;
      if(dx>=canvas.width||dy>=canvas.height||dx+dw<=0||dy+dh<=0)continue;
      if(frames[j].pixels)paintPixels(canvasContext,frames[j],dx,dy,dw,dh);
      else canvasContext.drawImage(frames[j],dx,dy,dw,dh);
     }
     mark('Bitmap');return;
     }
    }
    if(cache?.owner===token){failed=true;metrics.bitmapFallback++;releaseCache(token)}
   }
   const sheet=await fetchPage();if(!guard())return;
   const native=sheet.getViewport({scale:1}),viewport=sheet.getViewport({scale:W*k/native.width});
   const operationsFilter=nativeText?await window.NexoPT121.letterFilter(number,sheet,operators):null;
   if(!guard())return;
   const task=sheet.render({canvas,canvasContext,viewport,operationsFilter,background:'rgb(255,255,255)',
    transform:crop?[1,0,0,1,-x*k,-y*k]:undefined});
   save(task);await task.promise;
   if(guard())mark('PDF.js');
   if(operationsFilter){metrics.filtered++;return true}
  }
  async function paint(ticket,target){
   // Without a cover a photographic sheet would otherwise start a second
   // PDF.js reader for the offscreen neighbour, competing with this page.
   const guard=()=>!disposed&&generation===ticket&&(!(bitmap||vector)||visible||!!cover);
   let buffer;
   try{
    if(!guard())return;
    let image,clean=false;
    if(cover){
     const first=number===1&&primedPath===cover[0]&&primed;if(first)primed=null;
     image=await (first||imageFor(cover[0]));
     if(!guard())return;
     if(image?.naturalWidth!==cover[1]||image?.naturalHeight!==cover[2])image=null;
    }
    if(!image){
     let aspect=latest?.pageHeight/currentWidth;
     if(!aspect||!canDecode()&&!canPlot()){
      const sheet=await fetchPage();if(!guard())return;
      const native=sheet.getViewport({scale:1});aspect=native.height/native.width;
     }
     const pixels=Math.min(target,Math.floor(Math.sqrt(5800000/aspect)));
     buffer=document.createElement('canvas');buffer.width=pixels;buffer.height=Math.ceil(pixels*aspect);
     metrics.renders++;
     clean=await draw(buffer,context(buffer),pixels,pixels*aspect,null,guard,t=>baseTask=t);
     if(!guard())return;image=buffer;
    }else metrics.covers++;
    // Full-size photographs can have 15 million pixels. On small screens
    // use only a device-sized canvas until the first real zoom.
    const reduced=!desktop&&cover&&!flat&&image!==buffer;
    element.width=reduced?Math.min(image.width,Math.max(1050,Math.round(width*ratio()*1.45))):image.width;
    element.height=element.width===image.width?image.height:Math.round(element.width*image.height/image.width);
    const ctx=element.getContext('2d',{alpha:false});
    if(reduced)ctx.imageSmoothingQuality='high';
    ctx.drawImage(image,0,0,element.width,element.height);
    if((flat||photo&&rank===0&&element.width<image.width)&&image!==buffer)nativeImage=image;
    window.NexoPT121?.paint(number,ctx,element.width,element.height,null,clean);
    painted=element.width;element.dataset.engine=image===buffer?(buffer.dataset.engine||'PDF.js'):'Prévia';element.dataset.ready='true';element.dispatchEvent(new Event('pdfpagepaint'));
    if(latest)resizeDetail(currentWidth,latest);warm();
   }catch(e){
    if(e.name==='RenderingCancelledException')metrics.cancelled++;else if(guard())onError(e);
   }finally{baseTask=null;if(generation===ticket)baseQueued=false;if(buffer)buffer.width=buffer.height=1}
  }
function cancel(hide=false){
   detailGeneration++;clearTimeout(detailTimer);detailTimer=0;queue.delete(detail);detailTask?.cancel();wanted=null;
   if(hide&&shown){detail.hidden=true;shown=null;detail.width=detail.height=1;delete detail.dataset.ready}
  }
  function position(){
   if(!shown)return;const k=currentWidth/shown.displayWidth;
   detail.style.transform='translate3d('+(shown.x*k)+'px,'+(shown.y*k)+'px,0) scale('+k+')';
  }
  async function paintDetail(ticket,crop){
   const guard=()=>!disposed&&ticket===detailGeneration&&ready();
   if(!guard())return;
   let buffer;
   try{
    buffer=document.createElement('canvas');buffer.width=Math.ceil(crop.width*crop.ratio);buffer.height=Math.ceil(crop.height*crop.ratio);
    const ctx=context(buffer);
    const clean=await draw(buffer,ctx,crop.displayWidth,crop.pageHeight,crop,guard,t=>detailTask=t);
    if(!guard())return;
    window.NexoPT121?.paint(number,ctx,crop.displayWidth,crop.pageHeight,crop,clean);
    metrics.detailRenders++;metrics.detailPixels=Math.max(metrics.detailPixels,buffer.width*buffer.height);
    // Swap in the finished crop instead of copying millions of pixels.
    const old=detail;detail=buffer;buffer=null;
    old.remove();old.width=old.height=1;
    detail.className='pdf-detail';detail.setAttribute('aria-hidden','true');
    Object.assign(detail.style,{left:'0',top:'0',transformOrigin:'0 0',width:detail.width/crop.ratio+'px',height:detail.height/crop.ratio+'px'});
    shown=crop;position();
    if(element.parentNode&&element.nextSibling!==detail)element.after(detail);
    detail.dataset.displayWidth=String(crop.displayWidth);detail.dataset.ready='true';detail.hidden=false;
    detail.dispatchEvent(new Event('pdfdetailpaint'));
   }catch(e){
    if(e.name==='RenderingCancelledException')metrics.cancelled++;
    else if(guard()){wanted=null;if(!painted)onError(e)}
   }finally{detailTask=null;if(buffer)buffer.width=buffer.height=1}
  }
  function resizeDetail(displayWidth,v){
   if(shown)position();
   if(!v||!visible||!painted||displayWidth*ratio()<=painted*1.015){
    if(wanted||shown)cancel(true);return;
   }
   const l=Math.max(0,v.x),t=Math.max(0,v.y),r=Math.min(displayWidth,v.x+v.width),b=Math.min(v.pageHeight,v.y+v.height);
   const covers=c=>c&&!(c.preview&&rank===0)&&Math.abs(c.displayWidth-displayWidth)<.25&&Math.abs(c.dpr-ratio())<.01&&
    c.x<=l+.5&&c.y<=t+.5&&c.x+c.width>=r-.5&&c.y+c.height>=b-.5;
   if(covers(shown)){
    if(wanted&&wanted!==shown)cancel();metrics.reused++;return;
   }
   if(!idle){if(wanted)cancel();return}
   if(covers(wanted))return;
   // Expand in the direction of movement but leave the center at device
   // resolution. A small pan within these bounds costs no PDF render at all.
   const dpr=ratio(),area=desktop?Math.min(7700000,Math.max(3600000,v.width*v.height*1.17)):2450000,margin=desktop?110:68;
   const x=Math.max(0,Math.floor(l-margin)),y=Math.max(0,Math.floor(t-margin));
   const width=Math.min(displayWidth,Math.ceil(r+margin))-x,height=Math.min(v.pageHeight,Math.ceil(b+margin))-y;
   if(width<=0||height<=0)return;
   const k=Math.min(dpr,Math.sqrt(area/(width*height)),8100/width,8100/height);
   if(k*displayWidth<=painted*1.005){if(shown||wanted)cancel(true);return}
   cancel();const ticket=detailGeneration,crop={x,y,width,height,ratio:k,dpr,displayWidth,pageHeight:v.pageHeight};
   wanted=crop;
   const enqueueDetail=()=>{detailTimer=0;if(ready()&&ticket===detailGeneration)enqueue(detail,()=>priority()-1000000,()=>{
    detailing=paintDetail(ticket,crop);return detailing;
   })};
   // Consecutive wheel frames cancel the request. A verified vector sheet
   // or decoded desktop photograph can sharpen sooner. Give PDF.js and
   // a new photograph more time to avoid starting superseded work.
   const rapid=canPlot()||vector&&canDecode()||desktop&&bitmap&&cache?.owner===token&&!!cache.frames;
   detailTimer=setTimeout(enqueueDetail,rapid?(desktop?18:28):(desktop?32:40));
  }
  function resize(displayWidth,view){
   if(disposed||!displayWidth||!view)return;
   currentWidth=displayWidth;latest=view;
   visible=view.x<displayWidth&&view.y<view.pageHeight&&view.x+view.width>0&&view.y+view.height>0;
   idle=!view.moving;
   if(!visible)leave();
   else if(cache?.owner===token&&cache.retire){clearTimeout(cache.retire);cache.retire=0}
   if(painted){resizeDetail(displayWidth,view);warm();return}
   if(baseQueued||!visible&&(!desktop||!idle||(bitmap||vector)&&!cover))return;
   baseQueued=true;
   const ticket=++generation;
   const target=Math.max(420,Math.min(desktop?2850:2400,Math.round(Math.max(width,displayWidth)*ratio())));
   const load=()=>{painting=paint(ticket,target);return painting};
   // A small preview and the central sheet can start in parallel.
   if(cover&&(desktop||rank===0)){warm();void load();}
   else{
    // Only an idle, centered jump starts the asynchronous read immediately.
    // Neighbours and continuous gestures still share the cancellable queue.
    const eager=desktop&&visible&&idle&&rank===0&&(nativeText||bitmap&&canDecode());
    enqueue(element,priority,load,eager);
   }
  }
  function suspend(){
   if(!latest)return;
   visible=false;generation++;clearTimeout(warmTimer);warmTimer=0;queue.delete(element);
   baseQueued=false;baseTask?.cancel();cancel(true);leave();latest=null;
  }
  function destroy(){
   disposed=true;suspend();Promise.allSettled([painting,detailing]).then(()=>page?.cleanup());
   element.width=element.height=1;detail.remove();nativeImage=null;
  }
  return {element,resize,destroy,suspend,anticipate,
   getBytes:()=>(regions?.bytes||0)+4*(element.width*element.height+detail.width*detail.height+(nativeImage?nativeImage.width*nativeImage.height:0)),
   setPriority:v=>{rank=v}};
 }
 window.JCIDPdfPages=Object.freeze({prime,start,configure,create,prepare,getMetrics:()=>({...metrics,queued:queue.size,rendering:!!active})});
})();
