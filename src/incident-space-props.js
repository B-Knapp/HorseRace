// Cosmetic flying saucer and tin toy props. All incident motion/effects stay
// in chaos-visuals.js and all outcome logic stays in chaos.js.
async function loadIncidentSpace(T){
 try{
  const {GLTFLoader}=await import('three/addons/loaders/GLTFLoader.js')
  const loader=new GLTFLoader()
  const models=['retro-saucer','tin-toy-rocket']
  const result=await Promise.all(models.map(async name=>{
   try{return (await loader.loadAsync('./assets/incident/space/'+name+'.glb?v=1')).scene}
   catch(error){console.warn('Incident decorative model unavailable: '+name,error);return null}
  }))
  return {saucer:result[0],toyRocket:result[1]}
 }catch(error){console.warn('Incident decorative model loader unavailable',error);return null}
}
function makeIncidentSaucer(T,pack){
 if(!pack?.saucer)return null
 const root=new T.Group(),model=pack.saucer.clone(true)
 model.scale.set(3.6/5.051245212554932,.50,3.6/5.051245212554932)
 // Bottom of shell y=-.79, matching the original emitter ring at -.81.
 model.position.y=-1.50
 root.add(model)
 return root
}
function makeIncidentToyRocket(T,pack,side=1){
 if(!pack?.toyRocket)return null
 const root=new T.Group(),model=pack.toyRocket.clone(true)
 // Source is a vertical tin toy. Orient its decorative nose forward and
 // fit the same schematic bounds as the old race prop, leaving clearance
 // for the jockey and keeping the existing animated flames/smoke outside.
 const length=1.86/(.9481557011604309+.9605180621147156)
 model.scale.set(.76,length,.76)
 model.rotation.z=-Math.PI/2
 model.position.x=-.79+.9605180621147156*length
 root.add(model)
 if(side<0)root.rotation.x=Math.PI
 return root
}
