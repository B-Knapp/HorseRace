const fs=require('node:fs'),path=require('node:path'),zlib=require('node:zlib'),assert=require('node:assert/strict')
const root=path.join(__dirname,'assets/equipped-jockeys'),manifest=JSON.parse(fs.readFileSync(path.join(root,'manifest.json')))
const read=n=>fs.readFileSync(path.join(__dirname,'src',n+'.js'),'utf8')
eval(read('race-jockey')+`
// Validate that every existing IK alias resolves on both exported rigs.
for(const sex of ['male','female']){
 const m=manifest.models[sex],zip=Buffer.concat(m.parts.map(n=>fs.readFileSync(path.join(root,n))))
 assert.equal(zip.length,m.compressedBytes);const b=zlib.gunzipSync(zip);assert.equal(b.length,m.bytes);assert.equal(b.toString('ascii',0,4),'glTF')
 const l=b.readUInt32LE(12),g=JSON.parse(b.subarray(20,20+l)),d=b.subarray(28+l)
 assert.equal(g.skins.length,1);assert.equal(g.skins[0].joints.length,53)
 const names=g.skins[0].joints.map(i=>g.nodes[i].name)
 assert.equal(manifest.version,2)
 for(const name of ['RaceHelmet','RaceGoggles','FittedBoots','FittedBreeches'])assert(g.nodes.some(n=>n.name===name&&n.skin===0),name)
 assert(!g.nodes.some(n=>['Cloth_boots','JockeyBreeches','JockeyBootShaft'].includes(n.name)),'Overlapping retired equipment')
 for(const n of ['JockeyLeather','JockeyBreeches','JockeyHelmetSilk'])assert(g.materials.find(m=>m.name===n).normalTexture,'Normal map '+n)
 for(const n of ['Pelvis','SpineLow','SpineMid','Spine','Neck','Head',...['L','R'].flatMap(s=>['Thigh_','Shin_','Foot_','UpperArm_','Forearm_','Hand_'].map(k=>k+s))])assert(names.includes(raceJockeyBoneName(n)),n)
 assert.equal(raceJockeyBoneName('Thigh_L'),'thigh_r')
 assert.equal(raceJockeyBoneName('Thigh_R'),'thigh_l')
 assert(['JockeySilk','JockeyBreeches','JockeyLeather','JockeyGloves','Skin','JockeyHelmetSilk','JockeyHelmetLeather','JockeyGoggles'].every(name=>g.materials.some(m=>m.name===name)))
 const sizes={5120:1,5121:1,5122:2,5123:2,5125:4,5126:4},count={SCALAR:1,VEC2:2,VEC3:3,VEC4:4,MAT4:16}
 const values=i=>{const a=g.accessors[i],v=g.bufferViews[a.bufferView],n=count[a.type],size=sizes[a.componentType],off=(v.byteOffset||0)+(a.byteOffset||0);return Array.from({length:a.count},(_,k)=>Array.from({length:n},(_,j)=>{const p=off+k*(v.byteStride||n*size)+j*size;let x=a.componentType===5126?d.readFloatLE(p):a.componentType===5123?d.readUInt16LE(p):a.componentType===5125?d.readUInt32LE(p):d.readUInt8(p);if(a.normalized)x/=size===1?255:65535;return x}))}
 let tris=0
 for(const mesh of g.meshes)for(const p of mesh.primitives){
  assert(!p.targets,'Race assets must not contain runtime shape keys')
  const size=g.accessors[p.attributes.POSITION].count
  const w=values(p.attributes.WEIGHTS_0),j=values(p.attributes.JOINTS_0)
  assert(w.every(row=>Math.abs(row.reduce((a,b)=>a+b,0)-1)<.001),'Skin weights')
  assert(j.every(row=>row.every(i=>i<53)),'Joint indices')
  const mname=g.materials[p.material].name
  if(mname.startsWith('JockeyHelmet')||mname==='JockeyGoggles')assert(j.every((row,i)=>row.every((id,k)=>w[i][k]<.00001||names[id]==='head')),'Headwear rigidly weighted to head')
  assert(values(p.indices).flat().every(i=>i<size),'Mesh indices')
  assert(values(p.attributes.POSITION).flat().every(Number.isFinite),'Finite rest position')
  tris+=g.accessors[p.indices].count/3
 }
 assert.equal(tris,m.triangles);assert(tris<17000&&tris>5000)
 assert(m.compressedBytes<1100000)
 assert(values(g.skins[0].inverseBindMatrices).flat().every(Number.isFinite))
 for(const v of Object.values(m.headBounds))assert(v>.10&&v<.25)
 console.log(sex+': 53 bones, '+tris.toLocaleString()+' triangles, '+m.compressedBytes.toLocaleString()+' compressed bytes, normalized skin weights and all existing pose targets')
}
assert(read('jockey-model').includes('jockeyIncidentPose(m)'))
assert(read('jockey-model').includes('jockeyTargets(m,side,mouth)'))
assert(read('runner').includes('fittedJockeys:null'))
assert(read('runner').includes('jockey.racingHelmet.visible=!prop'))
console.log('Both baked race rigs preserve IK aliases, incident/render contract and classic fallback')
`)
