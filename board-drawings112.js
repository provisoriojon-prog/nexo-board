// Optional component illustrations generated from the registered map.
// All placement comes from the live geometry, after face edits. No other
// device's image, component IDs, production lots or invented serials are used.
import {lidReferences} from './board-lids114.js';
export {lidReferences};
import {loadAssembly} from './board-assembly-data112.js?v=115';
import {detailed,buildDetail,simProfile} from './board-fitted113.js?v=115';
const sides=[-1,1],TAU=Math.PI*2;
const clamp=(n,a,b)=>Math.min(b,Math.max(a,n));
const markings=[
 [/^iphone-6(-plus)?-motherboard$/,'U0201','A8','APL1011','U0604'],
 [/^iphone-6s(-plus)?-motherboard$/,'U0600','A9','','U1500'],
 [/^iphone-7(-plus)?-motherboard(-variant-2)?$/,'U0700','A10','APL1W24','U1701'],
 [/^iphone-(8(-plus)?-motherboard-variant-2|x-motherboard)$/,'U1000','A11','APL1W72','U2600'],
 [/^iphone-se-2020-motherboard$/,'U1011','A13','','U1029'],
 [/^iphone-12(?:-mini|-pro(?:-max)?)?-motherboard$/,'U1000','A14','APL1W01','U2900'],
 [/^iphone-13-mini-motherboard/,'X10','A15','','X48'],
 [/^iphone-13(?:-pro(?:-max)?)?-motherboard/,'U1000','A15','','U3000'],
 [/^iphone-14(?:-plus)?-motherboard/,'U1000','A15','','U3000'],
 [/^iphone-14-pro(?:-max)?-motherboard/,'U1000','A16','','U3000'],
 [/^iphone-15(?:-plus)?-motherboard/,'U1000','A16','','U3000'],
 [/^iphone-15-pro(?:-max)?-motherboard/,'U1000','A17 Pro','','U3000'],
 [/^iphone-16(?:e|-plus)?-motherboard/,'U1000','A18','','U3000'],
 [/^iphone-16-pro(?:-max)?-(?:motherboard|core_board)/,'U1000','A18 Pro','','U3000'],
 [/^iphone-17-air-motherboard/,'U1000','A19 Pro','','U3000'],
 [/^iphone-17e-motherboard/,'U1000','A19','','U3000'],
 [/^iphone-17-motherboard/,'U0207','A19','','U1012'],
 [/^iphone-17-pro(?:-max)?-motherboard/,'U1000','A19 Pro','','U3000']
];
// Series names only. No serial numbers or production-lot codes are generated.
const twelveEtch={
 U_BB_E:'SDX55M',U_SDR_E:'SDR865',U_SMR_E:'SMR526',UBBPMU_E:'PMX55',UBBPMK_E:'PMK8002',
 U_QET0_E:'QET5100',U_QET1_E:'QET5100',U_ROSE_R:'U1',U_WLAN_W:'339S00761',
 NFC_P:'NXP',NFC_F:'NXP',U1000_1:'Broadcom',U1058_1:'C5',U1059_1:'C5'
};
function engraving(p,name){
 const id=p.sourceBoardId||'';
 if(id.startsWith('iphone-12-')){
  if(name==='U_WLAN_W'&&id==='iphone-12-motherboard')return '1VMR';
  if(name==='U_WLAN_W'&&id==='iphone-12-pro-motherboard')return '1VMD';
  if(name==='U_TAN_E')return id==='iphone-12-mini-motherboard'?'339M00113':'1XR-482';
  if(twelveEtch[name])return twelveEtch[name];
 }
 if(id==='iphone-17-air-motherboard'){
  if(name==='U_ARROW_R'&&p.pins.length===117)return 'UWB';
  if(name==='U_CARPO_C'&&p.pins.length===450)return 'APL1088';
 }
 if(name==='U_BB_C'&&p.pins.length===726){
  if(id.startsWith('iphone-16e-'))return 'C1';
  if(/^iphone-17(?:e|-air)-/.test(id))return 'C1X';
 }
 if(id.startsWith('iphone-13-mini-')){
  if(name==='U23'&&p.pins.length===210)return 'Wi-Fi';
  if(name==='X46'&&p.pins.length===360)return 'PMIC';
  if(name==='U17'&&p.pins.length===542||name==='U18'&&p.pins.length===486)return 'Qualcomm';
 }
 if(id.startsWith('iphone-17-motherboard')&&name==='U0212'&&p.pins.length===337)return 'PMIC';
 if(/^iphone-15-pro/.test(id)&&name==='U1063'&&p.pins.length===547)return 'Wi-Fi';
 if(name==='U_WLAN_W'||name==='U1039'&&id.startsWith('iphone-se-2020'))return 'Wi-Fi';
 if(/^iphone-1[3-7]/.test(id)&&name==='U3300'&&[337,360,380].includes(p.pins.length))return 'PMIC';
 if(name==='U1000_1'&&p.pins.length===528)return 'Broadcom';
 if(/^U_BB_E$|^U_SDR\d?_E$/.test(name)&&!p.partNumber)return 'Qualcomm';
 if(/^NFC_[PF]$/.test(name)&&!p.partNumber)return 'NXP';
 return String(p.partNumber||'').trim();
}
function treatment(id,name){
 if(/^iphone-12-/.test(id))return /^(?:U_(?:WLAN_W|ROSE_R|TAN_E|[25]G_\w_W)|PA|CPLR|MIMO|DSM)/.test(name);
 if(/^iphone-se-2020-/.test(id))return /^(?:DSM|CPL|U10(?:15|18|20|29|39|41))/.test(name);
 if(/^iphone-13-mini-/.test(id))return /^(?:U23|X7|U27|U1|U30|U7|U31|U29)$/.test(name);
 if(/^iphone-17-motherboard/.test(id))return /^(U1012|X52[09]|U1014|U511|U0233|U56|X0102|U512|U507|X516|U50[56]|U513|U0205|U0234|U508|X510|U53|U514|X509|U522|FL_ISG_W1|U516|X51[78]|U515|X1032)$/.test(name);
 return /^iphone-1[3-7]/.test(id)&&/^(U3000|U_WLAN_W|U200_R|U_ROSE_R|U_ARROW_R|PA_|PAU|MIMO|DSM|CPLR|DPX|SW_|FL_|BPF|DBPF|U_(?:[257]G_|[A-Z]*(?:SPAD|CPLR|DSM|PA_|MIMO|BPF|TPLX)|SWPLX))/.test(name);
}
function variant(plan,colors){
 let h=17;
 for(const ch of String(plan.sourceName))h=(h*31+ch.charCodeAt(0))>>>0;
 return colors[h%colors.length];
}
function rect(ctx,x,y,w,h,r,color){
 ctx.beginPath();
 if(r>0&&ctx.roundRect)ctx.roundRect(x-w/2,y-h/2,w,h,Math.min(r,w*.5,h*.5));
 else ctx.rect(x-w/2,y-h/2,w,h);
 ctx.fillStyle=color;ctx.fill();
}
function ramp(ctx,x1,y1,x2,y2,stops){
 const g=ctx.createLinearGradient(x1,y1,x2,y2);
 for(let i=0;i<stops.length;i++)g.addColorStop(i/(stops.length-1),stops[i]);
 return g;
}
let grain;
// Small repeating grain is generated once, not a full-size bitmap per map.
function texture(ctx,w,h){
 if(!grain){
  grain=document.createElement('canvas');grain.width=grain.height=92;
  const g=grain.getContext('2d'),img=g.createImageData(92,92);
  let seed=91237;
  for(let i=0;i<img.data.length;i+=4){
   seed=(Math.imul(seed,1664525)+1013904223)>>>0;
   img.data[i]=img.data[i+1]=img.data[i+2]=(seed>>>31)*255;img.data[i+3]=(seed>>>26)*.14;
  }
  g.putImageData(img,0,0);
 }
 const pattern=ctx.createPattern(grain,'repeat');
 if(!pattern?.setTransform)return;
 pattern.setTransform(new DOMMatrix().scale(Math.max(w,h)/227));
 rect(ctx,0,0,w,h,Math.min(w,h)*.027,pattern);
}
function label(ctx,text,x,y,height,width,color,weight=500){
 if(!text)return;
 ctx.font=weight+' '+height+'px '+getComputedFont();
 ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle=color;
 ctx.fillText(text,x,y,width);
}
let family;
function getComputedFont(){return family??=getComputedStyle(document.body).fontFamily}
// Silkscreen on the SoC lid. No third-party artwork is embedded in the app.
function chipMark(ctx,x,y,size,color){
 ctx.save();ctx.translate(x,y);ctx.scale(size/100,size/100);ctx.fillStyle=color;
 ctx.beginPath();ctx.moveTo(31,-22);
 ctx.bezierCurveTo(18,-38,6,-25,-4,-25);ctx.bezierCurveTo(-22,-34,-33,-30,-41,-17);
 ctx.bezierCurveTo(-55,6,-32,49,-17,49);ctx.bezierCurveTo(-8,49,-4,42,7,46);
 ctx.bezierCurveTo(18,51,27,52,39,21);ctx.bezierCurveTo(18,13,19,-11,31,-22);ctx.fill();
 ctx.beginPath();ctx.moveTo(-3,-30);ctx.bezierCurveTo(-5,-42,5,-53,18,-55);
 ctx.bezierCurveTo(19,-43,8,-30,-3,-30);ctx.fill();ctx.restore();
}
function pinCorner(ctx,p,w,h){
 const pin=p.pins.find(v=>String(v.name).toUpperCase()==='A1')||p.pins.find(v=>String(v.name)==='1');
 if(!pin)return;
 const a=p.angleRad,dx=pin.x-p.center[0],dy=pin.y-p.center[1];
 const x=dx*Math.cos(a)+dy*Math.sin(a),y=dx*Math.sin(a)-dy*Math.cos(a);
 if(Math.abs(x)<w*.16||Math.abs(y)<h*.16)return;
 const size=Math.min(w,h),r=size*(p.pins.length>100?.018:.043);
 ctx.beginPath();ctx.arc(Math.sign(x)*(w*.5-size*.085),Math.sign(y)*(h*.5-size*.085),r,0,TAU);
 ctx.fillStyle='#b9b9af';ctx.fill();
}
// A restrained mark instead of an oversized reference in the centre.
// Only the family codes, never unit identifiers or imitation QR data.
function markTwelve(ctx,id,name,W,H,code,ink){
 const m=Math.min(W,H),soft='#9fa8b4';
 if(name==='U3300'){
  chipMark(ctx,0,-.013*H,.325*m,'#717989');
  label(ctx,'APL1094   343S00437',0,.39*H,.056*m,.71*W,soft);
  return true;
 }
 if(name==='U_BB_E'||name==='U_SDR_E'||name==='UBBPMU_E'||name==='U_SMR_E'){
  const size=name==='U_SMR_E'?.106:.128;
  if(name!=='U_SMR_E')label(ctx,'Qualcomm',0,-.265*H,size*m,.72*W,ink,450);
  label(ctx,code,name==='UBBPMU_E'?0:-.116*W,-.112*H,.086*m,.59*W,ink,450);
  label(ctx,name,0,.394*H,.054*m,.58*W,soft,400);
  return true;
 }
 if(name==='U_WLAN_W'||name==='U_TAN_E'||name==='U_ROSE_R'){
  const usi=/^iphone-12-(?:mini|pro-max)-/.test(id)||name==='U_ROSE_R';
  const broad=name==='U_WLAN_W'&&!usi;
  const col='#4e5156';
  if(usi)label(ctx,'USI',0,-.234*H,.117*m,.5*W,col,500);
  label(ctx,code,0,broad?-.074*H:usi?-.086*H:-.141*H,(broad?.198:.093)*m,.74*W,col,broad?400:500);
  label(ctx,name,0,.34*H,.058*m,.58*W,'#616469',400);
  return true;
 }
 return false;
}
// Origin at the package centre, X along its declared length, Y down.
// Both the 2D canvas and the GPU atlas renderer use this exact function.
export function paintLid(ctx,p){
 const [w,h]=p.size,m=Math.min(w,h),name=String(p.sourceName||p.name).toUpperCase();
 const f=markings.find(a=>a[0].test(p.sourceBoardId)),soc=f&&name===f[1];
 const flash=f&&f[4]===name||/^iphone-1[3-7]/.test(p.sourceBoardId)&&name==='U3000'&&[110,424,425].includes(p.pins.length);
 const rf=/^U(WLAN|_?WIFI|520[01]_RF)|^LBEE/.test(name)||/^LBEE/.test(p.partNumber||'');
 const metal=treatment(p.sourceBoardId||'',name)||!!p.bodyProfile||p.evidence?.method&&/^(?:MBHBPA|MHBPA|LBPA|MLBPA|MHBLN|LBLN|TDDPA|PPLXR|ET)_RF$/.test(name);
 const twelve=/^iphone-12-/.test(p.sourceBoardId);
 const blue=/^U_(?:BB|SDR|SMR|XCVR)|^UBBPM|^U1000_1$/.test(name)||twelve&&name==='U3300'||
  /^iphone-13-mini-/.test(p.sourceBoardId)&&/^(U17|U18)$/.test(name)||
  /^iphone-15-pro/.test(p.sourceBoardId)&&name==='U1063'||
  /^iphone-17-motherboard/.test(p.sourceBoardId)&&/^(U500|U521)$/.test(name);
 const tone=soc?'#3c3d50':metal?variant(p,['#c3bfb6','#b5b7b5','#bcbab8','#c4c3bf']):
  flash?'#99949e':blue?'#2c4054':rf?'#656769':variant(p,['#383940','#30333b','#3a3b45','#343843','#292d35']);
 ctx.save();
 if(p.bodyProfile){
  ctx.beginPath();
  for(const [i,[x,y]] of p.bodyProfile.entries())ctx[i?'lineTo':'moveTo'](x*w,-y*h);
  ctx.closePath();ctx.clip();
 }
 rect(ctx,0,0,w,h,.037*m,'#151922');
 const grad=ramp(ctx,-w*.33,-h*.55,w*.44,h*.5,[rf?'#aaa99e':'#51515d',tone,tone,rf?'#84867e':'#272a34']);
 rect(ctx,0,0,w*.987,h*.987,.032*m,grad);
 rect(ctx,0,0,w*.962,h*.962,.028*m,ramp(ctx,-w*.46,-h*.5,w*.43,h*.6,[tone,tone,metal?'#9d9f9c':rf?'#878888':soc?'#37384b':'#2b2e36']));
 if(metal||flash){
  const brush=ramp(ctx,-w*.28,-h*.59,w*.39,h*.54,['#f3f1ea4a','#70767e1b','#fffffa42','#a7a8a015','#fffdf738']);
  rect(ctx,0,0,w*.955,h*.955,.023*m,brush);
  rect(ctx,0,-h*.461,w*.88,m*.003,0,'#faf9f6aa');
 }else if(blue||soc){
  rect(ctx,0,0,w*.948,h*.948,.019*m,ramp(ctx,-w*.47,-h*.22,w*.41,h*.52,
   [soc?'#4b4b60':'#3e5368',tone,soc?'#3a3a4d':'#26384b']));
 }
 texture(ctx,w*.962,h*.962);
 pinCorner(ctx,p,w,h);
 // Turn the lettering toward the unrotated map on near-square processors.
 // On elongated packages keep it on the long axis, with a readable baseline.
 let a=soc?p.angleRad:(w<h?Math.PI/2:0);
 if(!soc&&Math.cos(a-p.angleRad)<-.0001)a+=Math.PI;
 ctx.rotate(a);
 const vertical=Math.abs(Math.sin(a))>.7,W=vertical?h:w,H=vertical?w:h;
 const ink=soc?'#b4b5b3':metal||flash?'#3a3c40':rf?'#dedbd0':'#bcbebd';
 if(soc){
  const wide=f[2].length>3,long=f[2].length===3;
  const size=m*(wide?.127:long?.145:.158);
  chipMark(ctx,-m*(wide?.233:long?.17:.135),-.004*m,size,ink);
  label(ctx,f[2],m*(wide?.095:long?.092:.083),-.002*m,size*1.05,m*(wide?.474:long?.31:.259),ink,650);
  label(ctx,f[3],0,H*.376,m*.048,W*.62,ink);
 }else{
  const value=engraving(p,name);
  const code=value&&!/^(-|N\/?A|NONE|UNKNOWN|NO[_ ]STUFF|TBD)$/i.test(value)?value:'';
  if(twelve&&markTwelve(ctx,p.sourceBoardId,name,W,H,code,ink)){ctx.restore();return}
  const title=flash?'NAND':code||name;
  const lines=title.length>14&&title.includes('-')?[title.slice(0,title.indexOf('-')),title.slice(title.indexOf('-')+1)]:[title];
  const big=p.pins.length>74&&(twelve||/^iphone-(?:1[3-7]|se-)/.test(p.sourceBoardId));
  const point=Math.min(H*(big?.107:.173),W*.72/Math.max(...lines.map(v=>v.length),4)*1.62);
  const sub=flash?code||name:code&&name!==code?name:'';
  const gap=point*1.24,offset=-(lines.length-1)*gap/2-(sub?(big?.157:.095)*H:0);
  lines.forEach((line,i)=>label(ctx,line,0,offset+gap*i,point,W*.74,ink,big?450:550));
  if(sub)label(ctx,sub,0,Math.max(H*(big?.337:.182),offset+gap*lines.length),Math.min(H*(big?.059:.101),W*1.17/sub.length),W*.694,metal||flash?'#575952':'#a5a9ae');
 }
 ctx.restore();
}
function passive(ctx,p,px){
 const [w,h]=p.size,r=Math.min(h*.092,w*.052),cap=p.kind==='capacitor',coil=p.kind==='inductor';
 const base=p.coating||(cap?variant(p,['#99815b','#c3a47b','#a98e64','#ba9e75']):coil?'#53585e':'#343638');
 if(px<4){ctx.fillStyle=base;ctx.fillRect(-w/2,-h/2,w,h);return}
 const high=cap?'#cfbca0':coil?'#81868a':'#5b6062',low=cap?'#705c45':'#252a2e';
 rect(ctx,0,0,w,h,r,ramp(ctx,0,-h*.5,0,h*.5,[high,base,base,low]));
 const tip=Math.min(w*(coil?.16:.206),h*.49);
 const silver=ramp(ctx,0,-h*.5,0,h*.5,['#adaeac','#f8f7f0','#c0c1bf','#e5e5e1','#929699']);
 for(const k of sides)rect(ctx,k*(w-tip)*.5,0,tip,h,r*.9,silver);
 if(p.packageStyle==='power-inductor'){
  rect(ctx,0,0,w*.904,h*.95,r*1.25,ramp(ctx,-w*.4,-h*.5,w*.4,h*.5,['#878a88','#5e6163','#4b5056']));
  rect(ctx,0,0,w*.751,h*.814,r,'#606466');
 }
}
function profileParts(p){
 const layers=[],a=p.angleRad;
 const build=detailed(p)?buildDetail:window.NexoConnectors112.build;
 build({plan:p,pins:p.pins,unit:p.socket?.unitsPerMm,length:p.size[0],width:p.size[1],h:p.heightMm,base:0,
  cx:p.center[0],cy:p.center[1],cos:Math.cos(a),sin:Math.sin(a),
   part:(shape,mat,color,x,y,w,h,t,z,hi,id,tilt=0)=>layers.push({shape,mat,color,x,y,w,h,tilt,top:z+t})});
 return layers.sort((a,b)=>a.top-b.top);
}
function assemblyDrawing(ctx,p,parts,px){
 const [w,h]=p.size;
 if(px<4){rect(ctx,0,0,w,h,0,p.kind==='capacitor'?'#bca47e':'#464954');return}
 for(const s of parts){
  if(p.bodyProfile&&s.shape==='ic'){
   ctx.beginPath();
   for(const [i,[x,y]] of p.bodyProfile.entries())ctx[i?'lineTo':'moveTo'](x*w,-y*h);
   ctx.closePath();ctx.fillStyle=s.color;ctx.fill();continue;
  }
  if(s.shape.startsWith('sim-')){
   ctx.beginPath();
   for(const path of simProfile(p.reverse,p.simFamily)){
    for(const [i,[x,y]] of path.entries())ctx[i?'lineTo':'moveTo'](x*w,-y*h);
    ctx.closePath();
   }
   ctx.fillStyle=ramp(ctx,-w*.37,-h*.51,w*.44,h*.50,['#9c9f9e','#dadad4','#c6c5bd','#e4e1d7','#a8a9a6']);
   ctx.fill('evenodd');
   continue;
  }
  const metal=s.mat==='metal'||s.mat==='contact';
  const color=px<13?s.color:ramp(ctx,s.x,-s.y-s.h*.5,s.x,-s.y+s.h*.5,
   metal?[s.color,s.mat==='metal'?'#faf8ec':'#ffe4a2',s.color,'#9c988b']:
   [s.mat==='ceramic'?'#e0ca9e':'#676977',s.color,s.color,s.mat==='ceramic'?'#927a54':'#262936']);
  if(s.shape==='rfRing'||s.shape==='rfPin'){
   ctx.beginPath();ctx.arc(s.x,-s.y,s.w*.5,0,TAU);
   if(s.shape==='rfRing'){ctx.moveTo(s.x+s.w*.37,-s.y);ctx.arc(s.x,-s.y,s.w*.37,0,TAU)}
   ctx.fillStyle=color;ctx.fill('evenodd');
  }else if(s.tilt){
   ctx.save();ctx.translate(s.x,-s.y);ctx.rotate(-s.tilt);
   rect(ctx,0,0,s.w,s.h,Math.min(s.w,s.h)*.12,s.color);ctx.restore();
  }else rect(ctx,s.x,-s.y,s.w,s.h,Math.min(s.w,s.h)*.12,color);
 }
}
function sockets(ctx,p,parts,px){
 const [w,h]=p.size;
 if(!parts){
  // Other legacy sockets keep their own spacing and mounting tab positions.
  const turn=w<h?Math.PI/2:0,L=Math.max(w,h),W=Math.min(w,h),a=turn+p.angleRad;
  ctx.rotate(-turn);
  rect(ctx,0,0,L,W*.864,W*.053,'#222630');
  rect(ctx,0,0,L*.924,W*.672,W*.04,'#0f121a');
  rect(ctx,0,0,L*.803,W*.167,W*.035,'#333541');
  const pads=window.NexoConnectors112.localPads(p.pins,...p.center,Math.cos(a),Math.sin(a));
  const sizes=pads.map(pt=>pt.w).sort((a,b)=>a-b),cut=sizes[Math.floor(sizes.length/2)]*1.6;
  const gold=ramp(ctx,0,-W*.35,0,W*.35,['#b48447','#f3d389','#e8bb61','#ffe6a4','#b58142']);
  for(const pad of pads){
   const anchor=pad.w>cut||Math.abs(pad.y)<W*.18;
   const wide=clamp(pad.w*.79,W*.024,W*.315);
   rect(ctx,pad.x,-pad.y,wide,pad.d*.8,wide*.13,anchor?'#bebdb7':'#e2be75');
   if(!anchor)rect(ctx,pad.x,-Math.sign(pad.y)*W*.217,wide,W*.236,wide*.21,gold);
  }
  return;
 }
 for(const s of parts){
  const metal=s.mat==='contact',silvery=s.color==='#c9c8c1'||s.color==='#b8b9b8',r=Math.min(s.w,s.h);
  const tone=px<27?s.color:ramp(ctx,s.x,-s.y-s.h*.5,s.x,-s.y+s.h*.5,
    metal?[s.color,silvery?'#fffef3':'#ffdf9a',s.color,silvery?'#989da1':'#ac7838']:
    ['#424550',s.color,s.color,'#171a22']);
  rect(ctx,s.x,-s.y,s.w,s.h,r*(s.shape.startsWith('spring')?.29:.083),tone);
 }
}
function clipBounds(ctx){
 const inverse=ctx.getTransform().inverse(),xs=[],ys=[];
 for(const x of [0,ctx.canvas.width])for(const y of [0,ctx.canvas.height]){
  xs.push(x*inverse.a+y*inverse.c+inverse.e);ys.push(x*inverse.b+y*inverse.d+inverse.f);
 }
 return [Math.min(...xs),Math.min(...ys),Math.max(...xs),Math.max(...ys)];
}
// Use board coordinates after a face edit. The separately drawn Wi-Fi
// module is a 2D detail. Its ball-grid underside stays pad-only, and no
// module plan is ever passed to the mounted-component planner.
function illustration(data,c,id){
 const pins=c.pins.map(i=>data.pins[i]).filter(Boolean);
 const geometry=window.Nexo3DMounted94.orientedBounds(c,pins,true);
 if(!geometry)return;
 return {...geometry,pins,componentId:c.id,sourceBoardId:id,sourceName:c.name,kind:'ic',name:c.name};
}
function wifiDrawing(data,id){
 const pair=window.NexoBoardFaces95?.wifi(data);
 if(!pair||pair.only&&!pair.illustrate)return [];
 const parts=[],large=/^iphone-15-pro/.test(id);
 for(const c of data.components){
  if(String(c.view)!==pair.faces[0]||c.pins.length<2||c.populated===false||c.omit||c.noStuff||c.dnp)continue;
  // The 14 and 15 files can append the module suffix twice.
  const n=c.name.replace(/_1_1$/,'_1');
  if(large){
   // The 547-pad version has its own drawing and different unoccupied lands.
   if(n==='X1041')continue;
   const p=illustration(data,c,id);
   if(!p)continue;
   if(p.pins.length===2){
    p.kind=/^X10(?:0[789]|18|26|27|32|34|36|39|42|49|50|51|54|55)$/.test(n)?'capacitor':'passive';
    if(/^X10(?:01|12|22|28|38|43|45|58)$/.test(n))p.coating='#3865bb';
    else if(p.kind==='passive'&&!/^X10(?:05|06|10|15|16|17|19|24|35|47|53)$/.test(n))p.coating='#b8b8be';
   }else if(p.pins.length===4){
    p.kind='passive';p.coating=n==='X1060'?'#d5ccbb':n==='X1056'?'#898a83':'#35343d';
   }
   parts.push(p);
   continue;
  }
  if(/^X10(?:18|19|22|40|44|49|51)_1$/.test(n))continue;
  const p=illustration(data,c,id);
  if(!p)continue;
  if(p.pins.length===2){
   p.kind=/^X10(?:04|05|10|20|21|26|28|39|41|42|46|48|50|54|62|66)_1$/.test(n)||
    n==='X1003_1'&&!id.startsWith('iphone-12-')?'capacitor':'resistor';
   if(n==='X1029_1'||n==='X1043_1')p.coating='#3865bb';
   if(/^X10(?:12|23|36|56|57)_1$/.test(n))p.coating='#949ba5';
  }else if(p.pins.length===4){
   p.kind='passive';p.coating=n==='X1070_1'?'#d7ccad':'#35343d';
  }
  parts.push(p);
 }
 return parts;
}
// Only the inspected lids are drawn procedurally on mixed maps.
// The pad-only sites, edges and all other components retain their original
// artwork. Each new lid is clipped to the actual footprint, including cutouts.
export async function registeredLids(data,id,paths){
 const refs=lidReferences(data);
 if(!refs)return;
 await import('./board-3d-mounted94.js?v=115');
 const parts=[];
 for(const c of data.components){
  if(!refs.has(c.name)||c.pins.length<3||c.populated===false||c.omit||c.noStuff||c.dnp)continue;
  const clip=paths.get(c.id);
  if(!clip?.hasArea)continue;
  const plan=illustration(data,c,id);
  if(plan)parts.push({plan,clip:clip.area});
 }
 if(!parts.length)return;
 return {
  count:parts.length,
  draw(ctx){
   const [x0,y0,x1,y1]=clipBounds(ctx);
   for(const {plan:p,clip} of parts){
    const [a,b,c,d]=p.bbox;
    if(a>x1||c<x0||b>y1||d<y0)continue;
    ctx.save();ctx.clip(clip);ctx.translate(...p.center);ctx.rotate(p.angleRad);ctx.scale(1,-1);
    ctx.fillStyle='#282c32';ctx.fillRect(-p.size[0]*.51,-p.size[1]*.51,p.size[0]*1.02,p.size[1]*1.02);
    paintLid(ctx,p);ctx.restore();
   }
  }
 };
}
export async function drawingsFor(data,id){
 const separate=window.NexoBoardFaces95?.wifi(data)?.illustrate;
 const [meta]=await Promise.all([separate?null:loadAssembly(),import('./board-3d-mounted94.js?v=115')]);
 let plans;
 if(separate){
  // Use each footprint's own axes. X1057 and U1062 are slightly offset
  // from the auxiliary panel of the motherboard file.
  plans=wifiDrawing(data,id);
 }else{
  const result=window.Nexo3DMounted94.plan(data,null,meta.catalog,{boardId:id,sourceBoardId:id,evidence:meta.evidence});
  // Show the components underneath a stacked SIM reader in the flat view.
  plans=result.plans.filter(p=>!p.coversChips&&(detailed(p)||['capacitor','resistor','inductor','ic','fpc'].includes(p.kind)));
  if(window.NexoTwelve114?.profile(data)||window.NexoSeries115?.profile(data))plans.push(...wifiDrawing(data,id));
 }
 if(!plans.length)throw Error('Não há peças identificadas neste mapa.');
 const profiles=new Map(plans.filter(p=>p.socket||detailed(p)).map(p=>[p,profileParts(p)]));
 return {
  count:plans.length,
  draw(ctx){
   const [x0,y0,x1,y1]=clipBounds(ctx),m=ctx.getTransform(),scale=Math.hypot(m.a,m.b);
   for(const p of plans){
    const [left,bottom,right,top]=p.bbox;
    if(left>x1||right<x0||bottom>y1||top<y0)continue;
    const px=scale*Math.max(...p.size);
    ctx.save();ctx.translate(...p.center);ctx.rotate(p.angleRad);ctx.scale(1,-1);
    if(detailed(p))assemblyDrawing(ctx,p,profiles.get(p),px);
    else if(p.kind==='ic')paintLid(ctx,p);
    else if(p.kind==='fpc')sockets(ctx,p,profiles.get(p),px);
    else passive(ctx,p,px);
    ctx.restore();
   }
  }
 };
}
