// node test-incident-cart-carrot.mjs /path/to/three/package
import fs from 'node:fs'
import assert from 'node:assert/strict'
import path from 'node:path'
import {pathToFileURL} from 'node:url'
const base=path.resolve(process.argv[2]||'node_modules/three')
const T=await import(pathToFileURL(path.join(base,'build/three.module.js')))
const {GLTFLoader}=await import(pathToFileURL(path.join(base,'examples/jsm/loaders/GLTFLoader.js')))
function texturelessGLB(file){
 const b=fs.readFileSync(file),n=b.readUInt32LE(12),d=JSON.parse(b.subarray(20,20+n)),bin=b.subarray(28+n);
 // Node has no browser image decoder. Actual embedded texture dimensions
 // are checked separately; parse the untouched geometry and animations.
 for(const m of d.materials||[]){
  delete m.normalTexture;delete m.occlusionTexture;delete m.emissiveTexture;
  if(m.pbrMetallicRoughness){delete m.pbrMetallicRoughness.baseColorTexture;delete m.pbrMetallicRoughness.metallicRoughnessTexture}
 }
 delete d.images;delete d.textures;delete d.samplers;
 let j=Buffer.from(JSON.stringify(d)),padding=Buffer.alloc((4-j.length%4)%4,32);j=Buffer.concat([j,padding])
 const h=Buffer.alloc(20);h.write('glTF');h.writeUInt32LE(2,4);h.writeUInt32LE(28+j.length+bin.length,8);h.writeUInt32LE(j.length,12);h.write('JSON',16)
 const c=Buffer.alloc(8);c.writeUInt32LE(bin.length,0);c.write('BIN\0',4)
 return Uint8Array.from(Buffer.concat([h,j,c,bin])).buffer
}
const root='assets/incident/cart-carrot'
const files=Object.fromEntries(await Promise.all(['cart','churn','carrot'].map(async key=>[key,await new GLTFLoader().parseAsync(texturelessGLB(root+'/'+key+'.glb'),'')])))
const api=new Function(fs.readFileSync('src/incident-cart-carrot.js','utf8')+'\nreturn {makeIncidentDairyCart,poseIncidentDairyCart,makeIncidentCarrot}')()
const cart=api.makeIncidentDairyCart(T,files)
assert(cart)
assert.equal(cart.wheels.length,4)
cart.group.updateMatrixWorld(true)
function drawnBounds(object){
 const box=new T.Box3(),v=new T.Vector3();
 object.updateMatrixWorld(true);
 object.traverse(o=>{if(o.isMesh){
  const pos=o.geometry.attributes.position,index=o.geometry.index
  for(let j=0;j<(index?.count||pos.count);j++){
   const i=index?index.getX(j):j;
   v.fromBufferAttribute(pos,i).applyMatrix4(o.matrixWorld);box.expandByPoint(v);
  }
 }});return box
}
const bounds=drawnBounds(cart.group)
assert(bounds.min.z>.48&&bounds.max.z<2.05,JSON.stringify(bounds))
assert(bounds.min.y>-.005&&bounds.max.y<1.32,JSON.stringify(bounds))
assert(cart.churnAction)
api.poseIncidentDairyCart(cart,123,.8)
let a=cart.wheels.map(w=>w.rotation.x)
let c=cart.churnAction.time
api.poseIncidentDairyCart(cart,150,.3)
api.poseIncidentDairyCart(cart,123,.8)
assert.deepEqual(cart.wheels.map(w=>w.rotation.x),a)
assert.equal(cart.churnAction.time,c)
const carrot=api.makeIncidentCarrot(T,files)
carrot.updateMatrixWorld(true)
const cb=drawnBounds(carrot)
assert(cb.min.y<-.4&&cb.max.y>.3&&cb.min.x>-.13&&cb.max.x<.13,JSON.stringify(cb))
assert.equal(api.makeIncidentDairyCart(T,null),null)
assert.equal(api.makeIncidentCarrot(T,null),null)
console.log('Detailed cart, four wheel pivots, repeatable churn timeline, fit bounds and crown-pivot carrot passed',bounds.min.toArray(),bounds.max.toArray(),cb.min.toArray(),cb.max.toArray())
