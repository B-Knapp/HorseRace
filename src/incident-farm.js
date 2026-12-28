// Reuse the fitted CharacterCreator male skeleton. The denim bib and flat cap
// are CC0 outfit donors fitted to its rest pose; no new human base is shipped.
async function loadIncidentFarm(T,asset){
 if(!asset?.fittedJockeys?.equipped)return null
 try{
  const {GLTFLoader}=await import('three/addons/loaders/GLTFLoader.js')
  const loader=new GLTFLoader(),dir='./assets/incident/farm/'
  const [denim,cap]=await Promise.all(['denim-bib.glb','newsboy-cap.glb'].map(f=>loader.loadAsync(dir+f+'?v=1')))
  let bib=null
  denim.scene.traverse(o=>{if(o.isMesh)bib=o})
  if(!bib?.geometry.getAttribute('skinIndex')||!bib.geometry.getAttribute('skinWeight'))throw Error('Missing fitted denim skin data')
  const source=asset.fittedJockeys.models.male.scene
  return {source,clone:asset.clone,bib,cap:cap.scene}
 }catch(error){console.warn('Farm outfits unavailable; retaining procedural attendants',error);return null}
}
// A low-cost repeating plaid replaces the racing-silk pattern.
function incidentFarmFabric(T,kind){
 if(typeof document==='undefined')return null
 const canvas=document.createElement('canvas');canvas.width=256;canvas.height=256
 const ctx=canvas.getContext('2d')
 ctx.fillStyle=kind==='milk'?'#845445':'#625746';ctx.fillRect(0,0,256,256)
 for(let k=0;k<256;k+=64){
  ctx.fillStyle=kind==='milk'?'#382e2e88':'#382f2190';ctx.fillRect(k,0,20,256);ctx.fillRect(0,k,256,20)
  ctx.fillStyle=kind==='milk'?'#d2b39a99':'#b0a28780';ctx.fillRect(k+13,0,4,256);ctx.fillRect(0,k+13,256,4)
  ctx.fillStyle='#26292233';ctx.fillRect(k+48,0,4,256);ctx.fillRect(0,k+48,256,4)
 }
 const texture=new T.CanvasTexture(canvas);texture.colorSpace=T.SRGBColorSpace
 texture.wrapS=texture.wrapT=T.RepeatWrapping;texture.repeat.set(3,3);texture.flipY=false
 return texture
}
function makeIncidentFarm(T,pack,kind){
 if(!pack)return null
 try{
  const actor=new T.Group(),holder=new T.Group(),model=pack.clone(pack.source)
  actor.name=kind==='milk'?'Denim dairy farmer':'Flat-cap shepherd';actor.add(holder);holder.add(model)
  holder.rotation.y=Math.PI/2
  const V=(...n)=>new T.Vector3(...n),Q=()=>new T.Quaternion(),M=()=>new T.Matrix4()
  const fabric=incidentFarmFabric(T,kind),hidden=['RaceHelmet','RaceGoggles']
  for(const name of hidden){const p=model.getObjectByName(name);if(p)p.visible=false}
  let ref=null
  model.traverse(o=>{
   if(!o.isMesh)return
   if(o.isSkinnedMesh&&!ref)ref=o
   const tint=m=>{
    const mat=m.clone(),n=mat.name
    if(n==='JockeySilk'){
     mat.map=fabric;mat.color.setHex(fabric?0xffffff:kind==='milk'?0x9a6855:0x73624e);mat.roughness=.96
    }
    if(n==='JockeyTrim'){mat.map=null;mat.color.setHex(kind==='milk'?0x60443a:0x4b4237);mat.roughness=.9}
    if(n==='JockeyBreeches'){mat.map=null;mat.color.setHex(kind==='milk'?0x253b58:0x413e33);mat.roughness=.96}
    if(n==='JockeyLeather'){mat.map=null;mat.color.setHex(kind==='milk'?0x284036:0x344235);mat.roughness=.86}
    if(n==='JockeyGloves'){mat.color.setHex(kind==='milk'?0x977251:0x4a3b29);mat.roughness=.9}
    if(n==='Skin'){mat.color.setHex(kind==='milk'?0xe0af8e:0xc98d68)}
    mat.needsUpdate=true;return mat
   }
   o.material=Array.isArray(o.material)?o.material.map(tint):tint(o.material)
   o.frustumCulled=false;o.castShadow=true
  })
  if(!ref?.skeleton)throw Error('No CharacterCreator skin')
  const bones={},rest={},all=[]
  model.traverse(o=>{if(o.isBone)all.push({b:o,p:o.position.clone(),q:o.quaternion.clone()})})
  const names=['pelvis','spine_01','spine_02','spine_03','neck_01','head',...['r','l'].flatMap(s=>['thigh_','calf_','foot_','upperarm_','lowerarm_','hand_'].map(n=>n+s))]
  for(const name of names){
   const b=model.getObjectByName(name)
   if(!b?.isBone)throw Error('Farm bone '+name+' missing')
   bones[name]=b
  }
  // The donor is in source-rig rest coordinates. Its skin indices match the
  // existing 53-joint equipped male skeleton and use its actual bind matrix.
  if(kind==='milk'){
   if(ref.skeleton.bones.length!==53)throw Error('Unexpected farm skeleton')
   const bib=new T.SkinnedMesh(pack.bib.geometry,pack.bib.material)
   bib.name='Fitted CC0 denim bib';bib.bind(ref.skeleton,ref.bindMatrix);bib.bindMode=ref.bindMode
   bib.frustumCulled=false;bib.castShadow=true;ref.parent.add(bib)
  }
  actor.updateMatrixWorld(true)
  const cap=pack.cap.clone(true);cap.name='Fitted newsboy cap';model.add(cap);actor.updateMatrixWorld(true)
  bones.head.attach(cap)
  // A brown tweed cap on the shepherd, muted denim cap on dairy worker.
  cap.traverse(o=>{if(o.isMesh){o.material=o.material.clone();o.material.color.setHex(kind==='milk'?0x515b66:0x88765e);o.castShadow=true}})
  const relative=o=>M().copy(actor.matrixWorld).invert().multiply(o.matrixWorld)
  const point=o=>V().setFromMatrixPosition(relative(o))
  const rot=o=>Q().setFromRotationMatrix(M().extractRotation(relative(o)))
  for(const name of names)rest[name]={p:point(bones[name]),q:rot(bones[name])}
  for(const s of ['r','l'])for(const [a,b] of [['thigh_','calf_'],['calf_','foot_'],['upperarm_','lowerarm_'],['lowerarm_','hand_']]){
   const r=rest[a+s],d=rest[b+s].p.clone().sub(r.p);r.len=d.length();r.dir=d.normalize()
  }
  const fingers={}
  for(const side of ['r','l']){
   const find=(d,j)=>model.getObjectByName(d+'_0'+j+'_'+side)
   const mid=find('middle',1),idx=find('index',1),pinky=find('pinky',1)
   if(!mid||!idx||!pinky)continue
   const palm=point(mid).sub(rest['hand_'+side].p).cross(point(idx).sub(point(pinky))).normalize().multiplyScalar(side==='l'?1:-1)
   fingers[side]=[]
   for(const d of ['index','middle','ring','pinky'])for(let j=1;j<=3;j++){
    const b=find(d,j),prev=find(d,Math.max(1,j-1)),next=find(d,Math.min(3,j+1))
    if(!b||!prev||!next)continue
    const axis=point(next).sub(point(prev)).normalize().cross(palm).normalize().applyQuaternion(rot(b).invert())
    fingers[side].push({b,axis,q:b.quaternion.clone(),angle:[.70,.93,.47][j-1]})
   }
  }
  let crook=null
  if(kind==='sheep'){
   crook=new T.Group();crook.name='Hand-held shepherd crook'
   const mat=new T.MeshStandardMaterial({color:0x71502f,roughness:.94})
   const shaft=new T.Mesh(new T.CylinderGeometry(.016,.022,1.08,12),mat);shaft.position.y=-.43;crook.add(shaft)
   const arc=Array.from({length:17},(_,i)=>{const a=Math.PI*i/16;return V(.11-.11*Math.cos(a),.11+.11*Math.sin(a),0)})
   crook.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(arc),18,.018,8,false),mat))
   actor.add(crook)
  }
  function rotate(name,delta){
   const b=bones[name],p=rot(b.parent)
   b.quaternion.copy(p.invert().multiply(delta).multiply(rest[name].q));b.updateWorldMatrix(false,true)
  }
  function aim(name,end){
   const d=V(...end).sub(point(bones[name])).normalize()
   rotate(name,Q().setFromUnitVectors(rest[name].dir,d))
  }
  function limb(a,b,c,target,pole){
   const ik=jockeyIK(point(bones[a]).toArray(),target,pole,rest[a].len,rest[b].len)
   aim(a,ik.joint);aim(b,ik.end);return point(bones[c])
  }
  function rad(x,y,z){return Q().setFromEuler(new T.Euler(x,y,z,'YXZ'))}
  function mix(a,b,t){return a+(b-a)*t}
  function pose(params){
   const age=Number.isFinite(params.age)?params.age:0,seat=Math.max(0,Math.min(1,params.seated||0)),milking=kind==='milk',phase=age*Math.PI*3
   for(const {b,p,q} of all){b.position.copy(p);b.quaternion.copy(q)}
   actor.updateMatrixWorld(true)
   const pelvis=bones.pelvis,hip=milking?V(-.025,.655,0):V(0,.845+.018*Math.cos(2*phase),.025*Math.sin(phase))
   const pelvisLocal=relative(pelvis.parent).invert();pelvis.position.copy(hip.applyMatrix4(pelvisLocal));pelvis.updateWorldMatrix(false,true)
   const lean=milking?.06+.30*seat:.12
   rotate('pelvis',rad(0,0,-lean*.18))
   rotate('spine_01',rad(0,0,-lean*.40));rotate('spine_02',rad(0,0,-lean*.65))
   rotate('spine_03',rad(0,milking?0:.035*Math.sin(phase),-lean))
   rotate('neck_01',rad(0,0,-lean*.52));rotate('head',rad(0,milking?0:.13*Math.sin(phase*.6),-lean*.32))
   for(const [i,s] of ['r','l'].entries()){
    const side=i===0?1:-1,stepPhase=phase+(i?Math.PI:0),swing=Math.sin(stepPhase)
    let foot,wrist,close
    if(milking){
     foot=[.43,.21,side*.145]
     const gripX=mix(.35,.45,seat),gripY=mix(1.02,.88,seat)+.044*seat*Math.sin(age*10+i*Math.PI)
     wrist=[gripX,gripY,side*mix(.17,.09,seat)];close=.8
    }else{
     foot=[.24*swing,.083+.105*Math.max(0,-Math.cos(stepPhase)),side*.14]
     wrist=i===0?[.20,.98+.035*Math.sin(phase),.27]:[-.14*swing,.96+.07*Math.abs(swing),-.24];close=i===0?.92:.25
    }
    limb('thigh_'+s,'calf_'+s,'foot_'+s,foot,[.48,milking?.64:.48,side*.20])
    rotate('foot_'+s,rad(0,side*.025,milking?-.08:.13*Math.cos(stepPhase)))
    const w=limb('upperarm_'+s,'lowerarm_'+s,'hand_'+s,wrist,[.08,.78,side*.39])
    const dir=w.clone().sub(point(bones['lowerarm_'+s])).normalize(),ref=rest['hand_'+s].p.clone().sub(rest['lowerarm_'+s].p).normalize()
    rotate('hand_'+s,Q().setFromUnitVectors(ref,dir))
    for(const finger of fingers[s]||[])finger.b.quaternion.copy(finger.q).multiply(Q().setFromAxisAngle(finger.axis,finger.angle*close))
   }
   actor.updateMatrixWorld(true)
   if(crook){crook.position.copy(point(bones.hand_r));crook.position.x+=.026;crook.rotation.z=-.07+.10*Math.sin(phase);crook.updateMatrixWorld(true)}
  }
  actor.userData.incidentFarm=true;actor.incidentFarmPose=pose
  pose({age:0,seated:0})
  return actor
 }catch(error){console.warn('Farm outfit binding failed; retaining procedural attendant',error);return null}
}
function poseIncidentFarm(actor,params){actor?.incidentFarmPose?.(params||{})}
