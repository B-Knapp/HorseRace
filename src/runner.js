// Quaternius • Ultimate Animated Animal Pack, CC0. Coordinates are metres, +X forward.
async function loadRunner(){
 const [T,{GLTFLoader},{clone}]=await Promise.all([
  import('three'),import('three/addons/loaders/GLTFLoader.js'),import('three/addons/utils/SkeletonUtils.js')
 ])
 const unpack=async encoded=>{const bytes=Uint8Array.from(atob(encoded),c=>c.charCodeAt(0));const stream=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));return new GLTFLoader().parseAsync(await new Response(stream).arrayBuffer(),'')}
 const tackPromise=typeof loadRaceTack==='function'?loadRaceTack(T,GLTFLoader).catch(error=>{console.warn('New racing tack unavailable; using classic',error);return null}):Promise.resolve(null)
 const fittedPromise=typeof loadFittedJockeys==='function'?loadFittedJockeys(T,GLTFLoader).catch(error=>{console.warn('Fitted jockeys unavailable; retaining classic rigs',error);return null}):Promise.resolve(null)
 const akhalPromise=typeof loadAkhalHorse==='function'?loadAkhalHorse(T,GLTFLoader).catch(error=>{console.warn('Akhal-Teke unavailable; using Quaternius',error);return null}):Promise.resolve(null)
 const [data,jockey]=await Promise.all([unpack(runnerData),unpack(jockeyData)])
 const [cow,camel,donkey,reindeer,stag,rhino,buffalo]=await Promise.all([typeof cowAssetPath==='string'?new GLTFLoader().loadAsync(cowAssetPath):null,typeof camelAssetPath==='string'?new GLTFLoader().loadAsync(camelAssetPath):null,typeof donkeyAssetPath==='string'?new GLTFLoader().loadAsync(donkeyAssetPath):null,typeof reindeerAssetPath==='string'?new GLTFLoader().loadAsync(reindeerAssetPath):null,typeof stagAssetPath==='string'?new GLTFLoader().loadAsync(stagAssetPath):null,typeof rhinoAssetPath==='string'?new GLTFLoader().loadAsync(rhinoAssetPath):null,typeof buffaloAssetPath==='string'?new GLTFLoader().loadAsync(buffaloAssetPath):null])
 const [fittedJockeys,tack,akhal]=await Promise.all([fittedPromise,tackPromise,akhalPromise])
 const result={T,data,jockey,cow,camel,donkey,reindeer,stag,rhino,buffalo,clone,fittedJockeys,tack,akhal}
 const horseLabel=document.getElementById('horseBuild');if(horseLabel)horseLabel.textContent=akhal?'Akhal-Teke by Animal Animator · CC BY 4.0':'Horse by Quaternius · CC0'
 if(fittedJockeys)try{createFittedRider(T,0,result);createFittedRider(T,1,result)}catch(error){console.warn('Fitted jockey setup failed; retaining classic rigs',error);result.fittedJockeys=null}
 const label=document.getElementById('jockeyBuild');if(label)label.textContent=result.fittedJockeys?(result.fittedJockeys.equipped?'Fitted jockeys · textured equipment':'Fitted male/female jockeys'):'Classic jockeys'
 const tackLabel=document.getElementById('tackBuild');if(tackLabel)tackLabel.textContent=tack?'Fitted racing tack':'Classic tack'
 return result
}

function createJockey(T,part,id){
 const rider=new T.Group(),ink=0x201e25,white=0xfffaf1,silk=colors[id]
 const skin=[0xcb8660,0x915634,0xe2aa81,0xb57550][id%4]
 const ball=(c,w,h,d)=>part(rider,c,0,0,0,w,h,d,0,true)
 const V=(...a)=>new T.Vector3(...a)
 function link(c,r){
  const mesh=ball(c,r,1,r),up=V(0,1,0),dir=V()
  const move=(a,b)=>{
   dir.subVectors(b,a)
   mesh.position.lerpVectors(a,b,.5)
   mesh.scale.y=dir.length()+r*.5
   mesh.quaternion.setFromUnitVectors(up,dir.normalize())
  }
  move.mesh=mesh;return move
 }
 const torso=link(silk,.322),collar=ball(white,.185,.115,.19)
 const helmet=new T.Group();rider.add(helmet)
 const cap=(c,x,y,z,w,h,d)=>part(helmet,c,x,y,z,w,h,d,0,true)
 cap(skin,0,0,0,.219,.274,.221)
 cap(silk,0,.086,0,.286,.185,.28)
 cap(white,0,.174,0,.065,.039,.063)
 cap(ink,.096,.05,0,.224,.025,.25)
 cap(ink,.036,.015,0,.215,.086,.262)
 for(const z of [-.052,.052])cap(0x6e9eab,.131,.018,z,.039,.052,.081)
 const limbs=[-1,1].map(s=>{
  const thigh=link(white,.157),boot=link(ink,.124),toe=ball(ink,.208,.097,.119)
  const sleeve=link(silk,.122),cuff=link(id%2?white:silk,.099),glove=ball(ink,.103,.09,.084)
  const rein=link(0x43291d,.021),stirrup=link(0xb1a089,.023)
  return (hip,shoulder,mouth,m)=>{
   const f=m.free||0, swing=Math.sin(m.freeCycle+(s===1?Math.PI:0))*m.freeRun
   const knee=V(.27,-.095,.427*s).lerp(V(.07+.25*swing,-.35+.10*m.freeGround,.14*s),f),heel=V(.074,-.424,.405*s).lerp(V(-.04+.38*swing,-.72+.13*Math.max(0,-swing)+.24*m.freeGround,.14*s),f)
   thigh(V(hip.x,hip.y,hip.z+.112*s),knee);boot(knee,heel)
   toe.position.copy(heel);toe.position.x+=.053
   stirrup(V(.04,0,.36*s),heel)
   const hand=V(Math.min(.84,Math.max(.28,m.grip+.13*(mouth.x-.8))),m.handY+.10*(mouth.y-.2),.18*s+m.sway*.35)
   const elbow=V((shoulder.x+hand.x)*.5-.06,shoulder.y-.215,.218*s+m.sway*.6)
   hand.lerp(V(.14-.33*swing+.24*m.freeGround,.09+.16*m.freeRun,.24*s),f)
   elbow.lerp(V(shoulder.x-.1-.19*swing,shoulder.y-.28,.24*s),f)
   sleeve(V(shoulder.x,shoulder.y,shoulder.z+.139*s),elbow);cuff(elbow,hand)
   glove.position.copy(hand);rein(hand,V(mouth.x,mouth.y,mouth.z+s*.124))
   rein.mesh.visible=stirrup.mesh.visible=f<.35
  }
 })
 function pose(m,mouth){
  const f=m.free||0, hip=V(m.hipX,.117+.07*m.run+m.bounce,m.sway*.5).lerp(V(0,.035+.04*m.freeRun*Math.sin(m.freeCycle*2),0),f)
  m.lean=motionMix(m.lean,.10+.29*m.freeRun+.45*m.freeGround,f)
  const shoulder=V(hip.x+.578*Math.sin(m.lean),hip.y+.578*Math.cos(m.lean),m.sway)
  torso(hip,shoulder);collar.position.copy(shoulder)
  helmet.position.copy(shoulder).add(V(.142,.122,0))
  helmet.rotation.set(-m.sway*.8,m.headYaw,m.headPitch)
  limbs.forEach(move=>move(hip,shoulder,mouth,m))
 }
 return {rider,pose,helmet}
}

