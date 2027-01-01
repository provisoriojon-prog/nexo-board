// Reúne as páginas de um único estudo usando as imagens já presentes no
// caderno local. A verificação final é do PDF inteiro, inclusive os campos.
const test=ok=>{if(!ok)throw Error('A ficha não corresponde a esta edição do caderno.')};
const digest=async b=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',b)),v=>v.toString(16).padStart(2,'0')).join('');
async function part(url,offset,count,total,signal){
 const options={mode:'same-origin',redirect:'error',signal};
 if(offset!=null)options.headers={Range:'bytes='+offset+'-'+(offset+count-1)};
 const res=await fetch(url,options);
 test(res.status===200||res.status===206);
 const bytes=await res.arrayBuffer();
 if(offset==null)return bytes;
 if(res.status===206){
  test(bytes.byteLength===count);
  return bytes;
 }
 test(bytes.byteLength===total);
 return bytes.slice(offset,offset+count);
}
export function partesDaFicha(spec,text,chunk){
 const [,,,size,,,count,parts]=spec;
 test(text.byteLength<=size&&chunk.byteLength===count);
 const output=[];let cursor=0;
 for(const [prefix,offset,bytes]of parts){
  test(prefix>=0&&cursor+prefix<=text.byteLength&&offset>=0&&bytes>0&&offset+bytes<=count);
  output.push(new Uint8Array(text,cursor,prefix),new Uint8Array(chunk,offset,bytes));cursor+=prefix;
 }
 output.push(new Uint8Array(text,cursor));
 return output;
}
export async function fichaDoEstudo(plan,signal,read=part){
 const [name,sha,finalHash,size,bookSize,start,count,parts]=plan.lesson;
 const book=plan.caderno.split('#')[0];
 test(/^leitor121\/ficha-[a-f0-9]{20}\.bin$/.test(name)&&name.includes(sha.slice(0,20)));
 test(/^leitor121\/caderno-[a-f0-9]{20}\.pdf$/.test(book));
 test(size>0&&size<2900000&&start>=0&&count>=0&&count<=size+48000&&start+count<=bookSize&&bookSize<32000000&&parts.length<=12);
 const [file,chunk]=await Promise.all([read(name,null,null,null,signal),count?read(book,start,count,bookSize,signal):new ArrayBuffer(0)]);
 test(file.byteLength<180000&&await digest(file)===sha);
 const raw=new Blob([file]).stream().pipeThrough(new DecompressionStream('gzip'));
 const text=await new Response(raw).arrayBuffer();
 const output=partesDaFicha(plan.lesson,text,chunk);
 const result=new Blob(output,{type:'application/pdf'});
 test(result.size===size&&await digest(await result.arrayBuffer())===finalHash);
 return result;
}
