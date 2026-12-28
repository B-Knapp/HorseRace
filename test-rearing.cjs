const fs=require('node:fs'),assert=require('node:assert/strict')
eval(['race','jockey','runner-motion'].map(n=>fs.readFileSync('src/'+n+'.js','utf8')).join('\n')+`
const frames=Array.from({length:60},(_,k)=>[{state:k>=9&&k<39?'Rearing':'Cruising',energy:80}])
assert.equal(motionAt(frames,8.99,0).rearAge,undefined)
assert.equal(motionAt(frames,9,0).rearAge,0)
assert.equal(motionAt(frames,39,0).rearAge,undefined)
for(let i=0;i<8;i++){
 const at=t=>rearChoreography(motionAt(frames,9+t*Hz,0).rearAge,i)
 const peak=at(1.10)
 assert(peak.lift>.99&&peak.fold>.99)
 assert(at(.35).load>.9&&at(.35).lift===0)
 assert(at(1.58).reach>.99&&at(1.58).fold<.3)
 assert(at(1.8).settle>.99&&at(1.8).lift===0)
 assert.deepEqual(peak,at(1.10))
 for(let k=0;k<195;k++){
  const t=k/100,h=motionPreview(12,1+t,7)
  assert(Math.abs(h.rearAge-t)<1e-7)
  const v=at(t),next=at(t+.01)
  for(const key of Object.keys(v))assert(Math.abs(v[key]-next[key])<.16)
 }
}
console.log('Recorded timing, rear stages, continuity, lab alignment and replay checks passed')
`)
