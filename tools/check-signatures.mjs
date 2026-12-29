// Offline smoke test with Three.js r160. Run from the repository root.
// No WebGL required. Canvas and image decoding are stubbed for Node.
import fs from 'node:fs'
import vm from 'node:vm'
import zlib from 'node:zlib'
import assert from 'node:assert/strict'
import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js'
import {clone} from 'three/addons/utils/SkeletonUtils.js'

globalThis.self=globalThis
globalThis.createImageBitmap=async()=>({width:1024,height:1024,close(){}})
const read=f=>fs.readFileSync(f,'utf8')
const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
const parse=b=>loader.parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'')
const akhal=await parse(fs.readFileSync('assets/akhal/akhal-race.glb'))
const unpack=(dir,meta)=>parse(zlib.gunzipSync(Buffer.concat(meta.parts.map(p=>fs.readFileSync(dir+p)))))
const dir='assets/race-tack/',tackData=await unpack(dir,JSON.parse(read(dir+'manifest.json')))
const templates=Object.fromEntries(['RaceSaddle','RaceCloth','RaceBridle','RaceStirrup'].map(n=>[n,tackData.scene.getObjectByName(n)]))
const tack={templates,numberMaterials:new Map(),clothMaterials:new Map(),numberGeometry:new Map()}
const ctx=new Proxy({}, {get:(_,k)=>k==='createRadialGradient'?()=>({addColorStop(){}}):()=>{}})
const document={createElement:()=>({getContext:()=>ctx}),getElementById:()=>null}
const part=(parent,color,x,y,z,w,h,d,angle=0,round=false)=>{
 const o=new T.Mesh(round?new T.SphereGeometry(.5):new T.BoxGeometry(),new T.MeshStandardMaterial({color}))
 o.position.set(x,y,z);o.scale.set(w,h,d);o.rotation.z=angle;parent.add(o);return o
}
const fittedDir='assets/equipped-jockeys/',manifest=JSON.parse(read(fittedDir+'manifest.json'))
const models={}
for(const sex of ['male','female']){
 const meta=manifest.models[sex]
 models[sex]={scene:(await unpack(fittedDir,meta)).scene,meta}
}
const fittedJockeys={models,equipped:true,templates:new Map()}
const asset={T,clone,akhal,jockey:true,tack,fittedJockeys}
const context=vm.createContext({URLSearchParams,T,scene:new T.Scene(),asset,part,console,document,assert,performance,atob})
const src=[...read('costume-lab.html').matchAll(/<script src="(src\/[^?]+)/g)].map(m=>m[1])
vm.runInContext(src.slice(0,-1).concat('src/signatures.js').map(read).join('\n')+String.raw`
const actors=makeStable(T,scene,part,asset,2)
assert.equal(Object.keys(signatures).length,36)
assert(!signatures["5.4"]&&!signatures["10.4"])
for(const t of [0,2.45,4,6,9,12]){
 const h=labStuntPreview('4.4',t,7)
 assert.equal(h.speed,16)
 assert.equal(h.stunt.travel,16*t)
}
for(const key of Object.keys(signatures)){
 const sample=raceStunt(key,4,25,64,16)
 assert.equal(sample.amount,1)
 assert(Number.isFinite(sample.phase))
}
assert(actors.every(({horse})=>horse.jockey.modern))
for(const {horse} of actors){
 horse.root.visible=true
 for(const [k,data] of Object.entries(signatures)){
  assert(!labCatalogue[k]&&raceOutfits.has(data[7]))
  horse.setCostume(data[7])
  let last
  for(const t of [0,1.4,3.5,4.8,5.65,6.87,8.1,9.51,10.72,12,4.8]){
   const h=labStuntPreview(k,t,7)
   horse.pose(h,7,t)
   scene.updateMatrixWorld(true)
   const frame=[]
   for(const o of horse.photoObjects)o.traverseVisible(n=>{
    assert(n.matrixWorld.elements.every(Number.isFinite),k+' '+n.name)
    if(n.isMesh)frame.push(...n.matrixWorld.elements.map(x=>Math.round(x*10000)))
   })
   if(t===4.8){if(last)assert(JSON.stringify(last)===JSON.stringify(frame),'seek '+k);last=frame}
   if(t===8.1)horse.pose(motionPreview(16,1,7),7,1)
  }
  console.log(data[0])
 }
 horse.setCostume(null)
}
`,context)
