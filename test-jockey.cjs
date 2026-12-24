const fs=require('node:fs'),assert=require('node:assert/strict'),zlib=require('node:zlib')
const read=n=>fs.readFileSync('src/'+n+'.js','utf8')
const binary=zlib.gunzipSync(Buffer.from(read('jockey-data').split("'")[1],'base64'))
assert.equal(binary.toString('ascii',0,4),'glTF')
assert.equal(binary.length,binary.readUInt32LE(8))
const jsonLength=binary.readUInt32LE(12),g=JSON.parse(binary.subarray(20,20+jsonLength)),data=binary.subarray(20+jsonLength+8)
assert.equal(g.skins.length,1);assert.equal(g.skins[0].joints.length,16)
const joints=g.skins[0].joints.map(i=>g.nodes[i].name)
for(const name of ['Pelvis','Spine','Neck','Head',...['L','R'].flatMap(s=>['Thigh_','Shin_','Foot_','UpperArm_','Forearm_','Hand_'].map(n=>n+s))])assert(joints.includes(name),name)
for(const name of ['Silk','SilkAccent','Boots','Breeches','Goggles','Skin'])assert(g.materials.some(m=>m.name===name))
let vertexCount=0
function accessorValues(index){
 const a=g.accessors[index],v=g.bufferViews[a.bufferView],count={SCALAR:1,VEC2:2,VEC3:3,VEC4:4,MAT4:16}[a.type],size={5121:1,5123:2,5125:4,5126:4}[a.componentType],offset=(v.byteOffset||0)+(a.byteOffset||0),stride=v.byteStride||size*count
 return Array.from({length:a.count},(_,i)=>Array.from({length:count},(_,j)=>{const n=offset+i*stride+j*size;return a.componentType===5126?data.readFloatLE(n):size===1?data.readUInt8(n):size===2?data.readUInt16LE(n):data.readUInt32LE(n)}))
}
for(const mesh of g.meshes)for(const p of mesh.primitives){
 assert(p.attributes.JOINTS_0!==undefined&&p.attributes.WEIGHTS_0!==undefined)
 const w=accessorValues(p.attributes.WEIGHTS_0),j=accessorValues(p.attributes.JOINTS_0)
 vertexCount+=w.length
 assert(w.every(row=>Math.abs(row.reduce((s,v)=>s+v,0)-1)<1e-5))
 assert(j.every(row=>row.every(v=>v>=0&&v<16)))
 assert(accessorValues(p.attributes.POSITION).flat().every(Number.isFinite))
}
assert(vertexCount>1000&&vertexCount<10000)
console.log('Valid GLB, 16 joints, normalized skin weights, '+vertexCount+' exported vertices')
eval(['race','jockey','runner-motion','jockey-incidents','jockey-model'].map(read).join('\n')+`
const dist=(a,b)=>Math.hypot(...a.map((x,i)=>x-b[i]))
for(let i=0;i<500;i++){
 const a=[Math.sin(i),Math.cos(i),i*.001],b=[Math.cos(i*.4),Math.sin(i*.2),.8*Math.cos(i*.1)],p=[.5,.2,1]
 const r=jockeyIK(a,b,p,.348,.345)
 assert(Math.abs(dist(a,r.joint)-.348)<1e-6)
 assert(Math.abs(dist(r.joint,r.end)-.345)<1e-6)
 assert([...r.joint,...r.end].every(Number.isFinite))
}
let previews=0
for(let index=0;index<motionPreviews.length;index++){
 for(let t=0;t<6;t+=.07){
  const h=motionPreview(index,t,7),m=runnerMotion(h,2,t)
  m.free=h.riderBlend||0;m.freeRun=clamp((h.riderSpeed||0)/5.5,0,1);m.freeCycle=h.riderCycle||0;m.freeGround=clamp((.78-(h.riderHeight??.78))/.53,0,1);m.hang=h.riderHang||0;m.hangSide=h.riderSide||1;m.riderState=h.riderState||'Mounted';m.riderProgress=h.riderAnim||0
  const authored=jockeyIncidentPose(m);if(authored){assert([authored.lean,authored.roll,authored.headPitch,...authored.hip].every(Number.isFinite));assert(authored.weight>=0&&authored.weight<=1);for(const side of [-1,1])assert([...authored.target(side).ankle,...authored.target(side).wrist].every(Number.isFinite))}
  for(const side of [-1,1]){
   const p=jockeyTargets(m,side,{x:1.1,y:.2,z:0})
   assert([...p.ankle,...p.wrist,...p.kneePole,...p.elbowPole,p.roll].every(Number.isFinite))
   assert.deepEqual(p,jockeyTargets(m,side,{x:1.1,y:.2,z:0}))
   if(h.riderBlend===1)assert(!p.rein&&!p.stirrup)
  }
  previews++
 }
}
assert.equal(motionPreviews.length,19)
assert.equal(jockeyTargets({...runnerMotion({state:'Cruising',speed:12,energy:70,cycle:1},0,1),hang:.8,hangSide:1},1,{x:1.1,y:.2,z:0}).rein,false)
for(const p of [0,.1,.2,.32,.4,.53,.67,.74,.83,.93,1]){
 const right=jockeyMountProfile(p,1,1.55),left=jockeyMountProfile(p,-1,1.55)
 assert(right.root.every(Number.isFinite));assert.equal(right.root[0],left.root[0]);assert.equal(right.root[1],left.root[1]);assert.equal(right.root[2],-left.root[2])
 for(const side of [-1,1]){
  const key=right.target(side);assert([...key.ankle,...key.wrist,...key.kneePole,...key.elbowPole].every(Number.isFinite))
 }
 if(p>=.32&&p<=.93)assert.deepEqual(right.target(1).ankle,[.09,-.4,.365])
}
assert(jockeyMountProfile(.74,1,1.55).target(-1).ankle[1]>.20)
assert(jockeyMountProfile(.83,1,1.55).target(-1).ankle[2]<0)
assert.deepEqual(jockeyMountProfile(1,1,1.55).root,[0,0,0])
const wideMotion={...runnerMotion({state:'Cruising',speed:16,energy:70,cycle:1},0,1),mountWidth:.52}
const wideFoot=jockeyTargets(wideMotion,1,{x:1.1,y:-.5,z:0})
assert.equal(wideFoot.ankle[2],.52)
assert(wideFoot.kneePole[2]>.50)
assert.deepEqual(jockeyTargets({...wideMotion,free:1},1,{x:1.1,y:-.5,z:0}).ankle,jockeyTargets({...wideMotion,mountWidth:.365,free:1},1,{x:1.1,y:-.5,z:0}).ankle)
assert(Math.abs(jockeyMountProfile(.32,1,1.55,.52).target(1).ankle[2]-.52)<1e-7)
assert(Math.abs(jockeyMountProfile(.32,-1,1.55,.52).target(-1).ankle[2]+.52)<1e-7)
console.log('Wide-body mounted stance, mirrored remount and unchanged detached gait passed')

assert.deepEqual(riderIncidentProfile('Falling off',1,1),{...riderIncidentProfile('On ground',0,1),riderAnim:1})
assert.equal(riderIncidentProfile('Getting up',1,1).riderHeight,.78)
console.log('Authored incident endpoints, mirrored mounts, planted stirrup and lifted leg checks passed')
console.log('500 IK chains, '+previews+' preview samples, safe leg lengths, deterministic targets and separation checks passed')
`)
