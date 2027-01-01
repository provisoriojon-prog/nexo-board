import * as THREE from './vendor/three/three.module.min.js';

// Only show copper records supplied by the map. There is no autorouting and
// there are deliberately no straight-line connections between isolated pads.
const order=[12,40,41,42,43,44,45,46,47,13];
const axis=new THREE.Vector3(0,1,0),rot=new THREE.Quaternion();
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
function recordLayer(data,id){
 const layer=data.layers?.find(l=>l.id===id);
 const source=layer?.sourceLayerId??id;
 return {index:order.indexOf(source),label:layer?.label||String(id)};
}
function samples(t) {
 const r=t.raw;
 if(!t.arc)return [[r[0],r[1]],[r[2],r[3]]];
 const a=Math.atan2(r[3]-r[1],r[2]-r[0]),b=Math.atan2(r[5]-r[1],r[4]-r[0]);
 const d=((b-a+Math.PI*3)%(Math.PI*2))-Math.PI,steps=Math.max(3,Math.ceil(Math.abs(d)/.15));
 return Array.from({length:steps+1},(_,i)=>[r[0]+Math.cos(a+d*i/steps)*r[6],r[1]+Math.sin(a+d*i/steps)*r[6]]);
}
function segment(a,b,width,color){
 const v=b.clone().sub(a),length=v.length();
 if(!Number.isFinite(length)||length<1e-7)return null;
 const m=new THREE.Matrix4().compose(a.clone().lerp(b,.5),rot.setFromUnitVectors(axis,v.normalize()),new THREE.Vector3(width,length,width));
 return {m,color};
}
function spot(x,diameter,color){return {m:new THREE.Matrix4().makeScale(diameter,diameter,diameter).setPosition(x),color};}
function batches(parent,geometry,items,rank){
 if(!items.length){geometry.dispose();return;}
 const m=new THREE.MeshBasicMaterial({toneMapped:false,depthWrite:false,depthTest:false,transparent:true});
 const mesh=new THREE.InstancedMesh(geometry,m,items.length);
 mesh.renderOrder=rank;
 for(const [index,item] of items.entries()){
  mesh.setMatrixAt(index,item.m);mesh.setColorAt(index,new THREE.Color(item.color));
 }
 mesh.frustumCulled=false;parent.add(mesh);
}

