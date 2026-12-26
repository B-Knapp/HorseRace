const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),zlib=require('node:zlib')
const root=path.join(__dirname,'assets/human-lab')
function pack(file){const m=JSON.parse(fs.readFileSync(path.join(root,file))),p=Buffer.concat(m.parts.map(n=>fs.readFileSync(path.join(root,n))));assert.equal(p.length,m.compressedBytes);const b=zlib.gunzipSync(p);assert.equal(b.length,m.bytes);const l=b.readUInt32LE(12);return {m,g:JSON.parse(b.subarray(20,20+l)),d:b.subarray(28+l)}}
const base=pack('wardrobe.json'),kit=pack('jockey-kit.json'),g=kit.g,d=kit.d
assert.deepEqual(kit.m.morphs,base.m.morphs)
const names=p=>p.g.skins[0].joints.map(i=>p.g.nodes[i].name)
assert.deepEqual(names(kit),names(base));assert.equal(names(kit).length,53)
for(const name of ['JockeyTunic','JockeyBreeches','JockeyBootShaft','JockeyGloves'])assert(g.nodes.some(n=>n.name===name&&n.skin===0))
for(const name of ['JockeySilk','JockeyTrim','JockeyBreeches','JockeyLeather','JockeyBootRim','JockeyGloves'])assert(g.materials.some(n=>n.name===name))
let tris=0;
function vals(i){const a=g.accessors[i],v=g.bufferViews[a.bufferView],n={SCALAR:1,VEC2:2,VEC3:3,VEC4:4,MAT4:16}[a.type],size=a.componentType===5123?2:4;return Array.from({length:a.count},(_,k)=>Array.from({length:n},(_,j)=>a.componentType===5123?d.readUInt16LE(v.byteOffset+(k*n+j)*size):d.readFloatLE(v.byteOffset+(k*n+j)*size)))}
for(const m of g.meshes){assert.deepEqual(m.extras.targetNames,base.m.morphs);for(const p of m.primitives){const count=g.accessors[p.attributes.POSITION].count,weights=vals(p.attributes.WEIGHTS_0),joints=vals(p.attributes.JOINTS_0);assert(weights.every(row=>row.every(Number.isFinite)&&Math.abs(row.reduce((a,b)=>a+b,0)-1)<.00001));assert(joints.every(row=>row.every(x=>x<53)));assert(vals(p.indices).flat().every(x=>x<count));assert.equal(p.targets.length,8);for(const t of p.targets){assert.equal(g.accessors[t.POSITION].count,count);assert(vals(t.POSITION).flat().every(Number.isFinite))}tris+=g.accessors[p.indices].count/3}}
assert(tris<16000);assert(kit.m.compressedBytes<1e6)
console.log('Jockey kit: '+tris.toLocaleString()+' fitted triangles, identical 53-joint order, 8 morphs, valid indices and normalized weights, '+kit.m.compressedBytes.toLocaleString()+' compressed bytes')
