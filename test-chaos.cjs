const fs=require('node:fs'),assert=require('node:assert/strict'),read=n=>fs.readFileSync('src/'+n+'.js','utf8')
eval(['field','race','chaos','jockey','standings','camera','broadcast'].map(read).join('\n')+`
const rng=chaosRng(333),f=createField(rng);f[7].species='cow';f[7].name='Test Cow'
const plain=simulate(assignWardrobe(f,'none'),chaosRng(99),true,null),hat=simulate(assignWardrobe(f,'hat'),chaosRng(99),true,null)
assert.deepEqual(plain.rank,hat.rank,'Costumes cannot change the result')
assert.deepEqual(plain.frames,hat.frames,'Costumes cannot change physics')
assert.deepEqual(plain.events,hat.events,'Costumes do not add timed events')
assert.deepEqual(plain.incidents,hat.incidents,'Costumes cannot change incident scheduling or outcomes')
assert.equal(hat.costumes.filter(k=>k==='hat').length,1)
assert.equal(plain.costumes.filter(Boolean).length,0)
const results={};let totalSinkRetirements=0,totalSinkEscapes=0
for(const key of Object.keys(chaosDefinitions).filter(isRaceIncident)){
 const outcomes=new Set(),winners=new Set();let changed=0
 for(let i=0;i<10;i++){
  const seed=13001+i*79,recorded=simulate(f,chaosRng(seed),true,key),fast=simulate(f,chaosRng(seed),false,key)
  assert.deepEqual(recorded.rank,fast.rank);assert.deepEqual(recorded.events,fast.events);assert.deepEqual(recorded.incidents,fast.incidents)
  assert(recorded.rank.length>=3);assert(recorded.endTime<TIME_LIMIT)
  assert.equal(recorded.incidents.length,1);const e=recorded.incidents[0]
  assert.equal(e.key,key);assert.equal(e.category,chaosDefinitions[key].category)
  if(e.outcome)outcomes.add(e.outcome);winners.add(recorded.rank[0].id)
  assert.equal(activeChaos(recorded,e.start-.01).length,0);assert.equal(activeChaos(recorded,e.start+.05).length,1)
  assert.equal(activeChaos(recorded,e.end+.01).length,0)
  assert.notDeepEqual(recorded.frames,simulate(f,chaosRng(seed),true,'none').frames)
  if(key==='boot'){
   assert(recorded.frames.some(frame=>frame[e.target].air>.3))
   const h=recorded.frames[Math.round(e.impact*Hz)][e.target]
   const wind=bootKickPose(e,e.impact-.65,h),hit=bootKickPose(e,e.impact,h),follow=bootKickPose(e,e.impact+.6,h)
   assert(wind.angle<-.7&&hit.angle>0&&follow.angle>1,'Boot winds up and swings through contact')
   const toe=hit.m+hit.scale*(2.82*Math.cos(hit.angle)+3.28*Math.sin(hit.angle))
   assert(Math.abs(toe-(e.impactX-3.05))<1e-6,'Boot toe meets the rump at impact')
   assert(bootKickPose(e,e.end-.1,h).height>hit.height+8)
  }
  if(key==='sinkhole'){
   const victims=recorded.retired.filter(h=>h.sinkPlan)
   totalSinkRetirements+=victims.length;totalSinkEscapes+=Object.values(e.contacts).filter(c=>c.fate==='escaped').length
   assert(victims.length<=5)
   for(const victim of victims){
    assert(!recorded.rank.some(h=>h.id===victim.id))
    assert.equal(e.contacts[victim.id].fate,'fell')
    const middle=recorded.frames[Math.ceil((victim.sinkPlan.start+.6)*Hz)][victim.id]
    assert(middle.sinkDepth>0&&middle.sinkDepth<4.8&&middle.state==='Falling into sinkhole')
    assert.equal(recorded.frames.at(-1)[victim.id].sinkDepth,4.8)
    assert.equal(recorded.frames.at(-1)[victim.id].state,'Retired')
    assert(!isObstacle(victim,{id:-1}),'A fallen-in racer does not block future laps')
    assert(recorded.events.some(ev=>ev.id===victim.id&&ev.reason==='Sinkhole'))
    const standings=raceStandings(f,recorded.frames.at(-1),recorded.rank,recorded.endTime)
    assert.equal(standings.rows.find(h=>h.id===victim.id).outReason,'Sinkhole')
   }
  }
  if(chaosDefinitions[key].category==='Global'){
   assert(Object.values(e.contacts).filter(c=>c.start!==null).length>=3,'Global hazard reaches multiple runners')
   assert(recorded.frames.some(frame=>frame.some(h=>h.state===(({marbles:'Sliding on marbles',wall:'Through the wall',sheep:'Jumping sheep',sinkhole:'Scrambling around sinkhole'})[key]))))
  }
  if(key==='milk'){assert.equal(f[e.target].species,'cow');assert(recorded.frames.some(frame=>frame[e.target].state==='Being milked'&&frame[e.target].speed>10))}
  if(['ufo','milk'].includes(key)){
   const action={ufo:'Abducted',milk:'Being milked'}[key]
   const moving=recorded.frames.map(f=>f[e.target]).filter(h=>h.state===action)
   assert(moving.length>15&&moving.at(-1).x-moving[0].x>20,key+' must keep moving')
  }
  if(key==='ufo')assert(recorded.frames.some(frame=>frame[e.target].air>7.5))
  if(recorded.rank[0].id!==simulate(f,chaosRng(seed),false,'none').rank[0].id)changed++
  const event=recorded.events.find(x=>x.chaosKey===key)
  assert(event)
  const shot=broadcastShot(broadcastPlan(recorded),e.start-.01)
  assert(shot.kind==='Incident'&&shot.chaosKey===key,'Camera anticipates the incident')
  const replay=incidentReplayClip(recorded);assert(replay&&replay.from<replay.to)
  const detail=chaosEventDetail(event,recorded,e.impact-.01);assert.equal(detail,event.kind)
  if(e.outcome)assert.equal(chaosEventDetail(event,recorded,e.impact+.01),e.outcome)
  for(const frame of recorded.frames)for(const h of frame){assert(Number.isFinite(h.x+h.y+h.v+h.air+h.wobble));assert(h.air>=0&&h.air<=8.01);assert(h.sinkDepth>=0&&h.sinkDepth<=4.8);assert(Math.abs(h.y)<=5.86)}
 }
 if(chaosDefinitions[key].outcomes)assert(outcomes.size>=2)
 results[key]={outcomes:[...outcomes],changedWinner:changed,winners:[...winners]}
}
assert(!isRaceIncident('loop'))
const counts={},frequency={}
for(let i=0;i<10000;i++){
 const p=chaosSchedule(chaosRng(56011+i*10007),null,f)
 counts[p.tier]=(counts[p.tier]||0)+1
 const keys=p.items.map(e=>e.key)
 assert.equal(new Set(keys).size,keys.length)
 for(const k of keys){assert(isRaceIncident(k));frequency[k]=(frequency[k]||0)+1}
}
for(const k of ['marbles','wall','sheep'])assert(frequency[k]>900&&frequency[k]<1200)
assert(frequency.sinkhole>350&&frequency.sinkhole<550)
assert(frequency.milk>3000)
console.log('Incidents per 10,000 schedules with cow',frequency)
for(let i=0;i<1000;i++){const p=chaosSchedule(chaosRng(73021+i*19213),null,f.filter(h=>h.species!=='cow'));assert(!p.items.some(e=>e.key==='milk'))}
assert(totalSinkRetirements>0&&totalSinkEscapes>0);console.log('Sinkhole retirements:',totalSinkRetirements,'escapes:',totalSinkEscapes)
console.log('All eleven forced incident previews:',results,'Race variety distribution:',counts)
console.log('Recorded vs fast, costume isolation, timing, randomized outcomes, camera anticipation, replay and bounded motion passed')
`)
