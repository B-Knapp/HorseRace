const fs=require('node:fs'),assert=require('node:assert/strict'),read=n=>fs.readFileSync('src/'+n+'.js','utf8')
eval(['field','race','chaos','jockey','camera','broadcast'].map(read).join('\n')+`
const frames=Array.from({length:1501},(_,k)=>Array.from({length:8},(_,i)=>({
 x:k*dt*12+Math.sin(k*dt*.6+i)*2-i*2,y:(i-3.5)*1.3,speed:12,state:'Cruising'
})))
const recording={frames,rank:[{time:98}],events:[],endTime:100}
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
 assert.equal(spec.cy,2.7)
 maxSpeed=Math.max(maxSpeed,Math.hypot(spec.cx-prev.cx,spec.cz-prev.cz)*Hz)
 assert(Math.abs(spec.fov-prev.fov)<2)
}
assert(maxAccel<8.00001&&maxSpeed<30)
for(const m of [20,170,320,470,620,770,920,1070,1200]){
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
