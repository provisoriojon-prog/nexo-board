/* The paired exports contain two original records for a via. Map only
   exact counterparts on the reviewed front/back pair. A board-to-board
   contact is not a via and is never reported as physical routing. */
(function(root){
 'use strict';
 const exact=(a,b)=>Number.isFinite(a)&&Number.isFinite(b)&&Math.abs(a-b)<1e-6;
 const inside=(p,b)=>p.x>=b[0]&&p.y>=b[1]&&p.x<=b[2]&&p.y<=b[3];
 const flatMap=items=>new Map(items.map(c=>[c.id,c]));
 function mirrors(data,profile,nets){
  const {pins:start,vias}=data.stats||{},half=vias/2,count=data.components.length;
  if(!Number.isInteger(half)||!Number.isInteger(start)||!half||data.pins.length!==start+vias)return [];
  const ids=profile.faces||[profile.logic,String(+profile.logic+3),profile.rf,String(+profile.rf+3)];
  const pairs=[],edited=data.nexusGeometry;
  // Original coordinates are used for the match even if the user has
  // moved a face in the editor. Render at the current positions only.
  const bounds=id=>{
   if(!edited)return data.boards.find(b=>String(b.id)===id)?.bbox;
   const vertices=edited.sourceBoardPoints?.[id];
   if(!Array.isArray(vertices)||!vertices.length)return null;
   return vertices.reduce((b,[x,y])=>[Math.min(x,b[0]),Math.min(y,b[1]),Math.max(x,b[2]),Math.max(y,b[3])],
    [Infinity,Infinity,-Infinity,-Infinity]);
  };
  for(let i=0;i<ids.length;i+=2){
   const a=ids[i],b=ids[i+1],left=bounds(a),right=bounds(b);
   if(!left||!right)continue;
   const horizontal=exact(left[1],right[1])&&exact(left[3],right[3]);
   const vertical=exact(left[0],right[0])&&exact(left[2],right[2]);
   if(horizontal===vertical)continue;
   const axis=horizontal?'x':'y',k=horizontal?0:1,sum=left[k]+right[k+2];
   if(!exact(sum,left[k+2]+right[k]))continue;
   pairs.push({a,b,left,right,axis,sum});
  }
  const src=p=>edited?{x:p.sourceX,y:p.sourceY}:p;
  function compatible(p,id){
   if(p?.id!==id||p.via!==true||p.part!==count+id-start||p.name!=='1'||!(p.hole>0)
      ||p.copper?.length!==1||edited&&p.sourcePinId!==id)return false;
   const shape=p.copper[0];
   return shape.kind==='circle'&&shape.width>0&&shape.height===shape.width&&exact(shape.x,p.x)&&exact(shape.y,p.y);
  }
  const result=[];
  for(let i=start;i<start+half;i++){
   const a=data.pins[i],b=data.pins[i+half];
   if(!nets.has(a?.net)||a.net!==b?.net||!compatible(a,i)||!compatible(b,i+half)||
    a.hole!==b.hole||a.copper[0].width!==b.copper[0].width||a.startLayer!==b.startLayer||a.endLayer!==b.endLayer)continue;
   const p=src(a),q=src(b);
   const matches=pairs.filter(t=>inside(p,t.left)&&inside(q,t.right)&&
    (t.axis==='x'?exact(p.x+q.x,t.sum)&&exact(p.y,q.y):exact(p.y+q.y,t.sum)&&exact(p.x,q.x)));
   if(matches.length!==1)continue;
   const pair=matches[0];
   if(edited&&(String(edited.owners?.pins?.[a.id])!==pair.a||String(edited.owners?.pins?.[b.id])!==pair.b))continue;
   result.push({kind:'view-transition',netId:a.net,pinIds:[a.id,b.id],rawPartIds:[a.part,b.part],
    positions:[[a.x,a.y],[b.x,b.y]],rawMirrorXSum:pair.axis==='x'?Math.round(pair.sum*1000):null,
    proof:{kind:'verified-source-via-counterpart',basis:'paired-records-and-original-contours',
     sourceViews:[pair.a,pair.b],axis:pair.axis,sum:pair.sum,profile:profile.key}});
  }
  return result;
 }
 function contacts(data,profile,nets){
  const parts=new Map();
  for(const c of data.components){
   const label=c.sourceComponentName??c.name;
   if(!parts.has(label))parts.set(label,c);else parts.set(label,null);
  }
  const pairs=profile.group==='a17'?[['U_LIFT','J1']]:profile.group==='v17'?[['J1000','J1000-1']]:
   profile.group==='i17'?[['J_INT_TOP','J_INT_BOT']]:[['J_INT_CG','J_INT_BG']];
  const byNet=new Map();
  const pads=part=>part.pins.map(id=>data.pins[id]).filter(p=>p?.part===part.id&&!p.via&&nets.has(p.net)&&p.name);
  for(const [front,back] of pairs){
   const a=parts.get(front),b=parts.get(back);if(!a||!b)continue;
   const left=pads(a),right=pads(b);
   for(const pin of left){
    const same=p=>p.name===pin.name;
    if(left.filter(same).length!==1)continue;
    const hit=right.filter(same);
    if(hit.length!==1||hit[0].net!==pin.net)continue;
    const other=hit[0],net=pin.net;
    if(!byNet.has(net))byNet.set(net,[]);
    byNet.get(net).push({pinIds:[pin.id,other.id],parts:[a.name,b.name],pad:pin.name,netId:net});
   }
  }
  return byNet;
 }
 // Both routing passes need the same few nets. Scan the original arrays
 // once in file order and retain their indices for provenance and ownership.
 // This index is temporary. The graphs retain only pieces they consume.
 function indexNets(data,nets){
  const index=new Map(Array.from(nets,id=>[id,{pieces:[],pins:[]}]));
  for(const layer of data.layers||[]){
   for(const [key,kind,col] of [['segments','segment',5],['arcs','arc',8]]){
    const rows=layer[key]||[];
    for(let i=0;i<rows.length;i++){
     const row=rows[i],net=index.get(row[col]);
     if(net)net.pieces.push({layer:layer.id,row,kind,i});
    }
   }
  }
  for(const pin of data.pins)index.get(pin.net)?.pins.push(pin);
  return index;
 }
 function options(data,study){
  const rev=root.NexoTwelve114?.profile(data)||root.NexoSeries115?.profile(data);
  if(!study?.tutorial||!rev||study.profileKey!==rev.key)return {};
  const nets=new Set(study.flows.map(f=>f.netId));
  // Use one set per compile. No graph, material or pairing is reused
  // across two different versions of a board, even if the labels agree.
  const faces=rev.faces||[rev.logic,String(+rev.logic+3),rev.rf,String(+rev.rf+3)];
  const boardOf=part=>Math.floor(faces.indexOf(String(part?.view))/2);
  const parts=flatMap(data.components),joints=contacts(data,rev,nets);
  const crossing=(a,b)=>{
   const x=boardOf(parts.get(a.part)),y=boardOf(parts.get(b.part));
   return x>=0&&y>=0&&x!==y?joints.get(a.net)||[]:[];
  };
  return {tutorial:true,viewTransitions:mirrors(data,rev,nets),crossing,pins:flatMap(data.pins),records:indexNets(data,nets)};
 }
 root.NexoChargeGeometry120=Object.freeze({options});
})(globalThis);
