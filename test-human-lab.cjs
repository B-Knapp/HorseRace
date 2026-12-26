const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),zlib=require('node:zlib')
const root=path.join(__dirname,'assets/human-lab'),m=JSON.parse(fs.readFileSync(path.join(root,'wardrobe.json')))
const compressed=Buffer.concat(m.parts.map(n=>fs.readFileSync(path.join(root,n))));assert.equal(compressed.length,m.compressedBytes)
const b=zlib.gunzipSync(compressed);assert.equal(b.length,m.bytes);assert.equal(b.toString('ascii',0,4),'glTF');assert.equal(b.readUInt32LE(8),b.length)
const n=b.readUInt32LE(12),g=JSON.parse(b.subarray(20,20+n));const bin=b.subarray(28+n)
assert.equal(g.skins.length,1);assert.equal(g.skins[0].joints.length,53)
const jointNames=g.skins[0].joints.map(i=>g.nodes[i].name);assert.deepEqual(new Set(jointNames),new Set(Object.keys(m.bones)))
assert.equal(m.morphs.length,8);assert(m.morphs.includes('gender_male')&&m.morphs.includes('gender_female'));assert(!m.morphs.includes('age_child'))
for(const morph of m.morphs){assert(m.offsets[morph]);for(const [name,offset] of Object.entries(m.offsets[morph])){assert(jointNames.includes(name));assert.equal(offset.length,3);assert(offset.every(Number.isFinite))}}
assert(['Body','Cloth_shirt','Cloth_jeans','Cloth_boots'].every(name=>g.nodes.some(n=>n.name===name&&n.skin===0)))
assert(!g.nodes.some(n=>n.name==='Teeth'||n.name==='Tongue'))
const sizes={5120:1,5121:1,5122:2,5123:2,5125:4,5126:4},counts={SCALAR:1,VEC2:2,VEC3:3,VEC4:4,MAT4:16}
for(const a of g.accessors){const v=g.bufferViews[a.bufferView],row=sizes[a.componentType]*counts[a.type];assert((a.count-1)*(v.byteStride||row)+row<=v.byteLength);assert((v.byteOffset||0)+v.byteLength<=bin.length)}
let tris=0
for(const mesh of g.meshes){
 assert.deepEqual(mesh.extras.targetNames,m.morphs);assert(mesh.weights.every(w=>w===0))
 for(const p of mesh.primitives){
  const count=g.accessors[p.attributes.POSITION].count;assert(p.attributes.JOINTS_0!==undefined&&p.attributes.WEIGHTS_0!==undefined)
  assert.equal(p.targets.length,8);for(const t of p.targets)for(const i of Object.values(t))assert.equal(g.accessors[i].count,count)
  const a=g.accessors[p.indices],v=g.bufferViews[a.bufferView];for(let i=0;i<a.count;i++)assert(bin.readUInt16LE(v.byteOffset+i*2)<count)
  tris+=a.count/3;
 }
}
assert(tris<30000);assert(m.compressedBytes<2.1e6)
console.log('Human Lab: one 53-joint rig, 8 fitted morphs, '+tris.toLocaleString()+' dressed triangles, valid indices/buffer bounds, '+m.compressedBytes.toLocaleString()+' compressed bytes')
