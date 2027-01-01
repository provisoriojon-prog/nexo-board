/* NEXO 3D: a retained, identity-preserving map texture for one physical face.
 * World coordinates are unchanged. Canvas top is world ymax; pick accepts world
 * coordinates, never UVs. Optional cropBounds paints a high-resolution subregion;
 * returned bounds updates in place, while sourceBounds and picking retain the
 * complete face. Set cropBounds:null to restore it. isolation accepts the exact
 * {enabled,scope,ids} value from JCIDBoardView.getNetColorIsolation(): the caller
 * resolves the independent A/P list and S/W scope. Detail textures can supply
 * textScale (texels per CSS pixel, default 1) to retain legible screen font sizes.
 * No source data, compiled
 * paths or 2D state are mutated. */
(function(root,factory){'use strict';const api=factory(root);root.Nexo3DSurface93=api;if(typeof module==='object'&&module.exports)module.exports=api;})(typeof globalThis!=='undefined'?globalThis:this,function(root){
 'use strict';
 const TAU=Math.PI*2, own=(o,k)=>Object.prototype.hasOwnProperty.call(o||{},k);
 const validBox=b=>Array.isArray(b)&&b.length===4&&b.every(Number.isFinite)&&b[2]>b[0]&&b[3]>b[1];
 const insideBox=(b,x,y)=>b&&x>=b[0]&&x<=b[2]&&y>=b[1]&&y<=b[3];
 const intersects=(a,b)=>a&&a[2]>=b[0]&&a[0]<=b[2]&&a[3]>=b[1]&&a[1]<=b[3];
 const DEFAULT={board:'#080a0c',background:'#e7e9ec',signal:'#eac96c',ground:'#989ca3',nc:'#2456b8',outline:'#eac96c',component:'#279caa',selectedPad:'#ff3b40',orientation:'#39bfd6',layers:{}};
 const OBJECTS={boards:true,components:true,outlines:true,pads:true,vias:true,names:true,netNames:true,readings:true,smb:false};
 const PHYSICAL_LAYERS=[12,40,41,42,43,44,45,46,47,13];
 function polygon(points,closed=true){const p=new root.Path2D();if(points?.length){p.moveTo(...points[0]);for(let i=1;i<points.length;i++)p.lineTo(...points[i]);if(closed)p.closePath();}return p;}
 function arcPath(raw){const p=new root.Path2D(),start=Math.atan2(raw[3]-raw[1],raw[2]-raw[0]),end=Math.atan2(raw[5]-raw[1],raw[4]-raw[0]),delta=((end-start+Math.PI*3)%TAU)-Math.PI;p.arc(raw[0],raw[1],raw[6],start,start+delta,delta<0);return p;}
 function trackBox(raw,arc){const pad=Math.max(0,raw[arc?7:4]||0)/2;if(!arc)return[Math.min(raw[0],raw[2])-pad,Math.min(raw[1],raw[3])-pad,Math.max(raw[0],raw[2])+pad,Math.max(raw[1],raw[3])+pad];const start=Math.atan2(raw[3]-raw[1],raw[2]-raw[0]),end=Math.atan2(raw[5]-raw[1],raw[4]-raw[0]),delta=((end-start+Math.PI*3)%TAU)-Math.PI,angles=[start,start+delta];for(const a of[0,Math.PI/2,Math.PI,Math.PI*1.5]){const travel=((delta>=0?a-start:start-a)%TAU+TAU)%TAU;if(travel<=Math.abs(delta)+1e-10)angles.push(a);}const xs=angles.map(a=>raw[0]+raw[6]*Math.cos(a)),ys=angles.map(a=>raw[1]+raw[6]*Math.sin(a));return[Math.min(...xs)-pad,Math.min(...ys)-pad,Math.max(...xs)+pad,Math.max(...ys)+pad];}
 function copperPath(s){
  const p=new root.Path2D(),w=Number(s.width),h=Number(s.height);if(!(w>0&&h>0))return p;const x=-w/2,y=-h/2;
  if(s.kind==='circle'){p.arc(0,0,w/2,0,TAU);p.closePath();}
  else if(s.kind==='rect')p.rect(x,y,w,h);
  else if(s.kind==='roundrect'||s.kind==='oval'){const r=s.kind==='oval'?Math.min(w,h)/2:Math.max(0,Math.min(Number(s.radius)||0,w/2,h/2));p.moveTo(x+r,y);p.lineTo(x+w-r,y);p.arcTo(x+w,y,x+w,y+r,r);p.lineTo(x+w,y+h-r);p.arcTo(x+w,y+h,x+w-r,y+h,r);p.lineTo(x+r,y+h);p.arcTo(x,y+h,x,y+h-r,r);p.lineTo(x,y+r);p.arcTo(x,y,x+r,y,r);p.closePath();}
  else if(s.kind==='diamond'){p.moveTo(0,-h/2);p.lineTo(w/2,0);p.lineTo(0,h/2);p.lineTo(-w/2,0);p.closePath();}
  else if(s.kind==='octagon'){const q=Math.min(w,h)*(1-1/Math.sqrt(2));p.addPath(polygon([[x+q,y],[x+w-q,y],[x+w,y+q],[x+w,y+h-q],[x+w-q,y+h],[x+q,y+h],[x,y+h-q],[x,y+q]]));}
  const a=(s.angle||0)*Math.PI/180,co=Math.cos(a),si=Math.sin(a),result=new root.Path2D();result.addPath(p,new root.DOMMatrix([co,si,-si,co,s.x,s.y]));return result;
 }
 function inPolygon(x,y,points){let hit=false;for(let i=0,j=points.length-1;i<points.length;j=i++){const a=points[j],b=points[i],dx=b[0]-a[0],dy=b[1]-a[1],length=dx*dx+dy*dy,t=length?((x-a[0])*dx+(y-a[1])*dy)/length:0;if(t>=0&&t<=1&&Math.hypot(x-a[0]-t*dx,y-a[1]-t*dy)<1e-6)return true;if((a[1]>y)!==(b[1]>y)&&x<(b[0]-a[0])*(y-a[1])/(b[1]-a[1])+a[0])hit=!hit;}return hit;}
 function geometryResolver(boards){return(x,y)=>{const candidates=boards.filter(b=>insideBox(b.bbox,x,y));if(candidates.length===1)return String(candidates[0].id);if(candidates.length>1){const exact=candidates.filter(b=>inPolygon(x,y,b.points||[]));return exact.length===1?String(exact[0].id):null;}const nearest=boards.map(b=>({id:String(b.id),distance:Math.hypot(Math.max(b.bbox[0]-x,0,x-b.bbox[2]),Math.max(b.bbox[1]-y,0,y-b.bbox[3]))})).sort((a,b)=>a.distance-b.distance);return nearest.length&&(nearest.length===1||nearest[1].distance-nearest[0].distance>1e-6)?nearest[0].id:null;};}
 function fallbackClassifier(data){const nets=new Map((data.nets||[]).map(n=>[n.id,n]));return{kind:p=>{const n=String(nets.get(p.net)?.sourceName??nets.get(p.net)?.name??'').toUpperCase();return n==='GND'?'ground':/^(?:NC|N-C|N_C|N\.C\.|N\/C|NO CONNECT|NOT CONNECTED|UNCONNECTED)$/.test(n)?'nc':'signal';}};}
 function entries(value){return value instanceof Map?[...value.entries()]:Array.isArray(value)?value.map(v=>Array.isArray(v)?v:[v.netId??v.id,v]):Object.entries(value||{});}
 function asSet(value){return value instanceof Set?value:new Set(value||[]);}
 // The main texture and the zoom crop share the 2D map's paths and tracks.
 // Partition once per open viewer; never attach data to the user's records.
 function indexMap(data){
  const compiled=root.NexusRenderCache64?.get(data);
  const resolve=geometryResolver(data.boards.filter(b=>validBox(b.bbox)));
  const byFace=new Map(data.boards.map(b=>[String(b.id),{components:[],pins:[],tracks:[]}]));
  const owners=data.nexusGeometry?.owners||{},componentOwners=new Map();
  const allComponents=new Map(data.components.map(c=>[c.id,c]));
  const nets=new Map((data.nets||[]).map(n=>[n.id,n]));
  for(const c of data.components){
   const id=own(owners.components,c.id)?owners.components[c.id]:byFace.has(String(c.view))?String(c.view):root.NexoTwelve114?.ringFace(data,c)??root.NexoSeries115?.ringFace(data,c)??resolve(c.x,c.y);
   componentOwners.set(c.id,id);
   byFace.get(String(id))?.components.push(c);
  }
  for(const pin of data.pins){
   const key=own(owners.pins,pin.id)?owners.pins[pin.id]:componentOwners.has(pin.part)?componentOwners.get(pin.part):resolve(pin.x,pin.y);
   if(key!==null)byFace.get(String(key))?.pins.push(pin);
  }
  const compiledTracks=new Map();
  for(const t of compiled?.trackList||[])compiledTracks.set(t.raw,t);
  for(const layer of data.layers||[])for(const kind of ['segments','arcs']){
   const arc=kind==='arcs',items=layer[kind]||[],known=owners[kind]?.[layer.id];
   for(let index=0;index<items.length;index++){
    const raw=items[index];
    let owner;
    if(own(known,index))owner=known[index];
    else if(arc){
     const a=Math.atan2(raw[3]-raw[1],raw[2]-raw[0]),end=Math.atan2(raw[5]-raw[1],raw[4]-raw[0]);
     const delta=((end-a+Math.PI*3)%TAU)-Math.PI;
     owner=resolve(raw[0]+raw[6]*Math.cos(a+delta/2),raw[1]+raw[6]*Math.sin(a+delta/2));
    }else owner=resolve((raw[0]+raw[2])/2,(raw[1]+raw[3])/2);
    const face=owner===null?null:byFace.get(String(owner));
    if(!face)continue;
    const saved=compiledTracks.get(raw),net=raw[arc?8:5],width=raw[arc?7:4]||0;
    if(saved?.bbox&&saved.layer===layer.id&&saved.arc===arc&&saved.net===net&&saved.width===width)
     face.tracks.push(saved);
    else face.tracks.push({layer:layer.id,raw,arc,net,width,path:saved?.path||null,bbox:saved?.bbox||trackBox(raw,arc)});
   }
  }
  return {data,byFace,allComponents,nets,compiled};
 }
 function create(data,boardId,options={}){
  if(!data||!Array.isArray(data.boards)||!Array.isArray(data.pins)||!Array.isArray(data.components))throw Error('Mapa geométrico inválido para o modo 3D.');
  const board=data.boards.find(b=>String(b.id)===String(boardId));if(!board||!validBox(board.bbox)||!board.points?.length)throw Error('Esta face não possui contorno válido.');
  // Each map is read back to a WebGL texture. A CPU-backed staging canvas
  // avoids a second large GPU surface and a GPU readback on every upload.
  const canvas=root.document.createElement('canvas'),ctx=canvas.getContext('2d',{alpha:true,willReadFrequently:true}),hit=root.document.createElement('canvas').getContext('2d');if(!ctx||!hit)throw Error('Canvas indisponível.');
  const sourceBounds=board.bbox.slice(),bounds=sourceBounds.slice(),id=String(board.id);
  const cache=options.viewCache;
  const index=cache?.map?.data===data?cache.map:indexMap(data);
  if(cache)cache.map=index;
  const {compiled,allComponents,nets}=index,{components,pins,tracks}=index.byFace.get(id);
  const boardPath=compiled?.boardPaths?.get(id)||polygon(board.points);
  const ringComponents=new Set(components.filter(c=>/^ringslot\d*$/i.test(c.sourceComponentName??c.name)).map(c=>c.id)),isRing=p=>!p.via&&ringComponents.has(p.part),pinPaths=new Map(),partPaths=new Map(),holes=new Map();
  function roundTestPoint(c){
   if(!/^(?:PP|TP)\d/i.test(c.sourceComponentName??c.name)||c.pins?.length!==1||!c.outlines?.length)return null;
   const first=c.pins[0],p=data.pins[first]?.id===first?data.pins[first]:data.pins.find(p=>p.id===first),s=p?.copper?.[0];if(!p||p.via||p.hole>0||p.copper?.length!==1||s?.kind!=='circle'||!validBox(p.bbox))return null;
   const b=p.bbox,tol=Math.max(.02,Math.max(b[2]-b[0],b[3]-b[1])*1e-5),same=(x,y)=>Math.abs(x-y)<=tol;
   for(const o of c.outlines){if(o.arc||!o.closed||o.width||o.role==='explicit_orientation_mark')return null;const points=(o.points||[]).slice();if(points.length===5&&same(points[0][0],points[4][0])&&same(points[0][1],points[4][1]))points.pop();if(points.length!==4)return null;const corners=new Set();for(const [x,y]of points){const a=same(x,b[0])?0:same(x,b[2])?1:-1,z=same(y,b[1])?0:same(y,b[3])?1:-1;if(a<0||z<0)return null;corners.add(a+','+z);}if(corners.size!==4)return null;}return copperPath(s);
  }
  for(const p of pins){let path=compiled?.pinPaths?.get(p.id);if(!path){path=new root.Path2D();for(const s of p.copper||[])path.addPath(copperPath(s));}pinPaths.set(p.id,path);if(p.hole>0){let h=compiled?.holePaths?.get(p.id);if(!h){h=new root.Path2D();h.arc(p.x,p.y,p.hole/2,0,TAU);h.closePath();}holes.set(p.id,h);}}
  for(const c of components){let shape=compiled?.partPaths?.get(c.id);if(!shape){const circle=roundTestPoint(c),strokes=circle?[{path:circle,width:0,orientation:false}]:(c.outlines||[]).map(o=>({path:o.arc?arcPath(o.arc):polygon(o.points,o.closed),width:o.width||0,orientation:o.role==='explicit_orientation_mark'})),area=circle||new root.Path2D();if(!circle)for(const o of c.outlines||[])if(o.closed&&!o.arc)area.addPath(polygon(o.points));shape={strokes,area,hasArea:!!circle||(c.outlines||[]).some(o=>o.closed&&!o.arc)};}partPaths.set(c.id,shape);}
  const localTrackPaths=new WeakMap();function trackPath(t){if(t.path)return t.path;let p=localTrackPaths.get(t.raw);if(!p){if(t.arc)p=arcPath(t.raw);else{p=new root.Path2D();p.moveTo(t.raw[0],t.raw[1]);p.lineTo(t.raw[2],t.raw[3]);}localTrackPaths.set(t.raw,p);}return p;}
  let lineNet=null,opts={...options},disposed=false,lastKey='',scale=1,textScale=1,classifier=options.classifier||root.JCIDPadKinds?.create(data,data.ncDisplay)||fallbackClassifier(data),objects={...OBJECTS},layers=new Set(),visibleComponents=components,visiblePins=pins,visibleTracks=tracks,isolationEnabled=false,isolatedNets=new Set(),isolatedParts=new Set();
  const stats={boardId:id,componentIds:components.map(c=>c.id),pinIds:pins.map(p=>p.id),trackCount:tracks.length,refreshes:0,selectedPinIds:[],selectedComponentIds:[],usedCompiledPaths:!!compiled},compositionPinLayers=new Map();
  for(const part of data.nexusComposition?.parts||[]){const ownLayers=(part.layerIds||[]).map(id=>(data.layers||[]).find(l=>l.id===id)).filter(Boolean);for(const pinId of part.pinIds||[])compositionPinLayers.set(pinId,ownLayers);}
  function componentAllowed(id){return !isolationEnabled||isolatedParts.has(id);}
  function pinAllowed(p){return !isolationEnabled||(p.via?isolatedNets.has(p.net):isolatedParts.has(p.part)||!allComponents.has(p.part)&&isolatedNets.has(p.net));}
  function visiblePin(p){if(!pinAllowed(p))return false;if(!p.via)return !!(objects.components&&objects.pads);if(!objects.vias)return false;if(lineNet!==null&&p.net===lineNet)return true;if(!layers.size)return false;const ownLayers=compositionPinLayers.get(p.id),source=id=>ownLayers?.find(l=>l.id===id)?.sourceLayerId??id,a=PHYSICAL_LAYERS.indexOf(source(p.startLayer)),b=PHYSICAL_LAYERS.indexOf(source(p.endLayer));if(a<0||b<0)return false;for(let i=Math.min(a,b);i<=Math.max(a,b);i++){const id=ownLayers?ownLayers.find(l=>(l.sourceLayerId??l.id)===PHYSICAL_LAYERS[i])?.id:PHYSICAL_LAYERS[i];if(layers.has(id))return true;}return false;}
  function pinFill(p,color){const path=pinPaths.get(p.id);if(isRing(p)){ctx.strokeStyle=color;ctx.lineWidth=2/scale;ctx.stroke(path);}else{ctx.fillStyle=color;ctx.fill(path);}}
  // O sombreamento é pintado no mesmo sistema do mapa, uma vez por mudança.
  // Oclusão local somente sob corpos que passaram pelo classificador e filtros.
  function contactShadows(style){
   if(!style.mounted||!objects.components)return;
   const layers=[[.98,.15],[.64,.23],[.29,.42]];
   const shapes=layers.map(()=>new root.Path2D());
   for(const plan of style.plans){
    // Elevated cages have components underneath and can be hidden independently.
    if(plan.coversChips||!componentAllowed(plan.componentId)||!intersects(plan.bbox,bounds))continue;
    const [x,y]=plan.center,[l,w]=plan.size,r=Math.min(l,w)*.066;
    const ca=Math.cos(plan.angleRad),sa=Math.sin(plan.angleRad);
    const reach=Math.min(Math.min(l,w)*.22,style.unit*plan.heightMm*.37);
    for(let i=0;i<layers.length;i++){
     const d=layers[i][0]*reach,s=new root.Path2D();
     if(plan.bodyProfile){
      for(const [j,[u,v]] of plan.bodyProfile.entries())s[j?'lineTo':'moveTo'](u*(l+2*d),v*(w+2*d));
      s.closePath();
     }else s.roundRect(-l/2-d,-w/2-d,l+2*d,w+2*d,r+d);
     shapes[i].addPath(s,new root.DOMMatrix([ca,sa,-sa,ca,x+reach*.16,y-reach*.22]));
    }
   }
   for(let i=0;i<layers.length;i++){
    ctx.fillStyle='rgba(0,4,8,'+layers[i][1]+')';ctx.fill(shapes[i]);
   }
  }
  function plate(p,kind,pen=ctx,density=scale){
   const path=pinPaths.get(p.id);
   if(isRing(p)){pen.fillStyle='#080e14';pen.fill(path);pen.strokeStyle='#655139';pen.lineWidth=.025*opts.studio.unit;pen.stroke(path);return;}
   if(!validBox(p.bbox))return;
   const [x,y,X,Y]=p.bbox,minor=Math.min(X-x,Y-y),small=minor*density;
   const warm=kind==='signal'&&!p.via,via=!!p.via;
   let fill=via?'#766044':warm?'#d7ae6d':'#bab9b1';
   if(small>=6&&!via){
    const g=pen.createLinearGradient(x,Y,X,y);
    const colors=warm?['#916639','#efd69c','#d3a25c','#f4d693','#996335']:['#787778','#e8e7dd','#b0b2b2','#d4d3cb','#757271'];
    for(const [i,at] of [0,.23,.53,.78,1].entries())g.addColorStop(at,colors[i]);
    fill=g;
   }
   if(small>3.2){
    pen.lineWidth=Math.min(minor*.21,opts.studio.unit*.043);pen.strokeStyle='#0b1214';pen.stroke(path);
   }
   pen.fillStyle=fill;pen.fill(path);
  }
  // Reapply the actual mapped lands above the contact shadow baked into
  // the PCB texture. The paths, face transform and visibility are unchanged.
  function exposedPads(pen,partId,pinId,project){
   if(disposed||!opts.studio||!objects.components||!objects.pads)return null;
   const pads=visiblePins.filter(p=>p.part===partId&&!p.via&&!p.hole&&visiblePin(p)&&validBox(p.bbox)&&pinPaths.has(p.id));
   const pin=pads.find(p=>p.id===pinId);
   if(!pin)return null;
   const {x,y}=pin,unit=opts.studio.unit,origin=project([x,y]),a=project([x+unit,y]),b=project([x,y+unit]);
   const A=(a.x-origin.x)/unit,B=(a.y-origin.y)/unit,C=(b.x-origin.x)/unit,D=(b.y-origin.y)/unit;
   const density=Math.sqrt(Math.abs(A*D-B*C));
   const [l,m,r,s]=pin.bbox;
   pen.save();
   pen.transform(A,B,C,D,origin.x-A*x-C*y,origin.y-B*x-D*y);
   for(const pad of pads)plate(pad,classifier.kind(pad),pen,density);
   pen.restore();
   return {count:pads.length,diameter:Math.min(r-l,s-m)*density};
  }
  function readingFor(p,state){const mode=state.objects?.smb?'smb':'diode',r=opts.readings;let result;if(typeof r==='function')result=r(p,mode);else if(typeof r?.get==='function'){const record=r.get(p.id);result=record?.[mode]??(mode==='diode'?record:null);}else result=mode==='diode'?(r?.pins?.[p.id]??r?.[p.id]):r?.smb?.[p.id];const value=result&&typeof result==='object'?result.value:result;return value===null||value===undefined?'':String(value);}
  function drawLabels(state){
   ctx.setTransform(1,0,0,1,0,0);ctx.textAlign='center';ctx.textBaseline='middle';
   if(objects.components&&objects.names)for(const c of visibleComponents){if(c.nameVisible===false||!c.name||c.id===state.hoverComponent||!partPaths.get(c.id)?.hasArea)continue;const g=data.labelGeometry?.[c.id],b=c.bbox;if(!validBox(b))continue;const valid=g?.available&&g.center?.every(Number.isFinite)&&g.local_width>0&&g.local_height>0,bw=valid?g.local_width:b[2]-b[0],bh=valid?g.local_height:b[3]-b[1],center=valid?g.center:[(b[0]+b[2])/2,(b[1]+b[3])/2],width=Math.max(bw,bh)*scale,height=Math.min(bw,bh)*scale;let angle=valid?-(g.angle||0)*Math.PI/180:0;if(bh>bw)angle-=Math.PI/2;while(angle>Math.PI/2)angle-=Math.PI;while(angle< -Math.PI/2)angle+=Math.PI;ctx.font='400 10px Segoe UI,Arial';const unit=ctx.measureText(c.name).width/10,inset=Math.min(2*textScale,height*.1),font=Math.min(13*textScale,(height-inset*2)*.7,(width-inset*2)/Math.max(1,unit)),v=Math.max(0,Math.min(1,(font-3*textScale)/(3*textScale)));if(v<=0)continue;ctx.save();ctx.translate((center[0]-bounds[0])*scale,(bounds[3]-center[1])*scale);ctx.rotate(angle);ctx.beginPath();ctx.rect(-width/2,-height/2,width,height);ctx.clip();ctx.font='400 '+font.toFixed(1)+'px Segoe UI,Arial';ctx.fillStyle='#ffffff';ctx.globalAlpha=v*v*(3-2*v);ctx.fillText(c.name,0,0,Math.max(1,width-2*inset));ctx.restore();}
   for(const p of visiblePins){if(!visiblePin(p)||p.via||isRing(p)||!validBox(p.bbox))continue;const b=p.bbox,w=(b[2]-b[0])*scale,h=(b[3]-b[1])*scale,minor=Math.min(w,h);if(minor<6*textScale)continue;const value=objects.readings||objects.smb?readingFor(p,state):'',net=objects.netNames&&classifier.kind(p)!=='ground'?String(nets.get(p.net)?.name||(classifier.kind(p)==='nc'?'NC':'')):'',pad=objects.names&&p.part===state.component?String(p.name??''):'';let offset=0;ctx.save();ctx.translate((p.x-bounds[0])*scale,(bounds[3]-p.y)*scale);ctx.fillStyle='#fff9e9';if(value){ctx.font='600 6px Segoe UI,Arial';const unit=ctx.measureText(value).width/6,size=Math.min(32*textScale,minor*.6,(w-2*textScale)/Math.max(1,unit));if(size>=6*textScale){ctx.font='600 '+size.toFixed(1)+'px Segoe UI,Arial';ctx.lineJoin='round';ctx.lineWidth=Math.max(textScale,Math.min(3*textScale,size/5));ctx.strokeStyle='#071019';ctx.strokeText(value,0,0);ctx.fillText(value,0,0);offset=size*.7+2*textScale;}}
    const small=offset?pad:pad||net;if(small){ctx.font='400 6px Segoe UI,Arial';const unit=ctx.measureText(small).width/6,size=Math.min(16*textScale,minor*.25,(w-2*textScale)/Math.max(1,unit));if(size>=6*textScale&&offset+size*.6<h/2){ctx.font='400 '+size.toFixed(1)+'px Segoe UI,Arial';ctx.fillText(small,0,offset);}}ctx.restore();}
  }
  function refresh(patch={}){
   if(disposed)return false;opts={...opts,...patch};if(patch.classifier)classifier=patch.classifier;const state=opts.state||{},appearance={...DEFAULT,...opts.appearance,layers:{...DEFAULT.layers,...opts.appearance?.layers}},size=Math.max(256,Math.min(4096,Math.round(Number(opts.maxSize)||2048)));objects={...OBJECTS,...state.objects};layers=asSet(state.layers);textScale=Number.isFinite(Number(opts.textScale))&&Number(opts.textScale)>0?Math.max(.25,Math.min(16,Number(opts.textScale))):1;
   const colors=new Map(entries(opts.netColors).map(([key,v])=>[String(key),typeof v==='string'?v:v?.color]).filter(([,v])=>typeof v==='string'));
   const requested=opts.cropBounds;if(requested!=null&&!validBox(requested))throw Error('A região de detalhe 3D é inválida.');const nextBounds=requested?[Math.max(sourceBounds[0],requested[0]),Math.max(sourceBounds[1],requested[1]),Math.min(sourceBounds[2],requested[2]),Math.min(sourceBounds[3],requested[3])]:sourceBounds;if(!validBox(nextBounds))throw Error('A região de detalhe está fora desta face.');
   const isolation=opts.isolation||{enabled:false,ids:[]};isolationEnabled=!!isolation.enabled;isolatedNets=new Set(isolation.ids||[]);isolatedParts=new Set();if(isolationEnabled)for(const pin of data.pins)if(isolatedNets.has(pin.net)&&allComponents.has(pin.part))isolatedParts.add(pin.part);
   lineNet=opts.followLine11&&state.selectionTracks!==false&&(!isolationEnabled||isolatedNets.has(state.net))?state.net??null:null;
   const key=JSON.stringify([lineNet,!!opts.studio,opts.studio?.mounted,opts.studio?.lifted,isolation.enabled,isolation.scope,[...isolatedNets],nextBounds,size,textScale,appearance,objects,[...layers],state.component,state.pin,state.net,state.hoverComponent,state.selectionTracks,[...colors],opts.revision,opts.readingsRevision,opts.labelsRevision]);if(key===lastKey&&!patch.force)return false;lastKey=key;bounds.splice(0,4,...nextBounds);visibleComponents=components.filter(c=>componentAllowed(c.id)&&intersects(c.bbox,bounds));visiblePins=pins.filter(p=>pinAllowed(p)&&intersects(p.bbox,bounds));visibleTracks=tracks.filter(t=>(!isolationEnabled||isolatedNets.has(t.net))&&intersects(t.bbox,bounds));
   const w=bounds[2]-bounds[0],h=bounds[3]-bounds[1];scale=size/Math.max(w,h);const cw=Math.max(1,Math.round(w*scale)),ch=Math.max(1,Math.round(h*scale));if(canvas.width!==cw)canvas.width=cw;if(canvas.height!==ch)canvas.height=ch;
   ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,canvas.width,canvas.height);ctx.save();ctx.setTransform(scale,0,0,-scale,-bounds[0]*scale,bounds[3]*scale);ctx.clip(boardPath,'evenodd');const studio=opts.studio;
   ctx.fillStyle=objects.boards?appearance.board:appearance.background;
   if(studio&&objects.boards){
    const [x,y,X,Y]=sourceBounds,mask=ctx.createLinearGradient(x,Y,X,y);
    mask.addColorStop(0,'#263734');mask.addColorStop(.38,'#192728');mask.addColorStop(.74,'#212c2c');mask.addColorStop(1,'#162123');ctx.fillStyle=mask;
   }
   ctx.fill(boardPath,'evenodd');
   const net=state.net!==null&&state.net!==undefined?state.net:null,selectedPins=pins.filter(p=>visiblePin(p)&&classifier.kind(p)==='signal'&&(p.id===state.pin||net!==null&&p.net===net)),selectedIds=new Set(selectedPins.map(p=>p.id)),selectedParts=new Set(selectedPins.map(p=>p.part));if(state.component!==null&&state.component!==undefined)selectedParts.add(state.component);
   stats.selectedPinIds=selectedPins.map(p=>p.id);stats.selectedComponentIds=components.filter(c=>componentAllowed(c.id)&&selectedParts.has(c.id)).map(c=>c.id);stats.allowedComponentIds=components.filter(c=>componentAllowed(c.id)).map(c=>c.id);stats.allowedPinIds=pins.filter(pinAllowed).map(p=>p.id);
   ctx.lineCap='round';ctx.lineJoin='round';for(const t of visibleTracks){const selected=net!==null&&t.net===net,active=layers.has(t.layer),automatic=selected&&state.selectionTracks!==false&&(lineNet!==null||!colors.size||(state.toolNets?.length||state.toolNets?.size));if(!active&&!automatic)continue;const path=trackPath(t),width=Math.max(t.width,(selected?1.35:.6)/scale);ctx.globalAlpha=selected?1:.75;if(selected){ctx.strokeStyle=appearance.selectedPad;ctx.lineWidth=width+1.2/scale;ctx.stroke(path);}ctx.strokeStyle=appearance.layers[t.layer]||(data.layers||[]).find(l=>l.id===t.layer)?.color||'#b88acb';ctx.lineWidth=width;ctx.stroke(path);}ctx.globalAlpha=1;
   if(objects.components&&objects.outlines&&!studio)for(const c of visibleComponents){const shape=partPaths.get(c.id);if(selectedParts.has(c.id)&&shape.hasArea&&!ringComponents.has(c.id)){ctx.fillStyle=appearance.component;ctx.fill(shape.area);}}
   for(const p of visiblePins)if(visiblePin(p)){const kind=classifier.kind(p),color=selectedIds.has(p.id)?appearance.selectedPad:kind==='signal'&&(!isolationEnabled||isolatedNets.has(p.net))&&colors.has(String(p.net))?colors.get(String(p.net)):appearance[kind]||appearance.signal;if(studio&&!selectedIds.has(p.id)&&!(kind==='signal'&&colors.has(String(p.net))))plate(p,kind);else pinFill(p,color);}
   ctx.fillStyle=studio?'#070c10':objects.boards?appearance.board:appearance.background;for(const p of visiblePins)if(visiblePin(p)&&holes.has(p.id))ctx.fill(holes.get(p.id));
   if(objects.components&&objects.outlines&&!studio)for(const c of visibleComponents){const shape=partPaths.get(c.id);for(const o of shape.strokes){ctx.strokeStyle=o.orientation?appearance.orientation:appearance.outline;ctx.lineWidth=o.orientation?2/scale:Math.max(o.width||0,1.5/scale);ctx.stroke(o.path);}}
   if(studio){
    // A slot is drawn last regardless of the ordering of its concentric pads.
    for(const pin of visiblePins)if(visiblePin(pin)&&isRing(pin)&&!selectedIds.has(pin.id))plate(pin,'ground');
    if(!studio.lifted)contactShadows(studio);
    if(objects.boards){ctx.strokeStyle='#bc945b';ctx.lineWidth=studio.unit*.046;ctx.stroke(boardPath);}
    if(objects.components)for(const c of visibleComponents){
     if(!selectedParts.has(c.id)||ringComponents.has(c.id))continue;
     const shape=partPaths.get(c.id);ctx.strokeStyle='#54d4de';ctx.lineWidth=Math.max(studio.unit*.023,1.8/scale);
     for(const o of shape.strokes)if(!o.orientation)ctx.stroke(o.path);
    }
    if(studio.holes?.length){
     ctx.globalCompositeOperation='destination-out';ctx.fillStyle='#000';
     for(const h of studio.holes){ctx.beginPath();ctx.arc(h.center[0],h.center[1],h.radius,0,TAU);ctx.fill();}
     ctx.globalCompositeOperation='source-over';
    }
   }else{
    if(objects.boards){ctx.strokeStyle=appearance.outline;ctx.lineWidth=.8/scale;ctx.stroke(boardPath);}
    drawLabels(state);
   }
   ctx.restore();stats.refreshes++;stats.textureSize=[canvas.width,canvas.height];stats.textScale=textScale;stats.selectedNet=net;stats.cropBounds=requested?bounds.slice():null;stats.visibleCounts={components:visibleComponents.length,pins:visiblePins.length,tracks:visibleTracks.length};return true;
  }
  function pickDetailed(x,y){if(disposed||!Number.isFinite(x)||!Number.isFinite(y)||!insideBox(sourceBounds,x,y))return null;hit.setTransform(1,0,0,1,0,0);if(!hit.isPointInPath(boardPath,x,y,'evenodd'))return null;for(let i=pins.length-1;i>=0;i--){const p=pins[i];if(!visiblePin(p)||!insideBox(p.bbox,x,y))continue;const path=pinPaths.get(p.id);if(!hit.isPointInPath(path,x,y))continue;if(holes.has(p.id)&&hit.isPointInPath(holes.get(p.id),x,y))return null;if(p.via&&lineNet!==null&&lineNet===p.net&&classifier.kind(p)==='signal')return{via:true,pinId:p.id};if(p.via||!allComponents.has(p.part)||isRing(p)||classifier.kind(p)!=='signal')return{blocked:true};return{pinId:p.id,componentId:allComponents.has(p.part)?p.part:undefined};}if(objects.components)for(let i=components.length-1;i>=0;i--){const c=components[i],shape=partPaths.get(c.id);if(!componentAllowed(c.id)||!insideBox(c.bbox,x,y)||ringComponents.has(c.id))continue;if(shape.hasArea&&hit.isPointInPath(shape.area,x,y))return{componentId:c.id};for(const stroke of shape.strokes){hit.lineWidth=Math.max(stroke.width||0,3/scale);if(hit.isPointInStroke(stroke.path,x,y))return{componentId:c.id};}}return null;}
  function networkGeometry(net){
   if(disposed||net==null||isolationEnabled&&!isolatedNets.has(net))return {pins:[],tracks:[]};
   return {
    pins:pins.filter(p=>p.net===net&&pinAllowed(p)&&(p.via||visiblePin(p))),
    tracks:tracks.filter(t=>t.net===net)
   };
  }
  function pick(x,y){const result=pickDetailed(x,y);return result?.blocked?null:result;}
  function dispose(){if(disposed)return;disposed=true;canvas.width=canvas.height=1;pinPaths.clear();partPaths.clear();holes.clear();}
  refresh();return{canvas,bounds,sourceBounds,refresh,pick,pickDetailed,networkGeometry,exposedPads,dispose,stats};
 }
 return Object.freeze({create});
});