export function netProbe(stage,group,focus){
 const panel=document.createElement('div'),action=document.createElement('button'),summary=document.createElement('span');
 const labels=document.createElement('div');
 panel.className='n3-probe';panel.hidden=true;action.dataset.action='xray';action.type='button';
 action.title='Mostrar os trechos registrados da rede através da placa';action.setAttribute('aria-pressed','false');
 labels.className='n3-route-labels';labels.setAttribute('aria-hidden','true');
 panel.append(action,summary);stage.append(panel,labels);summary.setAttribute('aria-live','polite');
 let spec=null,layer=null,anchors=[],info=null,active=false;
 const shade=value=>group.traverse(o=>{if(o.material?.uniforms?.inspection)o.material.uniforms.inspection.value=value;});
 function clear(){
  if(layer){layer.removeFromParent();layer.traverse(o=>{o.geometry?.dispose();o.material?.dispose();if(o.isInstancedMesh)o.dispose();});}
  layer=null;anchors=[];active=false;info=null;labels.replaceChildren();shade(0);summary.textContent='';
  action.setAttribute('aria-pressed','false');panel.classList.remove('n3-inspecting');
 }
 function reset(){clear();spec=null;panel.hidden=true;}
 function prepare(data,faces,model,origin,ratio,unit,state,line11=null){
  const net=state.net;
  if(net==null||!faces.length){if(spec)reset();return;}
  const key=JSON.stringify([state.objects?.components,state.objects?.pads,state.netColorIsolation,state.netColorChecked,line11&&state.objects?.vias]);
  if(spec?.net===net&&spec?.faces===faces&&spec?.state===key)return;
  const reopen=active&&spec?.net===net;
  reset();
  const record=data.nets.find(n=>n.id===net);
  if(!record)return;
  const chunks=faces.map(f=>({f,...f.surface.networkGeometry(net)}));
  if(line11&&state.objects?.vias===false)for(const c of chunks)c.pins=c.pins.filter(p=>!p.via);
  const tracks=chunks.reduce((k,c)=>k+c.tracks.length,0),pins=chunks.reduce((k,c)=>k+c.pins.length,0);
  // Avoid overwhelming a mobile GPU with a whole ground plane.
  if(!tracks||!pins||tracks+pins>14000)return;
  spec={net,faces,model,data,origin,ratio,unit,chunks,state:key,line11};
  action.textContent='Raio X · '+String(record.name||record.sourceName||net);
  action.setAttribute('aria-label','Raio X da rede '+String(record.name||net));panel.hidden=false;
  if(reopen)show(false);
 }
 function show(center=true){
  if(!spec)return;
  const {chunks,data,origin,ratio,unit,model}=spec;
  const mm=ratio*unit,parts=new Map(data.components.map(c=>[c.id,c]));
  const lines=[],outline=[],pads=[],cores=[],halos=[],levels=new Set(),fit=new THREE.Box3();
  let vias=0,pinCount=0,trackCount=0;
  const positions=new Map(),runs=new Map();
  // Use the exact same proven source pairs as the iPhone 11 map. Rounding
  // a transformed point after alignment can push one copy over a pixel edge.
  const keep=spec.line11?.newTrackFilter(),viaIds=new Set();
  // Two sides can repeat the very same internal copper and drill records.
  // Compare a whole feature after alignment, including its source layer.
  // Preserve separate coincident features on the same face or on other layers.
  const keyAt=p=>[p.x,p.y].map(t=>Math.round(t/mm*1000)).join(',');
  function mirror(seen,key,face){
   if(seen.has(key))return seen.get(key)!==face;
   seen.set(key,face);return false;
  }
  layer=new THREE.Group();layer.name='nexo-registered-conductors';
  for(const {f,tracks,pins} of chunks){
   const faceZ=f.mesh.position.z;
   const xyz=(x,y,z)=>{const q=model.point(f.face.transform,x,y);return new THREE.Vector3((q[0]-origin[0])*ratio,(q[1]-origin[1])*ratio,z);};
   const plane=id=>{const i=recordLayer(data,id).index;return i<0?0:faceZ*(1-2*i/(order.length-1));};
   const link=(a,b,w,color)=>{
    const solid=segment(a,b,w,color);
    if(!solid)return;
    lines.push(solid);outline.push(segment(a,b,w+mm*.055,'#130d08'));fit.expandByPoint(a);fit.expandByPoint(b);
   };
   for(const t of tracks){
    if(keep&&!keep(t))continue;
    const {index,label}=recordLayer(data,t.layer),path=samples(t),z=plane(t.layer);
    const width=clamp(t.width*ratio,.032*mm,.30*mm),color=index===0||index===9?'#82fbcb':'#ffad48';
    if(!keep&&index>0&&index<order.length-1){
     const points=path.map(p=>keyAt(xyz(...p,z))),forward=points.join('/'),reverse=points.reverse().join('/');
     const key=[t.layer,Math.round(t.width/unit*1000),forward<reverse?forward:reverse].join(':');
     if(mirror(runs,key,f))continue;
    }
    levels.add(label);trackCount++;
    for(let j=1;j<path.length;j++)link(xyz(...path[j-1],z),xyz(...path[j],z),width,color);
   }
   for(const pin of pins){
    const p=xyz(pin.x,pin.y,faceZ);
    if(pin.via){
     const start=recordLayer(data,pin.startLayer),end=recordLayer(data,pin.endLayer);
     if(start.index<0||end.index<0)continue;
     if(spec.line11){
      const pair=spec.line11.counterpart(data,pin);
      if(pair&&viaIds.has(pair.id))continue;
      viaIds.add(pin.id);
     }else{
      const k=[keyAt(p),Math.min(start.index,end.index),Math.max(start.index,end.index)].join(':');
      if(mirror(positions,k,f))continue;
     }
     vias++;
     const a=xyz(pin.x,pin.y,plane(pin.startLayer)),b=xyz(pin.x,pin.y,plane(pin.endLayer));
     link(a,b,mm*.073,'#ec8847');pads.push(spot(a,mm*.103,'#ffb15a'),spot(b,mm*.103,'#ffb15a'));
     continue;
    }
    const comp=parts.get(pin.part);
    if(!comp)continue;
    pinCount++;fit.expandByPoint(p);
    const d=clamp((pin.copper?.[0]?.width||unit*.15)*ratio,mm*.16,mm*.32);
    halos.push(spot(p,d*1.48,'#06131b'));pads.push(spot(p,d*1.22,'#6dffe0'));cores.push(spot(p,d*.64,'#fffde1'));
    if(anchors.length<12){
     const tag=document.createElement('span');tag.className='n3-terminal';
     tag.textContent=String(comp.name)+(pin.name&&pin.name!=='blank'?' · '+pin.name:'');
     const lead=document.createElement('i');lead.className='n3-leader';
     labels.append(lead,tag);anchors.push({point:p,tag,lead});
    }
   }
  }
  if(fit.isEmpty()){reset();return;}
  batches(layer,new THREE.CylinderGeometry(.5,.5,1,7),outline,20);
  batches(layer,new THREE.CylinderGeometry(.5,.5,1,7),lines,21);
  batches(layer,new THREE.SphereGeometry(.5,12,7),halos,22);
  batches(layer,new THREE.SphereGeometry(.5,12,7),pads,23);
  batches(layer,new THREE.SphereGeometry(.5,10,6),cores,24);
  group.add(layer);active=true;shade(1);
  info={net:spec.net,records:chunks.reduce((sum,c)=>sum+c.tracks.length,0),tracks:trackCount,pads:pinCount,vias,levels:[...levels]};
  panel.classList.add('n3-inspecting');action.setAttribute('aria-pressed','true');
  summary.textContent=[...levels].slice(0,3).join(' · ')+(levels.size>3?' +'+(levels.size-3):'');
  if(center)focus(fit);
 }
 function draw(camera){
  if(!active)return;
  const w=stage.clientWidth,h=stage.clientHeight,occupied=[];
  const terminals=anchors.map(t=>{
   const v=t.point.clone().applyMatrix4(group.matrixWorld).project(camera);
   return {...t,x:(v.x+1)*w/2,y:(1-v.y)*h/2};
  });
  for(const {x,y,tag,lead} of terminals){
   tag.hidden=false;
   const width=tag.offsetWidth,height=tag.offsetHeight;
   let box=null;
   if(x>=0&&x<=w&&y>=0&&y<=h){
    const side=x<w*.5?1:-1;
    for(const dy of [0,-26,26,-51,51,-76,76]){
     for(const k of [side,-side]){
      const left=k>0?x+16:x-16-width,top=y+dy-height/2;
      if(left<3||left+width>w-3||top<41||top+height>h-24)continue;
      if(terminals.some(p=>p.x>=left-11&&p.x<=left+width+11&&p.y>=top-10&&p.y<=top+height+10))continue;
      if(!occupied.some(b=>left<b.l+b.w+5&&left+width+5>b.l&&top<b.t+b.h+3&&top+height+3>b.t)){
       box={l:left,t:top,w:width,h:height};break;
      }
     }
     if(box)break;
    }
   }
   tag.hidden=!box;lead.hidden=!box;
   if(box){
    const dx=(box.l<x?box.l+box.w:box.l)-x,dy=box.t+box.h*.5-y,alpha=Math.atan2(dy,dx);
    lead.style.width=Math.max(0,Math.hypot(dx,dy)-8)+'px';
    lead.style.transform='translate('+(x+8*Math.cos(alpha))+'px,'+(y+8*Math.sin(alpha))+'px) rotate('+alpha+'rad)';
   }
   if(box){occupied.push(box);tag.style.transform='translate('+Math.round(box.l)+'px,'+Math.round(box.t)+'px)';}
  }
 }
 return {
  prepare,reset,draw,toggle(){if(active)clear();else show();},
  status:()=>({available:!!spec,active,...info}),active:()=>active,
  shadeDetail(material){if(material?.uniforms?.inspection)material.uniforms.inspection.value=active?1:0;}
 };
}
