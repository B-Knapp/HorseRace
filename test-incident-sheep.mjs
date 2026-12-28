// Structural checks always run. To exercise real Three.js GLTFLoader and skin
// deformation: node test-incident-sheep.mjs /path/to/node_modules/three
import fs from 'node:fs'
import assert from 'node:assert/strict'
import path from 'node:path'
import {fileURLToPath,pathToFileURL} from 'node:url'
const root=path.dirname(fileURLToPath(import.meta.url))
const files=['blackface','white','valais'].map(n=>path.join(root,'assets/incident/sheep/'+n+'.glb'))
const bytes=files.map(n=>fs.readFileSync(n))
const docs=bytes.map(b=>{assert.equal(b.toString('ascii',0,4),'glTF');assert.equal(b.readUInt32LE(4),2);assert.equal(b.readUInt32LE(8),b.length);return JSON.parse(b.toString('utf8',20,20+b.readUInt32LE(12)))})
for(const [i,d] of docs.entries()){
 assert.equal(d.skins.length,1)
 assert.equal(d.skins[0].joints.length,i?10:29)
 assert(!d.extensionsRequired?.includes('KHR_texture_basisu'))
 assert(!d.extensionsRequired?.includes('EXT_meshopt_compression'))
 assert(d.images.length>=2)
 assert(d.images.every(im=>/^image\/(jpeg|png)$/.test(im.mimeType)))
 const tris=d.meshes.flatMap(m=>m.primitives).reduce((n,p)=>n+d.accessors[p.indices].count/3,0)
 assert(tris>=5900&&tris<=6500)
 assert(bytes[i].length<800000)
}
assert.deepEqual(docs[0].animations.map(x=>x.name),['idle','graze','trot','walk'])
if(!process.argv[2]){
 console.log('Three local skinned sheep assets, triangle budgets, textures, rigs and clips verified; optional Three.js geometry test omitted (pass npm package directory).')
 process.exit(0)
}
const packageRoot=path.resolve(process.argv[2])
const T=await import(pathToFileURL(path.join(packageRoot,'build/three.module.js')).href)
const {GLTFLoader}=await import(pathToFileURL(path.join(packageRoot,'examples/jsm/loaders/GLTFLoader.js')).href)
const {clone}=await import(pathToFileURL(path.join(packageRoot,'examples/jsm/utils/SkeletonUtils.js')).href)
// Node has no browser image decoder/WebGL; use image placeholders to verify the
// real glTF scene graph, skin and geometry without rasterizing its textures.
globalThis.self=globalThis
globalThis.createImageBitmap=async()=>({width:1024,height:1024,close(){}})
const loader=new GLTFLoader()
const {makeIncidentSheep,poseIncidentSheep}=new Function(fs.readFileSync(path.join(root,'src/incident-sheep.js'),'utf8')+';return {makeIncidentSheep,poseIncidentSheep};')()
const variants=await Promise.all(bytes.map(async b=>{const g=await loader.parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'');return{scene:g.scene,clips:g.animations}}))
const pack={variants,clone},flock=Array.from({length:9},(_,i)=>makeIncidentSheep(T,pack,i))
assert(flock.every(a=>a?.userData.incidentSheep))
assert.deepEqual(flock.map(a=>a.incidentSheep.type),[0,1,2,0,1,2,0,1,2])
assert.equal(new Set(flock.map(a=>a.incidentSheep.model)).size,9)
assert.equal(makeIncidentSheep(T,null,0),null)
assert.equal(makeIncidentSheep(T,{variants:[null]},0),null)
for(const a of flock){
 let min=Infinity,max=0,width=0,height=0
 const bounds=(t,s)=>{poseIncidentSheep(a,t,s);a.updateMatrixWorld(true);return new T.Box3().setFromObject(a,true)}
 for(let t=0;t<3;t+=.075){
  const b=bounds(t,1);min=Math.min(min,b.min.y);max=Math.max(max,b.min.y);height=Math.max(height,b.max.y);width=Math.max(width,b.max.x-b.min.x)
 }
 const first=bounds(.3,1);bounds(1.4,0);const again=bounds(.3,1)
 assert(first.min.distanceTo(again.min)<.0001&&first.max.distanceTo(again.max)<.0001,'replay pose differs')
 assert(min>-.012&&max<.055,'ground contact error')
 assert(height>.82&&height<1.3&&width>1&&width<1.7,'bad actor size')
 assert(Math.abs(bounds(.3,0).min.y)<.012,'idle ground error')
}
console.log('All 9 flock models parsed, real skinned vertices sampled in deterministic trot/idle, bounds and independent actors verified.')