// Wardrobe props are children of the actual head bone, not transient scene
// props. This keeps the hat on a dismounted jockey and inside the photo scene.
function makeJockeyWardrobe(T,jockey){
 const props=new Map(),outfits=new Map();let selected=null,activeKey=null
 const head=jockey.bones?.Head||jockey.helmet
 function build(key){
  if(!head||key!=='hat')return null
  const g=new T.Group(),silk=new T.MeshStandardMaterial({color:0x20212b,roughness:.85}),band=new T.MeshStandardMaterial({color:0xb52d38,roughness:.78})
  const cylinder=(material,y,r1,r2,height)=>{
   const mesh=new T.Mesh(new T.CylinderGeometry(r1,r2,height,24),material)
   mesh.position.y=y;g.add(mesh)
  }
  cylinder(silk,.05,.50,.50,.09);cylinder(silk,.46,.31,.27,.79)
  cylinder(band,.18,.29,.29,.17);cylinder(silk,.86,.34,.34,.075)
  const rest=jockey.rest?.Head?.q
  if(rest)g.quaternion.copy(rest).invert()
  g.position.set(0,jockey.modern?.108:.20,0).applyQuaternion(g.quaternion)
  g.traverse(o=>o.layers.enable(1))
  head.add(g);props.set(key,g);return g
 }
 return {equip(key){
  if(key===activeKey)return
  selected?.show(false);selected=null;activeKey=key
  const prop=key==='hat'?(props.get(key)||build(key)):null
  for(const g of props.values())g.visible=g===prop
  if(key==='zorro'||key==='police'){
   if(!outfits.has(key))outfits.set(key,createJockeyCostume(T,jockey,key))
   selected=outfits.get(key);selected?.show(true)
  }
  if(jockey.racingHelmet)jockey.racingHelmet.visible=!prop&&!selected
  const goggles=jockey.rider?.getObjectByName?.('RaceGoggles');if(goggles)goggles.visible=!selected
 },update(m,time){selected?.update(m,time)}}
}

