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
  for(const c of data.components||[]){const saved=explicit(meta.components,c.id);components.set(c.id,saved!==undefined?saved:ids.has(String(c.view))?String(c.view):resolve(c.x,c.y));}
  for(const p of data.pins||[]){const saved=explicit(meta.pins,p.id);pins.set(p.id,saved!==undefined?saved:components.has(p.part)?components.get(p.part):resolve(p.x,p.y));}
  for(const layer of data.layers||[])for(const kind of ['segments','arcs'])for(const [index,raw]of(layer[kind]||[]).entries()){
   let saved=explicit(meta[kind]?.[layer.id],index);if(saved===undefined){let x,y;if(kind==='arcs'){const a=Math.atan2(raw[3]-raw[1],raw[2]-raw[0]),end=Math.atan2(raw[5]-raw[1],raw[4]-raw[0]),delta=((end-a+Math.PI*3)%(Math.PI*2))-Math.PI;x=raw[0]+raw[6]*Math.cos(a+delta/2);y=raw[1]+raw[6]*Math.sin(a+delta/2);}else{x=(raw[0]+raw[2])/2;y=(raw[1]+raw[3])/2;}saved=resolve(x,y);}tracks.set(raw,saved);
  }
  const result={components,pins,tracks};cache.set(data,result);return result;
 }
 function letter(index){let value=index+1,label='';while(value){value--;label=String.fromCharCode(65+value%26)+label;value=Math.floor(value/26);}return label;}
 function create(data){
  const boards=data.boards||[],ids=new Set(boards.map(b=>String(b.id)));let selected=null,owners=null;
  const allowed=id=>selected===null||id!==null&&id!==undefined&&selected.has(String(id));
  function set(value){const next=value==null?null:new Set((Array.isArray(value)?value:[]).map(String).filter(id=>ids.has(id)));if(next&&!next.size)return false;const normalized=next?.size===ids.size?null:next,old=get();selected=normalized;if(selected&&!owners)owners=prepare(data);return JSON.stringify(old)!==JSON.stringify(get());}
  function get(){return selected?boards.map(b=>String(b.id)).filter(id=>selected.has(id)):null;}
  return Object.freeze({set,get,key:()=>get()?.join(',')||'all',active:()=>selected!==null,board:id=>allowed(id),component:id=>selected===null||allowed(owners.components.get(id)),pin:p=>selected===null||!!p&&allowed(owners.pins.get(p.id)),track:t=>selected===null||!!t&&allowed(owners.tracks.get(t.raw)),bounds:()=>selected?boards.filter(b=>allowed(b.id)).map(b=>b.bbox).reduce((a,b)=>[Math.min(a[0],b[0]),Math.min(a[1],b[1]),Math.max(a[2],b[2]),Math.max(a[3],b[3])]):data.bounds.slice(),list:()=>boards.map((b,i)=>({id:String(b.id),label:letter(i),title:b.label||'Face '+letter(i),selected:allowed(b.id)}))});
 }
 root.NexoBoardFaces95=Object.freeze({create});
 if(!root.document)return;
 function mount(){
  const panel=document.getElementById('nexusToolbar-display'),after=document.getElementById('netNamesButton');if(!panel||!after||document.getElementById('boardFacesButton'))return;
  const button=document.createElement('button');button.type='button';button.id='boardFacesButton';button.className='ribbon-button board-controls';button.title='Escolher as faces visíveis no mapa';button.setAttribute('aria-haspopup','dialog');button.setAttribute('aria-expanded','false');button.setAttribute('aria-controls','boardFacesPopover');button.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 5h8v14H3zM14 5h7v14h-7zM6 9h2m-2 6h2m9-6h1m-1 6h1"/></svg><span>Faces</span>';after.after(button);
  const popup=document.createElement('div');popup.id='boardFacesPopover';popup.className='board-faces-popover';popup.hidden=true;popup.setAttribute('role','dialog');popup.setAttribute('aria-label','Faces visíveis no mapa');document.body.append(popup);
  const view=()=>root.JCIDBoardView;
  function position(){if(popup.hidden)return;const r=button.getBoundingClientRect(),width=popup.offsetWidth;popup.style.left=Math.max(6,Math.min(r.left,document.documentElement.clientWidth-width-6))+'px';popup.style.top=Math.min(r.bottom+5,Math.max(6,innerHeight-popup.offsetHeight-6))+'px';}
  function close(){popup.hidden=true;button.setAttribute('aria-expanded','false');}
  function sync(){const faces=view()?.getFaces?.()||[],busy=document.body.classList.contains('source-mode')||document.body.classList.contains('board-loading');button.disabled=busy||faces.length<2;const filtered=!!view()?.getState?.().visibleFaces;button.classList.toggle('faces-filtered',filtered);button.setAttribute('aria-label',filtered?'Faces: '+faces.filter(f=>f.selected).map(f=>f.label).join(', '):'Faces: todas');if(button.disabled)close();if(popup.hidden)return;const focus=document.activeElement?.dataset.face;popup.replaceChildren();const all=document.createElement('button');all.type='button';all.className='board-faces-all';all.textContent='Todas';all.setAttribute('aria-pressed',String(!filtered));all.addEventListener('click',()=>view()?.setVisibleFaces?.(null));popup.append(all);const grid=document.createElement('div');grid.className='board-faces-grid';for(const face of faces){const label=document.createElement('label');label.title=face.title;const input=document.createElement('input');input.type='checkbox';input.dataset.face=face.id;input.checked=face.selected;input.disabled=face.selected&&faces.filter(f=>f.selected).length===1;input.setAttribute('aria-label','Face '+face.label+' · '+face.title);input.addEventListener('change',()=>{const ids=faces.filter(f=>f.id===face.id?input.checked:f.selected).map(f=>f.id);view()?.setVisibleFaces?.(ids);});const text=document.createElement('span');text.textContent=face.label;label.append(input,text);grid.append(label);}popup.append(grid);if(focus!==undefined)[...popup.querySelectorAll('input')].find(input=>input.dataset.face===focus)?.focus({preventScroll:true});position();}
  button.addEventListener('click',()=>{if(!popup.hidden){close();return;}root.Nexo3D93?.close();popup.hidden=false;button.setAttribute('aria-expanded','true');sync();});
  document.addEventListener('pointerdown',event=>{if(!popup.hidden&&!popup.contains(event.target)&&!button.contains(event.target))close();});document.addEventListener('keydown',event=>{if(event.key==='Escape'&&!popup.hidden){close();button.focus({preventScroll:true});event.preventDefault();}});
  for(const event of ['jcid:faceschange','jcid:document','jcid:boardloadstate'])root.addEventListener(event,sync);root.addEventListener('resize',position);root.addEventListener('nexus:toolbar',()=>{if(panel.hidden)close();else position();});new MutationObserver(sync).observe(document.body,{attributes:true,attributeFilter:['class']});sync();root.dispatchEvent(new CustomEvent('nexus:toolbar'));
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',mount,{once:true});else mount();
})(typeof window!=='undefined'?window:globalThis);
