/* Read verified image streams and static path geometry for known sheets.
   Any mismatch falls back to PDF.js. No scripts, external links, XML or PDF
   instructions from the original are interpreted here. */
'use strict';
const check=(value)=>{if(!value)throw Error('Leitura de imagem indisponível')};
async function digest(buffer){
 const hash=new Uint8Array(await crypto.subtle.digest('SHA-256',buffer));
 return Array.from(hash,n=>n.toString(16).padStart(2,'0')).join('');
}
function compatibility(){
 if(!self.NexoInflate121)importScripts('pdf-inflate121.js?v=121');
 return self.NexoInflate121;
}
async function geometry([name,expected]){
 let data;
 if(name instanceof ArrayBuffer)data=name;
 else{
  const url=new URL(name,self.location);
  check(url.origin===self.location.origin&&/^leitor121\/vetor-[0-9a-f]{16}\.bin$/.test(name));
  const res=await fetch(url,{mode:'same-origin',redirect:'error'});check(res.ok);data=await res.arrayBuffer();
 }
 check(data.byteLength<=3000000&&await digest(data)===expected);
 if(running.compat)return JSON.parse(new TextDecoder().decode(compatibility().gzip(data)));
 const json=new Blob([data]).stream().pipeThrough(new DecompressionStream('gzip'));
 return new Response(json).json();
}
async function request(url,span,total){
 const [offset,length]=span;
 check(Number.isSafeInteger(offset)&&Number.isSafeInteger(length)&&offset>=0&&length>0&&offset+length<=total&&length<=20000000);
 const response=await fetch(url,{mode:'same-origin',redirect:'error',headers:{Range:'bytes='+offset+'-'+(offset+length-1)}});
 check(response.status===206||response.status===200&&total<18000000);
 return response;
}
async function bytes(url,span,total,res,block){
 const [offset,length,expected]=span;
 const body=block?block.data.slice(offset-block.offset,offset-block.offset+length):
  await (res||await request(url,span,total)).arrayBuffer();
 const slice=body.byteLength===length?body:body.byteLength===total?body.slice(offset,offset+length):null;
 check(slice&&slice.byteLength===length);
 check(await digest(slice)===expected);
 return slice;
}
// Interleave RGB and alpha as chunks arrive. A 5120 × 2880 image now needs
// a single 56.25 MiB destination buffer instead of a second copy in planes.
const littleEndian=new Uint8Array(new Uint32Array([1]).buffer)[0]===1;
async function plane(url,span,total,data,mask,separate){
 check(span[3]==='rgb');available();
 const res=await request(url,span,total);available();
 const size=data.length/4*(mask?1:3);
 // The desktop worker can write opaque RGBA pixels one word at a time.
 // Keep the byte loop for soft masks, the fallback inflater and chunk edges.
 const words=!mask&&!separate&&running.stream&&littleEndian?new Uint32Array(data.buffer,data.byteOffset,data.length/4):null;
 let offset=0,dst=mask?3:0;
 const consume=value=>{
  available();check(offset+value.length<=size);
  if(mask){
   for(let i=0;i<value.length;i++,dst+=4)data[dst]=value[i];
  }else{
   let i=0;
   // A stream chunk can end in the middle of a pixel.
   while(dst%4&&i<value.length){data[dst++]=value[i++];if(dst%4===3){if(!separate)data[dst]=255;dst++}}
   if(words&&i+3<value.length){
    // The extra byte read belongs to the next pixel. The last complete
    // triple, when it has no following byte, stays in the scalar tail.
    const view=new DataView(value.buffer,value.byteOffset,value.byteLength);
    let p=dst>>>2;
    for(;i+3<value.length;i+=3)words[p++]=view.getUint32(i,true)|0xff000000;
    dst=p*4;
   }
   const end=value.length-2;
   for(;i<end;i+=3){
    data[dst++]=value[i];data[dst++]=value[i+1];data[dst++]=value[i+2];
    if(!separate)data[dst]=255;dst++;
   }
   while(i<value.length)data[dst++]=value[i++];
  }
  offset+=value.length;
 };
 if(running.compat){
  const buf=await bytes(url,span,total,res);
  available();
  check(compatibility().deflate(buf,size,consume)===size&&offset===size);
  return;
 }
 let input,compressed,used=0;
 // Overlap local PDF reads and inflation. Both sides are size-bounded.
 // Nothing is returned to the page until the digest has been verified.
 if(running.stream&&res.status===206&&res.body&&globalThis.TransformStream&&span[1]>300000){
  compressed=new Uint8Array(span[1]);
  input=res.body.pipeThrough(new TransformStream({transform(chunk,controller){
   check(used+chunk.length<=compressed.length);compressed.set(chunk,used);used+=chunk.length;
   controller.enqueue(chunk);
  }}));
 }else input=new Blob([await bytes(url,span,total,res)]).stream();
 const reader=input.pipeThrough(new DecompressionStream('deflate')).getReader();
 try{
  for(;;){
   const {done,value}=await reader.read();if(done)break;
   // Drain the verified input on a cancelled touch decode. Throwing away
   // a live stream with tens of MB pending can stall the next WebKit tap.
   if(running.cancelled&&!running.stream)continue;
   consume(value);
  }
  check(offset===size);
  if(compressed)check(used===compressed.length&&await digest(compressed)===span[2]);
 }finally{reader.releaseLock()}
}
// These seven sheets share the very same fully opaque mask (14,745,600
// samples of 255). Still verify its compressed bytes before displaying RGB.
const opaque5120='eb7b7da8c3cf02eb36c65446730555492c9caad68e17d530c034d71b595e5cf7';
// The high-resolution photographs in some sheets are consecutive JPEG
// strips. Read the bounded interval once. Each strip still has to match
// its own digest and dimensions before any part can be displayed.
async function stripBlock(items,url,total){
 if(items.length<2||items.some(m=>m[7]||m[6][3]!=='jpg'))return null;
 let offset=items[0][6][0],end=offset;
 for(const m of items){
  const [start,len]=m[6];
  if(!Number.isSafeInteger(start)||!Number.isSafeInteger(len)||len<=0||start<end||start-end>2048)return null;
  end=start+len;
 }
 const size=end-offset;
 if(size>3000000)return null;
 const reply=await request(url,[offset,size],total);
 const data=await reply.arrayBuffer();
 if(data.byteLength===total)offset=0;
 else check(data.byteLength===size);
 return {offset,data};
}
async function bitmap(item,url,total,raw,block){
 const [,,,,w,h,span,alpha]=item,count=w*h;
 if(span[3]==='small'){
  const uri=span[2],kind=uri.split(';')[0].slice(5);
  check(/^image\/(png|jpeg)$/.test(kind)&&uri.length<2950000);
  const bytes=Uint8Array.from(atob(uri.split(',')[1]),x=>x.charCodeAt(0));
  return createImageBitmap(new Blob([bytes],{type:kind}));
 }
 if(span[3]==='jpg'&&!alpha){
  const b=await bytes(url,span,total,null,block);available();
  let image=new Uint8Array(b);
  // One of the catalogued I²C tables uses /FlateDecode before /DCTDecode.
  // Its verified PDF stream contains a compressed JPEG, not raw RGB.
  if(image[0]===0x78&&image[1]===0x9c){
   const parts=[];
   if(running.compat)compatibility().deflate(b,2950000,part=>parts.push(part));
   else{
    const stream=new Blob([b]).stream().pipeThrough(new DecompressionStream('deflate'));
    const chunks=stream.getReader();let length=0;
    try{
     while(true){
      const {done,value}=await chunks.read();if(done)break;
      length+=value.length;check(length<=2950000);parts.push(value);
     }
    }finally{chunks.releaseLock()}
   }
   image=new Uint8Array(await new Blob(parts).arrayBuffer());
  }
  check(image[0]===0xff&&image[1]===0xd8);
  return createImageBitmap(new Blob([image],{type:'image/jpeg'}));
 }
 const data=new Uint8ClampedArray(count*4);
 if(alpha){
  // Color and soft mask occupy disjoint channels in the same buffer.
  const solid=w===5120&&h===2880&&alpha[2]===opaque5120;
  const finished=await Promise.allSettled([
   plane(url,span,total,data,false,!solid),
   solid?bytes(url,alpha,total):plane(url,alpha,total,data,true,true)
  ]);
  check(finished.every(x=>x.status==='fulfilled'));
 }else await plane(url,span,total,data,false,false);
 available();
 if(raw)return {width:w,height:h,pixels:data};
 return createImageBitmap(new ImageData(data,w,h));
}
// Keep a single queue for the reader. In particular, don't synchronously tear
// down a WebKit worker in the middle of inflating a 45 MB RGB stream on swipe.
let pending=null,running=null;
// Ignore stale chunks cooperatively. Aborting a stream from an event handler
// can block WebKit between two chunks while a new page is being mounted.
function available(){check(!running.cancelled)}
async function decode({id,url,items,total,vector,raw}){
 const frames=[];
 try{
  const drawing=vector?await geometry(vector):null;
  if(drawing)items=drawing.pop();
  check(new URL(url).origin===self.location.origin&&Number.isSafeInteger(total)&&items.length<=(drawing?16:6));
  let size=0;
  for(const item of items){
   const w=item[4],h=item[5];
   check(Number.isSafeInteger(w)&&Number.isSafeInteger(h)&&w>0&&h>0&&w<=8192&&h<=8192);
   size+=w*h;check(size<=16000000);
  }
  const block=drawing?null:await stripBlock(items,url,total);
  available();
  if(block&&running.stream){
   const decoded=await Promise.allSettled(items.map(item=>bitmap(item,url,total,false,block)));
   for(const q of decoded)if(q.status==='fulfilled')frames.push(q.value);
   check(frames.length===items.length);
   for(const [j,image]of frames.entries())check(image.width===items[j][4]&&image.height===items[j][5]);
  }else{
   for(const item of items){
    available();
    const image=await bitmap(item,url,total,raw&&!drawing,block);frames.push(image);check(image.width===item[4]&&image.height===item[5]);
   }
  }
  available();self.postMessage({id,frames,drawing},frames.map(f=>f.pixels?.buffer||f));
 }catch{
  for(const image of frames)image.close?.();
  if(!running.cancelled)self.postMessage({id,frames:null});
 }
}
async function drain(){
 while(pending){
  const job=pending;pending=null;
  running={id:job.id,cancelled:false,stream:job.stream,compat:job.compat};
  try{await decode(job)}finally{running=null}
 }
}
self.onmessage=({data})=>{
 if(data.stop){
  if(running?.id===data.stop)running.cancelled=true;
  if(pending?.id===data.stop)pending=null;
  return;
 }
 pending=data;
 if(running)running.cancelled=true;
 else void drain();
};
