const fs=require('node:fs'),assert=require('node:assert/strict')
const read=n=>fs.readFileSync('src/'+n+'.js','utf8')
eval(['field','race','jockey','chaos','runner-motion','chaos-visuals','standings','camera','broadcast','presentation'].map(read).join('\n')+`
const race={frames:Array.from({length:40*Hz+1},(_,k)=>Array.from({length:8},(_,id)=>({id,x:120+k/Hz*18,y:(id-3.5)*1.4,speed:18,state:'Cruising'}))),rank:[{id:0,time:40}],endTime:40,events:[{id:2,time:10,kind:'Chased by hounds',chaosKey:'hounds',chaosUid:0,priority:5}],incidents:[]}
for(const outcome of chaosDefinitions.hounds.outcomes){
 const e={uid:0,key:'hounds',target:2,category:'Singular',start:10,impact:11.2,end:18,outcome,contacts:{}}
 race.incidents=[e];const unchanged=JSON.stringify(race)
 for(let i=0;i<3;i++){
  const w=houndWindow(e,i),first=houndPose(race,e,w.entryStart,i),last=houndPose(race,e,w.leaveEnd,i)
  assert(first.visible&&first.lane<-21);assert(!last.visible&&last.lane<-21)
  assert(!houndPose(race,e,w.entryStart-.01,i).visible)
  const middle=houndPose(race,e,w.entryEnd+.1,i)
  assert(middle.visible&&Math.abs(middle.lane)<6&&middle.height===0)
  assert(middle.m<houndRecordedPosition(race,e.target,w.entryEnd+.1).x-4)
  let prev=first,maxJump=0
  for(let t=w.entryStart+.01;t<w.leaveEnd;t+=.01){
   const p=houndPose(race,e,t,i)
   assert(Object.values(p).filter(v=>typeof v==='number').every(Number.isFinite))
   assert(p.visible&&Math.hypot(p.x-prev.x,p.z-prev.z,p.height-prev.height)<1)
   maxJump=Math.max(maxJump,p.height);prev=p
  }
  assert(maxJump>1.1)
  assert.deepEqual(houndPose(race,e,w.entryEnd+.1,i),middle)
 }
 assert.equal(JSON.stringify(race),unchanged)
 assert.equal(activeChaos(race,e.end+.01).length,0)
 const clip=incidentReplayClip(race);assert(clip.from<e.start&&clip.to>=e.end+2.9)
 const shot=broadcastPlan(race).find(s=>s.chaosKey==='hounds')
 assert(shot&&shot.end>=e.end+2.9)
}
const field=createField(()=>.4),p=gateLoadingAt(field,3000)
assert.equal(p.positions.filter(h=>h.speed>0).length,8)
assert.equal(GATE_PRESENTATION_MS,11000)
assert(gateLoadingAt(field,GATE_PRESENTATION_MS-GATE_STARTER_PAUSE_MS).secured)
`)
const data=fs.readFileSync('assets/hounds/dog.glb')
assert.equal(data.toString('ascii',0,4),'glTF')
const gltf=JSON.parse(data.toString('utf8',20,20+data.readUInt32LE(12)))
assert(gltf.skins.length&&gltf.animations.some(a=>a.name==='Gallop'))
assert(gltf.meshes.some(m=>m.primitives.some(p=>p.attributes.JOINTS_0!==undefined&&p.attributes.WEIGHTS_0!==undefined)))
assert(data.length<1000000)
console.log('Concurrent gate loading; licensed skinned dog, deterministic approach/chase/leap/exit, race and replay coverage passed')
