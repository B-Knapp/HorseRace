const fs=require('node:fs'),zlib=require('node:zlib'),assert=require('node:assert/strict')
const dir=__dirname+'/assets/race-tack/',m=JSON.parse(fs.readFileSync(dir+'manifest.json')),z=Buffer.concat(m.parts.map(p=>fs.readFileSync(dir+p))),b=zlib.gunzipSync(z)
assert.equal(z.length,m.compressedBytes);assert.equal(b.length,m.bytes);assert.equal(b.toString('ascii',0,4),'glTF')
const len=b.readUInt32LE(12),g=JSON.parse(b.subarray(20,20+len)),bin=b.subarray(28+len)
assert.equal(g.asset.version,'2.0');assert(g.asset.copyright.includes('vinish.dev'))
assert.deepEqual(g.nodes.map(n=>n.name),['RaceSaddle','RaceCloth','RaceBridle','RaceStirrup'])
let triangles=0
for(const mesh of g.meshes)for(const p of mesh.primitives){
 const a=g.accessors[p.indices],v=g.bufferViews[a.bufferView]
 assert.equal(a.count%3,0);assert.equal(a.count*2,v.byteLength)
 const pos=g.accessors[p.attributes.POSITION],pv=g.bufferViews[pos.bufferView]
 assert.equal(pos.count*12,pv.byteLength);assert(pos.min.every(Number.isFinite));assert(pos.max.every(Number.isFinite))
 for(let i=0;i<a.count;i++)assert(bin.readUInt16LE(v.byteOffset+i*2)<pos.count)
 for(let i=0;i<pos.count*3;i++)assert(Number.isFinite(bin.readFloatLE(pv.byteOffset+i*4)))
 triangles+=a.count/3
}
assert.equal(triangles,m.triangles);assert(triangles<14000)
assert(g.materials.some(m=>m.name==='RaceClothDye'&&m.normalTexture))
const s=fs.readFileSync(__dirname+'/src/runner.js','utf8'),j=fs.readFileSync(__dirname+'/src/jockey-model.js','utf8')
assert(s.includes('jockey.pose(m,riderRoot.worldToLocal(mouth.clone()))'))
assert(s.indexOf('racingTack.update(')>s.indexOf('jockey.lowestPoint()'))
assert(s.includes('classicSaddle.visible=false;leather.visible=false;jockey.setExternalTack(true)'))
assert(j.includes('contacts.push({side,grip,foot:stirrup,footDelta,rein:target.rein,stirrup:target.stirrup})'))
console.log('Race tack: '+triangles+' triangles, '+z.length+' gzipped bytes, valid indices, textures, attachment and fallback contract.')
// Baked Akhal clearance field must match the exact donor's vertex layout.
const vm=require('node:vm'),tackSource=fs.readFileSync(__dirname+'/src/racing-tack.js','utf8')
const cloth=g.meshes[g.nodes.find(n=>n.name==='RaceCloth').mesh].primitives[0]
const coord=g.accessors[cloth.attributes.POSITION],view=g.bufferViews[coord.bufferView]
const original=Float32Array.from({length:coord.count*3},(_,i)=>bin.readFloatLE(view.byteOffset+i*4))
const geometry=arr=>({
 attributes:{position:{count:arr.length/3,getX:i=>arr[i*3],getY:i=>arr[i*3+1],getZ:i=>arr[i*3+2],setY:(i,v)=>arr[i*3+1]=v,setZ:(i,v)=>arr[i*3+2]=v}},
 clone:()=>geometry(arr.slice()),computeVertexNormals(){},computeBoundingBox(){},computeBoundingSphere(){}
})
const supplied=geometry(original),copy=original.slice(),cache={}
const context=vm.createContext({atob,assert,supplied,cache})
vm.runInContext(tackSource+`
 const bytes=atob(AKHAL_CLOTH_CLEARANCE)
 assert.equal(bytes.length,supplied.attributes.position.count*2)
 const fit=fitAkhalRaceCloth(cache,supplied,raceTackFits.akhal.s)
 assert.notEqual(fit,supplied)
 assert.equal(fitAkhalRaceCloth(cache,supplied,raceTackFits.akhal.s),fit)
 let changed=0
 for(let i=0;i<fit.attributes.position.count;i++){
  const a=supplied.attributes.position,b=fit.attributes.position
  assert.equal(a.getX(i),b.getX(i));assert(Number.isFinite(b.getY(i))&&Number.isFinite(b.getZ(i)))
  if(a.getY(i)!==b.getY(i)||a.getZ(i)!==b.getZ(i))changed++
 }
 assert(changed===supplied.attributes.position.count)
`,context)
assert.deepEqual(original,copy)
assert(tackSource.includes("if(species==='akhal')o.geometry=fitAkhalRaceCloth"))
assert(tackSource.includes('uv.push(.5+side*(original.getX(j)'))
console.log('Akhal saddlecloth: matching donor topology, cached independent clearance geometry and preserved number UVs.')
