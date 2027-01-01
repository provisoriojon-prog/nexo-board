// Registration of the supplied drawings. Each matrix maps the lower
// contact coordinates into the upper drawing, BEFORE any user edits.
// Fitted to the centres of the paired contacts. The source files, pad
// numbers, board transforms and especially the electrical nets stay intact.
// [upper, lower, their sizes, matched count, max error (mm), transform,
//  number of contours of each spacer piece (outside + real cutouts)].
const measurements={
 m13:['J_TOP','J4',565,565,565,0.002,[-1,0,0,1,-9606.5035,-331.0844],[2]],
 i13:['J_INT_BOT','J_INT_TOP',723,723,723,0.002,[-1,0,0,1,-10017.761,813.9123],[3]],
 p13:['J_INT_BOT','J_INT_TOP',653,653,653,0.002,[-1,0,0,1,-10580.822,-697.23],[3]],
 x13:['J_INT_BOT','J_INT_TOP',670,670,670,0.002,[-1,0,0,1,-11440.413,33.7864],[3]],
 i14:['J_INT_CG','J_INT_BG',899,995,899,0.002,[-1,0,0,1,-10585.296,-114.7625],[4]],
 p14:['J_INT_BOT','J_INT_TOP',573,573,573,0.002,[-1,0,0,1,-10380.471,-559.715],[2]],
 i15:['J_INT_CG','J_INT_BG',946,1042,945,0.13,[-1.002052778,-0.001275174,-0.000352192,1.000399419,-8560.0934,-555.1748],[5]],
 p15:['J_INT_BOT','J_INT_TOP',596,596,596,0.002,[-1,0,0,1,-9726.0859,-95.915],[3]],
 p15v:['J_INT_BOT','J_INT_TOP',572,572,554,0.16,[-0.997168816,-0.003948373,-0.004072049,0.999494192,-8057.9834,-145.5509],[2]],
 e16:['J_INT_CG','J_INT_BG',829,924,829,0.002,[-1,0,0,1,-20599.706,-212.1979],[5]],
 i16:['J_INT_CG','J_INT_BG',980,981,980,0.185,[-0.998421401,0.000435811,0.004695216,1.000243285,-20821.3686,-140.286],[4]],
 p16:['J_INT_CG','J_INT_BG',694,694,694,0.002,[-1,0,0,1,-20370.1952,-101.5942],[2]],
 e17:['J_INT_CG','J_INT_BG',832,928,832,0.095,[-1.006123439,0.00105941,0.001725599,1.003057116,-19905.4143,-354.7081],[1]],
 a17:['J_INT_MAIN','J_INT_LOFT',213,213,213,0.002,[-1,0,0,1,-8169.148,-877.4674],[1,1]],
 i17:['J_INT_TOP','J_INT_BOT',966,966,966,0.11,[-1.000929689,0.000142959,0.004437976,1.00030453,-21205.7194,-397.6603],[2,1,1]],
 p17:['J_INT_CG','J_INT_BG',519,519,519,0.002,[-1,0,0,1,-20898.135,103.5461],[1,1,1]],
 x17:['J_INT_CG','J_INT_BG',521,521,521,0.002,[-1,0,0,1,-20803.601,-22.941],[1,1,1]],
 lift:['U_LIFT','J1',392,392,392,0.05,[-1.001722247,-0.000123824,2e-9,1.001051632,-6414.1856,-1559.5985],[]],
 v17:['J1000','J1000-1',832,928,832,0.095,[-1.006123434,0.001059468,0.001725592,1.003057124,-19905.414,-354.7379],[1]]
};
const key=String;
const extensions={i14:[925,1020],i15:[947,1043],e16:[833,927],i16:[247,247],e17:[833,928],v17:[851,946]};
function unpaired(group,top,pin){
 // Extra lands on the exposed RF tab have no counterpart. The four
 // grounding arcs of variant 2 are offset at one mounting hole.
 if(group==='p15v')return /^H_D(?:[1-9]|1[0-8])$/.test(pin.name);
 if(top)return group==='i15'&&pin.name==='513';
 const range=extensions[group];
 return range&&+pin.name>=range[0]&&+pin.name<=range[1];
}
function coincide(model,group,upper,lower,matrix,unit){
 const [,,,,expected,tolerance]=measurements[group];
 const bins=new Map(),radius=unit*tolerance,used=new Set(),pads=[],opposite=[];
 for(const p of lower){
  const [x,y]=model.point(matrix,p.x,p.y),i=Math.floor(x/radius);
  if(!bins.has(i))bins.set(i,[]);
  bins.get(i).push({p,x,y});
 }
 let max=0;
 for(const p of upper){
  const i=Math.floor(p.x/radius);
  let found;
  for(let k=i-1;k<=i+1;k++)for(const q of bins.get(k)||[]){
   const d=Math.hypot(q.x-p.x,q.y-p.y);
   if(d>radius)continue;
   if(found||used.has(q.p))return;
   found=q.p;max=Math.max(max,d/unit);
  }
  if(!found){
   if(unpaired(group,true,p))continue;
   return;
  }
  used.add(found);pads.push(p);opposite.push(found);
 }
 if(pads.length!==expected||lower.some(p=>!used.has(p)&&!unpaired(group,false,p)))return;
 return {pads,opposite,count:pads.length,maxOffsetMm:max};
}
function partition(group,art,match,unit,model,loopsFor){
 const reverse=group==='p13',drawing=reverse?match.opposite:match.pads;
 const layout=measurements[group][7],path=art.outlines?.[0];
 // The 17e artwork is a single non-self-intersecting cut path. Its
 // slots are already cut into the perimeter. Do not close those slots.
 const loops=/^[ev]17$/.test(group)&&path?.closed&&path.points?.length===315?
  [path.points]:loopsFor(art,unit);
 if(loops.length!==layout.reduce((n,v)=>n+v,0))return;
 const frames=[];
 for(const l of loops){
  const outer=frames.find(f=>model.inPolygon(...l[0],f[0]));
  if(outer)outer.push(l);else frames.push([l]);
 }
 if(frames.length!==layout.length||frames.some((f,i)=>f.length!==layout[i]))return;
 const result=frames.map(frame=>({frame,pads:[],opposite:[],count:0,maxOffsetMm:match.maxOffsetMm}));
 for(const [i,p] of drawing.entries()){
  const hits=result.filter(({frame})=>model.inPolygon(p.x,p.y,frame[0])&&
    !frame.slice(1).some(h=>model.inPolygon(p.x,p.y,h)));
  if(hits.length!==1)return;
  const f=hits[0];
  f.pads.push(match.pads[i]);f.opposite.push(match.opposite[i]);f.count++;
 }
 if(result.every(f=>f.count>0))return result;
}
export function seriesAssembly(rev,data,pairs,model,unit,{inner,loopsFor,determinant,flip}){
 if(!rev.stacked||unit!==rev.units)return null;
 const owner=model.ownership(data),pins=new Map(data.pins.map(p=>[key(p.id),p]));
 const edits=data.nexusGeometry?.boardTransforms||{};
 const layers=[],frames=[];
 let topInner,count=0,maxOffsetMm=0,direct=0;
 const groups=rev.group==='a17'?['a17','lift']:[rev.group];
 for(const group of groups){
  const [upper,lower,na,nb,,,base]=measurements[group];
  const sides=[upper,lower].map(n=>data.components.filter(c=>(c.sourceComponentName??c.name)===n));
  if(sides.some(a=>a.length!==1))return null;
  const [A,B]=sides.map(s=>s[0]);
  if(A.pins?.length!==na||B.pins?.length!==nb)return null;
  const a=inner(A,owner,pairs),b=inner(B,owner,pairs);
  if(!a||!b||a.id!==rev.logic||b.id!==(group==='lift'?'0':rev.rf)||a.pair===b.pair||
    [a,b].some(l=>determinant(l.inner)*determinant(l.outer)>=0))return null;
  const u=edits[a.id]||model.identity(),v=edits[b.id]||model.identity();
  if(!model.rigidMatrix(u)||!model.rigidMatrix(v))return null;
  const matrix=model.compose(u,model.compose(base,model.inverse(v)));
  const [hi,lo]=[A,B].map(c=>c.pins.map(i=>pins.get(key(i))));
  if([...hi,...lo].some(p=>!p||p.via||!Number.isFinite(p.x)||!Number.isFinite(p.y)))return null;
  const match=coincide(model,group,hi,lo,matrix,unit);
  if(!match)return null;
  if(!topInner){
   const turn=determinant(a.outer)<0?flip:model.identity();
   topInner=model.compose(turn,a.inner);
   layers.push({frontId:a.outerId,backId:a.id,frontTransform:model.compose(turn,a.outer),
    backTransform:topInner,deck:1,label:group==='a17'?'Principal':'Lógica'});
  }
  const lowInner=model.compose(topInner,matrix);
  const lowOuter=model.compose(lowInner,model.compose(model.inverse(b.inner),b.outer));
  layers.push({frontId:b.id,backId:b.outerId,frontTransform:lowInner,backTransform:lowOuter,
   calibrated:!model.rigidMatrix(lowInner),deck:-1,directGapMm:group==='lift'?.18:null,
   label:group==='lift'?'Lift':group==='a17'?'Loft':'RF'});
  maxOffsetMm=Math.max(maxOffsetMm,match.maxOffsetMm);
  // The Lift daughterboard is soldered by its 392-contact BGA. There
  // is no interposer outline there. Never manufacture a rectangular one.
  if(group==='lift'){direct=match.count;continue;}
  const reverse=group==='p13',pieces=partition(group,reverse?B:A,match,unit,model,loopsFor);
  if(!pieces)return null;
  for(const piece of pieces)frames.push({...piece,transform:reverse?lowInner:topInner,
   topTransform:topInner,lowTransform:lowInner});
  count+=match.count;
 }
 return {layers,frames,frame:frames[0].frame,count,direct,maxOffsetMm,reviewed:true};
}
