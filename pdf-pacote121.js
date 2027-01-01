// As cópias de uma placa e da biblioteca completa usam os mesmos campos.
// A estrutura contém apenas os dados do documento escolhido, nunca o caderno.
export function serializarDetalhe(plan,read,study=false){
 if(!plan?.portableCover)return null;
 const image=([file,w,h])=>{
  if(!/^leitor121\/(?:foto|folha)-[a-f0-9]{16}\.webp$/.test(file))throw Error('Prévia inválida.');
  return [read(file,2100000),w,h];
 };
 if(plan.native?.[1])return JSON.stringify({photo:image(plan.covers[1])});
 if(plan.raster){
  const covers={};
  if(study)for(const [n,row] of Object.entries(plan.covers))if(n!=='1')covers[n]=image(row);
  return JSON.stringify({bytes:plan.bytes,raster:plan.raster,covers});
 }
 if(plan.vectors){
  const vectors={};
  for(const [n,[file,hash]]of Object.entries(plan.vectors)){
   if(!/^leitor121\/vetor-[a-f0-9]{16}\.bin$/.test(file))throw Error('Prancha inválida.');
   vectors[n]=[read(file,900000),hash];
  }
  return JSON.stringify({bytes:plan.bytes,vectors});
 }
 return null;
}
export async function detalhesDoPDF(plan,read,study=false){
 const sizes=new Map(),assets=new Map();
 const extra=serializarDetalhe(plan,(name,max)=>{sizes.set(name,max);return null},study);
 if(!sizes.size)return extra;
 for(const [name,max]of sizes)assets.set(name,await read(name,max));
 return serializarDetalhe(plan,name=>assets.get(name),study);
}
// A transferência completa do PC já inclui o índice JSON de cada PDF.
// Troque apenas o índice de fábrica. Nunca reescreva o arquivo do usuário.
export function indiceMovel(doc){
 const plan=doc.reader121;
 if(!plan?.portableCover||!plan.pt||plan.sha!==doc.pdf_sha256||!/^([0-9a-f]{64})$/.test(plan.sha))return null;
 if(doc.nexus_package||doc.checkedReader121||!/^((schematics|leitor121|eagle-team)\/[a-zA-Z0-9._-]+\.json)(\?v=[a-z0-9]+)?$/.test(doc.index))return null;
 return 'leitor121/movel-'+plan.sha.slice(0,20)+'.json';
}
export function esquemasParaTransferir(registry){
 if(!registry?.documents)return registry;
 return {...registry,documents:registry.documents.map(doc=>{
  const index=indiceMovel(doc)||doc.index;
  const {reader121,study121,checkedReader121,...clean}=doc;
  return {...clean,index};
 })};
}
