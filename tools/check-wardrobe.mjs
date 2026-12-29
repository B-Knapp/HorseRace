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
vm.runInContext(src.slice(0,-1).map(read).join('\n')+String.raw`
const actors=makeStable(T,scene,part,asset,2)
for(const {horse} of actors){
 const rider=createRiderWardrobe(T,horse.jockey),mount=createHorseWardrobe(T,horse)
 assert(horse.jockey.modern&&mount.supported)
 const all=[...Object.keys(labCatalogue),...Object.keys(specialGaits).filter(s=>s!=='desync'),'0','1','2','3','12','16','17','18']
 for(const [title,outfit] of wardrobeExamples){
  const next=normalizeWardrobe(outfit); rider.apply(next);mount.apply(next)
  assert.deepEqual(next,outfit)
  horse.root.visible=true
  for(const k of all){
   if(k in labCatalogue)horse.prepareGait(k)
   for(const t of [0,1.7,3.215,11.3,0]){
    const h=k in labCatalogue?labStuntPreview(k,t,7):k in specialGaits?specialGaits[k](t,7):motionPreview(+k,t,7)
    const yaw=(h.stunt||h[k])?.yaw||0
    horse.root.rotation.set(0,yaw,0)
    horse.pose(h,7,t)
    rider.update(t,h.speed);mount.update(t,h.speed)
    scene.updateMatrixWorld(true)
    for(const obj of horse.photoObjects)obj.traverseVisible(o=>{assert(o.matrixWorld.elements.every(Number.isFinite),k+' '+o.name)})
   }
  }
  console.log(title,'poses OK', all.length)
 }
 rider.dispose();mount.dispose()
 const tunic=horse.jockey.rider.getObjectByName('JockeyTunic_1'),original=tunic.material
 horse.enablePhotoLayer()
 for(const [key,hat] of [['hat','top'],['zorro','cordobes'],['police','peaked'],...Array.from(labPairs.keys(),key=>[key,key]),['hat','top']]){
  horse.setCostume(key)
  const material=tunic.material
  assert.notEqual(material,original)
  const head=horse.root.getObjectByName('Formal headgear')
  assert(head.getObjectByName(hat==='peaked'?'Mounted police cap':hat).visible)
  assert(head.layers.isEnabled(1))
  if(labPairs.has(key)){
   for(const parent of [head,horse.jockey.rider]){
    const item=parent.getObjectByName(key)
    assert(item.visible,key)
    item.traverse(o=>assert(o.layers.isEnabled(1),key+' photo layer'))
   }
  }
  for(const k of [1,0,3,16,18,3,1]){
   horse.setCostume(key)
   horse.pose(motionPreview(k,1.2,7),7,1.2)
   assert.equal(tunic.material,material)
  }
 }
 horse.setCostume(null)
 assert.equal(tunic.material,original)
 assert(!horse.root.getObjectByName('Formal headgear'))
 horse.hide()
}
`,context)
