/* NEXO 3D: pure, non-mutating face ownership and rigid contour alignment. */
(function (global) {
  'use strict';
  const EPS = 1e-7, SAMPLE_COUNT = 96, MAX_SCORE = .018;
  const localSeries=typeof module!=='undefined'&&module.exports?require('./board-series115.js'):null;
  const localTwelve=typeof module!=='undefined'&&module.exports?require('./board-twelve114.js'):null;
  const finite = n => typeof n === 'number' && Number.isFinite(n);
  const own = (o, k) => Object.prototype.hasOwnProperty.call(o || {}, k);
  const key = id => String(id);
  const identity = () => [1, 0, 0, 1, 0, 0];
  const boxValid = b => Array.isArray(b) && b.length === 4 && b.every(finite) && b[2] >= b[0] && b[3] >= b[1];
  function rigidMatrix(m) {
    return Array.isArray(m) && m.length === 6 && m.every(finite) &&
      Math.abs(m[0] * m[0] + m[1] * m[1] - 1) < EPS &&
      Math.abs(m[2] * m[2] + m[3] * m[3] - 1) < EPS &&
      Math.abs(m[0] * m[2] + m[1] * m[3]) < EPS &&
      Math.abs(Math.abs(m[0] * m[3] - m[1] * m[2]) - 1) < EPS;
  }
  function checked(m) { if (!rigidMatrix(m)) throw Error('O alinhamento 3D aceita somente rotação, espelhamento e deslocamento, sem alterar a escala.'); return m.slice(); }
  function point(m, x, y) { if (Array.isArray(x)) [x, y] = x; return [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]]; }
  function compose(l, r) {
    const [a,b,c,d,e,f] = l, [g,h,i,j,k,v] = r;
    return [a*g+c*h, b*g+d*h, a*i+c*j, b*i+d*j, a*k+c*v+e, b*k+d*v+f];
  }
  function inverse(m) {
    checked(m); const [a,b,c,d,e,f] = m, det = a*d-b*c;
    return [d/det,-b/det,-c/det,a/det,(c*f-d*e)/det,(b*e-a*f)/det];
  }
  function bounds(points) {
    const box = [Infinity,Infinity,-Infinity,-Infinity];
    for (const [x,y] of points) { box[0]=Math.min(box[0],x); box[1]=Math.min(box[1],y); box[2]=Math.max(box[2],x); box[3]=Math.max(box[3],y); }
    return box;
  }
  function contour(board) {
    const points = [];
    for (const p of board?.points || []) {
      if (!Array.isArray(p) || p.length < 2 || !finite(p[0]) || !finite(p[1])) throw Error('O contorno contém uma coordenada inválida.');
      if (!points.length || Math.hypot(p[0]-points.at(-1)[0],p[1]-points.at(-1)[1])>EPS) points.push(p.slice(0,2));
    }
    if (points.length > 1 && Math.hypot(points[0][0]-points.at(-1)[0],points[0][1]-points.at(-1)[1])<EPS) points.pop();
    return points;
  }
  function describe(board) {
    const points = contour(board), bbox = points.length ? bounds(points) : board.bbox?.slice();
    let signedArea=0, perimeter=0; const edges=[];
    for (let i=0; i<points.length; i++) {
      const a=points[i], b=points[(i+1)%points.length], length=Math.hypot(b[0]-a[0],b[1]-a[1]);
      signedArea+=a[0]*b[1]-b[0]*a[1]; edges.push({a,b,start:perimeter,length}); perimeter+=length;
    }
    const area=Math.abs(signedArea/2), valid=points.length>=3&&boxValid(bbox)&&area>EPS&&perimeter>EPS;
    return {id:key(board.id),label:board.label||`Vista ${board.id}`,points,bbox,area,perimeter,valid,edges};
  }
  function sampleAt(d, phase) {
    const distance=((phase%1)+1)%1*d.perimeter;
    let lo=0, hi=d.edges.length-1;
    while (lo<hi) { const mid=Math.ceil((lo+hi)/2); if (d.edges[mid].start<=distance) lo=mid; else hi=mid-1; }
    const e=d.edges[lo], t=e.length?(distance-e.start)/e.length:0;
    return [e.a[0]+(e.b[0]-e.a[0])*t,e.a[1]+(e.b[1]-e.a[1])*t];
  }
  function samples(d,phase=0,order=1) { return Array.from({length:SAMPLE_COUNT},(_,i)=>sampleAt(d,phase+order*i/SAMPLE_COUNT)); }
  function mean(list) { const sum=list.reduce((a,p)=>[a[0]+p[0],a[1]+p[1]],[0,0]); return [sum[0]/list.length,sum[1]/list.length]; }
  function fitSamples(target,source,reflect) {
    const tc=mean(target),sc=mean(source),sx=reflect?-1:1; let dot=0,cross=0;
    for (let i=0;i<target.length;i++) {
      const x=(source[i][0]-sc[0])*sx,y=source[i][1]-sc[1],u=target[i][0]-tc[0],v=target[i][1]-tc[1];
      dot+=x*u+y*v;cross+=x*v-y*u;
    }
    const length=Math.hypot(dot,cross),c=length?dot/length:1,s=length?cross/length:0;
    const m=[c*sx,s*sx,-s,c,tc[0]-c*sx*sc[0]+s*sc[1],tc[1]-s*sx*sc[0]-c*sc[1]];
    let error=0;
    for(let i=0;i<target.length;i++){const p=point(m,source[i]);error+=(p[0]-target[i][0])**2+(p[1]-target[i][1])**2;}
    return {matrix:m,error:Math.sqrt(error/target.length)};
  }
  function centerTransform(bbox) { return [1,0,0,1,-(bbox[0]+bbox[2])/2,-(bbox[1]+bbox[3])/2]; }
  function fitDescriptors(front,back) {
    const a=front,b=back;
    if(!a.valid||!b.valid) return {compatible:false,score:Infinity,reason:'Contorno indisponível ou sem área.'};
    const normalization=Math.max(Math.hypot(a.bbox[2]-a.bbox[0],a.bbox[3]-a.bbox[1]),1),target=samples(a);
    let best=null;const orientationCandidates=[];
    // A perimeter correspondence is insensitive to vertex density, the first
    // vertex, clockwise/counterclockwise storage and an already mirrored view.
    for(const reflect of [false,true]) for(const order of [1,-1]) {
      let candidate=null;
      for(let shift=0;shift<SAMPLE_COUNT;shift++) {
        const phase=shift/SAMPLE_COUNT, fit=fitSamples(target,samples(b,phase,order),reflect);
        if(!candidate||fit.error<candidate.error) candidate={...fit,phase,order,reflect};
      }
      let step=1/SAMPLE_COUNT;
      for(let iteration=0;iteration<14;iteration++) {
        step/=2;
        const choices=[candidate,...[-step,step].map(delta=>{const phase=candidate.phase+delta;return {...fitSamples(target,samples(b,phase,order),reflect),phase,order,reflect};})];
        candidate=choices.reduce((x,y)=>y.error<x.error?y:x);
      }
      orientationCandidates.push(candidate);
      if(!best||candidate.error<best.error) best=candidate;
    }
    const areaMismatch=Math.abs(a.area-b.area)/Math.max(a.area,b.area),perimeterMismatch=Math.abs(a.perimeter-b.perimeter)/Math.max(a.perimeter,b.perimeter),score=best.error/normalization;
    const compatible=score<=MAX_SCORE&&areaMismatch<=.08&&perimeterMismatch<=.08;
    const frontTransform=centerTransform(a.bbox),backTransform=compose(frontTransform,best.matrix);
    const alignmentAmbiguous=orientationCandidates.some(c=>c!==best&&(c.error-best.error)/normalization<1e-5&&c.matrix.slice(0,4).some((v,i)=>Math.abs(v-best.matrix[i])>.01));
    return {compatible,score,confidence:compatible?Math.max(0,Math.min(1,1-score/MAX_SCORE)):0,areaMismatch,perimeterMismatch,frontTransform,backTransform,reflected:best.reflect,alignmentAmbiguous,reason:compatible?'':'Os contornos não coincidem por transformação rígida; selecione outro par.'};
  }
  function fitPair(data,frontId,backId) {
    if(key(frontId)===key(backId)) return {compatible:false,score:Infinity,reason:'Frente e verso precisam ser vistas diferentes.'};
    const a=(data.boards||[]).find(b=>key(b.id)===key(frontId)),b=(data.boards||[]).find(v=>key(v.id)===key(backId));
    if(!a||!b) return {compatible:false,score:Infinity,reason:'Uma das vistas não existe mais neste arquivo.'};
    return fitDescriptors(describe(a),describe(b));
  }
  function suggestPairs(data,{compatibleOnly=false}={}) {
    const boards=(data.boards||[]).map(describe).sort((a,b)=>a.id.localeCompare(b.id,undefined,{numeric:true})),candidates=[];
    for(let i=0;i<boards.length;i++) for(let j=i+1;j<boards.length;j++) {
      // In the viewer only valid pairs are consumed. Reject impossible
      // combinations before the sampled fit, with its exact same limits.
      const a=boards[i],b=boards[j];
      if(compatibleOnly&&(!a.valid||!b.valid||
         Math.abs(a.area-b.area)/Math.max(a.area,b.area)>.08||
         Math.abs(a.perimeter-b.perimeter)/Math.max(a.perimeter,b.perimeter)>.08))continue;
      const fit=fitDescriptors(a,b);
      candidates.push({id:`pair:${boards[i].id}:${boards[j].id}`,frontId:boards[i].id,backId:boards[j].id,...fit});
    }
    const valid=candidates.filter(p=>p.compatible).sort((a,b)=>Math.abs(a.score-b.score)>1e-12?a.score-b.score:a.id.localeCompare(b.id,undefined,{numeric:true})),used=new Set(),pairs=[];
    // The result is only a suggestion: another compatible partner is surfaced
    // explicitly instead of silently calling equal-looking contours a proof.
    for(const p of valid) {
      if(used.has(p.frontId)||used.has(p.backId))continue;
      const alternatives=valid.filter(q=>q.id!==p.id&&[q.frontId,q.backId].some(id=>id===p.frontId||id===p.backId));
      const ambiguous=p.alignmentAmbiguous||alternatives.some(q=>Math.abs(q.score-p.score)<.003);
      pairs.push({...p,ambiguous,alternatives:alternatives.map(q=>({frontId:q.frontId,backId:q.backId,score:q.score}))});used.add(p.frontId);used.add(p.backId);
    }
    return {boards:boards.map(({edges,points,...b})=>b),pairs,candidates,unpairedIds:boards.filter(b=>!used.has(b.id)).map(b=>b.id)};
  }
  function segmentDistance(x,y,a,b) {
    const dx=b[0]-a[0],dy=b[1]-a[1],den=dx*dx+dy*dy,t=den?Math.max(0,Math.min(1,((x-a[0])*dx+(y-a[1])*dy)/den)):0;
    return Math.hypot(x-a[0]-t*dx,y-a[1]-t*dy);
  }
  function inPolygon(x,y,points,tolerance=EPS) {
    let inside=false;
    for(let i=0,j=points.length-1;i<points.length;j=i++) {
      const a=points[j],b=points[i];
      // Most points cannot touch this edge. Avoid a distance/hypotenuse for
      // every contour vertex when resolving thousands of unowned vias.
      if(x>=Math.min(a[0],b[0])-tolerance&&x<=Math.max(a[0],b[0])+tolerance&&y>=Math.min(a[1],b[1])-tolerance&&y<=Math.max(a[1],b[1])+tolerance&&segmentDistance(x,y,a,b)<=tolerance)return true;
      if((a[1]>y)!==(b[1]>y)&&x<(b[0]-a[0])*(y-a[1])/(b[1]-a[1])+a[0])inside=!inside;
    }return inside;
  }
  function inBox(x,y,b,t=0) { return boxValid(b)&&x>=b[0]-t&&x<=b[2]+t&&y>=b[1]-t&&y<=b[3]+t; }
  function ownership(data) {
    const boards=(data.boards||[]).map(describe),ids=new Set(boards.map(b=>b.id)),meta=data.nexusGeometry?.owners,components=new Map(),pins=new Map();
    function spatial(x,y) {
      if(!finite(x)||!finite(y))return null;
      const matches=boards.filter(b=>b.valid&&inBox(x,y,b.bbox)&&inPolygon(x,y,b.points));
      return matches.length===1?matches[0].id:null;
    }
    const explicit=(dict,id)=>own(dict,id)?(dict[id]!==null&&ids.has(key(dict[id]))?key(dict[id]):null):undefined;
    for(const c of data.components||[]) {
      const prior=explicit(meta?.components,c.id),id=prior!==undefined?prior:ids.has(key(c.view))?key(c.view):(localTwelve||global.NexoTwelve114)?.ringFace(data,c)??(localSeries||global.NexoSeries115)?.ringFace(data,c)??spatial(c.x,c.y);
      components.set(key(c.id),id);
    }
    for(const p of data.pins||[]) {
      const prior=explicit(meta?.pins,p.id),parent=components.get(key(p.part));
      pins.set(key(p.id),prior!==undefined?prior:parent!==undefined?parent:spatial(p.x,p.y));
    }
    return {components,pins};
  }
  function createFace(data,boardId,transform,index) {
    const source=(data.boards||[]).find(b=>key(b.id)===key(boardId));
    if(!source)throw Error('A vista selecionada não existe neste arquivo.');
    const board=describe(source);if(!board.valid)throw Error('Esta vista não possui um contorno válido para o 3D.');
    const matrix=checked(transform||centerTransform(board.bbox)),mapped=board.points.map(p=>point(matrix,p)),owners=index||ownership(data);
    return {id:board.id,label:board.label,source,sourceBounds:board.bbox.slice(),transform:matrix,inverse:inverse(matrix),contour:mapped,bbox:bounds(mapped),components:(data.components||[]).filter(c=>owners.components.get(key(c.id))===board.id),pins:(data.pins||[]).filter(p=>owners.pins.get(key(p.id))===board.id)};
  }
  function shapeContains(shape,x,y,tolerance) {
    const a=-(shape.angle||0)*Math.PI/180,dx=x-shape.x,dy=y-shape.y,u=dx*Math.cos(a)-dy*Math.sin(a),v=dx*Math.sin(a)+dy*Math.cos(a);
    const w=Math.abs(shape.width||0)/2+tolerance,h=Math.abs(shape.height||shape.width||0)/2+tolerance;
    if(w<=0||h<=0)return false;
    if(shape.kind==='circle')return u*u+v*v<=w*w;
    if(shape.kind==='diamond')return Math.abs(u)/w+Math.abs(v)/h<=1;
    if(shape.kind==='oval') {
      if(w>=h)return Math.hypot(Math.max(Math.abs(u)-(w-h),0),v)<=h;
      return Math.hypot(u,Math.max(Math.abs(v)-(h-w),0))<=w;
    }
    return Math.abs(u)<=w&&Math.abs(v)<=h;
  }
  function pickFace(face,x,y,options={}) {
    const source=point(face.inverse,x,y),sx=source[0],sy=source[1],tolerance=Math.max(0,options.tolerance||0);
    if(options.pins!==false) {
      const matches=face.pins.filter(p=>inBox(sx,sy,p.bbox,tolerance)&&((p.copper||[]).length?p.copper.some(s=>shapeContains(s,sx,sy,tolerance)):Math.hypot(sx-p.x,sy-p.y)<=Math.max(tolerance,Math.min(p.bbox[2]-p.bbox[0],p.bbox[3]-p.bbox[1])/2)));
      matches.sort((a,b)=>Math.hypot(sx-a.x,sy-a.y)-Math.hypot(sx-b.x,sy-b.y));
      if(matches.length)return {type:'pin',id:matches[0].id,record:matches[0],source};
    }
    if(options.components!==false) {
      const matches=face.components.filter(c=>inBox(sx,sy,c.bbox,tolerance));
      matches.sort((a,b)=>(a.bbox[2]-a.bbox[0])*(a.bbox[3]-a.bbox[1])-(b.bbox[2]-b.bbox[0])*(b.bbox[3]-b.bbox[1]));
      if(matches.length)return {type:'component',id:matches[0].id,record:matches[0],source};
    }
    return null;
  }
  function validateConfiguration(data,input) {
    const errors=[],warnings=[],pairs=[],ids=new Set(),boardsUsed=new Set();
    if(!input||input.version!==1||!Array.isArray(input.pairs))return {valid:false,errors:['Configuração 3D inválida.'],warnings,config:null};
    for(const p of input.pairs) {
      if(!p||typeof p.id!=='string'||!p.id||ids.has(p.id)){errors.push('Cada par 3D precisa de um identificador único.');continue;}ids.add(p.id);
      if(!['string','number'].includes(typeof p.frontId)||!['string','number'].includes(typeof p.backId)){errors.push('Identificador de vista inválido.');continue;}
      const frontId=key(p.frontId),backId=key(p.backId);
      if(boardsUsed.has(frontId)||boardsUsed.has(backId)){errors.push('Uma vista não pode pertencer a dois pares 3D.');continue;}
      if(!rigidMatrix(p.frontTransform)||!rigidMatrix(p.backTransform)){errors.push('O alinhamento 3D não pode redimensionar ou deformar uma face.');continue;}
      let fit;try{fit=fitPair(data,frontId,backId);}catch(error){errors.push(error.message);continue;}
      if(!fit.compatible){errors.push(fit.reason);continue;}
      // Alignment validation needs only silhouettes, not component/pad
      // ownership. Building full faces here repeated that work for every pair.
      const a={bbox:bounds(describe(data.boards.find(b=>key(b.id)===frontId)).points.map(v=>point(p.frontTransform,v)))},b={bbox:bounds(describe(data.boards.find(b=>key(b.id)===backId)).points.map(v=>point(p.backTransform,v)))},extent=Math.max(1,Math.hypot(a.bbox[2]-a.bbox[0],a.bbox[3]-a.bbox[1]));
      const offset=Math.hypot((a.bbox[0]+a.bbox[2]-b.bbox[0]-b.bbox[2])/2,(a.bbox[1]+a.bbox[3]-b.bbox[1]-b.bbox[3])/2);
      if(offset/extent>.025)warnings.push(`As faces de ${p.id} estão deslocadas; confira o alinhamento.`);
      pairs.push({id:p.id,frontId,backId,frontTransform:p.frontTransform.slice(),backTransform:p.backTransform.slice()});boardsUsed.add(frontId);boardsUsed.add(backId);
    }
    if(typeof input.activePairId!=='string'||!pairs.some(p=>p.id===input.activePairId))errors.push('Selecione um par 3D existente.');
    return {valid:!errors.length,errors,warnings,config:errors.length?null:{version:1,pairs,activePairId:input.activePairId}};
  }
  // A board remains immutable while its viewer is open. Keep one index for
  // this session only; closing it releases both maps before any 2D edits.
  function forView(data) {
    let index;
    const owners=source=>source===data?(index??=ownership(data)):ownership(source);
    return Object.freeze({...api,ownership:owners,
      createFace:(source,id,transform)=>createFace(source,id,transform,owners(source))});
  }
  const api=Object.freeze({forView,suggestPairs,fitPair,createFace,validateConfiguration,point,compose,inverse,rigidMatrix,identity,pickFace,inPolygon,ownership});
  global.Nexo3DModel93=api;if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(typeof globalThis!=='undefined'?globalThis:this);
