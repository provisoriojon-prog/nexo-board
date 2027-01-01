/* Public file list, shared by the desktop library and imported mobile catalogs.
   These six pairs have the same component, pin, net and layer data. A different
   geometry, region or modem is a separate board, never a readings update. */
(function(root){
 'use strict';
 const releases=new Map([
  ['iphone-8-plus','6122994c'],['iphone-xs-max','82b3e943'],
  ['iphone-13-pro','33dbcecd'],['iphone-15-plus','ba4fbcdd'],
  ['iphone-16e','0d83011a'],['iphone-16','aeb34082']
 ].map(([model,hash])=>[model+'-motherboard-readings-'+hash,model+'-motherboard']));
 const xr='iphone-xr-motherboard',alternate=xr+'-layout-ab';
 const isMap=item=>item.interactive_map_ready&&item.board_data&&!item.nexus_document&&!item.nexus_root;
 function usePrimary(models){
  const items=models?.find(m=>m.id==='iphone-xr')?.children||[];
  return !items.some(i=>i.id===alternate)||items.some(i=>i.id===xr&&isMap(i))&&!items.some(i=>i.id===alternate&&!isMap(i));
 }
 // The stock 17e cover lists the same files as the US drawing but has
 // no geometry. Keep the EVIP PCB separate, and never mask a personal map.
 const cover='iphone-17e-motherboard',standard=cover+'-usa';
 function hasStandard(items){
  const us=items?.find(t=>t.id===standard&&isMap(t));
  if(!us)return false;
  const item=items.find(t=>t.id===cover);
  return !item||item.category==='board_map'&&!item.interactive_map_ready&&
   !item.nexus_document&&!item.nexus_root&&!item.board_data&&!item.preview&&
   !item.original&&!item.schematic_id&&!item.viewer&&
   (!item.source_paths||Array.isArray(item.source_paths)&&item.source_paths.every(p=>us.source_paths?.includes(p)))&&
   (!item.available_files||Array.isArray(item.available_files)&&item.available_files.every(f=>
    Array.isArray(us.available_files)&&us.available_files.some(u=>u.path===f.path)));
 }
 function resolve(id){
  const models=root?.JCID_DEVICES?.models;
  if(id===cover&&hasStandard(models?.find(m=>m.id==='iphone-17e')?.children))return standard;
  return id===alternate&&usePrimary(models)?xr:releases.get(id)||id;
 }
 const auxiliary=id=>/^iphone-[a-z0-9-]+-component_images$/.test(id);
 const internal=item=>!item.interactive_map_ready&&!item.nexus_document&&!item.nexus_root&&
  (item.category==='bitmap_library'||auxiliary(item.id));
 const title=label=>label.replace(/\s*·\s*Leituras atualizadas\s*$/iu,'');
 function files(model){
  let items=model.children.filter(item=>!internal(item));
  if(model.id==='iphone-xr'&&items.some(i=>i.id===alternate&&isMap(i))){
   // Layout A/B has the same electrical content but different coordinates
   // and pad IDs. Keep a standalone legacy import usable under its own ID.
   items=usePrimary([model])?items.filter(i=>i.id!==alternate):
    items.map(i=>i.id===alternate?{...i,label:'Placa principal'}:i);
  }
  if(model.id==='iphone-17e'&&items.some(i=>i.id===cover)&&hasStandard(items)){
   const us=items.find(t=>t.id===standard);
   items=items.filter(t=>t!==us).map(t=>t.id===cover?us:t);
  }
  const updates=new Map();
  for(const item of items){
   const id=releases.get(item.id);
   if(id===model.id+'-motherboard'&&item.interactive_map_ready&&item.board_data&&!item.nexus_document&&!item.nexus_root)
    updates.set(id,item);
  }
  if(!updates.size)return items;
  // Keep the primary identity and its position, including on older synchronized
  // packages that contain the update before the primary or only the update.
  const children=[],present=new Set(items.map(item=>item.id));
  for(const item of items){
   const id=resolve(item.id),update=updates.get(id);
   if(!update){children.push(item);continue;}
   if(item===update&&present.has(id))continue;
   children.push({...update,id,label:title(item.label)});
  }
  return children;
 }
 function visible(catalog,registry){
  const models=catalog.models.map(model=>({...model,children:files(model)}));
  const primary=usePrimary(models);
  const redirect=hasStandard(models.find(m=>m.id==='iphone-17e')?.children);
  const link=id=>id===cover&&redirect?standard:id===alternate&&primary?xr:releases.get(id)||id;
  const documents=registry.documents.map(doc=>({
   ...doc,
   ...(doc.board_ids?{board_ids:[...new Set(doc.board_ids.map(link))]}:{}),
   ...(doc.scope_board_id?{scope_board_id:link(doc.scope_board_id)}:{})
  }));
  return {catalog:{...catalog,models},registry:{...registry,documents}};
 }
 // Old sessions may contain both tabs. Retain the selected tab's view and
 // per-board settings without writing back to the library or deleting files.
 function session(value){
  const desktop=value.desktop,active=desktop.activeItem;
  const tabs=desktop.tabs.filter(t=>!auxiliary(t?.itemId)).map(t=>({...t,itemId:resolve(t?.itemId)}));
  function remap(values){
   if(!values||typeof values!=='object')return values;
   const out={...values};
   for(const [from,to] of releases)if(Object.hasOwn(out,from)){
    if(!Object.hasOwn(out,to)||active===from)out[to]=out[from];
    delete out[from];
   }
   return out;
  }
  return {...value,desktop:{...desktop,tabs,activeItem:resolve(active)},boards:remap(value.boards),
   ui:{...value.ui,rffe:remap(value.ui?.rffe),i2c:remap(value.ui?.i2c)}};
 }
 const api=Object.freeze({visible,resolve,session});
 if(typeof module!=='undefined'&&module.exports)module.exports=api;
 if(!root)return;
 root.NexoFiles=api;
 // Also cover startup without IndexedDB or the optional library service.
 const first=visible(root.JCID_DEVICES,root.JCID_SCHEMATICS);
 root.JCID_DEVICES=first.catalog;
 root.JCID_SCHEMATICS=first.registry;
})(typeof window!=='undefined'?window:null);
