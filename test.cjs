const fs=require('node:fs'),assert=require('node:assert/strict')
const read=n=>fs.readFileSync('src/'+n+'.js','utf8')
for(const name of ['camera','render','game','runner-motion','runner'])new Function(read(name))
eval(['field','race','market','camera'].map(read).join('\n')+`
let seed=1223
const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
let gates=Array(8).fill(0),byStyle=Array(8).fill(0),states=new Set(),min=99,changes=0,falls=0,rears=0,recovered=0,retired=0,covered=0,eligible=0
for(let n=0;n<300;n++){
 const field=createField(random),before=seed
 const race=simulate(field,random),{rank,frames,events}=race
 seed=before
 const fast=simulate(field,random,false)
 assert.deepEqual(fast.rank,rank)
 assert.deepEqual(fast.events,events)
 assert(rank.length>=3)
 assert(!events.some(e=>e.time===TIME_LIMIT),'A race reached its emergency timeout')
 const plan=broadcastPlan(race)
 for(const e of events){
  if(e.kind==='Falling'){falls++;if(e.time<rank[0].time-5){eligible++;const shot=broadcastShot(plan,Math.max(0,e.time-.03));if(shot.kind==='Incident'&&shot.id===e.id&&shot.start<e.time)covered++}}
  if(e.kind==='Rearing')rears++
  if(e.kind==='Recovering')recovered++
  if(e.kind==='Retired')retired++
 }
 gates[rank[0].gate]++;byStyle[rank[0].id]++
 assert(rank.every((h,i)=>h.x>=DISTANCE&&h.time>0&&(!i||h.time>=rank[i-1].time)))
 let prev=-1
 for(const frame of frames){
  let first=0
  frame.forEach((h,i)=>{
   if(h.x>frame[first].x)first=i
   states.add(h.state)
   assert(Math.abs(h.y)<=5.86&&h.energy>=0&&h.energy<=100)
   assert(h.fallPose>=0&&h.fallPose<=1&&h.rearPose>=0&&h.rearPose<=1)
   if(h.state==='Down'||h.state==='Retired'&&h.fallPose===1)assert(h.speed<.01)
   if(h.state==='Retired'&&h.fallPose===1)assert(h.v===0)
   for(let j=0;j<i;j++){
    const a=frame[j]
    if(!['Finished','Retired'].includes(h.state)&&!['Finished','Retired'].includes(a.state)&&Math.abs(h.x-a.x)<3.55)min=Math.min(min,Math.abs(h.y-a.y))
   }
  })
  if(frame[first].x>50&&frame[first].x<DISTANCE){if(prev!==-1&&prev!==first)changes++;prev=first}
 }
}
console.log({gates,byStyle,states,min,changes,falls,rears,recovered,retired,covered,eligible})
assert(falls>0&&rears>0&&recovered>0&&retired>0)
assert(covered/eligible>.65)
assert(states.has('Down')&&states.has('Recovering'))
assert(min>=1.1)
assert(byStyle.every(n=>n>0))
assert.equal(settle(100,20,3,true),140)
assert.equal(settle(100,20,3,false),80)
`)

const elements={}, document={getElementById:id=>elements[id]??={getContext:()=>({})}}
const requestAnimationFrame=()=>{}
eval(['field','race','market','camera','runner-motion','game'].map(read).join('\n')+`
;(async()=>{
 while($('go').disabled)await new Promise(r=>setTimeout(r,20))
 draw3=(xs,lead,t,frame)=>assert(frame.every(h=>Number.isFinite(h.speed)))
 for(let m=0;m<3;m++){
  $('m'+m).onclick()
  assert.equal(market,m)
  field.forEach((h,i)=>assert.equal(pays(field,h.id,m),i<=m))
 }
 for(const h of field)assert(h.odds[0]>=h.odds[1]&&h.odds[1]>=h.odds[2])
 select(3);$('go').onclick()
 let position=-1
 draw3=(xs,lead,t,frame)=>{
  assert(frame.every(h=>Number.isFinite(h.speed)))
  position=lead
 }
 tick(start-8)
 assert.equal(position,0)
 tick(start+1200)
 assert(position>0)
 const first=race.rank[0].time,last=race.endTime
 assert(last>first)
 const crossing=race.frames.findIndex(f=>f.some(h=>h.x>=LAP))/Hz
 tick(start+crossing/.0015)
 assert.equal(phase,1)
 assert.equal(cash,10000)
 tick(start+(first+last)/2/.0015)
 assert.equal(phase,1)
 assert.equal(cash,10000)
 assert.equal($('go').disabled,true)
 tick(start+last/.0015+1)
 assert.equal(phase,2)
 assert.equal(cash,settle(10000,100,field[3].odds[2],pays(race.rank,3,2)))
 const balance=cash
 $('replay').onclick();tick(start-8);tick(start+300);tick(start+5100)
 assert.equal(cash,balance);assert.equal(phase,2)
 console.log('Bet and replay passed')
})()
`)

eval(read('mesh')+'\n'+read('horse')+`
for(const data of Object.values(horseMesh)){
 assert(data.position.every(Number.isFinite))
 assert(data.index.length>100&&data.index.every(i=>i>=0&&i<data.position.length/3))
}
for(let j=0;j<4;j++)for(let n=0;n<1000;n++){
 const a=n*Math.PI/500
 const q=hoofPose(j,a,7.4,1,.023-.066*Math.cos(a-2.1))
 assert(q.y>=.09&&Number.isFinite(q.kx+q.ky))
}
console.log('Mesh and stride checks passed')
`)
