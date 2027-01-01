/* Exporting a library renames the original illustrations to assets/<id>.
 * Match only files verified at import, without ever rewriting an image path,
 * copying the artwork, or adding transient properties to the user's board. */
(function(root){
 'use strict';
 const images=new Set([
  '00863e1632ba5bb6821e87d3d6cebe713eff9d70dcd51efc7946bd5ece582d6b',
  '0958013170a608512511d7e8b926ba4a5bf3252f894621b60fd046246f912fd8',
  '188cff8ae48326acf30590fb353ea326c85ef58ac33fb72fddcf786ed14a03f6',
  '2a0915d7810487a0a16fe59a33123831434c5d52abeaf7e038b2515ae3bb94a6',
  '2d17d384a9534baff503f177f7a20a33d2e3241b3f335125c3f4900b02fc7326',
  '2f2826c70d849a4d4cf2212bd348ed8b55618fe974ff1fca2daaa8093b9b31a8',
  '3749665244985caf95ad608f63e13629d6751ee4a5a5de6a814c037e780cb3a7',
  '3b4b6453318fa0ee7ba8578d376d5730b933b038c5c477c3d84cf6c575590046',
  '41917a9415cc5c83d4d43a1730108bd726de4190257706afab446176361787be',
  '4213d72dd806af52f9329aaff7db47a1bea7ab1f57800e9b6bc05a9f4fb86de6',
  '4a37899e0b78d343c2e2eb3a620daf65bc5c777085de389925d87d38834b496b',
  '64a66ed21fdb4c43ea16e4d48c38aaf279d303df9c062ed3c4c3abfaf51024d5',
  '71467319ce6b2394f574177e07530d089d84dffec9a6e1f6da6da2f190b15ae8',
  '79346e61c9ffb32896d00f31ee99323144b291442e7f344f5ff6cd795be0861f',
  '83b26861120a66b98d7c972ae136425571ef9d3859975ff925780b648a781604',
  '87fc471810bf5e97e50853fd246bf394782716455ba0d6722fa30c1ba5f25c8b',
  '888b93f586691051421f3ec50895985a7760faba84fee9df30e70c9a401c44af',
  '88eab7ee80e006ee65db661aab1a533308207edda5860218a3e7c41929875232',
  'a0f79d147c7c79b39d1179909f7ce8610343acfe5110f800f9997ddafed6e9fa',
  'a227c64bad71b752032fc28e98c2374a66570ddc39af4b3ba969a1c4b804ee6b',
  'a2e5226bcb48c60218a5dcb5b922899634e00b62e8e6dcdc3ceb2afacbde4e14',
  'a506cda4ebf33fc4d6fb3e73315ed6fb89e099bfd57c16861fd2076020f13cea',
  'a8e828fcc861aec27e872a8502bbe93b101afe60131ada4fa33b5d2cec9d4cce',
  'a9a397c64e2504f0093d6234a06d95436888ccb7d9052806c1de6fc1115e3883',
  'aaad81918df32a64b4f355be335dd17c9ed1e301a351fa994424ed73d58ec5f7',
  'ada279028300f902d1942801dd88c6a3bfa45c587159b010609bb0a20bea5c38',
  'ae5c2a673731e6dd979b47f550b048bd220a72ede7101c8b1aaa6c47c7236857',
  'b2a4c6d7cfcfaf51ca7bfa808ca9d00c7edb5e113607164bdc7f138688368fdf',
  'b7c27790ca7b22a3bf7e6370beb6d55e39b19b1055c69370aee4a9d8a9a1ee62',
  'ba426aeb16511eb1ce6aaac7fca1b7969e175c87b8a5fca34b4a94fb22bbc7cc',
  'be3da5a89d2c1e4468d1e2341f452b5522228aec379f9e935016e199e1fbeb11',
  'cf37eb9f3c0af730a6061936e2b0e4be01dd329184e4ea2818635629084567ee',
  'd12a77d5ad639139aaf093137693aae5c3f91afb1a2137d34da7b32253aed727',
  'd626b952aa8efbd9b7451d91496993201c15efc638b59b0abe14e8a1caffa79e',
  'e05697738eff3fdd361bb1820b39b764d722546622f13f541beb4f6ab61b483c',
  'e2b47971587e74c445fc1cb96cd7e39e103c90886a7a69a5d8132cd04c42e7f6',
  'e4836205c9f97f188758d1e46e514b60976422ab007ee905dda47d05fd244d27',
  'e6f163caabdf7c57aa571d3aa22658520e3301b5ae705f4d6973e1ab6c6467dc',
  'ed35bfbc7a40eefbcfffffdd72c78d0430cbb1d8875005a549a43bd93ff6ec09',
  'ef1f6e31c5dcd33b569501bc59b49db860174c004bf1e62af329b24472793959'
 ]);
 const references=new WeakMap(),unknown=Symbol('unverified artwork');
 function register(data,hash){
  if(!data?.imageSource||data.nexusComposition)return;
  const digest=typeof hash==='string'?hash.toLowerCase():'';
  const image=images.has(digest)?'board-images/'+digest.slice(0,12)+'.jpg':unknown;
  references.set(data,{path:data.imageSource,image});
 }
 function reference(data){
  const value=references.get(data);
  if(!value)return data.imageSource;
  return data.imageSource===value.path?value.image:unknown;
 }
 const api=Object.freeze({register,reference});
 root.NexoArtwork115=api;
 if(typeof module==='object'&&module.exports)module.exports=api;
})(globalThis);
