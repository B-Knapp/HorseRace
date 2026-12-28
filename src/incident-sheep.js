// Nine sheep, three different designs. Source rigs and material appearance retained;
// the two static Mint donors have offline 2-segment leg/head rigs and compact LODs.
// All assets are local, CC0; details in assets/incident/sheep/CREDITS.md.
const incidentSheepFiles=['blackface','white','valais']
async function loadIncidentSheep(T){
 try{
  const [{GLTFLoader},{clone}]=await Promise.all([import('three/addons/loaders/GLTFLoader.js'),import('three/addons/utils/SkeletonUtils.js')])
  const loader=new GLTFLoader()
  const variants=await Promise.all(incidentSheepFiles.map(async (name)=>{
   try{
    const gltf=await loader.loadAsync('./assets/incident/sheep/'+name+'.glb?v=1')
    return {scene:gltf.scene,clips:gltf.animations}
   }catch(error){console.warn('Incident sheep unavailable: '+name,error);return null}
  }))
  return variants.some(Boolean)?{variants,clone}:null
 }catch(error){console.warn('Incident sheep pack unavailable; using original procedural sheep',error);return null}
}
function makeIncidentSheep(T,pack,i){
 const type=i%3,variant=pack?.variants[type]
 if(!variant)return null
 const actor=new T.Group(),display=new T.Group(),model=pack.clone(variant.scene)
 actor.add(display);display.add(model)
 model.updateMatrixWorld(true)
 const box=new T.Box3().setFromObject(model,true),dims=box.getSize(new T.Vector3()),mid=box.getCenter(new T.Vector3())
 // Source meshes all face +Z; racing actors face +X. Scale uniformly so the
 // retextured flock retains the proportions of all three different breeds.
 const scale=Math.min(1.44/dims.z,1.14/dims.y)*[1,.95,1.04][Math.floor(i/3)%3]
 model.rotation.y=Math.PI/2
 model.scale.setScalar(scale)
 model.position.set(-mid.z*scale,-box.min.y*scale,mid.x*scale)
 model.updateMatrixWorld(true)
 model.traverse(o=>{if(o.isSkinnedMesh)o.frustumCulled=false})
 actor.incidentSheep={type,display,model,scale,phase:i*.173}
 if(type===0){
  const mixer=new T.AnimationMixer(model)
  const idle=variant.clips.find(x=>x.name==='idle'),trot=variant.clips.find(x=>x.name==='trot')
  if(!idle||!trot)return null
  const iAction=mixer.clipAction(idle),tAction=mixer.clipAction(trot)
  iAction.play();tAction.play()
  Object.assign(actor.incidentSheep,{mixer,iAction,tAction})
 }else{
  const joints=[]
  // All bind-pose bone axes are measured relative to the unrotated source
  // scene so a positive angle is about the model's lateral, sagittal axis.
  for(const n of ['front_L_upper','front_L_lower','front_R_upper','front_R_lower','rear_L_upper','rear_L_lower','rear_R_upper','rear_R_lower','head']){
   const b=model.getObjectByName(n);if(!b)return null
   const axis=new T.Vector3(0,0,-1).applyQuaternion(b.getWorldQuaternion(new T.Quaternion()).invert()).normalize()
   joints.push({b,n,rest:b.quaternion.clone(),axis,delta:new T.Quaternion()})
  }
  Object.assign(actor.incidentSheep,{joints})
 }
 actor.userData.incidentSheep=true
 return actor
}
function poseIncidentSheep(actor,time,speed){
 const r=actor?.incidentSheep
 if(!r)return
 const run=Math.max(0,Math.min(1,speed)),t=Math.max(0,time)+r.phase
 if(r.type===0){
  // Both actions remain enabled, and mixer time is sampled absolutely, so
  // seeking backwards or repeating an incident never accumulates state.
  r.iAction.setEffectiveWeight(1-run);r.iAction.setEffectiveTimeScale(.9)
  r.tAction.setEffectiveWeight(run);r.tAction.setEffectiveTimeScale(.9)
  r.mixer.setTime(t)
  return
 }
 const cyc=t*11.4
 for(const j of r.joints){
  let angle=0
  if(j.n==='head')angle=.025*Math.sin(t*2.4)+run*.055*Math.sin(cyc+.45)
  else{
   const diagonal=j.n.startsWith('front_L')||j.n.startsWith('rear_R'),u=cyc+(diagonal?0:Math.PI)
   if(j.n.endsWith('_upper'))angle=run*.34*Math.sin(u)
   else{
    // Bend the lifted leg; the opposite diagonal remains near its planted
    // extension. The lower leg is a true skin joint, not a detached mesh.
    const swing=Math.max(0,-Math.cos(u))
    angle=run*(j.n.startsWith('front')?.39:-.39)*swing*swing
   }
  }
  j.b.quaternion.copy(j.rest).multiply(j.delta.setFromAxisAngle(j.axis,angle))
 }
 r.display.position.y=run*(.018+.012*Math.cos(cyc*2))
}
