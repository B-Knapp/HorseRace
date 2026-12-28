// Integration test all seven upgraded incident keys against actual fitted assets.
// Run with the Three.js r160 npm package directory. No browser/WebGL required;
// the Node image decoder is mocked (asset module tests also check file metadata).
import fs from 'node:fs'
import path from 'node:path'
import {pathToFileURL} from 'node:url'
import {gunzipSync} from 'node:zlib'
import assert from 'node:assert/strict'
const base=path.resolve(process.argv[2]||'node_modules/three')
const T=await import(pathToFileURL(path.join(base,'build/three.module.js')))
const {GLTFLoader}=await import(pathToFileURL(path.join(base,'examples/jsm/loaders/GLTFLoader.js')))
const {clone}=await import(pathToFileURL(path.join(base,'examples/jsm/utils/SkeletonUtils.js')))
globalThis.self=globalThis
globalThis.createImageBitmap=async()=>({width:1024,height:1024,close(){}})
const glb=async file=>{
 const b=Buffer.isBuffer(file)?file:fs.readFileSync(file)
 return new GLTFLoader().parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'')
}
const modules=['field','race','chaos','runner-motion','jockey-model','incident-sheep','incident-cart-carrot','incident-space-props','incident-piano','incident-farm','incident-sinkhole','chaos-visuals']
const src=modules.map(n=>fs.readFileSync('src/'+n+'.js','utf8')).join('\n')
const api=new Function('T',src+`\nconst field=Array.from({length:8},()=>({species:'horse'}));return {makeChaosVisuals,fitIncidentPiano,bindIncidentSinkholeGround,activeChaos};`)(T)
const r='assets/incident/'
const sheep={variants:await Promise.all(['blackface','white','valais'].map(async n=>{const a=await glb(r+'sheep/'+n+'.glb');return{scene:a.scene,clips:a.animations}})),clone}
const [saucer,toy,rawPiano,cart,churn,carrot,bibData,cap]=await Promise.all(['space/retro-saucer','space/tin-toy-rocket','piano/victorian-old-piano','cart-carrot/cart','cart-carrot/churn','cart-carrot/carrot','farm/denim-bib','farm/newsboy-cap'].map(n=>glb(r+n+'.glb')))
const source=(await glb(gunzipSync(Buffer.concat(fs.readdirSync('assets/equipped-jockeys').filter(x=>/^male-\d+\.gzpart$/.test(x)).sort().map(f=>fs.readFileSync('assets/equipped-jockeys/'+f)))))).scene
let bib;bibData.scene.traverse(o=>{if(o.isMesh)bib=o})
const scene=new T.Scene(),ground=new T.Mesh(new T.PlaneGeometry(900,900),new T.MeshStandardMaterial())
scene.add(ground)
const sinkCutout=api.bindIncidentSinkholeGround(T,[ground]),sinkhole={}
for(const kind of ['roots','grass','rock']) for(const channel of ['color','normal'])sinkhole[kind+'_'+channel]=new T.Texture()
const packs={sheep,space:{saucer:saucer.scene,toyRocket:toy.scene},piano:api.fitIncidentPiano(T,rawPiano.scene),cartCarrot:{cart,churn,carrot,livery:new T.Texture()},farm:{source,clone,bib,cap:cap.scene},sinkhole,sinkCutout}
const visuals=api.makeChaosVisuals(T,scene,null,null,packs),camera=new T.PerspectiveCamera()
let compiles=0,uploads=0
await visuals.warmIncidents({initTexture(t){assert(t.isTexture);uploads++},compileAsync(g){assert(!g.visible);compiles++;return Promise.resolve()}},camera)
assert.equal(compiles,6)
assert(uploads>12)
const byKey=key=>scene.getObjectByName('Incident: '+key)
for(const key of ['piano','rockets','milk','sheep','carrot','ufo','sinkhole'])assert(byKey(key)&&!byKey(key).visible)
assert.equal(byKey('sheep').children.filter(a=>a.userData.incidentSheep).length,9)
assert.deepEqual(byKey('sheep').children.filter(a=>a.userData.incidentSheep).map(a=>a.incidentSheep.type),[0,1,2,0,1,2,0,1,2])
assert(byKey('milk').children.some(a=>a.userData.incidentFarm))
assert(byKey('sheep').children.some(a=>a.userData.incidentFarm))
assert(byKey('milk').getObjectByName('Bellweather Dairy livery'))
assert(byKey('piano').getObjectByName('Victorian piano part 15'))
assert(byKey('sinkhole').getObjectByName('Scanned turf sinkhole'))
const root=new T.Group(),saddle=new T.Group();saddle.position.y=1.2;root.add(saddle);scene.add(root)
const h={x:300,y:0,state:'Cruising',speed:14,air:0},frame=[h],variants=[{root,saddle}],frames=Array.from({length:500},()=>frame)
const config=[['piano','Piano bonk'],['sheep',null],['milk','Full milk pail'],['ufo','Abducted and returned'],['rockets','Full thrust'],['carrot','Distracted by carrot'],['sinkhole',null]]
function snapshot(g){const a=[];g.traverse(o=>{a.push(o.visible,...o.position.toArray(),...o.quaternion.toArray(),...o.scale.toArray())});return a}
for(const [key,outcome] of config){
 const e={key,uid:0,start:1,impact:2.55,end:14,outcome,target:['sheep','sinkhole'].includes(key)?null:0,x:300,impactX:300,impactLane:0,contacts:{}}
 const recording={incidents:[e],frames},saved=JSON.stringify(recording),g=byKey(key)
 for(let t of [1.01,2,2.55,3.35,6.9,13.9]){
  visuals.draw(recording,t,frame,variants)
  assert(g.visible)
  scene.updateMatrixWorld(true)
  assert(snapshot(g).filter(v=>typeof v==='number').every(Number.isFinite),key)
  if(key==='sinkhole')assert(sinkCutout.opening.value>0)
 }
 visuals.draw(recording,3.35,frame,variants)
 const first=snapshot(g)
 visuals.draw(recording,13.5,frame,variants);visuals.draw(recording,3.35,frame,variants)
 const again=snapshot(g)
 assert.equal(first.length,again.length)
 for(let i=0;i<first.length;i++) if(typeof first[i]==='boolean')assert.equal(first[i],again[i],key);else assert(Math.abs(first[i]-again[i])<1e-6,key+' nondeterministic at '+i)
 visuals.draw(recording,14.01,frame,variants);assert(!g.visible);assert.equal(sinkCutout.opening.value,0)
 assert.equal(JSON.stringify(recording),saved)
}
console.log('All seven upgraded incident groups, three sheep variants, both farmer outfits, deterministic replay, real geometry and warmup/cleanup verified.')
