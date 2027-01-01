// Large desktop photographs are stored in lossless regions. Request only
// the horizontal runs intersecting this crop. Every region is independently
// verified before decoding, and its four-pixel border supplies interpolation.
export function regionReader(spec,metrics,base){
 const [file,digest,W,H,stepX,stepY,edge,parts]=spec;
 const cache=new Map(),columns=Math.ceil(W/stepX),rows=Math.ceil(H/stepY);
 let bytes=0;
 const expect=ok=>{if(!ok)throw Error('Recorte inválido')};
 const forget=id=>{
  const tile=cache.get(id);if(!tile)return;
  bytes-=tile.width*tile.height*4;tile.close();cache.delete(id);
 };
 const clear=()=>{for(const id of cache.keys())forget(id)};
 const draw=async(ctx,x,y,w,h,guard,save)=>{
  expect(/^leitor121\/recortes-[a-f0-9]{16}\.bin$/.test(file)&&file.includes(digest.slice(0,16)));
  expect(W===4000&&H===2400&&stepX===500&&stepY===400&&edge===4&&parts.length===columns*rows);
  const end=parts.at(-1),size=end[0]+end[1],sx=w/W,sy=h/H;
  expect(Number.isSafeInteger(size)&&size>0&&size<=11000000);
  const left=Math.max(0,Math.floor(x/(stepX*sx))),right=Math.min(columns,Math.ceil((x+ctx.canvas.width)/(stepX*sx)));
  const top=Math.max(0,Math.floor(y/(stepY*sy))),bottom=Math.min(rows,Math.ceil((y+ctx.canvas.height)/(stepY*sy)));
  const ctrl=new AbortController(),cancel=()=>ctrl.abort(),timer=setTimeout(cancel,3400);
  save({cancel});
  const emit=(id,tile)=>{
   const u=id%columns*stepX,v=Math.floor(id/columns)*stepY;
   const bx=Math.max(0,u-edge),by=Math.max(0,v-edge);
   const l=Math.round(u*sx-x),t=Math.round(v*sy-y);
   const r=Math.round((u+stepX)*sx-x),b=Math.round((v+stepY)*sy-y);
   ctx.save();
   try{
    // Clip in device pixels, but position using unrounded page coordinates.
    // Adjacent regions therefore share a boundary even at fractional DPI.
    ctx.beginPath();ctx.rect(l,t,r-l,b-t);ctx.clip();
    ctx.drawImage(tile,bx*sx-x,by*sy-y,tile.width*sx,tile.height*sy);
   }finally{ctx.restore()}
  };
  const fetchRun=async missing=>{
   const a=missing[0],b=missing.at(-1);
   const lo=parts[a][0],hi=parts[b][0]+parts[b][1]-1;
   expect(Number.isSafeInteger(lo)&&Number.isSafeInteger(hi)&&lo>=0&&hi>=lo&&hi<size);
   const reply=await fetch(new URL(file,base),{mode:'same-origin',redirect:'error',signal:ctrl.signal,headers:{Range:'bytes='+lo+'-'+hi}});
   if(reply.status!==206||reply.headers.get('Content-Range')!=='bytes '+lo+'-'+hi+'/'+size){
    void reply.body?.cancel().catch(()=>{});throw Error('Intervalo indisponível');
   }
   const data=await reply.arrayBuffer();expect(data.byteLength===hi-lo+1);
   if(!guard()||ctrl.signal.aborted)return;
   metrics.regionRead+=data.byteLength;
   const decode=async id=>{
    if(cache.has(id))return;
    const [pos,length,expected]=parts[id];
    expect(length>0&&length<=1050000&&pos>=lo&&pos+length<=hi+1);
    const chunk=new Uint8Array(data,pos-lo,length);
    const hash=new Uint8Array(await crypto.subtle.digest('SHA-256',chunk));
    expect(Array.from(hash,c=>c.toString(16).padStart(2,'0')).join('')===expected);
    if(!guard()||ctrl.signal.aborted)return;
    const tile=await createImageBitmap(new Blob([chunk],{type:'image/webp'}));
    try{
     const c=id%columns,r=Math.floor(id/columns);
     expect(tile.width===stepX+edge*((c>0)+(c<columns-1))&&tile.height===stepY+edge*((r>0)+(r<rows-1)));
     if(!guard()||ctrl.signal.aborted)return;
     emit(id,tile);metrics.regions++;
     cache.set(id,tile);bytes+=tile.width*tile.height*4;
     while(bytes>20000000)forget(cache.keys().next().value);
     metrics.regionPeak=Math.max(metrics.regionPeak,bytes);
    }finally{if(!cache.has(id))tile.close()}
   };
   await Promise.all(missing.map(decode));
  };
  try{
   ctx.fillStyle='#fff';ctx.fillRect(0,0,ctx.canvas.width,ctx.canvas.height);
   ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='medium';
   const jobs=[];
   for(let r=top;r<bottom;r++){
    const missing=[];
    for(let c=left;c<right;c++){
     const id=r*columns+c,tile=cache.get(id);
     if(!tile){missing.push(id);continue}
     cache.delete(id);cache.set(id,tile);
     emit(id,tile);metrics.regionHits++;
    }
    if(missing.length)jobs.push(fetchRun(missing));
   }
   await Promise.all(jobs);
   expect(!ctrl.signal.aborted);
  }finally{cancel();clearTimeout(timer)}
 };
 return {draw,clear,get bytes(){return bytes}};
}
