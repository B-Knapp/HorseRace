// Original "Old Piano" by adLucem, CC BY 4.0; assets/incident/piano/CREDITS.md.
async function loadIncidentPiano(T){
 try{
  const {GLTFLoader}=await import('three/addons/loaders/GLTFLoader.js')
  const data=await new GLTFLoader().loadAsync('./assets/incident/piano/victorian-old-piano.glb')
  return fitIncidentPiano(T,data.scene)
 }catch(error){console.warn('Detailed incident piano unavailable; using procedural piano',error);return null}
}
// Source is +X facing, +Y up. Preserve the actual split cabinet, legs, keybed,
// panels and pedals as independently pivoted meshes. Match the existing fall's
// local ground/width so we do not touch its recorded trajectory or outcome.
function fitIncidentPiano(T,source){
 source.updateMatrixWorld(true)
 const bounds=new T.Box3().setFromObject(source,true)
 const centre=bounds.getCenter(new T.Vector3()),size=bounds.getSize(new T.Vector3())
 if(!size.toArray().every(n=>Number.isFinite(n)&&n>0))throw Error('Invalid source piano bounds')
 const fit=new T.Matrix4().makeScale(1.28/size.x,1.915/size.y,2.69/size.z)
 fit.multiply(new T.Matrix4().makeTranslation(-centre.x,-bounds.min.y,-centre.z))
 const group=new T.Group();group.name='adLucem Victorian upright piano'
 source.traverse(o=>{
  if(!o.isMesh)return
  const geometry=o.geometry.clone().applyMatrix4(new T.Matrix4().multiplyMatrices(fit,o.matrixWorld))
  geometry.computeBoundingBox()
  const pivot=geometry.boundingBox.getCenter(new T.Vector3())
  // All component transformations begin with a zero Euler, making deterministic
  // seeks and the original per-piece scattering compatible with this model.
  geometry.translate(-pivot.x,-pivot.y,-pivot.z)
  geometry.computeBoundingBox();geometry.computeBoundingSphere()
  const part=new T.Mesh(geometry,o.material)
  part.position.copy(pivot);part.name='Victorian piano part '+group.children.length
  group.add(part)
 })
 if(!group.children.length)throw Error('No source piano meshes')
 group.updateMatrixWorld(true)
 return group
}
function makeIncidentPiano(T,pack){return pack?pack.clone(true):null}
