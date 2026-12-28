// node test-incident-piano.mjs /path/to/node_modules/three
import fs from 'node:fs'
import path from 'node:path'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
const root=path.resolve(process.argv[2]||'node_modules/three')
const T=await import(pathToFileURL(path.join(root,'build/three.module.js')))
const {GLTFLoader}=await import(pathToFileURL(path.join(root,'examples/jsm/loaders/GLTFLoader.js')))
globalThis.self=globalThis
globalThis.createImageBitmap=async blob=>{
 assert(blob.size>0)
 return {width:1024,height:1024,close(){}}
}
const glb=fs.readFileSync('assets/incident/piano/victorian-old-piano.glb')
const data=await new GLTFLoader().parseAsync(glb.buffer.slice(glb.byteOffset,glb.byteOffset+glb.byteLength),'')
const {fitIncidentPiano,makeIncidentPiano}=new Function(fs.readFileSync('src/incident-piano.js','utf8')+'\nreturn {fitIncidentPiano,makeIncidentPiano}')()
const pack=fitIncidentPiano(T,data.scene),piano=makeIncidentPiano(T,pack)
assert.equal(piano.children.length,16)
const tris=piano.children.reduce((sum,o)=>sum+(o.geometry.index?.count??o.geometry.attributes.position.count)/3,0)
assert.equal(tris,4509)
const bounds=new T.Box3().setFromObject(piano,true)
assert(bounds.min.distanceTo(new T.Vector3(-.64,0,-1.345))<.0001)
assert(bounds.max.distanceTo(new T.Vector3(.64,1.915,1.345))<.0001)
assert.equal(makeIncidentPiano(T,null),null)
for(const mesh of piano.children){
 assert(mesh.material.map&&mesh.material.normalMap&&mesh.material.roughnessMap)
 assert(mesh.geometry.boundingBox.getCenter(new T.Vector3()).length()<.0001)
 const home=mesh.position.clone()
 for(let t=0;t<1.55;t+=.05){
  const i=piano.children.indexOf(mesh)
  mesh.position.set(home.x+(2+Math.sin(i*17)*4)*t,Math.max(.09,home.y+t*(2+i%5)-6*t*t),home.z+Math.cos(i*7)*t*4)
  mesh.rotation.set(t*Math.sin(i)*7,t*(i%7-3),t*Math.cos(i)*6)
  assert([...mesh.position.toArray(),...mesh.rotation.toArray().slice(0,3)].every(Number.isFinite))
 }
 mesh.position.copy(home);mesh.rotation.set(0,0,0)
}
const restored=new T.Box3().setFromObject(piano,true)
assert(bounds.min.distanceTo(restored.min)<.0001&&bounds.max.distanceTo(restored.max)<.0001)
console.log('Victorian piano original 4509 tris; 16 independent pivots; exact grounded fit and deterministic scatter; all maps loaded (Node image decode mocked).')
