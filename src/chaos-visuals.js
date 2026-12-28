// Original and sourced props built in Three.js. Every motion is a function of recorded time;
// no frame-dependent animation or gameplay decisions happen in the renderer.
// CC0 Quaternius dog asset with the original in-place gallop.
async function loadHoundPack(){
 try{
  const [{GLTFLoader},{clone}]=await Promise.all([import('three/addons/loaders/GLTFLoader.js'),import('three/addons/utils/SkeletonUtils.js')])
  const data=await new GLTFLoader().loadAsync('./assets/hounds/dog.glb?v=0.20.1')
  const gallop=data.animations.find(a=>a.name==='Gallop')
  if(!gallop)throw Error('Hound gallop not found')
  return {data,gallop,clone}
 }catch(error){console.warn('Hound asset unavailable; using original procedural dogs',error);return null}
}
// CC0 Mint cowboy boot, fitted offline to the kick pivot.
async function loadCowboyBoot(){
 try{
  const {GLTFLoader}=await import('three/addons/loaders/GLTFLoader.js')
  return (await new GLTFLoader().loadAsync('./assets/props/cowboy-boot.glb?v=0.30.2')).scene
 }catch(error){console.warn('Cowboy boot unavailable; using original procedural boot',error);return null}
}
// Load each independent visual pack at startup. A failed download must not
// remove an incident or stop the race; each pack has a procedural fallback.
async function loadIncidentModels(T,asset){
 const providers={
  sheep:typeof loadIncidentSheep==='function'?()=>loadIncidentSheep(T):null,
  farm:typeof loadIncidentFarm==='function'?()=>loadIncidentFarm(T,asset):null,
  cartCarrot:typeof loadIncidentCartCarrot==='function'?()=>loadIncidentCartCarrot(T):null,
  space:typeof loadIncidentSpace==='function'?()=>loadIncidentSpace(T):null,
  piano:typeof loadIncidentPiano==='function'?()=>loadIncidentPiano(T):null,
  sinkhole:typeof loadIncidentSinkhole==='function'?()=>loadIncidentSinkhole(T):null,
  wall:typeof loadIncidentWall==='function'?()=>loadIncidentWall(T):null
 }
 const entries=await Promise.all(Object.entries(providers).map(async([key,load])=>{
  try{return [key,load?await load():null]}catch(error){console.warn('Incident visual pack unavailable: '+key,error);return [key,null]}
 }))
 return Object.fromEntries(entries)
}
// Visual-only extension: approach and retreat never change the recorded incident.
function houndWindow(e,i){
 const entryStart=e.start-1.0+i*.22,entryEnd=e.impact+.55+i*.18
 const leaveStart=(e.outcome==='Hounds give up'?e.start+4.45:e.end-.65)+i*.16
 return {entryStart,entryEnd,leaveStart,leaveEnd:leaveStart+3.3}
}
function houndRecordedPosition(race,id,t){
 const f=clamp(t*Hz,0,race.frames.length-1),a=race.frames[Math.floor(f)][id],b=race.frames[Math.ceil(f)][id],u=f-Math.floor(f)
 return {x:a.x+(b.x-a.x)*u,y:a.y+(b.y-a.y)*u}
}
function houndPoint(race,e,t,i){
 const w=houndWindow(e,i),entry=motionEase(w.entryStart,w.entryEnd,t),exit=motionEase(w.leaveStart,w.leaveEnd,t)
 const h=houndRecordedPosition(race,e.target,t)
 const trail=4.8+i*1.45,spread=(i-1)*.92
 const chaseLane=clamp(h.y+spread+Math.sin((t-e.start)*3.2+i)*.17,-5.2,5.4)
 // Start/finish well infield, and angle diagonally behind the runner.
 const offLane=-22-i*.85
 const lane=chaseLane+(offLane-chaseLane)*(1-entry+exit)
 const m=h.x-trail-8*(1-entry)-20*exit
 const [x,z]=track(m,lane)
 // The fence is one metre high. A deterministic leap carries the dog over it.
 const fence=1.22*Math.max(0,1-Math.pow((lane+7)/1.65,2))
 return {x,z,lane,height:fence,m}
}
function houndPose(race,e,t,i){
 const w=houndWindow(e,i),visible=t>=w.entryStart&&t<w.leaveEnd
 const p=houndPoint(race,e,t,i),a=houndPoint(race,e,t-.035,i),b=houndPoint(race,e,t+.035,i)
 const yaw=Math.atan2(-(b.z-a.z),b.x-a.x),speed=Math.hypot(b.x-a.x,b.z-a.z)/.07
 return {...p,yaw,speed,visible,age:t-w.entryStart}
}
// The simulation's outcome durations are unchanged. This timeline is a visual
// interpretation of the recorded UFO incident, including its exact release.
function ufoVisualTiming(e){
 const hold=e.outcome==='Rejected specimen'?2.9:e.outcome==='Alien turbo charge'?4.2:5.6
 const release=e.impact+hold
 return {hold,release,rejected:e.outcome==='Rejected specimen',turbo:e.outcome==='Alien turbo charge'}
}
function ufoRacerPose(race,t,id,h){
 const e=race?.incidents?.find(e=>e.key==='ufo'&&e.target===id&&t>=e.impact&&t<e.end)
 if(!e||h.state==='Retired'||h.state==='Finished'||(h.sinkDepth||0)>0)return null
 const {hold,release,rejected,turbo}=ufoVisualTiming(e),age=t-e.impact,air=h.air||0
 const floating=motionEase(.12,.85,age)*(1-motionEase(hold-.7,hold,age))
 // The rejected specimen hangs briefly, then is expelled in a fast drop
 // that joins the recorded ground position at the original release time.
 const eject= rejected?motionEase(release-.76,release-.54,t)*(1-motionEase(release-.16,release+.20,t)):0
 const drop=clamp((t-(release-.76))/.76,0,1)
 const height=rejected&&age<hold?Math.max(air,8*clamp(age/1.15,0,1)*(1-drop**1.7)):air
 return {height:height+(!rejected&&!turbo?floating*.12*Math.sin(age*4):0),
  pitch:rejected?-.39*eject:.08*floating*Math.sin(age*3.2),
  roll:.12*floating*Math.sin(age*4.1),yaw:.16*floating*Math.sin(age*2.6)}
}
function ufoVisualPose(race,e,t,h){
 const {hold,release,rejected,turbo}=ufoVisualTiming(e),age=t-e.start,after=t-e.impact
 const approach=motionEase(0,1.4,age),exit=motionEase(release,release+1.65,t)
 const eject=rejected?motionEase(release-.83,release-.65,t)*(1-motionEase(release,release+.34,t)):0
 const charge=turbo?motionEase(release-.48,release+.18,t)*(1-motionEase(release+1.15,release+2.30,t)):0
 const charging=turbo?motionEase(release-.62,release-.2,t)*(1-motionEase(release,release+.20,t)):0
 const anchor=t>=release?houndRecordedPosition(race,e.target,release):h
 // Once the runner is released the craft leaves along its own trajectory
 // instead of being attached to the galloping horse.
 const m=anchor.x-1.85+exit*(rejected?-17:24),lane=anchor.y-exit*16
 const beamOpacity=motionEase(.38,.72,age)*(1-motionEase(release-.05,release+.22,t))
 const brightness=.12+.07*Math.sin(age*8)**2
 return {m,lane,height:13+12*(1-approach)+exit*34+eject*1.25,
  spin:age*.65,tilt:.12*Math.sin(age*2.5)*(1-approach)-.24*eject+.22*exit,
  beamOpacity:beamOpacity*(brightness+.19*eject+.10*charging),
  beamColor:eject>.04?0xff6633:charging>.04?0x75ff42:0x89dcff,
  rimColor:eject>.04?0xff7040:charging>.04?0x9bff49:0x8ddfff,
  eject,charge,exit,age,after,release,
  visible:t>=e.start&&t<e.end,runnerFx:eject>.01||charge>.01}
}
// The fitted boot has a deeper sole than the procedural one. Its offline
// convex hull prevents turf penetration without changing the recorded kick.
function cowboyBootHeight(pose,hull){
 if(!hull?.length)return pose.height
 const s=Math.sin(pose.angle),c=Math.cos(pose.angle)
 const bottom=Math.min(...hull.map(([x,y])=>x*s+y*c))*pose.scale
 return Math.max(pose.height,.015-bottom)
}
function makeChaosVisuals(T,scene,houndPack=null,cowboyBoot=null,incidents={}){
 const cache=new Map(),ball=new T.SphereGeometry(1,12,8),boxGeo=new T.BoxGeometry(1,1,1)
 const detailed=(name,make)=>{try{return make()||null}catch(error){console.warn('Using procedural incident fallback: '+name,error);return null}}
 const mat=(color,options={})=>new T.MeshStandardMaterial({color,roughness:.62,...options})
 function mesh(group,geometry,material,x,y,z,sx=1,sy=1,sz=1){
  const m=new T.Mesh(geometry,material);m.position.set(x,y,z);m.scale.set(sx,sy,sz);group.add(m);return m
 }
 function box(g,m,x,y,z,w,h,d){return mesh(g,boxGeo,m,x,y,z,w,h,d)}
 function ell(g,m,x,y,z,w,h,d){return mesh(g,ball,m,x,y,z,w,h,d)}
 function cyl(g,m,x,y,z,r1,r2,h,angle=0){const o=mesh(g,new T.CylinderGeometry(r1,r2,h,20),m,x,y,z);o.rotation.z=angle;return o}
 function wallTexture(){
  const canvas=document.createElement('canvas');canvas.width=1024;canvas.height=384
  const c=canvas.getContext('2d');c.fillStyle='#cfbca1';c.fillRect(0,0,1024,384)
  for(let row=0;row<10;row++)for(let col=-1;col<12;col++){
   const x=col*102+(row%2)*51,y=row*40
   const shade=(row*17+col*29+900)%5
   c.fillStyle=['#a15b42','#b36b4c','#9c503c','#b97552','#985542'][shade];c.fillRect(x+2,y+2,98,36)
   c.fillStyle='#e1a18155';c.fillRect(x+5,y+4,90,3)
  }
  // An original, obviously painted perspective tunnel, not a copied cartoon asset.
  c.save();c.translate(512,384);c.beginPath();c.moveTo(-252,0);c.lineTo(-252,-165);c.bezierCurveTo(-252,-350,252,-350,252,-165);c.lineTo(252,0);c.closePath()
  c.fillStyle='#d2c4ab';c.fill();c.scale(.88,.91)
  c.beginPath();c.moveTo(-252,0);c.lineTo(-252,-165);c.bezierCurveTo(-252,-350,252,-350,252,-165);c.lineTo(252,0);c.closePath();c.clip()
  const grad=c.createLinearGradient(0,-320,0,0);grad.addColorStop(0,'#151819');grad.addColorStop(.65,'#26282b');grad.addColorStop(1,'#5d5a53');c.fillStyle=grad;c.fillRect(-260,-350,520,350)
  c.fillStyle='#a8a69b';c.beginPath();c.moveTo(-135,0);c.lineTo(-8,-152);c.lineTo(8,-152);c.lineTo(135,0);c.fill()
  c.strokeStyle='#d8c367';c.lineWidth=5;c.beginPath();c.moveTo(0,0);c.lineTo(0,-62);c.stroke();c.restore()
  c.font='bold 34px Arial';c.textAlign='center';c.fillStyle='#f1e3c8';c.fillText('SHORTCUT',512,48)
  const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;return tex
 }
 // Small articulated original actors, animated deterministically in local space.
 function animal(g,kind,i){
  const a=new T.Group();g.add(a)
  const sheep=kind==='sheep',coat=mat(sheep?[0xe6e1d3,0xc5bfab,0xf4eee1][i%3]:[0x94613b,0x432b21,0xc69b68][i%3]),face=mat(sheep?0x44413b:0x4b3226),feet=mat(0x302c28)
  if(sheep){
   ell(a,coat,0,.69,0,.65,.48,.39)
   for(let j=0;j<12;j++){const theta=j*2.4;ell(a,coat,.39*Math.cos(theta),.68+.26*Math.sin(theta),.28*Math.sin(theta*2),.27,.24,.24)}
   ell(a,face,.59,.81,0,.26,.30,.22)
   for(const z of [-.22,.22])ell(a,face,.56,.91,z,.16,.075,.17)
  }else{
   ell(a,coat,0,.53,0,.54,.26,.23);ell(a,coat,.46,.74,0,.24,.24,.19);ell(a,face,.66,.67,0,.22,.12,.14)
   for(const z of [-.16,.16])ell(a,face,.42,.67,z,.13,.23,.08)
   const tail=ell(a,coat,-.61,.72,0,.32,.075,.075);tail.rotation.z=-.64;a.tail=tail
  }
  const legs=[]
  for(const x of [-.34,.34])for(const z of [-.17,.17]){
   const l=new T.Group();a.add(l);l.position.set(x,sheep?.52:.42,z)
   cyl(l,face,0,-.17,0,.075,.055,.39);ell(l,feet,.035,-.36,0,.11,.075,.085);legs.push(l)
  }
  a.legs=legs;return a
 }
 function human(g){
  const a=new T.Group();g.add(a)
  const shirt=mat(0x527a88),denim=mat(0x304f63),skin=mat(0xd4a47c),boot=mat(0x493020),straw=mat(0xc8ab61)
  const torso=ell(a,shirt,0,.95,0,.25,.39,.19);const head=ell(a,skin,0,1.40,0,.155,.20,.15)
  cyl(a,straw,0,1.56,0,.24,.25,.06);cyl(a,straw,0,1.65,0,.16,.18,.17)
  const arms=[],legs=[]
  for(const z of [-.19,.19]){
   const arm=new T.Group();a.add(arm);arm.position.set(0,1.15,z);cyl(arm,shirt,.02,-.16,0,.085,.075,.32);ell(arm,skin,.04,-.35,0,.08,.11,.08);arms.push(arm)
   const leg=new T.Group();a.add(leg);leg.position.set(0,.68,z*.63);cyl(leg,denim,0,-.21,0,.10,.075,.43);box(leg,boot,.08,-.50,0,.26,.17,.16);legs.push(leg)
  }
  a.arms=arms;a.legs=legs;return a
 }
 function hound(g,i){
  if(!houndPack)return animal(g,'hound',i)
  const a=new T.Group();g.add(a)
  const model=houndPack.clone(houndPack.data.scene),palette=[[0x9e633a,0xeee0c9],[0x3c3026,0xaf7950],[0xbba278,0xf6eee0]][i%3]
  // Source faces +Z; game actors face +X. Bounds measured in animated gallop.
  model.rotation.y=Math.PI/2;model.scale.set(.28,.27,.30).multiplyScalar([1,.94,1.05][i%3])
  model.traverse(o=>{
   if(!o.isMesh)return
   o.frustumCulled=false
   const tint=m=>{const c=m.clone();if(m.name==='Main')c.color.setHex(palette[0]);if(m.name==='Main_Light')c.color.setHex(palette[1]);c.metalness=0;c.roughness=.9;return c}
   o.material=Array.isArray(o.material)?o.material.map(tint):tint(o.material)
  })
  a.add(model)
  const mixer=new T.AnimationMixer(model),action=mixer.clipAction(houndPack.gallop);action.play();mixer.setTime(.12*i)
  a.houndMixer=mixer;a.houndClip=houndPack.gallop
  return a
 }
 function strideActor(a,t,speed=1){for(const [i,l] of a.legs.entries())l.rotation.z=Math.sin(t*9+i*Math.PI*.73)*.62*speed}
 function build(key){
  const g=new T.Group(),dark=mat(0x1a1a20),metal=mat(0xb6bec2,{metalness:.62,roughness:.36}),red=mat(0x9b2427)
  g.name='Incident: '+key
  let flame=[],smoke=[],keys=[],actors=[],attendant=null,handle=null,pail=null,beam=null,lights=[],carrot=null,ufo=null,cart=null,carrotLine=null,pianoBody=null,sinkhole=null,paintedWall=null
  if(key==='marbles'){
   // Instancing keeps the hundreds of glassy marbles inexpensive.
   const n=320,inst=new T.InstancedMesh(ball,mat(0xffffff,{roughness:.18,metalness:.25}),n),o=new T.Object3D(),rng=chaosRng(7832)
   const palette=[0x285db9,0xe9bbe4,0xd32a43,0x22a48d,0xf5cb41,0xcde2f6],color=new T.Color()
   for(let i=0;i<n;i++){
    const rr=.10+rng()*.12;o.position.set(rng()*26,rr+.03,(rng()-.5)*12.7);o.scale.setScalar(rr);o.updateMatrix();inst.setMatrixAt(i,o.matrix);color.setHex(palette[i%palette.length]);inst.setColorAt(i,color)
   }
   g.add(inst)
   // A small spill bin explains the marbles and makes the hazard legible.
   const bin=box(g,red,-.8,.38,-6.5,1.2,.72,.85);bin.rotation.z=-.55
  }else if(key==='wall'){
   paintedWall=incidents.wall?detailed('painted wall',()=>makeIncidentPaintedWall(T,incidents.wall)):null
   if(paintedWall)g.add(paintedWall.group)
   else{
   // Rebuild only when the set of recorded impacts changes, including seeks.
   const tex=wallTexture(),face=mat(0xffffff,{map:tex,side:T.DoubleSide,alphaTest:.5}),brick=mat(0x92593f)
   const panel=mesh(g,new T.PlaneGeometry(14,4.8),face,0,2.4,0)
   panel.rotation.y=Math.PI/2
   const canvas=tex.image,ctx=canvas.getContext('2d'),original=ctx.getImageData(0,0,1024,384)
   let previous=''
   g.userData.punch=(contacts,t)=>{
    const lanes=Object.values(contacts).filter(c=>c.start!=null&&c.start<=t).map(c=>c.lane)
    const signature=lanes.join(',')
    if(previous===signature)return
    previous=signature;ctx.putImageData(original,0,0);ctx.save()
    ctx.globalCompositeOperation='destination-out'
    for(const lane of lanes){
     ctx.save();ctx.translate(512-lane*1024/14,384)
     // Frontal silhouette with ears, shoulders, boots and separated legs.
     const outline=[[-37,0],[-43,-69],[-62,-80],[-48,-99],[-54,-123],[-38,-160],[-22,-166],[-26,-202],[-14,-190],[0,-195],[15,-190],[27,-202],[22,-166],[38,-160],[54,-123],[48,-99],[62,-80],[43,-69],[37,0],[12,0],[6,-58],[-6,-58],[-12,0]]
     ctx.beginPath();for(const [x,y] of outline)ctx.lineTo(x,y);ctx.closePath();ctx.fill()
     ctx.fillRect(-24,-210,48,61);ctx.beginPath();ctx.arc(0,-215,20,0,2*Math.PI);ctx.fill()
     ctx.restore()
    }
    ctx.restore();tex.needsUpdate=true
   }
   for(let i=0;i<8;i++){
    const spray=new T.Group();g.add(spray);actors.push(spray)
    for(let j=0;j<7;j++)box(spray,brick,0,0,0,.22,.14,.27)
   }
   box(g,brick,0,4.77,0,.76,.20,14.2)
   }
  }else if(key==='rockets'){
   for(const side of [-1,1]){
    const p=new T.Group();p.position.z=side*.72;g.add(p)
    const toy=incidents.space?detailed('toy rocket',()=>makeIncidentToyRocket(T,incidents.space,side)):null
    if(toy)p.add(toy)
    else{
     cyl(p,metal,0,0,0,.25,.25,1.2,Math.PI/2)
     cyl(p,red,.81,0,0,0,.25,.53,-Math.PI/2)
     cyl(p,dark,-.68,0,0,.20,.29,.22,Math.PI/2)
     for(const x of [-.35,.33])cyl(p,dark,x,0,0,.265,.265,.095,Math.PI/2)
     box(p,red,-.52,-.24,side*.14,.30,.39,.09)
    }
    for(const [c,opacity,n] of [[0xf26913,.93,1],[0xffdc50,.98,.6]]){
     const o=mesh(p,new T.ConeGeometry(.22*n,1.15*n,18),new T.MeshBasicMaterial({color:c,transparent:true,opacity,depthWrite:false}),-1.24,0,0);o.rotation.z=Math.PI/2;flame.push(o)
    }
    for(let i=0;i<7;i++){const o=ell(p,new T.MeshStandardMaterial({color:0xb0b5c0,transparent:true,opacity:.19,depthWrite:false}),-1.5-i*.37,0,0,.23,.23,.23);smoke.push(o)}
   }
   box(g,dark,0,.03,0,.23,.10,1.5)
  }else if(key==='boot'){
   if(cowboyBoot)g.add(cowboyBoot.clone(true))
   else{
   const leather=mat(0x57321f),sole=mat(0x272226),trim=mat(0xa6794b)
   ell(g,leather,.51,.82,0,1.65,.67,.74);box(g,sole,.37,.30,0,3.05,.24,1.48);box(g,sole,-.65,.10,0,.85,.28,1.46)
   ell(g,leather,-.67,2.08,0,.72,1.65,.73);cyl(g,trim,-.67,3.35,0,.74,.74,.25)
   for(let i=0;i<5;i++){const lace=box(g,trim,-.05,1.45+i*.30,0,.11,.10,1.06);lace.rotation.x=(i%2?.14:-.14)}
   cyl(g,mat(0xd5d8cf),-.67,4.10,0,.60,.6,1.45)
   // Rebase the model on the top of the shaft for a proper swinging leg.
   for(const part of g.children){part.position.x+=.67;part.position.y-=4.10}
   }
  }else if(key==='piano'){
   const wood=mat(0x271b1a,{roughness:.36}),polish=mat(0x442b24,{roughness:.29}),white=mat(0xf6f1df)
   pianoBody=incidents.piano?detailed('piano',()=>makeIncidentPiano(T,incidents.piano)):null
   if(pianoBody)g.add(...pianoBody.children.slice())
   else{
   // Upright piano with recognisable keyboard, brass pedals, legs and lid.
   box(g,wood,0,1.04,0,1.16,1.53,2.55);box(g,polish,.04,1.83,0,1.30,.17,2.69)
   box(g,polish,.70,.91,0,.52,.23,2.63)
   for(let i=0;i<21;i++){const z=(i-10)*.115;box(g,white,.86,1.045,z,.31,.058,.106);if(![2,6].includes(i%7))box(g,dark,.77,1.10,z+.055,.19,.053,.05)}
   for(const side of [-1,1]){box(g,wood,.72,.42,side*1.1,.22,.76,.22);box(g,wood,-.42,.26,side*1.05,.22,.51,.22)}
   for(let i=0;i<3;i++)box(g,mat(0xcda759,{metalness:.55}),.59,.15,(i-1)*.18,.21,.06,.085)
   }
   actors.push(...g.children)
   for(const o of actors)o.userData.home=o.position.clone()
   for(let i=0;i<12;i++){const k=box(g,i%3?white:dark,0,0,0,.25,.06,.12);k.visible=false;keys.push(k)}
  }else if(key==='ufo'){
   const ship=new T.Group();g.add(ship)
   const alloy=mat(0x92aeb5,{metalness:.72,roughness:.25}),glass=mat(0x7cb8c7,{metalness:.35,roughness:.17}),darkMetal=mat(0x344b52,{metalness:.7})
   const saucerModel=incidents.space?detailed('saucer',()=>makeIncidentSaucer(T,incidents.space)):null
   if(saucerModel)ship.add(saucerModel)
   else{
    ell(ship,alloy,0,0,0,3.6,.60,3.6);ell(ship,alloy,0,-.32,0,2.4,.55,2.4);ell(ship,glass,0,.57,0,1.5,1.12,1.5)
    cyl(ship,darkMetal,0,-.68,0,1.10,1.10,.22)
   }
   // An illuminated ring around the emitter changes colour with the observed action.
   const glowMaterial=(color,opacity=.35)=>new T.MeshBasicMaterial({color,transparent:true,opacity,depthWrite:false,blending:T.AdditiveBlending})
   const rim=mesh(ship,new T.TorusGeometry(.91,.105,12,40),glowMaterial(0x89dcff,.9),0,-.81,0);rim.rotation.x=Math.PI/2
   const core=ell(ship,glowMaterial(0xc3ffe2,.85),0,-.82,0,.68,.13,.68)
   for(let i=0;i<12;i++){const a=i*Math.PI/6,r=saucerModel?3.56:3.12;lights.push(ell(ship,new T.MeshBasicMaterial({color:0x8ddfff}),r*Math.cos(a),saucerModel?-.22:-.15,r*Math.sin(a),.25,.16,.25))}
   beam=mesh(g,new T.CylinderGeometry(.65,2.45,1,32,1,true),new T.MeshBasicMaterial({color:0x89dcff,transparent:true,opacity:.19,depthWrite:false,side:T.DoubleSide}),0,-5,0,1,10,1)
   const rings=[]
   for(let i=0;i<4;i++){const ring=mesh(g,new T.TorusGeometry(1,.035,6,32),glowMaterial(0x89dcff,.5),0,0,0);ring.rotation.x=Math.PI/2;rings.push(ring)}
   // Runner-local effects remain separate from the departing UFO.
   const fx=new T.Group();scene.add(fx);fx.visible=false
   const halo=ell(fx,glowMaterial(0x71ff26,.13),0,1.3,0,2.25,1.12,.76)
   const chargeRing=mesh(fx,new T.TorusGeometry(1,.035,8,36),glowMaterial(0xbaff43,.55),0,1.15,0,1.75,.75,1);chargeRing.rotation.x=Math.PI/2
   const burst=mesh(fx,new T.TorusGeometry(1,.055,8,36),glowMaterial(0xff6527,.8),0,1.25,0,1,1,1);burst.rotation.x=Math.PI/2
   const streaks=[]
   for(let i=0;i<9;i++)streaks.push(ell(fx,glowMaterial(0xaaff35,.5),0,0,0,.45,.045,.045))
   // A transient PointLight changes the shader key for every lit mesh.
   // Keep the release flash local to the runner, even in split-screen.
   const flash=ell(fx,glowMaterial(0xff6926,.2),0,1.34,0,1.82,1.55,1.12)
   ufo={ship,rim,core,rings,fx,halo,chargeRing,burst,streaks,flash}
  }else if(key==='milk'){
   attendant=incidents.farm?detailed('farmer',()=>makeIncidentFarm(T,incidents.farm,'milk')):null
   if(attendant)g.add(attendant);else attendant=human(g)
   pail=new T.Group();g.add(pail)
   cyl(pail,metal,0,.23,0,.25,.18,.43)
   cyl(pail,mat(0xeae8dd),0,.448,0,.22,.22,.035)
   handle=mesh(pail,new T.TorusGeometry(.25,.023,6,16,Math.PI),metal,0,.42,0);handle.rotation.y=Math.PI/2
   cart=incidents.cartCarrot?detailed('dairy cart',()=>makeIncidentDairyCart(T,incidents.cartCarrot)):null
   if(cart)g.add(cart.group)
   else{
   // A small electric dairy cart keeps the attendant and pail together.
   box(g,red,0,.28,1.05,1.94,.17,1.22)
   box(g,metal,0,.40,1.05,1.88,.08,1.18)
   box(g,dark,-.15,.57,1.2,.50,.26,.53)
   box(g,red,-.77,.66,1.12,.39,.5,.94)
   for(const x of [-.63,.63])for(const z of [.48,1.62]){
    const wheel=cyl(g,dark,x,.22,z,.215,.215,.14);wheel.rotation.x=Math.PI/2
    const hub=cyl(g,metal,x,.22,z,.11,.11,.155);hub.rotation.x=Math.PI/2
    const spoke=box(g,red,x,.22,z,.16,.04,.17);actors.push(spoke)
   }
   for(const z of [.67,1.42])ell(g,mat(0xffefac,{emissive:0xffca42}),.95,.31,z,.05,.065,.085)
   }
  }else if(key==='sheep'){
   for(let i=0;i<9;i++){
    const sheep=incidents.sheep?detailed('sheep',()=>makeIncidentSheep(T,incidents.sheep,i)):null
    if(sheep){g.add(sheep);actors.push(sheep)}else actors.push(animal(g,'sheep',i))
   }
   attendant=incidents.farm?detailed('shepherd',()=>makeIncidentFarm(T,incidents.farm,'sheep')):null
   if(attendant)g.add(attendant)
   else{attendant=human(g);cyl(attendant,mat(0x664b2b),.38,.56,.24,.025,.035,1.25,.20)}
  }else if(key==='carrot'){
   cyl(g,mat(0x684d32),.88,.03,0,.035,.045,2.1,Math.PI/2)
   carrot=incidents.cartCarrot?detailed('carrot',()=>makeIncidentCarrot(T,incidents.cartCarrot)):null
   if(carrot){
    carrotLine=cyl(g,dark,1.90,-.41,0,.013,.013,.82)
    g.add(carrot);carrot.position.set(1.90,-.81,0)
   }else{
    cyl(g,dark,1.90,-.40,0,.013,.013,.82)
    carrot=new T.Group();g.add(carrot);carrot.position.set(1.90,-.89,0)
    const root=mesh(carrot,new T.ConeGeometry(.13,.48,16),mat(0xf68a1f),0,0,0);root.rotation.z=Math.PI
    for(let i=0;i<4;i++){const leaf=ell(carrot,mat(0x4c922d),0,.27,0,.035,.16,.045);leaf.rotation.z=(i-1.5)*.5;leaf.rotation.x=(i-1.5)*.4}
   }
  }else if(key==='hounds'){
   for(let i=0;i<3;i++)actors.push(hound(g,i))
  }else if(key==='sinkhole'){
   sinkhole=incidents.sinkhole?detailed('sinkhole',()=>makeIncidentSinkhole(T,incidents.sinkhole)):null
   if(sinkhole){g.add(sinkhole.group);keys.push(...(sinkhole.debris||[]))}
   else{
   const soil=mat(0x6a4830),edge=mat(0x9c754d),shadow=new T.MeshBasicMaterial({color:0x191817})
   // An irregular dark excavation decal and a raised fractured rim make the
   // obstacle read as a hole without changing the shared ground mesh.
   ell(g,shadow,0,.045,0,6.5,.025,5.1)
   ell(g,mat(0x413328),0,.051,0,5.6,.029,4.15)
   ell(g,shadow,0,.078,0,4.8,.025,3.8)
   for(let i=0;i<30;i++){const a=i*2*Math.PI/30,r=.9+.09*Math.sin(i*2.9);const rock=ell(g,i%2?soil:edge,6.4*r*Math.cos(a),.12,4.95*r*Math.sin(a),.7+.2*Math.sin(i*3),.20+.13*Math.sin(i*4)**2,.5);rock.rotation.y=-a}
   for(let i=0;i<12;i++){const a=i*2.4;const rock=box(g,edge,6.1*Math.cos(a),.25,5.0*Math.sin(a),.52,.31,.31);rock.rotation.set(i,2*i,.4*i);keys.push(rock)}
   }
  }
  scene.add(g);g.visible=false;return {g,flame,smoke,keys,actors,attendant,handle,pail,beam,lights,carrot,ufo,cart,carrotLine,pianoBody,sinkhole,paintedWall}
 }
 function place(group,m,lane,height=0){const [x,z,yaw]=track(m,lane);group.position.set(x,height,z);group.rotation.set(0,yaw,0)}
 const v=new T.Vector3(),q=new T.Quaternion(),offset=new T.Vector3()
 // Scheduling draws without replacement. Reuse one hidden saucer across
 // races and replays, regardless of its index in the recorded incidents.
 const saucer=build('ufo')
 cache.set('ufo',saucer)
 // Prepare the detailed boot before the race, including texture uploads.
 const boot=cowboyBoot?build('boot'):null
 if(boot)cache.set('boot',boot)
 const detailedKeys=[]
 for(const [key,available] of [['piano',incidents.piano],['rockets',incidents.space],['milk',incidents.farm||incidents.cartCarrot],['sheep',incidents.sheep||incidents.farm],['carrot',incidents.cartCarrot],['sinkhole',incidents.sinkhole],['wall',incidents.wall]]){
  if(available){cache.set(key,build(key));detailedKeys.push(key)}
 }
 async function warmIncidents(renderer,camera){
  // Upload textures just once before playback rather than on incident onset.
  const textures=new Set(),groups=detailedKeys.map(key=>cache.get(key).g)
  if(incidents.space)groups.push(saucer.g)
  for(const group of groups)group.traverse(o=>{
   if(o.isMesh||o.isSprite)for(const material of Array.isArray(o.material)?o.material:[o.material])for(const key of ['map','normalMap','roughnessMap','metalnessMap','emissiveMap','aoMap','alphaMap'])if(material?.[key]?.isTexture)textures.add(material[key])
  })
  for(const texture of textures)renderer.initTexture(texture)
  await Promise.all(detailedKeys.map(key=>renderer.compileAsync(cache.get(key).g,camera,scene)))
 }
 async function warmBoot(renderer,camera){
  if(!boot)return
  const textures=new Set()
  boot.g.traverse(o=>{if(o.isMesh)for(const key of ['map','normalMap','roughnessMap','metalnessMap'])if(o.material[key])textures.add(o.material[key])})
  for(const texture of textures)renderer.initTexture(texture)
  await renderer.compileAsync(boot.g,camera,scene)
 }
 function warmUfo(renderer,camera){
  return Promise.all([saucer.g,saucer.ufo.fx].map(group=>
   renderer.compileAsync(group,camera,scene)))
 }
 return {warmUfo,warmBoot,warmIncidents,draw(recording,t,frame,variants){
  if(incidents.sinkCutout)setIncidentSinkholeGround(incidents.sinkCutout,null,0)
  for(const p of cache.values()){p.g.visible=false;if(p.ufo)p.ufo.fx.visible=false}
  const effects=activeChaos(recording,t).filter(e=>e.key!=='hounds')
  for(const e of recording?.incidents||[])if(e.key==='hounds'&&t>=houndWindow(e,0).entryStart&&t<houndWindow(e,2).leaveEnd)effects.push(e)
  for(const e of effects){
   const key=e.key==='hounds'?e.key+':'+e.uid:e.key
   let p=cache.get(key);if(!p){p=build(e.key);cache.set(key,p)}
   const {g}=p,age=t-e.start,h=e.target===null?null:frame[e.target],n=e.target===null?null:variants[e.target]
   if(h&&e.key!=='hounds'&&(h.state==='Finished'||h.state==='Retired'))continue
   g.visible=true;g.scale.setScalar(1)
   if(e.key==='marbles'){place(g,e.x,0,-.35*(1-motionEase(0,.9,age)))}
   else if(e.key==='wall'){
    place(g,e.x,0,-5*(1-motionEase(0,1.2,age)))
    if(p.paintedWall){p.paintedWall.punch(e.contacts,t);poseIncidentWallDebris(p.paintedWall,e.contacts,t)}
    else{
    g.userData.punch(e.contacts,t)
    p.actors.forEach((spray,i)=>{
     const c=e.contacts[i],u=t-c?.start
     spray.visible=c?.start!=null&&u>=0&&u<.85
     if(!spray.visible)return
     spray.position.z=c.lane
     spray.children.forEach((o,j)=>{
      o.position.set((3+j%4)*u,Math.max(.08,.6+j*.21+u*(1+j%3)-8*u*u),Math.sin(j*4)*(.5+2*u))
      o.rotation.set(j+u*9,u*7,j)
      o.scale.set(.22,.14,.27).multiplyScalar(1-motionEase(.5,.85,u))
     })
    })
    }
    if(e.end-t<.65)g.position.y-=5*motionEase(0,.65,.65-(e.end-t))
   }else if(e.key==='rockets'){
    if(!n?.root.visible){g.visible=false;continue}
    n.saddle.getWorldPosition(v);n.root.getWorldQuaternion(q);g.position.copy(v).add(offset.set(-.53,-.48,0).applyQuaternion(q));g.quaternion.copy(q)
    if(field[e.target].species==='rhino'||field[e.target].species==='cow')g.scale.z=1.28
    const power=t<e.impact?0:e.outcome==='Sputtering engine'?(Math.sin(age*24)>.2?.45:0):e.outcome==='Erratic thrust'?.65+.35*Math.sin(age*19):1
    for(const [i,f] of p.flame.entries()){f.visible=power>.03;f.scale.set(.85,.45+power*1.35+.16*Math.sin(age*36+i),.85)}
    for(const [i,o] of p.smoke.entries()){o.visible=age>.6;o.position.y=.10*Math.sin(i*.9+age*4);o.scale.setScalar(.17+i%7*.048+Math.sin(age*3+i)*.04)}
   }else if(e.key==='boot'){
    const kick=bootKickPose(e,t,h)
    place(g,kick.m,kick.lane,cowboyBootHeight(kick,cowboyBoot?.userData.swingHull));g.rotation.order='YXZ';g.rotation.z=kick.angle
    g.scale.setScalar(kick.scale)
   }else if(e.key==='piano'){
    const u=clamp(age/1.4,0,1),after=Math.max(0,t-e.impact),dodge=e.outcome==='Narrow escape'?1.9:e.outcome==='Glancing blow'?.85:0
    const impactX=e.impactX??h.x,impactLane=e.impactLane??h.y
    place(g,(t<e.impact?h.x:impactX)-1.7,(t<e.impact?h.y:impactLane)+dodge,12*(1-u*u)+Math.max(0,1.25*Math.sin(after*7)*Math.exp(-after*2.8)))
    g.rotation.z=after>0?-.15*Math.sin(after*8)*Math.exp(-after):.06*Math.sin(age*4)
    const burst=e.outcome==='Narrow escape'?0:after
    p.actors.forEach((o,i)=>{
     const home=o.userData.home
     o.visible=burst<1.55
     o.position.set(home.x+(2+Math.sin(i*17)*4)*burst,Math.max(.09,home.y+burst*(2+i%5)-6*burst**2),home.z+Math.cos(i*7)*burst*4)
     o.rotation.set(burst*Math.sin(i)*7,burst*(i%7-3),burst*Math.cos(i)*6)
    })
    for(const [i,k] of p.keys.entries()){k.visible=burst>0&&burst<1.4;k.position.set(Math.sin(i*2.9)*after*2,Math.max(0,1.4+after*(2+i%3)-after*after*4),Math.cos(i*2.9)*after*2);k.rotation.set(after*4+i,after*5,0)}
   }else if(e.key==='ufo'){
    const u=ufoVisualPose(recording,e,t,h),f=p.ufo
    place(g,u.m,u.lane,u.height)
    f.ship.rotation.set(0,u.spin,u.tilt,'YXZ')
    f.rim.material.color.setHex(u.rimColor);f.core.material.color.setHex(u.rimColor)
    f.core.scale.set(.68+.25*u.eject,.13+.14*u.eject,.68+.25*u.eject)
    p.beam.visible=u.beamOpacity>.005
    const length=Math.max(.01,u.height-.84)
    p.beam.scale.y=length;p.beam.position.y=-length/2-.83
    p.beam.material.color.setHex(u.beamColor);p.beam.material.opacity=u.beamOpacity
    for(const [i,l] of p.lights.entries()){
     l.material.color.setHex(u.rimColor);const pulse=.20+.10*Math.sin(u.age*9+i)**2+.1*u.eject
     l.scale.set(pulse,.16,pulse)
    }
    for(const [i,r] of f.rings.entries()){
     const progress=((u.age*.8+u.eject*.15+i*.25)%1+1)%1
     r.visible=p.beam.visible;r.position.y=-.85-length*progress
     r.scale.setScalar(.70+progress*1.75);r.material.color.setHex(u.beamColor);r.material.opacity=u.beamOpacity*(1-progress)*1.8
    }
    f.fx.visible=u.runnerFx
    if(f.fx.visible){
     const [x,z,yaw]=track(h.x-1.85,h.y)
     if(n?.root?.visible)f.fx.position.copy(n.root.position)
     else f.fx.position.set(x,ufoRacerPose(recording,t,e.target,h)?.height??h.air??0,z)
     f.fx.rotation.y=yaw
     f.halo.visible=u.charge>.01;f.halo.material.opacity=.12*u.charge
     f.chargeRing.visible=u.charge>.01;f.chargeRing.material.opacity=.68*u.charge
     f.chargeRing.position.y=1.15+.25*Math.sin(u.age*14)
     f.burst.visible=u.eject>.01;f.burst.material.opacity=.75*u.eject
     f.burst.scale.setScalar(.55+2.7*motionEase(u.release-.76,u.release+.28,t))
     for(const [i,streak] of f.streaks.entries()){
      const q=((u.age*3+i*.173)%1+1)%1,theta=i*2.4
      streak.visible=u.charge>.01;streak.position.set(-.6-4.7*q,1.25+.70*Math.sin(theta+q),.64*Math.cos(theta+q))
      streak.scale.set(.48+q*.8,.04,.04);streak.material.opacity=.58*u.charge*(1-q)
     }
     f.flash.material.color.setHex(u.charge>.01?0x82ff30:0xff5a26)
     f.flash.material.opacity=.13*u.charge+.24*u.eject
    }
   }else if(e.key==='milk'){
    const after=t-e.impact,hold=e.outcome==='Interrupted milking'?2.6:e.outcome==='Full milk pail'?5.1:4
    const entering=motionEase(0,2.1,age),leaving=motionEase(hold,hold+2,after)
    const side=(e.impactLane??h.y)>0?-1:1
    const cartTravel=h.x-2.25-7*(1-entering)-13*leaving
    place(g,cartTravel,h.y+side*(3.8*(1-entering)+4*leaving))
    g.scale.z=side
    if(p.cart)poseIncidentDairyCart(p.cart,cartTravel,h.speed??1)
    else for(const spoke of p.actors)spoke.rotation.z=-h.x/.215
    const a=p.attendant
    if(p.cart&&a.userData.incidentFarm)a.position.set(-.19,.18,1.24)
    else a.position.set(-.13,.06,1.15)
    a.rotation.y=Math.PI/2
    const seated=motionEase(0,.25,after)*(1-motionEase(hold-.2,hold+.3,after))
    if(a.userData.incidentFarm)poseIncidentFarm(a,{age,seated,kind:'milk'})
    else{
     a.rotation.z=-.16*seated
     for(const l of a.legs)l.rotation.z=-.98
     for(const [i,l] of a.arms.entries())l.rotation.z=.36+seated*(.72+.30*Math.sin(age*11+i*Math.PI))
    }
    p.pail.position.set(.41,.45,.73);p.handle.rotation.z=leaving*.7
   }else if(e.key==='sheep'){
    place(g,e.x,0)
    for(const [i,a] of p.actors.entries()){
     const progress=motionEase(.4+i*.32,10+i*.32,age)
     a.position.set((i%3-1)*1.1,.03,10.5-progress*21+Math.floor(i/3)*.95)
     a.rotation.y=Math.PI/2
     const moving=progress>0&&progress<1?1:0
     if(a.userData.incidentSheep)poseIncidentSheep(a,age+i*.22,moving)
     else strideActor(a,age+i*.22,moving)
    }
    p.attendant.position.set(-1.2,0,14-24*motionEase(1.6,13.2,age));p.attendant.rotation.y=Math.PI/2
    if(p.attendant.userData.incidentFarm)poseIncidentFarm(p.attendant,{age,kind:'sheep'})
    else strideActor(p.attendant,age,.8)
   }else if(e.key==='carrot'){
    if(!n?.root.visible){g.visible=false;continue}
    n.saddle.getWorldPosition(v);n.root.getWorldQuaternion(q);g.position.copy(v).add(offset.set(.24,.42,.08).applyQuaternion(q));g.quaternion.copy(q)
    g.rotateZ(.11*Math.sin(age*5))
    const sway=.38*Math.sin(age*8);p.carrot.rotation.z=sway
    if(p.carrotLine){p.carrotLine.rotation.z=sway;p.carrotLine.position.set(1.90+.41*Math.sin(sway),.01-.41*Math.cos(sway),0);p.carrot.position.set(1.90+.82*Math.sin(sway),.01-.82*Math.cos(sway),0)}
    p.carrot.visible=!(e.outcome==='Carrot acquired'&&t>e.impact+2)
   }else if(e.key==='hounds'){
    g.position.set(0,0,0);g.rotation.set(0,0,0)
    for(const [i,a] of p.actors.entries()){
     const pose=houndPose(recording,e,t,i)
     a.visible=pose.visible
     if(!pose.visible)continue
     a.position.set(pose.x,pose.height+.025,pose.z);a.rotation.set(0,pose.yaw,0)
     if(a.houndMixer){a.houndMixer.setTime(Math.max(0,pose.age)*1.2+i*.14)}
     else{strideActor(a,pose.age*1.6+i,.95);a.tail.rotation.z=-.55+.24*Math.sin(age*14+i)}
    }
   }else if(e.key==='sinkhole'){
    place(g,e.x+3,0);const opening=motionEase(0,1.3,age)
    g.scale.set(Math.max(.01,opening),1,Math.max(.01,opening))
    if(p.sinkhole&&incidents.sinkCutout)setIncidentSinkholeGround(incidents.sinkCutout,g,opening)
    // Falling racers kick loose a second flurry of turf and stones.
    const fallTimes=Object.values(e.contacts).map(c=>c.fallTime).filter(Number.isFinite)
    const recent=fallTimes.filter(a=>a<=t&&t-a<1.2).at(-1)
    const burst=recent===undefined?age:t-recent
    for(const [i,k] of p.keys.entries()){
     const a=i*2.4,b=Math.max(0,burst*(1.7+i%3*.25)-burst*burst*2)
     k.position.set((6.1+b*.9)*Math.cos(a),.25+b,(5+b*.5)*Math.sin(a))
     k.rotation.set(i+b*2,2*i,.4*i+b*2)
    }
   }
  }
 }}
}
