const fs=require('node:fs'),assert=require('node:assert/strict'),read=n=>fs.readFileSync('src/'+n+'.js','utf8')
eval(['field','race','chaos','jockey','camera','broadcast','runner-motion','shuffle-curves','shuffle'].map(read).join('\n')+`
const frames=Array.from({length:1501},(_,k)=>Array.from({length:8},(_,i)=>({
 x:k*dt*12+Math.sin(k*dt*.6+i)*2-i*2,y:(i-3.5)*1.3,speed:12,state:'Cruising'
})))
const recording={frames,rank:[{time:98}],events:[],endTime:100}
// Elastic runner trails by two metres before the reach, then wins by 0.65.
const reachRace={frames:Array.from({length:1502},(_,k)=>[0,2].map(offset=>({x:k+offset,species:'horse',speed:15}))),rank:[{id:1,time:1498/Hz},{id:0,time:1500/Hz}]}
scoreElasticReach(reachRace,'elastic')
assert.equal(reachRace.rank[0].id,0)
assert(Math.abs(reachRace.rank[0].time-(1500-2.65)/Hz)<1e-8)
assert.equal(reachRace.frames[500][0].x,500)
assert.equal(reachRace.frames[1498][0].state,'Finished')
assert.equal(reachRace.frames[1498][0].x,1500.65)
assert.equal(reachRace.frames[1498][1].x,1500)
const location={search:'?gait=elastic'}
const runners=createField(chaosRng(36))
const live=simulate(runners,chaosRng(25),true,'none')
const priced=simulate(runners,chaosRng(25),false,'none')
assert.deepEqual(live.rank,priced.rank)
assert.equal(priced.frames.length,0)
const winnerTime=live.rank.find(h=>h.id===0).time
const k0=Math.floor(winnerTime*Hz)
assert(live.frames[k0][0].x<=DISTANCE&&live.frames[k0+1][0].x>=DISTANCE)
location.search=''
const saved=JSON.stringify(recording)
const path=cameraCarPath(recording)
assert.deepEqual(path,cameraCarPath(recording));assert.equal(JSON.stringify(recording),saved)
let maxSpeed=0,maxAccel=0
for(let i=1;i<path.length;i++){
 const a=path[i-1],b=path[i]
 maxAccel=Math.max(maxAccel,Math.abs(a.velocity-b.velocity)*Hz)
 assert(b.position>=a.position)
 const spec=cameraCarSpec(b,2.1),prev=cameraCarSpec(a,2.1)
 assert(Object.values(spec).every(Number.isFinite))
 assert.equal(spec.cy,4.1)
 assert.equal(spec.ty,1.45)
 maxSpeed=Math.max(maxSpeed,Math.hypot(spec.cx-prev.cx,spec.cz-prev.cz)*Hz)
 assert(Math.abs(spec.fov-prev.fov)<2)
}
assert(maxAccel<8.00001&&maxSpeed<30)
for(const m of [TURN_IN,BACK_START,FINAL_TURN,HOME_START,LAP,LAP+TURN_IN,LAP+BACK_START,LAP+FINAL_TURN,LAP+HOME_START,DISTANCE]){
 const a=cameraRail(m-.01,14.5),b=cameraRail(m,14.5),c=cameraRail(m+.01,14.5)
 assert(Math.hypot(b[0]-a[0],b[1]-a[1])<.02)
 assert(Math.hypot(c[0]-2*b[0]+a[0],c[1]-2*b[1]+a[1])<.0001)
}
assert.deepEqual(carSample(path,24.2),carSample(path,24.2))
const plan=broadcastPlan(recording);assert.equal(plan[0].kind,'Tracking')
assert(plan.filter(s=>s.kind!=='Finish'&&s.end<93).every(s=>s.end-s.start>=6*LIVE_RATE*1000))
assert(plan.some(s=>movingShot(s)&&s.end-s.start>=15))
assert.equal(plan.at(-1).kind,'Finish');assert.equal(plan.at(-1).start,93)
assert.deepEqual(plan,broadcastPlan(recording))
// Neither an event log entry nor a frame-only stumble can change the shot plan.
const minorEvents=[{time:13,id:3,kind:'Temper tantrum'},{time:15,id:5,kind:'Stumbling'},{time:24,id:2,kind:'Temper tantrum'},{time:36,id:4,kind:'Stumbling'}]
const minorFrames=frames.map((row,k)=>row.map((h,id)=>k>=30*Hz&&k<31*Hz&&id===7?{...h,state:'Stumbling'}:h))
assert.deepEqual(broadcastPlan({...recording,events:minorEvents,frames:minorFrames}),plan)
const majorPlan=broadcastPlan({...recording,events:[...minorEvents,{time:13,id:3,kind:'Falling'}]})
assert(majorPlan.some(s=>s.kind==='Incident'&&s.label==='Falling'&&s.start<13&&s.end>13))
assert(!majorPlan.some(s=>s.label==='Temper tantrum'||s.label==='Stumbling'))

// The first selected runner starts at one third. Later runners stagger their starts.
const ordinary={...recording,frames:frames.map(row=>row.map(h=>({...h,species:'horse',riderState:'Mounted'})))}
const starts=[]
for(let seed=0;seed<100;seed++){
 ordinary.frames[3*Hz][0].x=36+seed/1000
 const gaits=recordedGaitPlan(ordinary)
 let previous=0
 for(const {id,start} of gaits.values()){
  const x=ordinary.frames[Math.round(start*Hz)][id].x
  if(!previous)assert(x>=500&&x<501)
  else assert(x-previous>=84&&x-previous<=96)
  previous=x
  starts.push(x)
 }
}
assert(starts.length>100&&Math.max(...starts)>725)
const early={id:0,key:'shuffle',start:43,finish:98}
const directed=directGaits(ordinary,new Map([[0,early]]))
assert.equal(early.start,43)
assert.equal(broadcastShot(directed,42.9).kind,'Gait')
console.log('Sampled gait starts',starts.length,Math.round(Math.min(...starts)),Math.round(Math.max(...starts)))
// Exercise forced previews through the same shared camera/pose sampler as live races.
for(const key of Object.keys(specialGaits)){
 const fieldRace={...recording,frames:frames.map(row=>row.map((h,i)=>({...h,species:key==='desync'&&i===0?'costume':'horse'})))}
 const sample=recordedGaitSampler(key,directGaits),shots=sample.shotsFor(fieldRace)
 const shot=shots.find(s=>s.kind==='Gait'),start=frames.findIndex(row=>row[0].x>=DISTANCE/3)/Hz
 assert.equal(shot.id,0)
 assert(Math.abs((start-shot.start)/(LIVE_RATE*1000)-.75)<.001)
 assert(shot.end>=start+1.9+LIVE_RATE*1000)
 const h=frames[Math.floor(start*Hz)][0]
 assert.equal(sample(fieldRace,0,shot.start,h,7),h)
 const pose=sample(fieldRace,0,start+2,h,7)[key];assert((pose.dance??pose.amount)>.98)
 assert.deepEqual(sample.shotsFor(fieldRace),recordedGaitSampler(key,directGaits).shotsFor(fieldRace))
 assert.deepEqual(shots.at(-1),plan.at(-1))
 for(const aspect of [.7,1.78,3]){
  const spec=gaitCameraSpec(h,shot,aspect)
  assert(Object.values(spec).every(Number.isFinite))
  assert.equal(spec.cy,key==='helicopter'?6.3:4.3)
  assert.deepEqual(spec,gaitCameraSpec({...h,air:4},shot,aspect))
 }
}
assert.deepEqual(recordedGaitSampler('none',directGaits).shotsFor(recording),plan)
assert.equal(JSON.stringify(recording),saved)
const busy={...recording,events:[{time:59,id:1,kind:'Falling'}]}
const simultaneous=new Map([2,5].map(id=>[id,{id,key:id===2?'sprint':'shuffle',start:59,finish:98}]))
const coverage=directGaits(busy,simultaneous)
assert.equal(broadcastShot(coverage,59).kind,'Incident')
assert.equal(broadcastShot(coverage,94).kind,'Finish')
for(const {id,start} of simultaneous.values()){
 const shot=broadcastShot(coverage,start-.1)
 assert.equal(shot.kind,'Gait')
 assert.equal(shot.id,id)
 assert(shot.end>=start+1.9+LIVE_RATE*1000)
}
for(let i=1;i<coverage.length;i++)assert.equal(coverage[i-1].end,coverage[i].start)

for(const aspect of [4,8,12]){
 for(const spread of [0,3,15,55,115]){
  const frame=frames[700].map((h,i)=>({...h,x:h.x-i*spread}))
  const s=fieldOverviewSpec(frame,aspect)
  const d=Math.hypot(s.cx-s.tx,s.cz-s.tz),nx=(s.cx-s.tx)/d,nz=(s.cz-s.tz)/d
  const hyp=Math.hypot(d,s.cy-s.ty),sin=(s.cy-s.ty)/hyp,cos=d/hyp,tan=Math.tan(s.fov*Math.PI/360)
  for(const h of frame){
   const [x,z]=track(h.x-1.85,h.y),dx=x-s.tx,dz=z-s.tz,out=dx*nx+dz*nz,side=dx*nz-dz*nx
   for(const y of [0,4.6]){
    const dy=y-s.ty,depth=hyp-out*cos-dy*sin
    assert(depth>0);assert(Math.abs(side)/(depth*tan*aspect)<=1);assert(Math.abs(dy*cos-out*sin)/(depth*tan)<=1)
   }
  }
 }
}
assert.deepEqual(broadcastViewports(1000,500,true),{main:{x:0,y:0,w:1000,h:400},upper:{x:0,y:400,w:1000,h:100}})
assert.equal(broadcastViewports(1000,500,false).upper,null)
console.log('Camera path deterministic, acceleration bounded, lap/turn seams smooth, 6-second ordinary holds, field strip fits wide/spread-out fields')
`)
