const fs=require('node:fs'),assert=require('node:assert/strict'),read=n=>fs.readFileSync('src/'+n+'.js','utf8')
eval(['field','race','chaos','jockey','camera','broadcast','runner-motion','shuffle-curves','shuffle','presentation'].map(read).join('\n')+`
const random=chaosRng(34571),counts={},ranges={},durations={}
for(let i=0;i<32;i++){
 const race=simulate(createField(random),random,true,i===0?'none':undefined)
 const path=cameraCarPath(race),plan=recordedGaitSampler(i===0?'none':null,directGaits).shotsFor(race)
 const before=JSON.stringify([race.rank,race.events,plan])
 const feed=courseCoverage(plan,path,race)
 assert.equal(courseCoverage(plan,path,race),feed)
 const order=['Start','Break','Tracking','Approach','Infield','Rail','Grandstand','Action','Finish','Runout']
 if(i===0)assert.deepEqual(feed.slice(0,7).map(s=>s.kind),order.slice(0,7))
 assert.equal(feed.at(-1).end,Infinity)
 for(const [j,s] of feed.entries()){
  assert.equal(s.start,feed[j-1]?.end??0)
  assert(order.indexOf(s.kind)>order.indexOf(feed[j-1]?.kind))
  if(s.kind==='Runout')assert(s.start>race.rank[0].time+.95)
  if(s.kind==='Finish')assert(s.start<race.rank[0].time&&s.end>race.rank[0].time)
  counts[s.kind]=(counts[s.kind]||0)+1
  const seconds=(Math.min(race.endTime,s.end)-s.start)/(LIVE_RATE*1000)
  ;(durations[s.kind]??=[]).push(seconds)
  let last
  for(let t=s.start;t<Math.min(s.end,race.endTime);t+=1/30){
   const sample=carSample(path,t),k=Math.floor(t*Hz),row=race.frames[k].map((h,i)=>{
    const next=race.frames[k+1]?.[i]||h,u=t*Hz-k
    return {x:h.x+(next.x-h.x)*u,y:h.y+(next.y-h.y)*u}
   })
   const spec=courseCameraSpec(s,sample,1.8,t,row)
   const {cx,cy,cz,tx,ty,tz,fov}=spec
   assert(Object.values(spec).every(Number.isFinite))
   const d=Math.hypot(cx-tx,cy-ty,cz-tz)
   const r=ranges[s.kind]??=[999,0,0,0]
   r[0]=Math.min(r[0],d);r[1]=Math.max(r[1],d)
   if(last){
    r[2]=Math.max(r[2],Math.abs(fov-last.fov))
    r[3]=Math.max(r[3],Math.hypot(cx-last.cx,cz-last.cz))
    assert.equal(cy,last.cy)
    if(!['Tracking','Action','Runout'].includes(s.kind)){
     assert.equal(cx,last.cx);assert.equal(cz,last.cz)
    }
    if(s.kind==='Finish')assert.deepEqual(spec,last)
   }
   last=spec
  }
 }
 assert.equal(JSON.stringify([race.rank,race.events,plan]),before)
}
for(const k of ["Start","Break","Tracking","Approach","Infield","Rail","Grandstand","Finish"])assert.equal(counts[k],32)
assert(counts.Action>0&&counts.Action<16&&counts.Runout>0)
assert(durations.Action.every(d=>d>=2&&d<=4))
assert(durations.Tracking.every(d=>d>=12&&d<=25))
for(const k in counts)console.log(k,counts[k],ranges[k].map(v=>+v.toFixed(2)),[Math.min(...durations[k]),Math.max(...durations[k])].map(v=>+v.toFixed(2)))
`)
