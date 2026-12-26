// High-detail human lab characters, baked to compact race assets. All decisions here
// are visual-only: the race seed, ratings, timing, and incident frames are unchanged.
async function loadFittedJockeys(T,GLTFLoader){
 const mode=new URLSearchParams(location.search).get('jockey')
 if(mode==='classic')return null
 const req=async url=>{const r=await fetch(url);if(!r.ok)throw Error('Race jockey asset '+r.status+': '+url);return r}
 const load=async(equipped)=>{
 const dir=equipped?'./assets/equipped-jockeys/':'./assets/race-jockeys/',version=equipped?'0.13.3':'0.13.2'
 const [manifest,kit]=await Promise.all([(await req(dir+'manifest.json?v='+version)).json(),import('./jockey-kit.js?v=0.13.2')])
 const pairs=await Promise.all(['male','female'].map(async sex=>{
  const meta=manifest.models[sex]
  const chunks=await Promise.all(meta.parts.map(async p=>(await req(dir+p+'?v='+version)).arrayBuffer()))
  const bytes=await new Response(new Blob(chunks).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
  if(bytes.byteLength!==meta.bytes)throw Error('Incomplete '+sex+' jockey download')
  const model=await new GLTFLoader().parseAsync(bytes,'')
  return [sex,{scene:model.scene,meta}]
 }))
 return {models:Object.fromEntries(pairs),kit,equipped,templates:new Map()}
 }
 if(mode==='previous')return load(false)
 try{return await load(true)}catch(error){console.warn('New equipment unavailable; using previous fitted wardrobe',error);return load(false)}
}
function raceJockeyBoneName(name){
 const aliases={Pelvis:'pelvis',SpineLow:'spine_01',SpineMid:'spine_02',Spine:'spine_03',Neck:'neck_01',Head:'head'}
 if(aliases[name])return aliases[name]
 const [limb,side]=name.split('_'),mapped={Thigh:'thigh',Shin:'calf',Foot:'foot',UpperArm:'upperarm',Forearm:'lowerarm',Hand:'hand'}[limb]
 // +Z-forward human is rotated to +X-forward horse coordinates. Source right
 // then lies on the race convention's positive Z side (legacy alias L).
 return mapped?mapped+'_'+(side==='L'?'r':'l'):name
}
function createFittedRider(T,id,asset){
 const set=asset.fittedJockeys
 if(!set.templates.has(id)){
  // Four male/four female bodies, fixed by runner number so live and replay agree.
  const sex=id%2===0?'male':'female',source=set.models[sex]
  const model=asset.clone(source.scene),holder=new T.Group()
  holder.name='RaceJockey_'+sex;holder.add(model);holder.rotation.y=Math.PI/2
  holder.updateMatrixWorld(true)
  const V=()=>new T.Vector3(),pelvis=model.getObjectByName('pelvis'),foot=model.getObjectByName('foot_l'),head=model.getObjectByName('head')
  if(!pelvis?.isBone||!foot?.isBone||!head?.isBone)throw Error('Fitted jockey bones missing')
  // Match the legacy pelvis-to-ankle span, so established saddle and detached
  // incident targets keep their intended size for both shapes.
  const scale=.692/(pelvis.getWorldPosition(V()).y-foot.getWorldPosition(V()).y)
  if(!Number.isFinite(scale)||scale<.6||scale>1.2)throw Error('Fitted jockey scale invalid')
  holder.scale.setScalar(scale);holder.updateMatrixWorld(true)
  holder.position.sub(pelvis.getWorldPosition(V()));holder.updateMatrixWorld(true)
  const skin=['#d6a184','#a46b4b','#ecc0a0','#8e5c43','#b98063','#d3a68b','#986345','#e2b293'][id]
  const accent=['#f8eaca','#f5f2df','#252429','#ecf4e8','#edcf65','#fff0c6','#e4f0f6','#f3e1eb'][id]
  const patterns=['sash','hoops','diamonds','quarters','star','solid','hoops','diamonds']
  const texture=set.kit.makeSilkTexture();texture.paint(colors[id],accent,patterns[id])
  model.traverse(o=>{
   if(!o.isMesh)return;o.frustumCulled=false
   const mat=o.material=o.material.clone(),n=mat.name
   if(n==='Skin')mat.color.set(skin).multiplyScalar(1.6129)
   if(n==='JockeySilk'){mat.color.set(0xffffff);mat.map=texture.texture;mat.needsUpdate=true}
   if(n==='JockeyTrim')mat.color.set(accent)
   if(n==='JockeyBreeches')mat.color.setHex(0xf1eee5)
   if((n==='JockeyLeather'&&!set.equipped)||n==='JockeyBootRim'||n==='JockeyGloves')mat.color.setHex(0x22252b)
   if(n==='JockeyHelmetSilk')mat.color.set(colors[id])
   if(n==='Cloth_boots')mat.color.setHex(0x22252b).multiplyScalar(2)
  })
  if(!set.equipped){
  const wear=set.kit.makeJockeyHeadwear({lowDetail:true})
  wear.helmet.name='RaceHelmet';wear.goggles.name='RaceGoggles';wear.group.name='RaceHeadwear'
  wear.updateColors(colors[id],accent)
  const rotation=head.getWorldQuaternion(new T.Quaternion()).invert().multiply(holder.getWorldQuaternion(new T.Quaternion()))
  wear.fit(V(),rotation,source.meta.headBounds);head.add(wear.group)
  }else if(!model.getObjectByName('RaceHelmet')||!model.getObjectByName('RaceGoggles'))throw Error('Equipped jockey accessories missing')
  set.templates.set(id,holder)
 }
 const model=asset.clone(set.templates.get(id))
 return {model,helmet:model.getObjectByName('RaceHelmet'),fitted:true,lookup:name=>model.getObjectByName(raceJockeyBoneName(name))}
}
