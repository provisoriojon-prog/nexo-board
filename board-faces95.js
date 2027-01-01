/* Independent, non-destructive visibility of physical map faces. */
(function(root){
 'use strict';
 const own=(o,k)=>Object.prototype.hasOwnProperty.call(o||{},k), cache=new WeakMap();
 const boxValid=b=>Array.isArray(b)&&b.length===4&&b.every(Number.isFinite);
 function inPolygon(x,y,points){let inside=false;for(let i=0,j=points.length-1;i<points.length;j=i++){const a=points[j],b=points[i];if((a[1]>y)!==(b[1]>y)&&x<(b[0]-a[0])*(y-a[1])/(b[1]-a[1])+a[0])inside=!inside;}return inside;}
 function prepare(data){
  if(cache.has(data))return cache.get(data);
  const boards=(data.boards||[]).filter(b=>boxValid(b.bbox)),ids=new Set(boards.map(b=>String(b.id))),meta=data.nexusGeometry?.owners||{},components=new Map(),pins=new Map(),tracks=new WeakMap();
  function resolve(x,y){if(!Number.isFinite(x)||!Number.isFinite(y))return null;const found=boards.filter(b=>x>=b.bbox[0]&&x<=b.bbox[2]&&y>=b.bbox[1]&&y<=b.bbox[3]);if(found.length===1)return String(found[0].id);if(found.length>1){const exact=found.filter(b=>inPolygon(x,y,b.points||[]));return exact.length===1?String(exact[0].id):null;}const nearest=boards.map(b=>({id:String(b.id),distance:Math.hypot(Math.max(b.bbox[0]-x,0,x-b.bbox[2]),Math.max(b.bbox[1]-y,0,y-b.bbox[3]))})).sort((a,b)=>a.distance-b.distance);return nearest.length&&(nearest.length===1||nearest[1].distance-nearest[0].distance>1e-6)?nearest[0].id:null;}
  const explicit=(dict,id)=>own(dict,id)?(dict[id]!==null&&ids.has(String(dict[id]))?String(dict[id]):null):undefined;
  for(const c of data.components||[]){const saved=explicit(meta.components,c.id);components.set(c.id,saved!==undefined?saved:ids.has(String(c.view))?String(c.view):root.NexoTwelve114?.ringFace(data,c)??root.NexoSeries115?.ringFace(data,c)??resolve(c.x,c.y));}
  for(const p of data.pins||[]){const saved=explicit(meta.pins,p.id);pins.set(p.id,saved!==undefined?saved:components.has(p.part)?components.get(p.part):resolve(p.x,p.y));}
  for(const layer of data.layers||[])for(const kind of ['segments','arcs'])for(const [index,raw]of(layer[kind]||[]).entries()){
   let saved=explicit(meta[kind]?.[layer.id],index);if(saved===undefined){let x,y;if(kind==='arcs'){const a=Math.atan2(raw[3]-raw[1],raw[2]-raw[0]),end=Math.atan2(raw[5]-raw[1],raw[4]-raw[0]),delta=((end-a+Math.PI*3)%(Math.PI*2))-Math.PI;x=raw[0]+raw[6]*Math.cos(a+delta/2);y=raw[1]+raw[6]*Math.sin(a+delta/2);}else{x=(raw[0]+raw[2])/2;y=(raw[1]+raw[3])/2;}saved=resolve(x,y);}tracks.set(raw,saved);
  }
  const result={components,pins,tracks};cache.set(data,result);return result;
 }
 function letter(index){let value=index+1,label='';while(value){value--;label=String.fromCharCode(65+value%26)+label;value=Math.floor(value/26);}return label;}
 // A separate two-sided Wi-Fi drawing is included above the motherboard
 // on these maps. Identify it by BOTH component matrices and the population
 // of each side. Do not hide the soldered IC on the actual logic/RF board.
 // Keep the manufacturer's solder grid independent from the old illustrations.
 // Exact source and image identities protect imports and replacement photos.
 const wifiArtwork=new Map([
  ['12-mini-wifi_chip',['d604b001e5df20e016a9e0c8344067c71c68c9d02324ced9bc584e13e4d2d211','2d17d384a953']],
  ['12-wifi_chip',['6fd846823c81783b2e28fe65d863574b3baa77c86282df57aaf3da9126e4b1e9','ada279028300']],
  ['12-pro-wifi_chip',['6fd846823c81783b2e28fe65d863574b3baa77c86282df57aaf3da9126e4b1e9','2d17d384a953']],
  ['12-pro-max-wifi_chip',['87ceb7aab4b6b557fa0b0a1e22e8f3143fccfae6f308475c34f4327abc12e98c','2d17d384a953']],
  ['13-mini-wifi_chip',['d4c1cfcaac215e1f4b7db617293f6144a1e6e4e820bc00f9db598c7903dc31d9','ada279028300']],
  ['13-wifi_chip',['b1c1a252edadf7f314320e572ec82ffe98456bb25684195477548cb660ed8d74','ed35bfbc7a40']],
  ['13-pro-wifi_chip',['b1a846234056098c1aecba1555bc969c2bbb09f723939e8cd194261d677e93e5','ada279028300']],
  ['13-pro-max-wifi_chip',['4d084ba0266043d9a928393e9dc5d5b56008029111961d2c7daf91fa01f7ddef','ada279028300']],
  ['14-wifi_chip',['c85ee61a645194c6bd9659011c578894668168707e5df8ea2b088a4760fed57e','a8e828fcc861']],
  ['14-plus-wifi_chip',['c85ee61a645194c6bd9659011c578894668168707e5df8ea2b088a4760fed57e','87fc471810bf']],
  ['14-pro-wifi_chip',['15a7f38c1ccece3769e08cd000be13f78d41152554e0d5e24a63642801f27cf9','87fc471810bf']],
  ['14-pro-max-wifi_chip',['15a7f38c1ccece3769e08cd000be13f78d41152554e0d5e24a63642801f27cf9','00863e1632ba']],
  ['15-wifi_chip',['c76d2151df0dbfa59f14ff0055bde0b3f918cd835a1c0009be91cc682be8bf5a','2f2826c70d84']],
  ['15-plus-wifi_chip',['c76d2151df0dbfa59f14ff0055bde0b3f918cd835a1c0009be91cc682be8bf5a','4a37899e0b78']],
  ['15-pro-wifi_chip',['31182eca61697f7e64256220a19981866a1842e575e7ae873719f69396cf27f0',null]],
  ['15-pro-wifi_chip-usa',['8e797679f8f089168f5f8d60b62d610102318b414ce16387a24dde52d12a38c8','a2e5226bcb48']],
  ['15-pro-max-wifi_chip',['31182eca61697f7e64256220a19981866a1842e575e7ae873719f69396cf27f0',null]],
  ['15-pro-max-wifi_chip-usa',['8e797679f8f089168f5f8d60b62d610102318b414ce16387a24dde52d12a38c8','3b4b6453318f']]
 ]);
 const wifiCache=new WeakMap();
 function wifi(data){
  if(!data||data.nexusComposition)return;
  if(wifiCache.has(data))return wifiCache.get(data);
  const id=data.nexusSourceItemId||data.sourceItemId||data.id||'';
  const only=/-wifi_chip(?:-usa)?$/.test(id);
  if(!/^iphone-1[2-5](?:-mini|-plus|-pro(?:-max)?)?-(?:motherboard(?:-(?:variant-2|(?:readings|revision)-[a-f0-9]{8}))?|wifi_chip(?:-usa)?)$/.test(id)||
     data.boards?.length!==(only?2:6)||!data.source?.sha256)return;
  const large=/^iphone-15-pro/.test(id);
  const match=(name,size)=>data.components.find(c=>c.name===name&&c.pins?.length===size);
  const top=large?match('U1063',547):match('U1000_1',528);
  const base=large?match('U_WLAN_W1',240):match('U_WLAN_W_2',210);
  if(!top||!base)return;
  const faces=[top,base].map(c=>String(c.view)),all=data.boards.map(b=>String(b.id));
  if(faces[0]===faces[1]||!faces.every(id=>all.includes(id))||
     data.components.filter(c=>String(c.view)===faces[0]).length!==(large?72:68)||
     data.components.filter(c=>String(c.view)===faces[1]).length!==1)return;
  const main=all.filter(id=>!faces.includes(id));
  const reference=only&&wifiArtwork.get(id.slice(7));
  const illustrate=!!reference&&data.source.sha256===reference[0]&&
    (reference[1]?(globalThis.NexoArtwork115?.reference(data)??data.imageSource)==='board-images/'+reference[1]+'.jpg':!data.imageSource);
  const mode=Object.freeze({only,illustrate,faces:Object.freeze(faces),main:Object.freeze(main),
   shown:ids=>only||!ids||ids.some(id=>faces.includes(String(id)))});
  wifiCache.set(data,mode);
  return mode;
 }
 function create(data){
  const boards=data.boards||[],attached=root.NexoSeries115?.detailOwners(data);
  const ids=new Set(boards.map(b=>String(b.id)).filter(id=>!attached?.has(id)));
  let selected=null,owners=null;
  const map=wifi(data),pair=map&&!map.only?map:null;
  if(pair){selected=new Set(pair.main);owners=prepare(data);}
  const allowed=id=>selected===null||id!==null&&id!==undefined&&selected.has(attached?.get(String(id))??String(id));
  function set(value){if(pair&&value==null)value=pair.main;const next=value==null?null:new Set((Array.isArray(value)?value:[]).map(String).filter(id=>ids.has(id)));if(next&&!next.size)return false;const normalized=next?.size===ids.size?null:next,old=get();selected=normalized;if(selected&&!owners)owners=prepare(data);return JSON.stringify(old)!==JSON.stringify(get());}
  function get(){return selected?[...ids].filter(id=>selected.has(id)):pair?[...ids]:null;}
  function list(){
   const source=pair?[...pair.main,...(pair.shown(get())?pair.faces:[])]:[...ids];
   return source.map((id,i)=>{
    const b=boards.find(b=>String(b.id)===id),extra=pair?.faces.indexOf(id)??-1;
    return {id,label:letter(i),title:extra>=0?'Módulo Wi-Fi · '+(extra+1):b.label||'Face '+letter(i),selected:allowed(id)};
   });
  }
  return Object.freeze({set,get,pinBoard:p=>(owners||=prepare(data)).pins.get(p.id),trackBoard:t=>(owners||=prepare(data)).tracks.get(t.raw),key:()=>get()?.join(',')||'all',active:()=>selected!==null,board:id=>allowed(id),component:id=>selected===null||allowed(owners.components.get(id)),pin:p=>selected===null||!!p&&allowed(owners.pins.get(p.id)),track:t=>selected===null||!!t&&allowed(owners.tracks.get(t.raw)),bounds:()=>selected?boards.filter(b=>allowed(b.id)).map(b=>b.bbox).reduce((a,b)=>[Math.min(a[0],b[0]),Math.min(a[1],b[1]),Math.max(a[2],b[2]),Math.max(a[3],b[3])]):data.bounds.slice(),list});
 }
 root.NexoBoardFaces95=Object.freeze({create,wifi});
 if(!root.document)return;
 function mount(){
  const panel=document.getElementById('nexusToolbar-display'),after=document.getElementById('netNamesButton');if(!panel||!after||document.getElementById('boardFacesButton'))return;
  const button=document.createElement('button');button.type='button';button.id='boardFacesButton';button.className='ribbon-button board-controls';button.title='Escolher as faces visíveis no mapa';button.setAttribute('aria-haspopup','dialog');button.setAttribute('aria-expanded','false');button.setAttribute('aria-controls','boardFacesPopover');button.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 5h8v14H3zM14 5h7v14h-7zM6 9h2m-2 6h2m9-6h1m-1 6h1"/></svg><span>Faces</span>';after.after(button);
  const popup=document.createElement('div');popup.id='boardFacesPopover';popup.className='board-faces-popover';popup.hidden=true;popup.setAttribute('role','dialog');popup.setAttribute('aria-label','Faces visíveis no mapa');document.body.append(popup);
  const view=()=>root.JCIDBoardView;
  const wifiButton=document.createElement('button');
  wifiButton.id='boardWifiButton';wifiButton.type='button';wifiButton.hidden=true;
  wifiButton.className='ribbon-button board-controls';
  wifiButton.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="4" width="16" height="16" rx="2"/><path d="M8 2v2m4-2v2m4-2v2M8 20v2m4-2v2m4-2v2M2 8h2m-2 4h2m-2 4h2m16-8h2m-2 4h2m-2 4h2M7 10a8 8 0 0 1 10 0m-8 3a5 5 0 0 1 6 0M12 16h.01"/></svg><span>Wi-Fi</span>';
  button.after(wifiButton);
  wifiButton.addEventListener('click',()=>{
   const map=wifi(root.JCID_BOARD),v=view();
   if(!map||map.only||!v)return;
   close();root.Nexo3D93?.close();
   const ids=v.getVisibleFaces(),primary=ids.filter(id=>map.main.includes(id));
   v.setVisibleFaces(map.shown(ids)?(primary.length?primary:map.main):[...primary,...map.faces]);
  });
  function wifiState(busy){
   const map=wifi(root.JCID_BOARD);
   wifiButton.hidden=!map||map.only;wifiButton.disabled=busy;
   if(wifiButton.hidden)return;
   const shown=map.shown(view()?.getVisibleFaces?.());
   wifiButton.setAttribute('aria-pressed',String(shown));
   wifiButton.setAttribute('aria-label','Módulo Wi-Fi');
   wifiButton.title=shown?'Ocultar o módulo Wi-Fi e liberar o 3D':'Mostrar o módulo Wi-Fi no mapa 2D';
  }
  function position(){if(popup.hidden)return;const r=button.getBoundingClientRect(),width=popup.offsetWidth;popup.style.left=Math.max(6,Math.min(r.left,document.documentElement.clientWidth-width-6))+'px';popup.style.top=Math.min(r.bottom+5,Math.max(6,innerHeight-popup.offsetHeight-6))+'px';}
  function close(){popup.hidden=true;button.setAttribute('aria-expanded','false');}
  function sync(){const faces=view()?.getFaces?.()||[],busy=document.body.classList.contains('source-mode')||document.body.classList.contains('board-loading');wifiState(busy);button.disabled=busy||faces.length<2;const filtered=faces.some(f=>!f.selected);button.classList.toggle('faces-filtered',filtered);button.setAttribute('aria-label',filtered?'Faces: '+faces.filter(f=>f.selected).map(f=>f.label).join(', '):'Faces: todas');if(button.disabled)close();if(popup.hidden)return;const focus=document.activeElement?.dataset.face;popup.replaceChildren();const all=document.createElement('button');all.type='button';all.className='board-faces-all';all.textContent='Todas';all.setAttribute('aria-pressed',String(!filtered));all.addEventListener('click',()=>view()?.setVisibleFaces?.(faces.map(f=>f.id)));popup.append(all);const grid=document.createElement('div');grid.className='board-faces-grid';for(const face of faces){const label=document.createElement('label');label.title=face.title;const input=document.createElement('input');input.type='checkbox';input.dataset.face=face.id;input.checked=face.selected;input.disabled=face.selected&&faces.filter(f=>f.selected).length===1;input.setAttribute('aria-label','Face '+face.label+' · '+face.title);input.addEventListener('change',()=>{const ids=faces.filter(f=>f.id===face.id?input.checked:f.selected).map(f=>f.id);view()?.setVisibleFaces?.(ids);});const text=document.createElement('span');text.textContent=face.label;label.append(input,text);grid.append(label);}popup.append(grid);if(focus!==undefined)[...popup.querySelectorAll('input')].find(input=>input.dataset.face===focus)?.focus({preventScroll:true});position();}
  button.addEventListener('click',()=>{if(!popup.hidden){close();return;}root.Nexo3D93?.close();popup.hidden=false;button.setAttribute('aria-expanded','true');sync();});
  document.addEventListener('pointerdown',event=>{if(!popup.hidden&&!popup.contains(event.target)&&!button.contains(event.target))close();});document.addEventListener('keydown',event=>{if(event.key==='Escape'&&!popup.hidden){close();button.focus({preventScroll:true});event.preventDefault();}});
  for(const event of ['jcid:faceschange','jcid:document','jcid:boardloadstate'])root.addEventListener(event,sync);root.addEventListener('resize',position);root.addEventListener('nexus:toolbar',()=>{if(panel.hidden)close();else position();});new MutationObserver(sync).observe(document.body,{attributes:true,attributeFilter:['class']});sync();root.dispatchEvent(new CustomEvent('nexus:toolbar'));
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',mount,{once:true});else mount();
})(typeof window!=='undefined'?window:globalThis);
