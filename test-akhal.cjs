const fs=require('node:fs'),assert=require('node:assert/strict')
const b=fs.readFileSync('assets/akhal/akhal-race.glb'),n=b.readUInt32LE(12),g=JSON.parse(b.subarray(20,20+n))
assert.equal(b.toString('ascii',0,4),'glTF')
assert.equal(b.readUInt32LE(8),b.length)
assert(g.extensionsRequired.includes('EXT_meshopt_compression'))
assert(b.length<4*1024*1024,'browser package exceeds 4MB')
assert(g.skins.some(s=>s.joints.length===87),'source deformation skeleton')
const tris=g.meshes.reduce((sum,m)=>sum+m.primitives.reduce((t,p)=>t+g.accessors[p.indices].count/3,0),0)
assert.equal(tris,41424)
assert(g.meshes.some(m=>m.primitives.some(p=>p.targets?.length===4)))
for(const [name,duration] of [['Chewing',9.4],['Run_Gallop',2],['Trot',2.933333333333333]]){
 const c=g.animations.find(a=>a.name===name);assert(c&&c.channels.length>200)
 assert(Math.abs(Math.max(...c.samplers.map(s=>g.accessors[s.input].max[0]))-duration)<.001)
}
for(const n of ['DEF-spine_03','DEF-scapula.L','DEF-jaw','DEF-head','DEF-muzzle','DEF-humerus.L','DEF-radius.R'])assert(g.nodes.some(x=>x.name===n),n)
eval(fs.readFileSync('src/akhal.js','utf8')+'\n'+fs.readFileSync('src/runner-motion.js','utf8')+`
assert.equal(AKHAL_BONES.back,'DEF-spine_03');assert(AKHAL_SEAT[0]>-.1&&AKHAL_SEAT[0]<.01);assert(AKHAL_SEAT_PITCH>0&&AKHAL_SEAT_PITCH<.35);
for(const state of ['Cruising','Ready','Stumbling','Falling','Rearing','Finished']){
 const m=runnerMotion({state,speed:state==='Cruising'?16:state==='Ready'?0:6,cycle:1.5,fallPose:state==='Falling'?.7:0,rearPose:state==='Rearing'?.5:0},0,1)
 const values=[['Idle',9.4],['Walk',2.9333333],['Gallop',2]].map(([n,d])=>akhalGaitSample(n,d,m,1,0))
 assert(Math.abs(values.reduce((s,x)=>s+x.weight,0)-1)<1e-6)
 assert(values[2].time<.5)
 assert(values[1].time<.734)
}
`)
console.log('Akhal asset: '+tris+' triangles, '+b.length+' bytes, source clip durations, facial morphs, calibrated attachments and gait weights verified.')