function makeStable(T,scene,part,asset,count=names.length){
 const coats=[0x914427,0x372626,0xc0733b,0xd8d6ca,0x63331e,0x292932,0xbd9261,0x785544]
 const create=(id,species)=>{
  const isCostume=species==='costume',isCow=species==='cow',isCamel=species==='camel',isDonkey=species==='donkey',isReindeer=species==='reindeer',isStag=species==='stag',isRhino=species==='rhino',isBuffalo=species==='buffalo',isDeer=isReindeer||isStag,isHeavy=isRhino||isBuffalo,alternate=isCow||isCamel||isDonkey||isDeer||isHeavy,isAkhal=species==='horse'&&!!asset.akhal,visualSpecies=isAkhal?'akhal':species,runnerAsset=isCow?asset.cow:isCamel?asset.camel:isDonkey?asset.donkey:isReindeer?asset.reindeer:isStag?asset.stag:isRhino?asset.rhino:isBuffalo?asset.buffalo:isAkhal?asset.akhal:asset.data
  const costume=isCostume?makeCostumeModel(T):null
  const root=new T.Group(),model=costume?costume.model:asset.clone(runnerAsset.scene)
  const horseRig=new T.Group()
  scene.add(root);root.add(horseRig);horseRig.add(model)
  model.rotation.y=isCostume?0:Math.PI/2;model.scale.setScalar(isAkhal?AKHAL_SCALE:isCostume?1:isCow?1.7:isCamel?1:isDonkey?1.10:isReindeer?1.50:isStag?1.10:isRhino?.88:isBuffalo?1.02:.48);model.position.y=.039
  const accent=[0xffefd2,0xffffff,0xb06837,0x99928b,0xead7b7,0xe1dfd4,0xcfa571,0xfff6eb]
  model.traverse(o=>{
   if(!o.isMesh)return
   o.frustumCulled=false
   const m=o.material=o.material.clone()
   if(isAkhal){applyAkhalCoat(T,m,id);return}
   if(alternate||isCostume)return
   if(m.name==='Main')m.color.setHex(coats[id])
   if(m.name==='Main_Light')m.color.setHex(accent[id])
   if(m.name==='Hair')m.color.setHex([0x32201c,0x19171b,0x884327,0xf2eddf,0x24181a,0x181821,0x493427,0x291c1c][id])
   if(m.name==='Hooves'&&id%3===1)m.color.setHex(0x635844)
  })
  const applyMarkings=isAkhal&&typeof configureHorseMarkings==="function"?configureHorseMarkings(T,model):null
  const balloonCoat=new T.Color(coats[id])
  const setMarkings=applyMarkings&&(m=>{
   applyMarkings(m)
   if(m)balloonCoat.setHex(horseCoats[m.coat][1])
  })
  if(setMarkings)setMarkings({coat:id,face:0,legs:[0,0,0,0],mane:0,tail:0,seed:id})
  const mixer=new T.AnimationMixer(model)
  const actions=(isCostume?[]:runnerAsset.animations).map(clip=>[isAkhal?AKHAL_GAIT[clip.name]:clip.name.split('|').pop(),mixer.clipAction(clip).play()])
  if(isAkhal){for(const [name,action] of actions){action.time=0;action.setEffectiveWeight(name==='Idle'?1:0)}mixer.update(0)}
  const boneByName=name=>model.getObjectByName(name)||((alternate||isAkhal)?model.getObjectByName(T.PropertyBinding.sanitizeNodeName(name)):null)
  const back=boneByName(isAkhal?AKHAL_BONES.back:isCow?'DEF-spine.007':isCamel?'spine2':'Torso2'),head=boneByName(isAkhal?AKHAL_BONES.head:isCow?'DEF-jaw.002':isCamel?'jaw':isDonkey||isDeer||isHeavy||isCostume?'Mouth':'Head')
  if(!back||!head)throw Error('Missing runner saddle or mouth attachment')
  const saddle=new T.Group();let jockey
  try{jockey=asset.jockey?createRiggedJockey(T,part,id,asset):createJockey(T,part,id)}catch(error){
   if(!asset.fittedJockeys)throw error
   console.warn('Fitted jockey failed for lane '+(id+1)+'; using classic rig',error)
   jockey=createRiggedJockey(T,part,id,{...asset,fittedJockeys:null})
   const label=document.getElementById('jockeyBuild');if(label)label.textContent='Fitted jockeys + classic fallback'
  }
  const wardrobe=makeJockeyWardrobe(T,jockey)
  root.add(saddle);const riderRoot=new T.Group();scene.add(riderRoot);riderRoot.add(jockey.rider)
  const classicSaddle=new T.Group();saddle.add(classicSaddle)
  part(classicSaddle,0x32221d,0,.008,0,.7,.134,isCostume?.81:isHeavy?(isBuffalo?.98:.90):.628,0,true)
  const parkedTack=new T.Group();classicSaddle.add(parkedTack);parkedTack.visible=false
  for(const s of [-1,1]){part(parkedTack,0x4f382c,.066,-.20,.35*s,.045,.40,.028);part(parkedTack,0xb4a28c,.09,-.407,.365*s,.075,.036,.15);part(parkedTack,0xb4a28c,.09,-.365,.43*s,.033,.085,.025)}
  const shadow=addContactShadow(T,root,isHeavy?(isBuffalo?3.75:4.05):3.55,isHeavy?(isBuffalo?1.72:1.65):1.37)
  const riderShadowRoot=new T.Group();scene.add(riderShadowRoot);const riderShadow=addContactShadow(T,riderShadowRoot,.72,.65);riderShadowRoot.visible=false
  const badge=document.createElement('canvas');badge.width=badge.height=128
  const c=badge.getContext('2d');c.fillStyle=colors[id];c.fillRect(0,0,128,128)
  c.font='bold 102px Arial';c.textAlign='center';c.fillStyle='white';c.fillText(id+1,64,101)
  const tex=new T.CanvasTexture(badge);tex.colorSpace=T.SRGBColorSpace
  const leather=new T.Group();root.add(leather)
  for(const s of [-1,1]){
   const panel=new T.Mesh(new T.PlaneGeometry(.49,.405),new T.MeshBasicMaterial({map:tex}))
   panel.position.set(-.226,isCostume?-.18:isHeavy?-.23:-.205,(isCostume?.55:isHeavy?(isBuffalo?.58:.535):.392)*s);panel.rotation.y=s<0?Math.PI:0;classicSaddle.add(panel)
   part(leather,0x37201b,-.224,.118,.145*s,.548,.032,.024,-.55)
  }
  part(leather,0x36211a,0,.023,0,.056,.287,.306,.6,true)
  const local=bone=>root.worldToLocal(bone.getWorldPosition(new T.Vector3()))
  root.updateMatrixWorld(true)
  const turfFeet=typeof turfProbe==='function'?turfProbe(T,model,costume?.feet):null
  const restBack=back.getWorldQuaternion(new T.Quaternion()).invert()
  const point=isAkhal?head.worldToLocal(root.localToWorld(local(boneByName(AKHAL_BONES.muzzle)).add(new T.Vector3(-.07,.03,0)))):isDonkey||isDeer||isHeavy||isCostume?new T.Vector3():head.worldToLocal(root.localToWorld(new T.Vector3(...(isCow?[1.45,1.08,0]:isCamel?[1.40,1.81,0]:[1.607,1.696,0]))))
  const skull=boneByName(isAkhal?AKHAL_BONES.skull:isCow?'DEF-spine.018':isCamel?'head':'Head')||(isCostume?head.parent:head)
  const restSkull=root.getWorldQuaternion(new T.Quaternion()).invert().multiply(skull.getWorldQuaternion(new T.Quaternion())).invert()
  // Mount-specific props use the skull's actual rest-space eye locations.
  const skullOrigin=local(skull),eyePoints=isAkhal?['DEF-eyeL','DEF-eyeR'].map(n=>local(boneByName(n)).sub(skullOrigin).clone()):[-1,1].map(side=>new T.Vector3(.20,-.16,side*.135))
  const horseWardrobe=species==='horse'?makeHorseWardrobe(T,{root,saddle,skull,restSkull,eyes:eyePoints,akhal:isAkhal}):null
  const restMouth=root.worldToLocal(head.localToWorld(point.clone()))
  const headDirection=local(skull).sub(restMouth)
  let racingTack=null
  if(asset.tack&&jockey.contacts){
   try{racingTack=createRaceTack(T,asset.tack,id,visualSpecies,saddle,root,headDirection)
    classicSaddle.visible=false;leather.visible=false;jockey.setExternalTack(true)
   }catch(error){console.warn('Tack fitting failed; using classic saddle',species,error);const label=document.getElementById('tackBuild');if(label)label.textContent='Fitted tack + classic fallback'}
  }
  const floorSkin=[];if(alternate||isAkhal)model.traverse(o=>{if(o.isSkinnedMesh)floorSkin.push({mesh:o,step:isAkhal?Math.max(1,Math.floor(o.geometry.attributes.position.count/320)):isCamel||isDonkey||isDeer||isHeavy?Math.max(1,Math.floor(o.geometry.attributes.position.count/1400)):1})})
  // Three's mixer skips unchanged tracks. Restore overrides even on a repeated
  // frame, or the rotations accumulate during slow motion and freeze frames.
  const unposed=new Map(),translations=new Map()
  // Rotate the assembled horse, tack and accessories about the folded body.
  // The shadow and the detached rider stay in their original coordinate spaces.
  const wheel=isAkhal?new T.Group():null
  if(wheel){
   for(const child of [...root.children])if(child!==shadow)wheel.add(child)
   root.add(wheel)
  }
  const wake=isAkhal?rotorWake(T,root):null
  let rehearsal=null
  const prepareGait=key=>{
   if(!isAkhal)return
   rehearsal??=createLabStuntRig(T,root,horseRig,boneByName,local,unposed,translations,tex,balloonCoat)
   return rehearsal.prepare(key)
  }
  const restoreScales=new Map()
  function resize(b,factor){
   if(!b)return
   restoreScales.set(b,b.scale.clone())
   b.scale.multiplyScalar(factor)
  }
  const hindFeet=isAkhal?['L','R'].map(side=>boneByName('DEF-hind_hoof.'+side)):[]
  // Actors are pooled across races. Restore their original silks when the
  // assignment changes, and never rebuild clothing while sampling frames.
  let assigned=null,paired=null
  function setCostume(key){
   key=key||null
   if(key===assigned)return
   assigned=key
   const outfit=isAkhal&&jockey.modern&&typeof raceOutfits!=='undefined'&&raceOutfits.get(key)
   if(!outfit){
    if(paired){paired.rider.dispose();paired.mount.dispose();paired=null}
    wardrobe.equip(key);horseWardrobe?.equip(key)
    return
   }
   if(!paired){
    paired={rider:createRiderWardrobe(T,jockey),mount:createHorseWardrobe(T,{root,saddle})}
   }
   paired.rider.apply(outfit);paired.mount.apply(outfit)
   // Pair accessories are built lazily during apply, including on outfit swaps.
   for(const obj of [root,riderRoot])obj.traverse(o=>o.layers.enable(1))
  }
  function pose(h,stride,time=0,wardrobeTime=time){
   riderRoot.visible=root.visible;riderShadowRoot.visible=false;if(!root.visible)return
   for(const [b,scale] of restoreScales)b.scale.copy(scale)
   restoreScales.clear()
   if(wheel){saddle.visible=true;if(racingTack?.loose)racingTack.loose.visible=true}
   for(const [bone,q] of unposed)bone.quaternion.copy(q)
   unposed.clear()
   for(const [bone,pos] of translations)bone.position.copy(pos)
   translations.clear()
   if(wheel){wheel.position.set(0,0,0);wheel.quaternion.identity()}
   const rotor=isAkhal?h.helicopter:null
   const roll=isAkhal?h.tumbleweed:null,rubber=isAkhal?h.elastic:null
   // Blending between gallop and upright poses is independent of ground speed.
   const sprint=isAkhal?h.sprint:null
   const hop=isAkhal?h.kangaroo:null
   const upright=hop||sprint||(isAkhal?h.shuffle:null)
   const m=runnerMotion(upright?{...h,speed:upright.gallopSpeed}:h,id,time)
   const stunt=isAkhal&&h.stunt
   if(stunt){
    if(!rehearsal)prepareGait(stunt.key)
    if(stunt.key!=='4.4'){
     for(const name of ['Gallop','Walk']){
      m.weights.Idle+=m.weights[name]*stunt.amount
      m.weights[name]*=1-stunt.amount
     }
     m.bounce*=1-stunt.amount
    }
   }else rehearsal?.hide()
   const age=h.rearAge??h.motion?.rearAge
   const rear=upright||(isAkhal&&Number.isFinite(age)?rearChoreography(age,id):null)
   if(rear){
    const {lift,load,settle}=rear
    m.rear=lift
    m.pitch=.83*lift+.024*m.pull*(1-lift)
    const brace=upright?upright.brace:motionEase(.24,.65,age)*(1-motionEase(1.72,1.95,age))
    for(const key of ['Walk','Gallop']){m.weights.Idle+=m.weights[key]*brace;m.weights[key]*=1-brace}
    m.lean+=.79*lift+.21*settle
    m.hipX+=.18*lift-.035*load
    m.handY-=.12*lift+.055*settle
    m.grip+=.14*lift
    m.bounce=m.bounce*(1-brace)-.042*settle
    m.headPitch-=.20*lift
    if(upright){
     m.pitch+=.11*lift+.027*upright.nod
     m.sway+=(sprint?.035:.09)*upright.step
     m.lean+=.08*upright.nod-.095*upright.dance
     m.handY+=.055*upright.paw
     m.headYaw-=.48*upright.turn
     m.bounce+=.028*upright.nod
     if(hop){
      const {compression,push,tuck,recoil,dance}=hop
      m.pitch-=.23*dance+.14*compression-.07*push+.07*tuck
      // The rider sinks into the stirrups on impact, then floats off the seat.
      m.bounce+=.18*tuck+.045*push-.046*compression
      m.hipX+=.058*dance+.06*tuck
      m.lean+=.15*compression-.045*tuck+.055*recoil
      m.headPitch+=.12*dance-.10*recoil
      m.grip+=.06*dance-.055*tuck
      m.handY+=.055*recoil
     }
     if(sprint){
      m.pitch-=.075*sprint.dance
      m.lean+=.23*sprint.dance
      m.hipX+=.055*sprint.dance
      m.grip+=.065*sprint.dance
      m.headPitch+=.13*sprint.dance
      m.handY-=.06*sprint.dance
     }
    }
   }
   m.bootFit=jockeyBootFits[visualSpecies]
   if(isAkhal){m.mountWidth=.44;m.bounce*=.75;m.lean=Math.min(m.lean,1.02)}
   if(rotor){
    const {amount:w,spin,look}=rotor
    for(const name of ['Gallop','Walk']){m.weights.Idle+=m.weights[name]*w;m.weights[name]*=1-w}
    m.pitch=motionMix(m.pitch,.015*Math.sin(time*4.5),w)
    m.roll+=(rotor.bank||0)+.015*spin*Math.sin(time*3)
    m.bounce*=1-w;m.lean=motionMix(m.lean,.88,w)
    m.headPitch-=.62*look;m.headYaw+=.61*look
   }
   if(roll){
    const w=roll.amount
    for(const name of ['Gallop','Walk']){m.weights.Idle+=m.weights[name]*w;m.weights[name]*=1-w}
    m.pitch*=1-w;m.lean=motionMix(m.lean,1.67,w);m.bounce*=1-w
    m.hipX=motionMix(m.hipX,-.24,w);m.grip=motionMix(m.grip,.25,w)
    m.handY=motionMix(m.handY,-.12,w);m.headPitch-=1.16*w
   }
   // Reindeer antlers sweep backwards: stay more upright and keep the hands lower.
   if(isCostume&&h.desync){
    m.headYaw+=.94*h.desync.glance;m.bounce+=.09*h.desync.scramble
    m.lean-=.44*h.desync.drag
   }
   if(isCostume){m.mountWidth=.46;m.lean=Math.min(m.lean,.82);m.bounce*=.7}
   if(isRhino){m.mountWidth=.52;m.lean=Math.min(m.lean,.80);m.bounce*=.65;m.pitch*=.64}
   if(isBuffalo){m.mountWidth=.56;m.lean=Math.min(m.lean,.72);m.bounce*=.58;m.pitch*=.58}
   if(isDeer){m.lean=Math.min(m.lean,isStag?.48:.65);m.grip=Math.min(m.grip,isStag?.48:.51);m.handY=Math.min(m.handY,.20)}
   shadow.visible=!(h.sinkDepth>0);shadow.scale.set(1+.04*m.fall,1+.64*m.fall,1);shadow.position.x=0;shadow.position.z=-.44*m.fall;shadow.position.y=.035-(h.air||0)
   if(wake)wake.visible=!!rotor&&rotor.spin>.001
   if(rotor){
    shadow.scale.multiplyScalar(1-.33*rotor.height)
    wake.position.set(.1,.63+rotor.height,0)
    wake.rotation.set(m.roll,rotor.angle,0)
    wake.material.opacity=.58*rotor.spin
   }
   if(hop)shadow.scale.multiplyScalar(1-.43*hop.height)
   for(const [name,action] of actions){
    const d=action.getClip().duration
    if(isAkhal){const sample=akhalGaitSample(name,d,m,stunt&&stunt.key!=='4.4'?motionMix(time,1.5,stunt.amount):rotor?motionMix(time,1.5,rotor.amount):roll?motionMix(time,1.5,roll.amount):upright?motionMix(time,1.5,upright.brace):time,id);action.time=sample.time;action.setEffectiveWeight(sample.weight);continue}
    const fraction=name==='Idle'?time/d+id*.173:m.phase/(2*Math.PI)
    action.time=name==='Death'?d*Math.min(.999999,m.fall):d*((fraction%1+1)%1)
    action.setEffectiveWeight((m.weights[name]||0)+(alternate&&name==='Idle'?(m.weights.Death||0)+(m.weights.Idle_HitReact_Left||0):0))
   }
   const cowFall=alternate||isCostume||isAkhal?motionEase(0,1,m.fall):0
   horseRig.rotation.set((alternate||isCostume||isAkhal?m.roll-Math.PI*.5*cowFall:m.roll)+(h.wobble||0),0,m.pitch)
   // Rear around the hind feet, rather than pitching the horse through the turf.
   const pivot=.85
   horseRig.position.set(m.rear?pivot*(Math.cos(m.pitch)-1):0,
    m.rear?pivot*Math.sin(m.pitch):Math.abs(m.pitch)*.6+(isCostume?.48*cowFall:0),0)
   if(rotor)horseRig.position.y+=rotor.height
   mixer.update(0);if(costume)costume.pose(m,time,h.desync)
   root.updateMatrixWorld(true)
   const fusion=stunt?.key==='centaur'?motionEase(1.18,2.28,stunt.age):0
   if(fusion){
    // Gather the hindquarters inside the sash and preserve the front skeleton.
    const f=1-.874*fusion
    resize(boneByName('DEF-pelvis'),f)
    resize(boneByName('DEF-spine_02'),1/f)
    root.updateMatrixWorld(true)
   }
   if(stunt)rehearsal.pose(stunt)
   if(fusion>.43||stunt?.key==='helium'&&stunt.age>1.54){
    saddle.visible=false
    if(racingTack?.loose)racingTack.loose.visible=false
   }
   if(rear||m.rear>.001||roll||rubber||rotor){
    const worldAxis=new T.Vector3(0,0,1).applyQuaternion(root.getWorldQuaternion(new T.Quaternion()))
    const bend=(name,angle,rotationAxis=worldAxis)=>{
     const bone=boneByName(name)
     if(!bone||!angle)return
     if(!unposed.has(bone))unposed.set(bone,bone.quaternion.clone())
     const axis=rotationAxis.clone().applyQuaternion(bone.parent.getWorldQuaternion(new T.Quaternion()).invert())
     bone.quaternion.premultiply(new T.Quaternion().setFromAxisAngle(axis,angle))
     bone.updateWorldMatrix(false,true)
    }
    // Translate spine joints along the lane in metres, preserving distal limb
    // and skull sizes. Restore translations before the next mixer evaluation.
    const shift=(name,x,y)=>{
     const bone=boneByName(name)
     if(!bone)return
     translations.set(bone,bone.position.clone())
     const pos=local(bone).add(new T.Vector3(x,y,0))
     bone.position.copy(bone.parent.worldToLocal(root.localToWorld(pos)))
     bone.updateWorldMatrix(false,true)
    }
    if(rotor){
     const {angle,spread,spin,height}=rotor
     const axis=new T.Vector3(0,1,0).applyQuaternion(root.getWorldQuaternion(new T.Quaternion()))
     for(const side of ['L','R'])for(const front of [true,false]){
      const sign=side==='L'?-1:1
      const base=(front?1:3)*sign*Math.PI/4
      const name=(front?'DEF-radius.':'DEF-tibia.')+side
      const limb=boneByName(name),end=boneByName((front?'DEF-fore_hoof.':'DEF-hind_hoof.')+side)
      const start=local(limb),dir=local(end).sub(start).normalize()
      const rot=new T.Quaternion().setFromUnitVectors(dir,new T.Vector3(Math.cos(base),-.08,Math.sin(base)).normalize())
      const q=new T.Quaternion().slerp(rot,spread)
      const frame=root.getWorldQuaternion(new T.Quaternion()).invert().multiply(limb.parent.getWorldQuaternion(new T.Quaternion()))
      unposed.set(limb,limb.quaternion.clone())
      limb.quaternion.premultiply(frame.clone().invert().multiply(q).multiply(frame))
      limb.updateWorldMatrix(false,true)
      bend(name,angle,axis)
      const target=local(limb).lerp(new T.Vector3(.1+.19*Math.cos(base-angle),.71+height,.19*Math.sin(base-angle)),spread)
      translations.set(limb,limb.position.clone())
      limb.position.copy(limb.parent.worldToLocal(root.localToWorld(target)))
      for(const segment of front?['metacarpus','fore_pastern','fore_hoof']:['metatarsus','hind_pastern','hind_hoof']){
       const child=boneByName('DEF-'+segment+'.'+side)
       translations.set(child,child.position.clone())
       child.position.multiplyScalar(1+.65*spread)
      }
      limb.updateWorldMatrix(false,true)
     }
     bend('DEF-tail_01',(-.89+.09*Math.sin(time*13))*spread)
     bend('DEF-tail_hair_01',.23*Math.sin(time*17)*spin)
     bend('DEF-neck_03',.036*Math.sin(time*10)*spin)
     bend('DEF-ear_01.L',.14*Math.sin(time*20)*spin)
     bend('DEF-ear_01.R',.14*Math.sin(time*20+.8)*spin)
    }else if(rubber){
     // Keep the pelvis planted and carry the withers, rider and nose forward.
     const l=rubber.stretch
     shift('DEF-spine_02',l*.52,0)
     shift('DEF-spine_03',l*.48,0)
     shadow.scale.x=1+l/3.55
     shadow.position.x=l/2
    }else if(roll){
     const w=roll.amount
     shift('DEF-spine_02',-.12*w,.09*w)
     shift('DEF-spine_03',-.12*w,-.09*w)
     for(const side of ['L','R']){
      for(const [joint,angle] of [['femur',.97],['tibia',-1.25],['metatarsus',1.46],['hind_pastern',.48],
       ['humerus',.65],['radius',-.79],['metacarpus',-1.93],['fore_pastern',-.35]])
       bend('DEF-'+joint+'.'+side,w*angle)
     }
     bend('DEF-neck_01',-.90*w);bend('DEF-neck_02',-.57*w)
     bend('DEF-neck_03',-.41*w);bend('DEF-neck_04',-.31*w)
     bend('DEF-head',-.28*w)
     bend('DEF-tail_01',-1.63*w)
     bend('DEF-tail_03',(-.92+.15*Math.sin(roll.angle))*w)
     bend('DEF-tail_05',-.77*w)
     bend('DEF-tail_hair_01',(-.66+.25*Math.sin(roll.angle+.9))*w)
     bend('DEF-tail_hair_03',-.42*w)
    }else if(rear){
     const {lift,load,fold,paw,reach,settle}=rear
     // Measure the hind stance before articulation in the unpitched gait frame.
     const stance=()=>local(hindFeet[0]).lerp(local(hindFeet[1]),.5)
     const contact=horseRig.worldToLocal(root.localToWorld(stance()))
     const lateral=upright&&new T.Vector3(1,0,0).applyQuaternion(root.getWorldQuaternion(new T.Quaternion()))
     for(const side of ['L','R']){
      const sign=side==='L'?1:-1
      if(hop){
       const {compression,push,tuck,sweep,dance,recoil}=hop
       const foldHind=.21*load+.11*settle+.09*lift+.42*compression+.38*tuck-.16*push
       bend('DEF-femur.'+side,-.85*lift+foldHind+.43*sweep+.36*dance)
       bend('DEF-tibia.'+side,-.12*lift-1.85*foldHind)
       bend('DEF-metatarsus.'+side,.03*lift+.85*foldHind-.16*push)
       bend('DEF-humerus.'+side,.60*fold+.14*reach+.055*recoil)
       bend('DEF-radius.'+side,-.23*fold+.055*recoil)
       bend('DEF-metacarpus.'+side,-2.13*fold-.10*recoil)
       bend('DEF-fore_pastern.'+side,-.37*fold)
       continue
      }
      const up=upright?Math.max(0,-sign*upright.step)**2:0
      const step=paw*(side==='L'?1:-1)
      // The recovering leg folds at the hock as the opposite arm drives forward.
      const drive=sprint?sign*sprint.swing:0
      const crouch=.21*load+.11*settle+.09*lift+(sprint?.51:.32)*up
      bend('DEF-femur.'+side,-.74*lift+crouch+.56*drive-(upright?.11*lift:0))
      if(upright)bend('DEF-femur.'+side,sign*upright.stroke/1.25,lateral)
      bend('DEF-tibia.'+side,-.12*lift-1.85*crouch-.12*drive)
      bend('DEF-metatarsus.'+side,.03*lift+.85*crouch+.14*drive)
      // Sprint only: treat the carpus as a human elbow. Draw the upper
      // limb back so the reversed forearm clears the muzzle on the upswing.
      const pump=sprint?sprint.dance:0
      if(pump)bend('DEF-humerus.'+side,.12*sign*pump,lateral)
      bend('DEF-humerus.'+side,.36*fold+(sprint?.50:upright?.48:.13)*step+.14*reach-.54*pump)
      bend('DEF-radius.'+side,-.48*fold+.12*step+.08*reach-.12*pump)
      bend('DEF-metacarpus.'+side,-1.42*fold-.25*step-.18*settle+3.16*pump+.32*step*pump)
      bend('DEF-fore_pastern.'+side,-.32*fold+.14*pump)
     }
     bend('DEF-neck_02',-.23*lift+.075*load-.065*settle-(sprint?.16*sprint.dance:0))
     bend('DEF-neck_04',-.20*lift+(sprint?0:.06*paw)+(upright?.105*upright.nod:0))
     bend('DEF-head',-.18*lift+.09*load-.08*settle)
     if(hop){
      bend('DEF-head',.09*hop.recoil)
      bend('DEF-tail_01',-1.45*lift+.16*hop.recoil)
      bend('DEF-tail_03',-.19*lift-.22*hop.recoil)
     }
     const correction=contact.sub(stance())
     if(hop){
      // Let the feet sweep relative to the body without dragging the saddle back.
      correction.x=motionMix(correction.x,.08,hop.dance)
      correction.y+=hop.height
     }
     if(upright)correction.y+=upright.dance*Math.abs(local(hindFeet[0]).y-local(hindFeet[1]).y)*.5
     if(sprint){
      // Keep the body moving smoothly as support changes from hoof to hoof.
      correction.y+=.095*Math.max(0,sprint.nod)**2
     }
     correction.z=0
     horseRig.position.addScaledVector(correction,upright?upright.brace:motionEase(.28,.66,age)*(1-motionEase(1.73,1.95,age)))
    }else{
     for(const side of ['L','R'])for(const [name,angle] of [['FrontUpperLeg',.48],['FrontLowerLeg',-1.15]]){
      bend(isAkhal?(name==='FrontUpperLeg'?'DEF-humerus.':'DEF-radius.')+side:isCow?(name==='FrontUpperLeg'?'DEF-front_thigh.':'DEF-front_shin.')+side:isCamel?(name==='FrontUpperLeg'?'frontUpr.':'frontLwr.')+side:name+'.'+side,angle*m.rear)
     }
    }
   }
   root.updateMatrixWorld(true)
   // Follow the body orientation, and measure the camel's actual hump surface
   // in the saddle frame while sampling its skinned mesh for ground contact.
   const localBack=root.getWorldQuaternion(new T.Quaternion()).invert().multiply(back.getWorldQuaternion(new T.Quaternion()))
   const bodyDelta=localBack.multiply(restBack)
   saddle.quaternion.identity().slerp(bodyDelta,Math.max(stunt?.amount||0,m.rear,motionEase(0,.25,m.fall),isAkhal?.78:alternate||isCostume?.65:0))
   let hump=-Infinity
   if((alternate||isAkhal&&(rubber||m.fall>.001||m.rear>.001||Math.abs(m.pitch)>.1||Math.abs(m.roll)>.08))&&!h.sinkDepth){
    let floor=Infinity;const v=new T.Vector3(),offset=new T.Vector3(),anchor=back.getWorldPosition(new T.Vector3())
    const inverseSaddle=root.getWorldQuaternion(new T.Quaternion()).multiply(saddle.quaternion).invert()
    for(const {mesh,step} of floorSkin)for(let i=0;i<mesh.geometry.attributes.position.count;i+=(rubber?Math.max(1,step>>2):step)){
     mesh.getVertexPosition(i,v);v.applyMatrix4(mesh.matrixWorld);floor=Math.min(floor,v.y)
     if(isCamel||isDonkey||isDeer||isHeavy){offset.copy(v).sub(anchor).applyQuaternion(inverseSaddle);if(Math.abs(offset.x+(isBuffalo?.18:isRhino?.10:isStag?.40:isReindeer?.28:isDonkey?.08:.035))<.25&&Math.abs(offset.z)<.31)hump=Math.max(hump,offset.y)}
    }
    const clearance=rubber?.057:.022
    if(Number.isFinite(floor)&&floor<clearance){horseRig.position.y+=clearance-floor;root.updateMatrixWorld(true)}
   }
   const camelSeat=Number.isFinite(hump)?clamp(hump+(isStag||isHeavy?.018:.045),.02,.51):.13
   saddle.position.copy(local(back)).add(new T.Vector3(...(isAkhal?AKHAL_SEAT:isCostume?[0,.07,0]:isCow?[-.13,.41,0]:isCamel?[-.035,camelSeat,0]:isDonkey?[-.08,camelSeat,0]:isReindeer?[-.28,camelSeat,0]:isStag?[-.40,camelSeat,0]:isRhino?[-.10,camelSeat,0]:isBuffalo?[-.18,camelSeat,0]:[-.131,.35,0])).applyQuaternion(saddle.quaternion))
   // The Akhal back rises toward the withers: pitch the fitted saddle along that surface.
   if(isAkhal)saddle.rotateZ(AKHAL_SEAT_PITCH)
   const mouth=head.localToWorld(point.clone())
   leather.position.copy(root.worldToLocal(mouth.clone()))
   saddle.updateWorldMatrix(true,false)
   const blend=clamp(h.riderBlend||0,0,1),hang=(h.riderHang||0)*(1-blend),side=h.riderSide||1
   const progress=clamp(h.riderAnim||0,0,1),state=h.riderState||'Mounted'
   riderRoot.visible=root.visible
   const saddlePos=saddle.getWorldPosition(new T.Vector3()),saddleQuat=saddle.getWorldQuaternion(new T.Quaternion())
   // Tack follows the sloping back, but the mounted rider retains the original upright body frame.
   const riderQuat=isAkhal?saddleQuat.clone().multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(0,0,1),-AKHAL_SEAT_PITCH)):saddleQuat
   riderRoot.position.copy(saddlePos);riderRoot.quaternion.copy(riderQuat)
   riderRoot.position.add(new T.Vector3(-.10*hang,-.08*hang,.25*side*hang).applyQuaternion(riderRoot.quaternion))
   riderRoot.quaternion.multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),-.65*side*hang))
   let mount=null
   if(blend>0){
    const [x,z,yaw]=h.riderPreview?[h.riderX,h.riderY,0]:track(h.riderX,h.riderY)
    const freeQuat=new T.Quaternion().setFromEuler(new T.Euler(h.riderRoll||0,yaw+(h.riderDir<0?Math.PI:0),h.riderPitch||0,'YXZ'))
    const freePosition=new T.Vector3(x,h.riderHeight,z)
    riderRoot.position.lerp(freePosition,blend)
    riderRoot.quaternion.slerp(freeQuat,blend)
    if(state==='Remounting'){
     mount=jockeyMountProfile(progress,side,saddlePos.y,m.mountWidth,m.bootFit)
     const goal=new T.Vector3(...mount.root).applyQuaternion(riderQuat).add(saddlePos)
     const goalQuat=riderQuat.clone().multiply(new T.Quaternion().setFromEuler(new T.Euler(mount.roll,mount.yaw,0,'YXZ')))
     const contact=motionEase(0,.18,progress)
     riderRoot.position.copy(freePosition).lerp(goal,contact)
     const groundQuat=new T.Quaternion().setFromEuler(new T.Euler(0,yaw,0,'YXZ'))
     riderRoot.quaternion.copy(groundQuat).slerp(goalQuat,contact)
    }
   }
   m.hang=hang;m.hangSide=side;m.riderState=state;m.riderProgress=progress;m.free=blend
   m.freeRun=clamp((h.riderSpeed||0)/5.5,0,1)*(state==='Chasing'?motionEase(0,1,progress):1);m.freeCycle=h.riderCycle||0;m.freeGround=clamp((.78-(h.riderHeight??.78))/.53,0,1)
   parkedTack.visible=blend>.25||state==='Remounting'
   riderRoot.updateMatrixWorld(true)
   if(mount){
    const localTarget=v=>riderRoot.worldToLocal(new T.Vector3(...v).applyQuaternion(riderQuat).add(saddlePos)).toArray()
    m.mountPose={...mount,roll:0,hip:[0,0,0],target:s=>{const target=mount.target(s);for(const k of ['ankle','wrist','kneePole','elbowPole'])target[k]=localTarget(target[k]);return target}}
   }
   // Ease out of the everyday riding posture as authored poses take over.
   m.softReins=1-clamp(Math.max(stunt?.amount||0,upright?.brace||0,roll?.amount||0,rotor?.amount||0,
    m.rear,m.fall,m.hang,m.free,m.celebrate),0,1)
   if(stunt)rehearsal.riderPose(m,riderRoot)
   jockey.pose(m,riderRoot.worldToLocal(mouth.clone()))
   if(stunt&&jockey.rigged)rehearsal.connect(jockey,riderRoot)
   if(paired){
    paired.rider.update(wardrobeTime,h.riderSpeed||h.speed)
    paired.mount.update(wardrobeTime,h.speed)
   }else{wardrobe.update(m,wardrobeTime);horseWardrobe?.update(wardrobeTime)}
   const contact=jockeyGroundContact(state,progress)
   if(contact>0&&jockey.lowestPoint){
    const low=jockey.lowestPoint();if(Number.isFinite(low)){riderRoot.position.y+=clamp(.026-low,-.45,.38)*contact;riderRoot.updateMatrixWorld(true)}
   }
   if(racingTack){
    const headDelta=root.getWorldQuaternion(new T.Quaternion()).invert().multiply(skull.getWorldQuaternion(new T.Quaternion())).multiply(restSkull)
    racingTack.update(root.worldToLocal(mouth.clone()),headDelta,riderRoot,jockey.contacts)
   }
   if(fusion&&jockey.rigged){
    resize(jockey.bones.SpineLow||jockey.bones.Spine,1-.979*fusion)
    riderRoot.updateMatrixWorld(true)
   }
   if(stunt?.key==='jack'&&rehearsal.shrink){
    // Compress the fully assembled mount about the box cavity, including tack.
    const f=1-.892*rehearsal.shrink
    const center=new T.Vector3(0,.65,0)
    resize(wheel,f);resize(riderRoot,f)
    wheel.position.copy(center).multiplyScalar(1-f)
    riderRoot.position.lerp(root.localToWorld(center),1-f)
    wheel.updateMatrixWorld(true);riderRoot.updateMatrixWorld(true)
   }
   if(roll){
    const w=roll.amount,center=new T.Vector3(.13,1.24,0)
    wheel.rotation.z=roll.angle
    wheel.position.copy(center).sub(center.clone().applyQuaternion(wheel.quaternion))
    wheel.position.y+=w*(roll.bounce-.018-.32*Math.max(0,Math.cos(roll.angle))**4)
    // During the tuck and release, sweep the hoof and muzzle anchors against
    // the ground. A gallop can be on either lead when the stunt starts.
    if(w<1){
     wheel.updateMatrixWorld(true)
     const footPoints=[boneByName('DEF-ear_03.L'),boneByName('DEF-ear_03.R'),...hindFeet,boneByName('DEF-fore_hoof.L'),boneByName('DEF-fore_hoof.R'),boneByName('DEF-muzzle')]
     const low=Math.min(...footPoints.map(b=>local(b).y))
     const v=new T.Vector3()
     let lift=Math.max(0,.165-low)
     for(const {mesh,step} of floorSkin)for(let i=0;i<mesh.geometry.attributes.position.count;i+=step){
      mesh.getVertexPosition(i,v);v.applyMatrix4(mesh.matrixWorld)
      lift=Math.max(lift,.045-v.y)
     }
     wheel.position.y+=lift*motionEase(0,.2,w)
    }
    wheel.position.x+=roll.surge
    wheel.updateMatrixWorld(true)
    const pos=root.worldToLocal(riderRoot.position.clone())
    riderRoot.position.copy(wheel.localToWorld(pos))
    const q=root.getWorldQuaternion(new T.Quaternion())
    riderRoot.quaternion.premultiply(q.clone().multiply(wheel.quaternion).multiply(q.invert()))
    riderRoot.updateMatrixWorld(true)
    shadow.scale.multiplyScalar(1-w*(.25+roll.bounce))
   }
   riderShadowRoot.visible=root.visible&&blend>.70;riderShadowRoot.position.set(riderRoot.position.x,0,riderRoot.position.z);riderShadow.scale.set(1,1+1.1*m.freeGround,1)
  }
  return {root,pose,turfFeet,prepareGait,jockey,saddle,setMarkings,setCostume,photoObjects:[root,riderRoot,riderShadowRoot],enablePhotoLayer(){for(const obj of [root,riderRoot,riderShadowRoot])obj.traverse(o=>o.layers.enable(1))},hideRider(){riderRoot.visible=false;riderShadowRoot.visible=false},hide(){root.visible=false;riderRoot.visible=false;riderShadowRoot.visible=false}}
 }
 return names.slice(0,count).map((_,id)=>{
  const variants={horse:create(id,'horse')}
  if(asset.cow&&(id===7||(asset.camel||asset.donkey||asset.reindeer||asset.stag||asset.rhino)&&id===6))variants.cow=create(id,'cow')
  if(asset.camel&&id>=6)variants.camel=create(id,'camel')
  if(asset.donkey&&id>=6)variants.donkey=create(id,'donkey')
  if(asset.reindeer&&id>=6)variants.reindeer=create(id,'reindeer')
  if(asset.stag&&id>=6)variants.stag=create(id,'stag')
  if(asset.rhino&&id>=6)variants.rhino=create(id,'rhino')
  if(asset.buffalo&&id>=6)variants.buffalo=create(id,'buffalo')
  if(typeof costumeEnabled!=='undefined'&&costumeEnabled&&id>=6)variants.costume=create(id,'costume')
  for(const variant of Object.values(variants))variant.hide()
  return variants
 })
}

