/* iPhone 13–17. Never select a population or a registration by model
 * name alone. Several readings change the face order. The Air has two
 * different daughterboards, the 16 Pro also has two separate exports. */
(function(root){
 'use strict';
 const entries=[
  ['m13','m13','13-mini-motherboard','286fc06be6748b0ee4afb5baa6e25bcd971fddb05c67815c944d3b27b1610b6f',2635,'cf37eb9f3c0a',6,2,1],
  ['m13r','m13','13-mini-motherboard-revision-483f25d4','483f25d4fef555aefbfae608f0b1e5cd59ef7bb09eb710095ffc8d2385f40cb5',2635,'cf37eb9f3c0a',6,0,1],
  ['i13','i13','13-motherboard','1ade85fa538c2f954bf4a3a64ade29a65dcfcc6ac71d4f4c7af8a8d6951f90c7',2684,'ba426aeb1651',6,2,0],
  ['p13','p13','13-pro-motherboard','ee6789c82b43f95e75e5ebfcd106ffba725bbe9a09d025aea8c5492dddcddeaf',2764,'79346e61c9ff',6,1,2],
  ['p13r','p13','13-pro-motherboard-readings-33dbcecd','ee6789c82b43f95e75e5ebfcd106ffba725bbe9a09d025aea8c5492dddcddeaf',2764,'79346e61c9ff',6,1,2],
  ['x13','x13','13-pro-max-motherboard','840ac4cbe8c117f55eb21f9d38638abbec0092d5a0dd8931569ede3ec28436eb',2802,'a0f79d147c7c',6,1,0],
  ['i14','i14','14-motherboard','0c9a9b0853a8da82a21b652f4701692cee174511a3fd47034f012915e491ba08',2706,'e4836205c9f9',6,2,1],
  ['l14','i14','14-plus-motherboard','0c9a9b0853a8da82a21b652f4701692cee174511a3fd47034f012915e491ba08',2706,'41917a9415cc',6,2,1],
  ['p14','p14','14-pro-motherboard','3d6e6a129b491f2b8558297005e4b16ae383fb946a4d4d73014902bd4ace6fc4',2984,'188cff8ae483',6,1,2],
  ['x14','p14','14-pro-max-motherboard','3d6e6a129b491f2b8558297005e4b16ae383fb946a4d4d73014902bd4ace6fc4',2984,'a506cda4ebf3',6,1,2],
  ['i15','i15','15-motherboard','e6f6d62508d1a5acf87ceb7c02b917d153ba56c474e7b42936ead388469a22d8',2728,'a9a397c64e25',6,2,0],
  ['l15','i15','15-plus-motherboard','e6f6d62508d1a5acf87ceb7c02b917d153ba56c474e7b42936ead388469a22d8',2728,'888b93f58669',6,2,0],
  ['l15r','i15','15-plus-motherboard-readings-ba4fbcdd','e6f6d62508d1a5acf87ceb7c02b917d153ba56c474e7b42936ead388469a22d8',2728,'888b93f58669',6,2,0],
  ['p15','p15','15-pro-motherboard','dfd8e5425da7c8a8c8a59a62a395c2b43f1e50912649c91a84fb032f84e5536c',3244,'be3da5a89d2c',6,2,1],
  ['p15r','p15','15-pro-motherboard-revision-dbd2fe9b','dbd2fe9b6c35139ef21b4e707089512786d85a9be19f1df562ebf70a013a9de8',3244,'be3da5a89d2c',6,0,1],
  ['p15v','p15v','15-pro-motherboard-variant-2','69419d5b9fcf1a67c8de7c3765a427f69a04ba51600f8a27a74a177169c0a980',3011,'a227c64bad71',6,1,0],
  ['x15','p15','15-pro-max-motherboard','dbd2fe9b6c35139ef21b4e707089512786d85a9be19f1df562ebf70a013a9de8',3244,'374966524498',6,0,1],
  ['x15v','p15v','15-pro-max-motherboard-variant-2','69419d5b9fcf1a67c8de7c3765a427f69a04ba51600f8a27a74a177169c0a980',3011,'83b26861120a',6,1,0],
  ['e16','e16','16e-motherboard','c80acb971af7d4426de3b430cab66cf43b7d535c322682c23ef582cb22f159e8',2365,'e2b47971587e',4,1,0],
  ['e16r','e16','16e-motherboard-readings-0d83011a','c80acb971af7d4426de3b430cab66cf43b7d535c322682c23ef582cb22f159e8',2365,'e2b47971587e',4,1,0],
  ['i16','i16','16-motherboard','db918eae502ec687228e741dd1d5b97b6fa7a29eca53cf5e7195622d5d9582cc',2781,'e05697738eff',4,0,1],
  ['i16r','i16','16-motherboard-readings-aeb34082','db918eae502ec687228e741dd1d5b97b6fa7a29eca53cf5e7195622d5d9582cc',2781,'e05697738eff',4,0,1],
  ['l16','i16','16-plus-motherboard','db918eae502ec687228e741dd1d5b97b6fa7a29eca53cf5e7195622d5d9582cc',2781,'71467319ce6b',4,0,1],
  ['p16','p16','16-pro-motherboard','f7ec0f649bd3511ee48f7a1fc5183c301b8f3250358e300bb1dfedfd506a72d6',2879,'e6f163caabdf',4,1,0],
  ['k16','k16','16-pro-core_board','d9142ad7598c6bc3dde55f53d6cfb4fa37319ebae64443090b41850b81551aff',1407,'',2,0,null],
  ['z16','z16','16-pro-rf_board','8a6049d3bc260c08ac39a21ec4ba2a654ed62765704f393342a2f75f8c2c9a40',1473,'',2,0,null],
  ['x16','p16','16-pro-max-motherboard','ccaffe6a2abb116aa30e34583dab47630fa7fcd22305f844afa9159949a24c43',2879,'e6f163caabdf',4,0,1],
  ['x16r','p16','16-pro-max-motherboard-revision-f7ec0f64','f7ec0f649bd3511ee48f7a1fc5183c301b8f3250358e300bb1dfedfd506a72d6',2879,'e6f163caabdf',4,1,0],
  ['v17','v17','17e-motherboard-usa-evip','11f2c50d1cd06505c806efa4a47bf3a0c7352f1d6d8c746122450238ffd30261',2471,'ef1f6e31c5dc',16,0,1],
  ['e17','e17','17e-motherboard-usa','6b0e2be5d7016118c72fc8bbde96447feb0f7fd534cd6b69ba01a264365d7004',2471,'ef1f6e31c5dc',16,1,0],
  ['a17','a17','17-air-motherboard','476c663513480b0d6ad3a14abcff74eb65c7e02149fc9b0fa23905a76aed28a9',2283,'',8,3,1],
  ['i17','i17','17-motherboard','d38706db5bc5f438abc288d26d4ddefc8bddd14f0fa82db9fb1a031a84b8d342',2795,'2a0915d78104',4,0,1],
  ['p17','p17','17-pro-motherboard','2855abf67ab6f3eef2050bdb336c9fc7cf577dcee48058adb3c0160ecea68afc',2973,'d626b952aa8e',4,1,0],
  ['x17','x17','17-pro-max-motherboard','5645ee196c96345bba6c48354aa1e18eb38c5df1913af714e6ce22f7a3e99b57',3064,'b7c27790ca7b',4,0,1]
 ];
 const maps=new Map(entries.map(([key,group,label,digest,count,asset,views,logic,rf])=>{
  const id='iphone-'+label;
  const shift=views===16?2:views/2;
  const faces=rf===null?[0,1]:[logic,logic+shift,rf,rf+shift];
  if(group==='a17')faces.push(0,4);
  return [id,Object.freeze({key,group,id,digest,count,image:asset?'board-images/'+asset+'.jpg':'',
   views,logic:String(logic),rf:rf===null?null:String(rf),stacked:rf!==null,
   faces:Object.freeze(faces.map(String)),units:/^[ev]17$/.test(group)?2660:2000})];
 }));
 function profile(data){
  if(!data||data.nexusComposition)return;
  const m=maps.get(data.nexusSourceItemId||data.sourceItemId||data.id);
  if(m&&m.digest===data.source?.sha256&&m.image===((globalThis.NexoArtwork115?.reference(data)??data.imageSource)||'')&&
     m.views===data.boards?.length&&m.count===data.components?.length)return m;
 }
 // The centre of an L-shaped interposer does not lie on either PCB.
 // Explicit user assignments in the geometry editor still take precedence.
 function ringFace(data,c){
  const n=c.sourceComponentName??c.name;
  if(!n?.startsWith('J_INT_'))return;
  const rev=profile(data);
  if(rev?.group==='i16'){
   if(n==='J_INT_CG'&&c.pins?.length===980)return rev.logic;
   if(n==='J_INT_BG'&&c.pins?.length===981)return rev.rf;
  }
  if(rev?.group==='i17'&&c.pins?.length===966){
   if(n==='J_INT_TOP')return rev.logic;
   if(n==='J_INT_BOT')return rev.rf;
  }
 }
 // On 17e the twelve negative outlines describe six mirrored mounting
 // holes. On Air 2 and 6 are two sub-millimetre contour fragments.
 function detailOwners(data){
  const m=profile(data),attached=new Map();
  if(!m||m.views!==16&&m.group!=='a17')return attached;
  const physical=data.boards.filter(b=>m.faces.includes(String(b.id)));
  for(const b of data.boards){
   const id=String(b.id);
   if(m.faces.includes(id)||!b.bbox)continue;
   const [l,t,r,d]=b.bbox;
   if(m.views===16?!(+id<0&&b.points?.length===37):r-l>=300||d-t>=300)continue;
   const x=(l+r)/2,y=(t+d)/2;
   const hits=physical.filter(({bbox:p})=>p&&p[0]<=x&&x<=p[2]&&p[1]<=y&&y<=p[3]);
   if(hits.length===1)attached.set(id,String(hits[0].id));
  }
  // A contour reassigned as an independent face by the user stays accessible.
  const saved=data.nexusGeometry?.owners;
  if(attached.size!==m.views-m.faces.length||
     data.components.some(c=>attached.has(String(c.view)))||
     [saved?.components,saved?.pins].some(dict=>dict&&Object.values(dict).some(id=>attached.has(String(id)))))attached.clear();
  return attached;
 }
 function physicalPairs(data,pairs,model){
  const m=profile(data);
  if(!m||m.views!==16&&m.group!=='a17')return pairs;
  const ids=detailOwners(data);
  if(ids.size!==m.views-m.faces.length)return pairs;
  const owner=model.ownership(data);
  for(const layer of [owner.components,owner.pins])for(const id of layer.values())if(ids.has(id))return pairs;
  return pairs.filter(p=>!ids.has(p.frontId)||!ids.has(p.backId));
 }
 function paired(data,pairs){
  const m=profile(data);
  if(!m||pairs.length*2!==m.faces.length)return false;
  // Exact, reflected contour matches can still be marked ambiguous for
  // two nearly identical L outlines. Verify each reviewed pair by ID.
  return pairs.every(p=>p.compatible&&p.reflected&&p.confidence>.997&&
   m.faces.some((id,i)=>!(i%2)&&id===p.frontId&&m.faces[i+1]===p.backId));
 }
 // The library exposes the four newer readings files under their primary
 // item IDs. A revision or regional variant is never an alias.
 function accepts(rev,id){
  if(!rev)return false;
  if(rev.id===id)return true;
  const peer=maps.get(id);
  return !!peer&&rev.digest===peer.digest&&rev.image===peer.image&&rev.group===peer.group&&
   rev.id.replace(/-readings-[a-f0-9]{8}$/,'')===id.replace(/-readings-[a-f0-9]{8}$/,'');
 }
 function scale(data,id,pins){
  const rev=profile(data);
  if(!accepts(rev,id))return;
  // Estimate from multiple signal rows. The newer sockets mix .30
  // and .35 mm pitches. Do not measure the tabs or battery contacts.
  const values=[],examples=[];
  for(const c of data.components){
   const n=c.sourceComponentName??c.name;
   if(!n.startsWith('J')||/SIM|BATT|DEBUG|DBG|_INT_|BRIDGE/.test(n)||
      c.pins.length<16||c.pins.length>70||!rev.faces.includes(String(c.view)))continue;
   const pts=pins(c),steps=[];
   for(const a of pts){
    let step=Infinity;
    for(const b of pts)if(a!==b)step=Math.min(step,Math.hypot(b.x-a.x,b.y-a.y));
    steps.push(step);
   }
   if(steps.length<16)continue;
   const median=steps.sort((a,b)=>a-b)[steps.length>>1],pitch=median/rev.units<.325?.30:.35;
   if(Math.abs(median/pitch/rev.units-1)>.035)continue;
   if(steps.filter(d=>Math.abs(d/median-1)<.045).length<10)continue;
   values.push(median/pitch);examples.push({component:n,package:pitch.toFixed(2)+' mm'});
  }
  // The 16 Pro core-only file has one regular row pair (44 measured
  // intervals on J11800), also present on the complete 16 Pro.
  if(values.length<5&&!(rev.group==='k16'&&examples.some(s=>s.component==='J11800')))return;
  return {unitsPerMm:rev.units,source:'connector-pitch',estimated:true,confidence:'medium',
   sampleCount:values.length,families:values.length,relativeSpread:Math.max(...values.map(n=>Math.abs(1-n/rev.units))),examples,
   reason:'Escala estimada pelas fileiras de sinal de 0,30 e 0,35 mm desta placa.'};
 }
 const api=Object.freeze({profile,accepts,ringFace,detailOwners,physicalPairs,paired,scale});
 root.NexoSeries115=api;
 if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(globalThis);
