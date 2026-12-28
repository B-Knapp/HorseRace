const fs=require('node:fs'),assert=require('node:assert/strict'),read=n=>fs.readFileSync('src/'+n+'.js','utf8')
eval(['field','race','chaos','jockey','camera','broadcast','runner-motion','shuffle-curves','shuffle'].map(read).join('\n')+`
const random=chaosRng(34571),counts={},ranges={}
for(let i=0;i<24;i++){
 const race=simulate(createField(random),random,true,i===0?'none':undefined)
 const path=cameraCarPath(race),plan=recordedGaitSampler(i===0?'none':null,directGaits).shotsFor(race)
 const feed=courseCoverage(plan,path)
 if(!i)console.log(feed.map(s=>[s.kind,Math.round(s.start),Math.round(s.end)]))
 assert.equal(courseCoverage(plan,path),feed)
 for(const s of plan)if(['Gait','Incident','Finish'].includes(s.kind))assert(feed.includes(s))
 for(const [j,s] of feed.entries()){
  assert.equal(s.start,feed[j-1]?.end??0)
  if(!s.course)continue
  counts[s.kind]=(counts[s.kind]||0)+1
  if(s.kind==='Tracking')continue
  assert(s.end-s.start>=9-1e-6)
  let last
  for(let t=s.start;t<s.end;t+=1/30){
   const sample=carSample(path,t),spec=courseCameraSpec(s,sample,1.8)
   const {cx,cy,cz,tx,ty,tz,fov}=spec
   assert(Object.values(spec).every(Number.isFinite))
   const d=Math.hypot(cx-tx,cy-ty,cz-tz)
   const r=ranges[s.kind]??=[999,0,0,0]
   r[0]=Math.min(r[0],d);r[1]=Math.max(r[1],d)
   if(last){
    r[2]=Math.max(r[2],Math.abs(fov-last.fov))
    r[3]=Math.max(r[3],Math.hypot(cx-last.cx,cz-last.cz))
   }
   last=spec
  }
 }
}
for(const kind of ["Infield","Rail","Grandstand","Approach"]){
 assert(counts[kind]>0)
 assert(ranges[kind][0]>20)
 assert(ranges[kind][2]<1)
 assert(ranges[kind][3]<=(kind==="Approach"?1:0))
}
console.log(counts,ranges)
`)
