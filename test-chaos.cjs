const fs=require('node:fs'),assert=require('node:assert/strict'),read=n=>fs.readFileSync('src/'+n+'.js','utf8')
eval(['field','race','chaos','jockey','standings','camera','broadcast'].map(read).join('\n')+`
const rng=chaosRng(333),f=createField(rng)
const plain=simulate(f,chaosRng(99),true,'none'),hat=simulate(f,chaosRng(99),true,'hat')
assert.deepEqual(plain.rank,hat.rank,'Cosmetics cannot change the result')
assert.deepEqual(plain.frames,hat.frames,'Cosmetics cannot change physics')
assert.equal(hat.incidents.length,1)
const results={}
for(const key of Object.keys(chaosDefinitions)){
 const outcomes=new Set(),winners=new Set();let changed=0
 for(let i=0;i<12;i++){
  const seed=13001+i*79,recorded=simulate(f,chaosRng(seed),true,key),fast=simulate(f,chaosRng(seed),false,key)
  assert.deepEqual(recorded.rank,fast.rank);assert.deepEqual(recorded.events,fast.events);assert.deepEqual(recorded.incidents,fast.incidents)
  assert(recorded.rank.length>=3);assert(recorded.endTime<TIME_LIMIT)
  assert.equal(recorded.incidents.length,1);const e=recorded.incidents[0]
  assert.equal(e.key,key);assert.equal(e.category,chaosDefinitions[key].category)
  if(e.outcome)outcomes.add(e.outcome);winners.add(recorded.rank[0].id)
  assert.equal(activeChaos(recorded,e.start-.01).length,0);assert.equal(activeChaos(recorded,e.start+.05).length,1)
  assert.equal(activeChaos(recorded,e.end+.01).length,0)
  if(key!=='hat')assert.notDeepEqual(recorded.frames,simulate(f,chaosRng(seed),true,'none').frames)
  if(key==='boot')assert(recorded.frames.some(frame=>frame[e.target].air>.3))
  if(key==='marbles'||key==='wall'){
   assert(Object.values(e.contacts).filter(c=>c.start!==null).length>=3,'Global hazard reaches multiple runners')
   assert(recorded.frames.some(frame=>frame.some(h=>h.state===(key==='marbles'?'Sliding on marbles':'Bounced off tunnel'))))
  }
  if(recorded.rank[0].id!==simulate(f,chaosRng(seed),false,'none').rank[0].id)changed++
  const event=recorded.events.find(x=>x.chaosKey===key)
  assert(event)
  const shot=broadcastShot(broadcastPlan(recorded),e.start-.01)
  assert(shot.kind==='Incident'&&shot.chaosKey===key,'Camera anticipates the incident')
  const replay=incidentReplayClip(recorded);assert(replay&&replay.from<replay.to)
  const detail=chaosEventDetail(event,recorded,e.impact-.01);assert.equal(detail,event.kind)
  if(e.outcome)assert.equal(chaosEventDetail(event,recorded,e.impact+.01),e.outcome)
  for(const frame of recorded.frames)for(const h of frame){assert(Number.isFinite(h.x+h.y+h.v+h.air+h.wobble));assert(h.air>=0&&h.air<=4.3);assert(Math.abs(h.y)<=5.86)}
 }
 if(chaosDefinitions[key].outcomes)assert(outcomes.size>=2)
 if(key==='hat')assert.equal(changed,0)
 results[key]={outcomes:[...outcomes],changedWinner:changed,winners:[...winners]}
}
let counts={};for(let i=0;i<10000;i++){const p=chaosSchedule(chaosRng(56011+i*10007));counts[p.tier]=(counts[p.tier]||0)+1}
console.log('All six forced incident previews:',results,'Race variety distribution:',counts)
console.log('Recorded vs fast, cosmetic isolation, timing, randomized outcomes, camera anticipation, replay and bounded motion passed')
`)
