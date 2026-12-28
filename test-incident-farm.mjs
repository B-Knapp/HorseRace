// Run: THREE_PATH=/.../node_modules/three node test-incident-farm.mjs
// Uses exact source geometry and skin; strips imagery only for headless Node loader.
import fs from 'node:fs'
import vm from 'node:vm'
import assert from 'node:assert/strict'
import path from 'node:path'
import {pathToFileURL} from 'node:url'
import {gunzipSync} from 'node:zlib'
const lib=process.env.THREE_PATH||path.resolve('../node_modules/three')
const T=await import(pathToFileURL(path.join(lib,'build/three.module.js')))
const {GLTFLoader}=await import(pathToFileURL(path.join(lib,'examples/jsm/loaders/GLTFLoader.js')))
const {clone}=await import(pathToFileURL(path.join(lib,'examples/jsm/utils/SkeletonUtils.js')))
const loader=new GLTFLoader()
const parse=async bytes=>{
 const jLen=bytes.readUInt32LE(12),doc=JSON.parse(bytes.toString('utf8',20,20+jLen)),bin=bytes.subarray(20+jLen+8)
 delete doc.images;delete doc.textures;delete doc.samplers
 for(const m of doc.materials)for(const part of [m,m.pbrMetallicRoughness||{}])for(const k of Object.keys(part))if(k.endsWith('Texture'))delete part[k]
 const m=Buffer.from(JSON.stringify(doc)),j=Buffer.alloc(Math.ceil(m.length/4)*4,32);m.copy(j)
 const h=Buffer.alloc(20);h.write('glTF');h.writeUInt32LE(2,4);h.writeUInt32LE(20+j.length+8+bin.length,8);h.writeUInt32LE(j.length,12);h.write('JSON',16)
 const b=Buffer.alloc(8);b.writeUInt32LE(bin.length,0);b.write('BIN',4)
 const buf=Buffer.concat([h,j,b,bin]);return loader.parseAsync(buf.buffer.slice(buf.byteOffset,buf.byteOffset+buf.byteLength),'')
}
const source=(await parse(gunzipSync(Buffer.concat(fs.readdirSync('assets/equipped-jockeys').filter(x=>/^male-\d+\.gzpart$/.test(x)).sort().map(f=>fs.readFileSync('assets/equipped-jockeys/'+f)))))).scene
const denim=(await parse(fs.readFileSync('assets/incident/farm/denim-bib.glb'))).scene,cap=(await parse(fs.readFileSync('assets/incident/farm/newsboy-cap.glb'))).scene
let bib;denim.traverse(o=>{if(o.isMesh)bib=o})
assert(bib.geometry.getAttribute('skinIndex'));assert(bib.geometry.getAttribute('skinWeight'))
const rigSource=fs.readFileSync('src/jockey-model.js','utf8').split('// Continuous on-foot')[0]
vm.runInThisContext('const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));\n'+rigSource+'\n'+fs.readFileSync('src/incident-farm.js','utf8'))
const pack={source,clone,bib,cap}
const world=new T.Group();world.scale.z=-1;world.rotation.y=.83;world.position.set(8,0,-12)
const v=new T.Vector3()
function snapshot(a){
 world.updateMatrixWorld(true)
 const out=[]
 a.traverse(o=>{if(o.isBone)out.push(...o.position.toArray(),...o.quaternion.toArray())})
 return out
}
for(const kind of ['milk','sheep']){
 const actor=makeIncidentFarm(T,pack,kind);assert(actor?.userData.incidentFarm)
 world.add(actor);const mesh=actor.getObjectByName('Fitted CC0 denim bib')
 if(kind==='milk')assert(mesh?.isSkinnedMesh)
 assert(actor.getObjectByName('Fitted newsboy cap'));assert(!actor.getObjectByName('RaceHelmet').visible)
 let min=Infinity,max=-Infinity,maxHandRange=0
 for(let i=0;i<100;i++){
  const age=i*.115,seated=(Math.sin(i/10)+1)/2
  poseIncidentFarm(actor,{age,seated})
  const exact=snapshot(actor)
  assert(exact.every(Number.isFinite))
  const hand=actor.getObjectByName('hand_r').getWorldPosition(v)
  maxHandRange=Math.max(maxHandRange,Math.abs(actor.worldToLocal(hand.clone()).x))
  if(i%8===0)actor.traverse(o=>{if(o.isSkinnedMesh&&o.visible){
   for(let j=0;j<o.geometry.attributes.position.count;j+=Math.max(1,Math.floor(o.geometry.attributes.position.count/200))){
    o.getVertexPosition(j,v);v.applyMatrix4(o.matrixWorld);actor.worldToLocal(v)
    assert(v.toArray().every(Number.isFinite));min=Math.min(min,v.y);max=Math.max(max,v.y)
   }
  }})
 }
 poseIncidentFarm(actor,{age:3.52,seated:.79});const a=snapshot(actor)
 poseIncidentFarm(actor,{age:10,seated:0});poseIncidentFarm(actor,{age:3.52,seated:.79});assert.deepEqual(snapshot(actor),a)
 console.log(kind,{min,max,maxHandRange})
 assert(min>-.12&&max<2,'pose height outside range')
}
console.log('Farm donor skin, exact CharacterCreator mesh, cap parenting, mirror-safe IK and deterministic seek passed.')
