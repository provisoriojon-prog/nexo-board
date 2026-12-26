(() => {
 'use strict';
 const $=id=>document.getElementById(id),workspace=$('workspace'),small=matchMedia('(max-width:900px)'),desktop=matchMedia('(min-width:901px) and (pointer:fine)'),gap=8;
 const tabbar=document.querySelector('.document-toolbar'),tabs=$('documentTabs'),leftRow=document.querySelector('.device-search-row'),rightMenu=document.querySelector('#inspector>.tool-menu');
 const min={left:150,right:150},handles={left:$('leftPanelResize'),right:$('rightPanelResize')};
 let widths={left:220,right:320},drag=null,pending=null,tick=0;
 try{const saved=JSON.parse(localStorage.getItem('jcid-panel-widths-v1'));for(const side of ['left','right'])if(Number.isFinite(saved?.[side]))widths[side]=Math.max(min[side],saved[side]);}catch{}
 // Keep the normal desktop widths unchanged when moving between screens.
 // The docked schematic has a separate width so a large PDF does not stretch
 // the component editor, and automatic widths follow the available space.
 const normal=widths,wideKey='nexo-wide-panels-v1',pdf=$('schematicPane');
 const preferences={};
 try{const saved=JSON.parse(localStorage.getItem(wideKey));for(const key of ['left','right','pdf'])if(Number.isFinite(saved?.[key]))preferences[key]=Math.max(150,saved[key]);}catch{}
 const wide=()=>document.documentElement.classList.contains('nexo-wide100');
 const slot=side=>side==='right'&&pdf&&!pdf.hidden&&!pdf.classList.contains('floating')?'pdf':side;
 const reserve=()=>wide()?Math.max(1200,Math.min(1560,Math.round(total()*.46))):gap;
 function profile(){
  if(!wide()){widths=normal;return;}
  const w=total(),right=slot('right');
  const fit=(ratio,min,max)=>Math.round(Math.max(min,Math.min(max,w*ratio)));
  widths={left:preferences.left??fit(.095,245,425),
    right:preferences[right]??(right==='pdf'?fit(.275,550,1500):fit(.16,410,720))};
 }
 const hidden=side=>workspace.classList.contains(side==='left'?'devices-hidden':'tools-hidden');
 // Saved widths represent usable panel content. Mobile may add a
 // safe-area gutter outside it; include that gutter only in layout arithmetic.
 const inset=side=>{
  if(!document.documentElement.classList.contains('nexo-mobile94'))return 0;
  const panel=side==='left'?document.querySelector('.device-sidebar'):$('inspector');
  if(!panel)return 0;
  const style=getComputedStyle(panel);
  return (parseFloat(style.paddingLeft)||0)+(parseFloat(style.paddingRight)||0);
 };
 const visible=side=>hidden(side)?parseFloat(getComputedStyle(workspace).getPropertyValue('--rail'))||0:widths[side]+inset(side);
 function dockControls(){
  // Reuse the real controls and their handlers; expanded panels retain their layout.
  for(const [side,id,home] of [['left','devicesButton',leftRow],['right','detailsButton',rightMenu]]){
   const button=$(id);if(!button||!home||!tabbar)return;
   const docked=(desktop.matches||document.documentElement.classList.contains('nexus-landscape91')||document.documentElement.classList.contains('nexo-mobile94'))&&hidden(side),host=docked?tabbar:home;
   button.classList.toggle('panel-tab-toggle',docked);
   if(button.parentElement!==host){
    const focused=document.activeElement===button;
    host.insertBefore(button,docked?(side==='left'?tabs:null):(side==='right'?home.firstChild:null));
    if(focused)button.focus({preventScroll:true});
   }
  }
 }
 const total=()=>workspace.getBoundingClientRect().width;
 const limit=side=>Math.max(min[side],total()-visible(side==='left'?'right':'left')-reserve()-inset(side));
 function save(){try{if(wide())localStorage.setItem(wideKey,JSON.stringify(preferences));else localStorage.setItem('jcid-panel-widths-v1',JSON.stringify(normal));}catch{}}
 function render(){
  dockControls();
  if(small.matches)return;
  profile();
  const room=total()-reserve();
  if(visible('left')+visible('right')>room){
   for(const side of ['right','left'])if(!hidden(side))widths[side]=Math.max(min[side],Math.min(widths[side],room-visible(side==='left'?'right':'left')-inset(side)));
  }
  workspace.style.setProperty('--left-panel',widths.left+'px');workspace.style.setProperty('--right-panel',widths.right+'px');
  handles.left.style.left=(visible('left')-3)+'px';handles.right.style.right=(visible('right')-3)+'px';
  for(const side of ['left','right']){const h=handles[side];h.hidden=hidden(side);h.setAttribute('aria-valuemin',String(min[side]));h.setAttribute('aria-valuemax',String(Math.round(limit(side))));h.setAttribute('aria-valuenow',String(Math.round(widths[side])));}
 }
 function resize(side,value){widths[side]=Math.round(Math.max(min[side],Math.min(limit(side),value)));if(wide())preferences[slot(side)]=widths[side];render();}
 function applyPending(){tick=0;if(pending){resize(pending.side,pending.value);pending=null;}}
 function end(){if(!drag)return;applyPending();const d=drag;drag=null;const h=handles[d.side];if(h.hasPointerCapture(d.id))h.releasePointerCapture(d.id);h.classList.remove('dragging');workspace.classList.remove('panels-resizing');save();}
 for(const [side,h] of Object.entries(handles)){
  h.addEventListener('pointerdown',e=>{if(e.button!==0||small.matches)return;e.preventDefault();h.focus({preventScroll:true});drag={side,id:e.pointerId,x:e.clientX,width:widths[side]};h.setPointerCapture(e.pointerId);h.classList.add('dragging');workspace.classList.add('panels-resizing');});
  h.addEventListener('pointermove',e=>{if(!drag||drag.side!==side||drag.id!==e.pointerId)return;pending={side,value:drag.width+(e.clientX-drag.x)*(side==='left'?1:-1)};if(!tick)tick=requestAnimationFrame(applyPending);});
  for(const name of ['pointerup','pointercancel','lostpointercapture'])h.addEventListener(name,end);
  h.addEventListener('keydown',e=>{let value=widths[side],step=e.shiftKey?50:10;if(e.key==='ArrowLeft')value-=side==='left'?step:-step;else if(e.key==='ArrowRight')value+=side==='left'?step:-step;else if(e.key==='Home')value=min[side];else if(e.key==='End')value=limit(side);else return;e.preventDefault();e.stopPropagation();resize(side,value);save();});
 }
 window.addEventListener('nexo:wide-change',()=>{end();render();});
 if(pdf)new MutationObserver(()=>{if(wide())render();}).observe(pdf,{attributes:true,attributeFilter:['hidden','class']});
 new ResizeObserver(render).observe(workspace);window.addEventListener('jcid:panels',render);window.addEventListener('nexus:mobile-scale',()=>{end();render();});window.addEventListener('nexo:pwa-mode',()=>{end();render();});small.addEventListener('change',()=>{end();render();});desktop.addEventListener('change',render);document.addEventListener('DOMContentLoaded',render,{once:true});render();
})();
