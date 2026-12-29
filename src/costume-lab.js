// Standalone preview. Only the two fitted Akhal variants are constructed.
// No race clock, bets, event scheduling, race presets or audio are initialized.
async function openCostumeLab(){
 const [T,{OrbitControls},{GLTFLoader},{clone}]=await Promise.all([
  import('three'),import('three/addons/controls/OrbitControls.js'),
  import('three/addons/loaders/GLTFLoader.js'),import('three/addons/utils/SkeletonUtils.js')
 ])
 const [akhal,tack,fittedJockeys]=await Promise.all([
  loadAkhalHorse(T,GLTFLoader),loadRaceTack(T,GLTFLoader),loadFittedJockeys(T,GLTFLoader)
 ])
 if(!akhal||!tack||!fittedJockeys?.equipped||fittedJockeys.heritage)throw Error('The lab requires the fitted race models.')
 const scene=new T.Scene(),stage=$('stage')
 const camera=new T.PerspectiveCamera(29,1,.02,60)
 const renderer=new T.WebGLRenderer({alpha:true,antialias:true})
 renderer.setPixelRatio(Math.min(devicePixelRatio,1.8))
 renderer.shadowMap.enabled=true
 renderer.shadowMap.type=T.PCFSoftShadowMap
 const canvas=renderer.domElement
 canvas.setAttribute('aria-label','3D outfit preview')
 stage.prepend(canvas)
 const orbit=new OrbitControls(camera,canvas)
 orbit.minDistance=.45;orbit.maxDistance=24;orbit.maxPolarAngle=Math.PI*.51
 const keyLight=new T.DirectionalLight(0xfff2de,2.15)
 keyLight.position.set(4,7,4)
 keyLight.castShadow=true
 keyLight.shadow.mapSize.set(1024,1024)
 Object.assign(keyLight.shadow.camera,{left:-4,right:4,top:5,bottom:-4,near:.2,far:20})
 keyLight.shadow.normalBias=.014
 const rim=new T.DirectionalLight(0xe2f6ff,2.3)
 rim.position.set(-3,4,-4)
 scene.add(keyLight,rim,new T.HemisphereLight(0xfffaff,0xe8dfd4,1.76))
 const floor=new T.Mesh(new T.PlaneGeometry(40,40),new T.ShadowMaterial({color:0x253c42,opacity:.22}))
 floor.rotation.x=-Math.PI/2;floor.receiveShadow=true;scene.add(floor)
 const cube=new T.BoxGeometry(),sphere=new T.SphereGeometry(.5,12,10)
 function part(parent,color,x,y,z,w,h,d,angle=0,round=false){
  const o=new T.Mesh(round?sphere:cube,new T.MeshStandardMaterial({color}))
  o.position.set(x,y,z);o.scale.set(w,h,d);o.rotation.z=angle;parent.add(o);return o
 }
 const actors=makeStable(T,scene,part,{akhal,tack,clone,fittedJockeys,jockey:true},2).map(({horse})=>{
  if(!horse.jockey.modern)throw Error('Fitted jockey unavailable.')
  const rider=createRiderWardrobe(T,horse.jockey),mount=createHorseWardrobe(T,horse)
  for(const obj of horse.photoObjects)obj.traverse(o=>{if(o.isMesh&&!o.material.transparent)o.castShadow=true})
  return {horse,rider,mount}
 })
 const clock=labPlayhead(),motion=$('motion'),seek=$('seek')
 const groups=[
  ['Riding',[['1','Parade'],['0','At rest'],['2','Gallop'],['3','Sprint crouch'],['12','Rear & settle']]],
  ['On foot',[['stand','Fitting stance'],['17','Running'],['16','Fall & recovery'],['18','Remount']]],
  ['Special gaits',[
   ['shuffle','Sideways shuffle'],['sprint','Upright sprint'],['kangaroo','Kangaroo'],['tumbleweed','Tumbleweed'],
   ['elastic','Elastic horse'],['helicopter','Helicopter'],
   ...Object.entries(labCatalogue).map(([key,[name]])=>[key,name])
  ]]
 ]
 for(const [name,entries] of groups){
  const group=document.createElement('optgroup')
  group.label=name
  for(const [key,label] of entries)group.append(new Option(label,key))
  motion.add(group)
 }
 let actor,angle='quarter',dirty=true
 const isFoot=()=>motion.value==='stand'||motion.value==='17'
 const showHorse=()=>$('mount').checked&&!isFoot()
 function refit(){
  const k=motion.value,fit=labCatalogue[k],solo=!showHorse(),gallop=k==='2'||k==='3'
  let x=0,y=1.37,z=0,height=3.38,width=4.85
  if(isFoot()){x=.055;y=.84;height=2.02;width=1.92}
  else if(k==='16'||k==='18'){x=-.34;z=.57;height=3.78;width=5.1}
  else if(fit){x=fit[3];y=fit[4];height=fit[5]*1.12;width=Math.max(5.2,height*1.36)}
  else if(k==='12'||k in specialGaits){height=4.65;y=1.98;width=5.35
   if(k==='elastic'){x=1.5;width=8.75}
   if(k==='shuffle')x=-.38
  }else if(solo){x=gallop?.44:.19;y=gallop?1.87:1.96;height=1.99;width=2.15}
  const yaw={front:Math.PI/2,side:0,rear:-Math.PI/2,quarter:fit?.[6]??(isFoot()?1:.53)}[angle]
  const distance=Math.max(height,width/camera.aspect)/(2*Math.tan(T.MathUtils.degToRad(camera.fov/2)))
  orbit.target.set(x,y,z)
  camera.position.set(Math.sin(yaw),.106,Math.cos(yaw)).normalize().multiplyScalar(distance).add(orbit.target)
  orbit.update()
  for(const b of $('angles').children)b.setAttribute('aria-pressed',b.dataset.view===angle)
 }
 new ResizeObserver(()=>{
  const w=stage.clientWidth,h=stage.clientHeight
  renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();refit();dirty=true
 }).observe(stage)
 orbit.addEventListener('change',()=>{dirty=true})
 orbit.addEventListener('start',()=>{for(const b of $('angles').children)b.setAttribute('aria-pressed',false)})
 for(const b of $('angles').children)b.onclick=()=>{angle=b.dataset.view;refit()}
 $('fit').onclick=refit
 for(const [key,factor] of [['in',.8],['out',1.25]])$(key).onclick=()=>{
  camera.position.sub(orbit.target).multiplyScalar(factor).add(orbit.target);orbit.update()
 }
 function changeMotion(){
  const k=motion.value
  const duration=k in labCatalogue?12:k in specialGaits?gaitLabFinish[k]+gaitLanding:
   ({12:4,16:.7+JOCKEY_FALL_TIME+1.1+JOCKEY_RISE_TIME+1.4,18:JOCKEY_MOUNT_TIME+2})[k]||7
  if(k in labCatalogue)actor.horse.prepareGait(k)
  seek.max=duration;clock.reset(performance.now(),duration)
  if(k==='stand')clock.seek(0)
  $('mount').disabled=isFoot()
  if(isFoot())$('mount').checked=false
  else if(motion.dataset.onFoot==='true')$('mount').checked=true
  motion.dataset.onFoot=String(isFoot())
  refit();dirty=true
 }
 motion.onchange=changeMotion
 $('mount').onchange=()=>{refit();dirty=true}
 $('play').onclick=()=>{clock.toggle(performance.now());dirty=true}
 $('prev').onclick=()=>{clock.step(-1);dirty=true}
 $('next').onclick=()=>{clock.step(1);dirty=true}
 $('speed').onchange=()=>clock.speed(performance.now(),+$('speed').value)
 seek.oninput=()=>{clock.seek(+seek.value);dirty=true}
 function draw(time){
  const k=motion.value,stride=7
  const h=k in labCatalogue?labStuntPreview(k,time,stride):k in specialGaits?specialGaits[k](time,stride):
   motionPreview(k==='stand'?17:+k,Math.min(time,clock.duration-.000001),stride)
  if(isFoot()){
   h.riderX=h.riderY=0
   if(k==='stand'){h.speed=h.riderSpeed=h.riderCycle=0;h.riderState='Left behind'}
  }
  const yaw=(h.stunt||h[k])?.yaw||0
  const {horse,rider,mount}=actor
  horse.root.visible=true
  horse.root.rotation.set(0,yaw,0)
  horse.root.position.set(.74*(Math.cos(yaw)-1),0,-.74*Math.sin(yaw))
  horse.pose(h,stride,time)
  rider.update(time,h.riderSpeed||h.speed);mount.update(time,h.speed)
  horse.root.visible=showHorse()
  renderer.render(scene,camera)
  seek.value=time
  $('time').textContent=time.toFixed(2)+' / '+clock.duration.toFixed(2)+' s'
  $('play').textContent=clock.playing?'Pause':'Play'
 }
 function render(now){
  if(clock.playing||dirty){draw(clock.tick(now));dirty=false}
  requestAnimationFrame(render)
 }
 const labels={pattern:'Body pattern',sleeves:'Sleeves',cover:'Cap cover',headwear:'Headwear',face:'Face',neck:'Neck',torso:'Torso',back:'Back',hands:'Hands',waist:'Waist',
  legs:'Legs',feet:'Feet',accessory:'Accessory',fabric:'Fabric',coat:'Coat',horseHead:'Headwear',horseEyes:'Eyes',
  horseNeck:'Neck',horseBody:'Covering',horseSaddle:'Saddle',horseTail:'Tail'}
 const controls=new Map([['primary',$('primary')],['accent',$('accent')]])
 for(const [slot,title] of Object.entries(labels)){
  const select=document.createElement('select'),label=document.createElement('label')
  select.id='slot-'+slot
  for(const [name,value] of Object.entries(wardrobeChoices[slot]))select.add(new Option(value,name))
  controls.set(slot,select);label.append(title,select)
  $(slot==='coat'||slot in horseWardrobeSlots?'horseSlots':'riderSlots').append(label)
 }
 function switchTab(horse){
  $('horsePanel').hidden=!horse;$('riderPanel').hidden=horse
  $('horseTab').setAttribute('aria-pressed',horse);$('riderTab').setAttribute('aria-pressed',!horse)
  if(horse&&!showHorse()){
   motion.value='1';$('mount').checked=true;changeMotion()
  }
 }
 $('horseTab').onclick=()=>switchTab(true)
 $('riderTab').onclick=()=>switchTab(false)
 const say=msg=>{$('message').textContent=msg}
 let outfit,loaded=null
 function disposeScene(source){
  const resources=new Set()
  source.traverse(o=>{
   if(!o.isMesh)return
   resources.add(o.geometry)
   if(o.skeleton)resources.add(o.skeleton)
   for(const m of [o.material].flat()){
    resources.add(m)
    for(const v of Object.values(m))if(v?.isTexture)resources.add(v)
   }
  })
  for(const item of resources){item.dispose();item.image?.close?.()}
 }
 function unload(){
  if(!loaded)return
  loaded.owner.remove(loaded.slot);disposeScene(loaded.source);loaded=null
  $('garment').textContent='';$('remove').hidden=true;dirty=true
 }
 function dress(value){
  const next=normalizeWardrobe(value),model=actors[next.shape==='male'?0:1]
  if(model!==actor){
   unload();actor?.horse.hide();actor=model
   if(motion.value in labCatalogue)actor.horse.prepareGait(motion.value)
  }
  if(!outfit||next.coat!==outfit.coat||next.shape!==outfit.shape){
   const coat=+next.coat,hair=coat===6?3:0
   actor.horse.setMarkings({coat,face:1,legs:[0,1,2,0],mane:hair,tail:hair,seed:4})
  }
  outfit=next
  actor.rider.apply(next);actor.mount.apply(next)
  for(const [key,element] of controls)element.value=next[key]
  for(const b of $('build').children)b.setAttribute('aria-pressed',b.dataset.shape===next.shape)
  for(const b of $('swatches').children)b.setAttribute('aria-pressed',b.dataset.primary===next.primary&&b.dataset.accent===next.accent)
  for(const slot of ['pattern','sleeves'])controls.get(slot).parentElement.hidden=next.torso!=='silks'
  dirty=true
 }
 function change(patch){
  if(loaded&&Object.hasOwn(patch,loaded.slot))unload()
  dress({...outfit,...patch});say('')
 }
 for(const [key,element] of controls)element.oninput=()=>change({[key]:element.value})
 for(const b of $('build').children)b.onclick=()=>change({shape:b.dataset.shape})
 for(const [name,primary,accent] of wardrobePalette){
  const b=document.createElement('button')
  b.title=name;b.setAttribute('aria-label',name)
  b.style.background='linear-gradient(115deg,'+primary+' 60%,'+accent+' 60%)'
  Object.assign(b.dataset,{primary,accent});b.onclick=()=>change({primary,accent});$('swatches').append(b)
 }
 const looks=$('looks'),dialog=$('dialog'),field=$('outfitName')
 let saved=new Map()
 try{saved=readWardrobe(localStorage)}catch{}
 const examples=[...wardrobeExamples]
 if(location.hash.length>1)examples.push(['Shared outfit',normalizeWardrobe(Object.fromEntries(new URLSearchParams(location.hash.slice(1))))])
 const savedName=()=>looks.value.startsWith('user:')?looks.value.slice(5):null
 function populate(selected){
  looks.replaceChildren()
  examples.forEach(([title],i)=>looks.add(new Option(title,'set:'+i)))
  for(const name of saved.keys())looks.add(new Option(name,'user:'+name))
  looks.value=selected;$('del').hidden=!savedName()
 }
 function restore(){
  unload()
  const name=savedName()
  dress(name?saved.get(name):examples[Number(looks.value.slice(4))][1])
  $('del').hidden=!name;say('')
 }
 looks.onchange=restore;$('reset').onclick=restore
 $('save').onclick=()=>{
  field.value=savedName()||'';field.oninput()
  dialog.showModal();field.select()
 }
 field.oninput=()=>{
  $('hint').textContent=(saved.has(field.value.trim())?'Saving will replace this outfit.':'Saved in this browser.')+
   (loaded?' The local garment is preview-only.':'')
 }
 $('cancel').onclick=()=>dialog.close()
 function persist(updated,selection){
  try{writeWardrobe(localStorage,updated)}catch{say('Storage unavailable. Use Copy link to keep your outfit.');return false}
  saved=updated;populate(selection);return true
 }
 $('saveForm').onsubmit=e=>{
  e.preventDefault()
  const name=field.value.trim()
  if(!name){$('hint').textContent='Enter an outfit name.';field.focus();return}
  dialog.close()
  if(persist(new Map(saved).set(name,outfit),'user:'+name))say('Outfit saved in this browser.')
 }
 $('del').onclick=()=>{
  const name=savedName()
  if(!name||!confirm('Delete “'+name+'” from this browser?'))return
  const updated=new Map(saved);updated.delete(name)
  if(persist(updated,'set:0'))restore()
 }
 $('share').onclick=async()=>{
  const link=wardrobeLink(location.href,outfit)
  try{await navigator.clipboard.writeText(link);say(loaded?'Link copied without the local garment.':'Outfit link copied.')}
  catch{prompt('Copy this outfit link',link)}
 }
 $('remove').onclick=unload
 $('file').onchange=async e=>{
  const file=e.target.files[0]
  if(!file)return
  e.target.value='';e.target.disabled=true
  let source
  try{
   if(!file.name.toLowerCase().endsWith('.glb')||file.size>20*1024*1024)throw Error('Select a GLB up to 20 MB.')
   const manager=new T.LoadingManager()
   manager.setURLModifier(url=>{
    if(!/^(blob:|data:)/.test(url))throw Error('Embed all garment textures in the GLB.')
    return url
   })
   const gltf=await new GLTFLoader(manager).parseAsync(await file.arrayBuffer(),'')
   source=gltf.scene
   const {wardrobeShape:shape,wardrobeSlot:slot}=gltf.userData
   if(!Object.hasOwn(wardrobeChoices.shape,shape)||!Object.hasOwn(riderWardrobeSlots,slot)||['fabric','pattern','sleeves','cover'].includes(slot))throw Error('Use the wardrobe exporter to tag a fitted garment.')
   if(shape!==outfit.shape)throw Error('Choose the '+shape+' jockey first.')
   unload()
   actor.rider.wear(slot,gltf.scene)
   loaded={slot,owner:actor.rider,source}
   $('garment').textContent=file.name+' · '+labels[slot];$('remove').hidden=false
   dirty=true
  }catch(err){
   if(source)disposeScene(source)
   $('garment').textContent='Could not fit garment. '+err.message
  }
  finally{e.target.disabled=false}
 }
 const look=new URLSearchParams(location.search).get('look')
 const requested=labPairs.get('pair'+Number(look))?.name
 const index=examples.findIndex(([title])=>title===requested)
 populate('set:'+(location.hash.length>1?examples.length-1:index>=0?index:({tie:3,duo:4,police:5}[look]||0)))
 restore();changeMotion()
 draw(0);$('status').hidden=true;requestAnimationFrame(render)
}
openCostumeLab().catch(err=>{
 console.error(err)
 $('status').textContent='Unable to open Costume Lab. '+err.message
})
