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
 return {models:Object.fromEntries(pairs),kit,equipped,heritage:mode==='original',templates:new Map()}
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
  const modern=set.equipped&&!set.heritage
  const texture=modern?null:set.kit.makeSilkTexture()
  texture?.paint(colors[id],accent,patterns[id])
  model.traverse(o=>{
   if(!o.isMesh)return;o.frustumCulled=false
   const mat=o.material=o.material.clone(),n=mat.name
   if(n==='Skin')mat.color.set(skin).multiplyScalar(1.6129)
   if(n==='JockeySilk'){mat.color.set(0xffffff);mat.map=texture?.texture||null;mat.needsUpdate=true}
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
  if(modern){
   dressRacingSilks(T,model,id,colors[id],accent)
   fitSilkCap(T,model,head,id,colors[id],accent)
   shapeRaceFace(T,model,head,id)
   fitSilkCollar(T,model,sex)
   holder.updateMatrixWorld(true)
  }
  set.templates.set(id,holder)
 }
 const model=asset.clone(set.templates.get(id))
 return {model,helmet:model.getObjectByName('RaceHelmet'),fitted:true,modern:set.equipped&&!set.heritage,lookup:name=>model.getObjectByName(raceJockeyBoneName(name))}
}

// Sculpt and shade in the source mesh's +Z-forward rest space. Only the
// template gets modified, so variants of a lane reuse its fitted portrait.
function shapeRaceFace(T,model,head,id){
 const {abs,sin,cos,PI,exp}=Math
 const female=id%2===1,body=model.getObjectByName('Body')
 const pivot=body.worldToLocal(head.getWorldPosition(new T.Vector3()))
 const hair=[0x38211a,0x1d1515,0x9a522c,0x231b1a,0x201b1f,0x5c2b1b,0x433631,0x90582f][id]
 const [jaw,chin,nose,smile,shadow]=[
  [.095,4,2,2,.34],[.03,1,2,5,0],[-.025,2,4,4,.08],
  [.079,2,-1,2,0],[-.04,0,1,1,.16],[-.01,-1,1,3,0],
  [.09,2,-1,5,.49],[.015,3,0,1,0]
 ][id]
 const g=body.geometry=body.geometry.clone(),p=g.attributes.position,col=[]
 const bump=(x,w)=>exp(-((x/w)**2))
 const smooth=(a,b,x)=>{const u=Math.min(1,Math.max(0,(x-a)/(b-a)));return u*u*(3-2*u)}
 for(let i=0;i<p.count;i++){
  const x=p.getX(i)-pivot.x,y=p.getY(i)-pivot.y,z=p.getZ(i)-pivot.z
  const X=abs(x)*1000,Y=y*(female?1070:1000),Z=z*(female?1100:1000)
  const lower=bump(Y+43,29)*smooth(-12,53,Z)
  const mouth=bump(Y+(female?27:30),12)*smooth(82,100,Z)
  const cheeks=bump(X-41,19)*bump(Y-6,19)*smooth(37,81,Z)
  const tip=bump(X,13)*bump(Y-3,12)*smooth(95,112,Z)
  p.setXYZ(i,p.getX(i)+x*(jaw*lower+.033*mouth),
   p.getY(i)+smile*.001*mouth*bump(X-23,12),
   p.getZ(i)+.001*(nose*tip+chin*lower*bump(Y+59,19)+cheeks*2.1))
  // Warm cheeks, cooler jaw and the soft occlusion below goggles and chin.
  const stubble=shadow*smooth(-17,-48,Y+.42*X)*smooth(8,56,Z)*(1-mouth)
  const under=smooth(-45,-78,Y)*smooth(10,61,Z)
  const shade=(1-stubble)*(1-.43*under)*(1-.23*bump(Y-23,10)*smooth(26,79,Z))
  col.push(shade*(1+.13*cheeks),shade*(1-.12*cheeks),shade*(1-.1*cheeks)+stubble*.07)
 }
 g.setAttribute('color',new T.Float32BufferAttribute(col,3))
 g.computeBoundingSphere()
 body.material.vertexColors=true;body.material.roughness=.63
 body.material.color.multiplyScalar(1.08)
 // A small increase makes expressions legible from the rail. Hair, lenses
 // and headgear all share this one pivot and the original animation.
 head.scale.multiplyScalar(1.085)
 const strands=[],tones=[],indices=[],base=new T.Color(hair)
 function surface(nx,ny,fn){
  const offset=strands.length/3
  for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++){
   const [x,y,z,tone]=fn(i/nx,j/ny)
   strands.push(x,y,z);tones.push(base.r*tone,base.g*tone,base.b*tone)
   if(i<nx&&j<ny){
    const a=offset+j*(nx+1)+i,b=a+nx+1
    indices.push(a,a+1,b,b,a+1,b+1)
   }
  }
 }
 // Taper around the ears, then feather out at the nape.
 surface(64,10,(u,v)=>{
  const a=PI+(u-.5)*4.37,f=cos(a),t=abs(a-PI)
  const ripple=sin(131*u+3*v)+.45*sin(307*u+v)
  const edge=-45+16*smooth(.4,1.3,t)+67*bump(t-1.575,.286)+35*smooth(1.95,2.18,t)
  const y=edge+(77-edge)*v+1.7*ripple*(1-v)
  const rad=1-.26*smooth(12,-54,y)+.016*ripple-.09*smooth(53,77,y)
  return [(79-6*smooth(1.78,2.18,t))*rad*sin(a),y,104*rad*f, .77+.185*ripple+.18*sin(v*PI)]
 })
 // Crown beneath the cover, visible in the formal hats.
 surface(36,9,(u,v)=>{
  const a=u*PI*2,b=v*PI/2,f=cos(a),line=58+18*f
  const r=cos(b)*(1+.013*sin(67*a+v))
  return [76*r*sin(a),line+(154-line)*sin(b),106*r*f,.8+.17*sin(a*17+v)]
 })
 if(female){
  // A low, tightly pinned knot stays clear of the collar in the racing tuck.
  const w=[0,34,0,39,0,33,0,29][id]
  surface(32,12,(u,v)=>{
   const a=2*PI*u,b=PI*v,r=sin(b)*(1+.058*cos(a*9+b*2))
   return [w*r*cos(a),-21+w*cos(b),-90+w*r*sin(a),.8+.28*sin(9*a+2*b)]
  })
 }
 const h=new T.BufferGeometry()
 h.setAttribute('position',new T.Float32BufferAttribute(strands,3))
 h.setAttribute('color',new T.Float32BufferAttribute(tones,3))
 h.setIndex(indices);h.computeVertexNormals()
 const crop=new T.Mesh(h,new T.MeshStandardMaterial({roughness:.71,vertexColors:true,side:T.DoubleSide}))
 crop.name='RaceHair'
 crop.scale.set(...(female?[.95,.935,.91]:[1,1,1])).multiplyScalar(.001)
 crop.quaternion.copy(head.getWorldQuaternion(new T.Quaternion()).invert().multiply(model.getWorldQuaternion(new T.Quaternion())))
 head.add(crop)
}