// A broad blurred sweep with a darker hoof streak and a soft sunlit edge.
// Bake all four trails into one mesh, so replay needs no frame history.
function rotorWake(T,root){
 const vertices=[],rgba=[],faces=[]
 // Radius, elevation, relative opacity and linear colour.
 const bands=[
  [.32,.08,0,.17,.085,.04],[.74,.07,.37,.19,.10,.05],
  [1.10,.04,.62,.23,.12,.06],[1.39,.01,.75,.24,.14,.08],
  [1.52,0,.56,.42,.28,.16],[1.59,-.01,.71,.24,.14,.08],
  [1.71,-.025,.98,.078,.047,.033],[1.82,-.035,.93,.07,.045,.034],
  [1.88,-.03,.49,.43,.34,.24],[1.96,-.02,0,.49,.41,.33]
 ]
 const steps=28,n=bands.length
 for(let j=0;j<4;j++)for(let i=0;i<=steps;i++){
  const u=i/steps,a=Math.PI/4+j*Math.PI/2+1.92*u,base=vertices.length/3
  const fade=Math.min(1,u*24)*(1-u)**1.18
  for(const [radius,y,alpha,r,g,b] of bands){
   vertices.push(radius*Math.cos(a),y,radius*Math.sin(a))
   rgba.push(r,g,b,alpha*fade)
  }
  if(i)for(let k=base;k<base+n-1;k++)faces.push(k-n,k,k+1,k-n,k+1,k-n+1)
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
 g.setAttribute('color',new T.Float32BufferAttribute(rgba,4))
 g.setIndex(faces)
 const mesh=new T.Mesh(g,new T.MeshBasicMaterial({vertexColors:true,transparent:true,side:T.DoubleSide,depthWrite:false}))
 mesh.visible=false;mesh.material.forceSinglePass=true;root.add(mesh)
 return mesh
}

