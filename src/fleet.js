// Stationary fleet. Source models face +Z except the cab-over truck.
// Shared buffers, textures and materials across all placements.
function parkFleet(T,renderer){
 const cache=new Map()
 const files={tractor:'review/V01-farm-tractor-lod1',van:'review/V07-1980s-van',
  utility:'review/V04-off-road-4x4',estate:'review/V20-estate-car-lod1',
  truck:'assets/fleet/V12',sedan:'assets/fleet/V24'}
 let loaders,transcoder
 async function model(key){
  if(!files[key])return implement(key)
  loaders??=Promise.all([import('three/addons/loaders/GLTFLoader.js'),
    import('three/addons/loaders/KTX2Loader.js'),import('three/addons/libs/meshopt_decoder.module.js')])
  const [{GLTFLoader},{KTX2Loader},{MeshoptDecoder}]=await loaders
  const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
  if(key==='tractor'||key==='estate'){
   transcoder??=new KTX2Loader().setTranscoderPath('https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/libs/basis/').setWorkerLimit(1).detectSupport(renderer)
   loader.setKTX2Loader(transcoder)
  }
  const obj=(await loader.loadAsync('./'+files[key]+'.glb')).scene
  obj.rotation.y=key==='truck'?-Math.PI/2:Math.PI/2
  if(key==='truck')obj.scale.setScalar(3.6)
  const box=new T.Box3().setFromObject(obj),center=box.getCenter(new T.Vector3())
  obj.position.set(-center.x,-box.min.y,-center.z)
  const root=new T.Group();root.add(obj)
  obj.traverse(o=>{o.updateMatrix();o.matrixAutoUpdate=false})
  return root
 }
 // One indexed draw per implement. 12 bytes per vertex: signed 0.1 mm
 // position, normalised signed normals and linear RGB, followed by uint16 indices.
 async function implement(key){
  const response=await fetch('./assets/fleet/'+key+'.bin')
  if(!response.ok)throw Error(key+' HTTP '+response.status)
  const raw=await response.arrayBuffer(),n=new Uint32Array(raw,0,1)[0]
  const p=new Int16Array(raw,4,n*6),bytes=new Int8Array(raw,4,n*12)
  const pos=new Float32Array(n*3),normal=new Int8Array(n*3),color=new Uint8Array(n*3)
  for(let i=0;i<n;i++)for(let k=0;k<3;k++){
   pos[i*3+k]=p[i*6+k]/10000
   normal[i*3+k]=bytes[i*12+6+k];color[i*3+k]=bytes[i*12+9+k]
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.BufferAttribute(pos,3))
  g.setAttribute('normal',new T.BufferAttribute(normal,3,true))
  g.setAttribute('color',new T.BufferAttribute(color,3,true))
  g.setIndex(new T.BufferAttribute(new Uint16Array(raw,4+n*12),1))
  const mesh=new T.Mesh(g,new T.MeshStandardMaterial({vertexColors:true,roughness:.65}))
  mesh.rotation.y=Math.PI/2
  return mesh
 }
 return (key,install)=>{
  if(!cache.has(key))cache.set(key,model(key))
  cache.get(key).then(source=>install(source.clone())).catch(err=>console.warn('Park fleet',key,err))
 }
}
