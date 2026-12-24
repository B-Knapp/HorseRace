const fs=require('node:fs'),assert=require('node:assert/strict')
const src=fs.readFileSync('src/runner-data.js','utf8')
const data=require('node:zlib').gunzipSync(Buffer.from(src.split("'")[1],'base64'))
assert.equal(data.toString('ascii',0,4),'glTF')
assert.equal(data.length,data.readUInt32LE(8))
const g=JSON.parse(data.subarray(20,20+data.readUInt32LE(12)))
for(const name of ['Head','Torso2'])assert(g.nodes.some(n=>n.name===name))
for(const view of g.bufferViews)assert(view.byteOffset+view.byteLength<=g.buffers[0].byteLength)
for(const name of ['Idle','Gallop','Walk','Idle_HitReact_Left','Death']){
 const clip=g.animations.find(c=>c.name.endsWith('|'+name))
 for(const s of clip.samplers){
  const input=g.accessors[s.input],output=g.accessors[s.output]
  assert.equal(input.count,output.count)
  assert(input.max[0]>0)
 }
}
assert.equal(g.meshes[0].primitives.length,8)
new Function(fs.readFileSync('src/runner.js','utf8'))
console.log('Runner mesh, attachment bones and five clip references passed')

eval(fs.readFileSync('src/race.js','utf8')+'\n'+fs.readFileSync('src/jockey.js','utf8')+'\n'+fs.readFileSync('src/runner-motion.js','utf8')+`
const base={cycle:12,speed:16,energy:80,state:'Cruising'}
const normal=runnerMotion(base,0,3)
for(const [label,state,speed,energy] of motionPreviews){
 for(let i=0;i<8;i++)for(let time=0;time<8;time+=.1){
  const pose=runnerMotion(motionPreview(motionPreviews.findIndex(p=>p[0]===label),time,7),i,time)
  assert(Object.values(pose.weights).every(w=>Number.isFinite(w)&&w>=0&&w<=1))
  assert(Math.abs(Object.values(pose.weights).reduce((a,b)=>a+b,0)-1)<1e-9)
  assert(Object.entries(pose).filter(([k])=>k!=='weights').every(([,v])=>Number.isFinite(v)))
 }
}
assert(runnerMotion({...base,state:'Sprinting'},0,3).lean>normal.lean)
assert(runnerMotion({...base,state:'Finished'},0,3).lean<normal.lean)
assert(runnerMotion({...base,state:'Stumbling'},0,3).weights.Idle_HitReact_Left>0)
assert.notEqual(runnerMotion(base,0,3).bounce,runnerMotion(base,1,3).bounce)
const frames=Array.from({length:20},(_,i)=>[{...base,state:i>=10?'Stumbling':'Cruising'}])
assert.equal(motionAt(frames,9,0).brace,0)
assert(motionAt(frames,10,0).brace>0&&motionAt(frames,10,0).brace<1)
assert.equal(motionAt(frames,16,0).brace,1)
assert.deepEqual(motionAt(frames,11.3,0),motionAt(frames,11.3,0))
const replay=runnerMotion({...base,motion:motionAt(frames,12.5,0)},0,12.5/15)
runnerMotion(base,0,999)
assert.deepEqual(runnerMotion({...base,motion:motionAt(frames,12.5,0)},0,12.5/15),replay)
assert.equal(incidentProfile('Falling',0).state,'Falling')
assert.equal(incidentProfile('Falling',1).state,'Down')
assert.equal(incidentProfile('Falling',1).fall,1)
assert.equal(incidentProfile('Falling',3).state,'Recovering')
assert(incidentProfile('Falling',3.6).fall<incidentProfile('Falling',3).fall)
assert.equal(incidentProfile('Falling',5).fall,0)
assert(incidentProfile('Rearing',1.0).rear>.8)
assert.equal(incidentProfile('Rearing',2).rear,0)
const down=runnerMotion({...base,state:'Down',speed:0,fallPose:1},1,2)
assert.equal(down.weights.Death,1)
assert.equal(down.weights.Gallop,0)
assert(runnerMotion({...base,rearPose:1,speed:0,state:'Rearing'},1,2).pitch>.6)
console.log('Independent pose weights, previews, transition, incidents and replay checks passed')
`)
