const assert=require('node:assert/strict'),fs=require('node:fs')
const source=['field','race','chaos','jockey','runner-motion','shuffle-curves','shuffle','dust','sports-day','variety-lab','festival-lab','extreme','extreme-props','lab-stunts','animation-lab'].map(n=>fs.readFileSync('src/'+n+'.js','utf8')).join('\n')
eval(source+`
for(const key of ['egg','skate','hula','cart','cartwheel','carpet']){
 assert(labCatalogue[key] && labStunts[key]===festivalLab[key] && !specialGaits[key])
 for(const phase of [0,.125,.25,.5,.625,.875]){
  const t=labStrideTime(key,phase),sample=labStuntPreview(key,t,7)
  assert.equal(sample.stunt.amount,1)
  assert(Math.abs(Math.sin(Math.PI*(sample.stunt.phase-phase)))<1e-7)
  labStuntPreview(key,11,7)
  assert.deepEqual(sample,labStuntPreview(key,t,7))
 }
 for(const t of [0,12])assert.equal(labStuntPreview(key,t,7).stunt.amount,0)
}
for(const k of ['hobby','mower','tandem','waiter','piggyback']){
 assert(labCatalogue[k] && labStunts[k]===labCatalogue[k] && !specialGaits[k])
 for(const phase of [0,.25,.5,.75]){
  const t=labStrideTime(k,phase),frame=labStuntPreview(k,t,7).stunt
  assert.equal(frame.amount,1)
  assert(Math.abs(Math.sin(Math.PI*(frame.phase-phase)))<1e-7)
 }
 for(const t of [0,12])assert.equal(labStuntPreview(k,t,7).stunt.amount,0)
}
const clock=labPlayhead()
clock.reset(10,8)
assert.equal(clock.tick(1010),1)
clock.speed(1010,.25)
assert.equal(clock.tick(2010),1.25)
clock.toggle(2010)
assert.equal(clock.tick(9010),1.25)
clock.seek(2);clock.step(1);assert.equal(clock.tick(9020),61/30)
clock.step(-1);assert.equal(clock.tick(9030),2)
clock.speed(9030,2);clock.toggle(9030)
assert.equal(clock.tick(12040).toFixed(2),'0.02')
clock.repeat(false);assert.equal(clock.tick(18000),8)
assert.equal(clock.playing,false)
clock.toggle(18000);assert.equal(clock.tick(18100).toFixed(1),'0.2')
const at=t=>shufflePreview(t,7)
assert.equal(at(0).speed,at(8).speed)
assert(Math.abs(at(gaitLabFinish.shuffle+gaitLanding).cycle-4*Math.PI)<1e-6)
assert.equal(at(2).shuffle.stage,'Shuffle')
assert.equal(at(8).shuffle.travel,128)
assert.equal(at(4).shuffle.gallopSpeed,0)
for(const stride of [6.5,7,7.4])for(let i=1;i<=240;i++){
 const h=shufflePreview(i/30,stride),prev=shufflePreview((i-1)/30,stride)
 assert.equal(h.speed,16)
 assert(Math.abs((h.shuffle.travel-prev.shuffle.travel)*30-h.speed)<1e-8)
}
assert(at(2).shuffle.yaw< -1.2)
assert(at(8).shuffle.yaw< -1.2)
for(let frame=0;frame<=240;frame++){
 const t=frame/30,h=at(t)
 assert.deepEqual(h,at(t))
 for(const [key,v] of Object.entries(h.shuffle))if(key!=='stage')assert(Number.isFinite(v))
 assert(Math.abs(h.shuffle.yaw-at(t+.01).shuffle.yaw)<.05)
 assert.equal(motionPreview(12,t,7).shuffle,undefined)
}
const sprint=t=>uprightSprintPreview(t,7)
for(let i=0;i<=240;i++){
 const t=i/30,h=sprint(t)
 assert.deepEqual(h,sprint(t))
 assert.equal(h.sprint.yaw,0)
 assert.equal(h.shuffle,undefined)
 assert(h.speed>=16&&h.speed<=18)
 if(i>0&&i<240)assert(Math.abs((sprint(t+.001).sprint.travel-sprint(t-.001).sprint.travel)/.002-h.speed)<.0001)
 if(t>=2&&t<=6){
  assert.equal(h.speed,18)
  assert.equal(h.sprint.gallopSpeed,0)
  assert.equal(h.sprint.paw,-h.sprint.swing)
 }
}
const hop=t=>kangarooPreview(t,7).kangaroo
const period=(gaitLabFinish.kangaroo-1.42)/17
const bound=p=>hop(1.42+(4+p)*period)
assert(bound(.12).compression>.99&&bound(.12).height===0)
assert(bound(.27).push>.99)
assert(bound(.64).height>.95&&bound(.64).tuck>.99)
assert(bound(.94).sweep>.98)
assert.equal(hop(12.5).height,0)
assert(hop(12.58).compression>.8)
for(let i=0;i<1440;i++){
 const t=i/100,q=hop(t)
 assert.equal(q.yaw,0)
 assert(Math.abs(q.height-hop(t+.01).height)<.09)
 assert.equal(q.travel,16*t)
}
const strength=g=>g.amount??g.lift
for(const key of Object.keys(specialGaits)){
 const preview=t=>specialGaits[key](t,7),finish=gaitLabFinish[key]
 assert(Math.abs(preview(finish)[key].travel-200)<1e-6)
 assert(strength(preview(finish)[key])>.9)
 assert.equal(strength(preview(finish+gaitLanding)[key]),0)
 const frame={species:key==='desync'?'costume':'horse',x:650,speed:15,cycle:7,state:'Cruising'}
 const race={frames:[[{...frame,x:0}],[frame]],rank:[{id:1,time:62},{id:0,time:81}]}
 const sample=recordedGaitSampler(key),pose=t=>sample(race,0,t,frame,7)
 assert.equal(pose(0),frame)
 for(const t of [80,62,12,81,30,80]){
  const h=pose(t)
  assert(strength(h[key])>.9&&(h[key].dance??h[key].amount)>.99)
  assert.equal(h.speed,15)
  assert.equal(h.cycle,7)
  assert.deepEqual(h,pose(t))
 }
 assert.equal(sample(race,1,40,frame,7),frame)
 assert.equal(pose(83),frame)
 assert.equal(sample(race,0,25,{...frame,state:'Retired'},7)[key],undefined)
 assert.equal(recordedGaitSampler("none")(race,0,60,frame,7),frame)
}
// Replays are order independent, even with simultaneous gaits.
let activeRaces=0,multiple=0,maxCount=0
const counts=Object.fromEntries(Object.keys({...specialGaits,...labStunts}).map(k=>[k,0])),ids=new Set()
const row=x=>Array.from({length:8},(_,i)=>({x,y:i,species:i===7?'cow':i===5?'costume':'horse',riderState:'Mounted',speed:16}))
const frames=Array.from({length:90*Hz},(_,i)=>row(i*16/Hz))
for(let seed=1;seed<=10000;seed++){
 frames[3*Hz]=row(40+seed/1000)
 const recording={frames,rank:frames[0].map((_,id)=>({id,time:94+id}))}
 const plans=playbackGaits(recording,null)
 const original=recordedGaitPlan(recording,null)
 assert.equal(plans.size,7)
 for(const [id,p] of plans){
  const prev=original.get(id)
  if(p.key==='elastic')assert.equal(p.start,prev.start)
  assert.equal(p.key==='elastic',prev?.key==='elastic')
 }
 const starts=[...plans.values()].map(p=>p.start)
 assert(starts[0]>=DISTANCE/3/16&&starts.at(-1)<84)
 for(let i=1;i<starts.length;i++)assert(starts[i]-starts[i-1]>=4.99)
 assert.equal(new Set([...plans.values()].map(p=>p.key)).size,plans.size)
 activeRaces++
 if(plans.size>1)multiple++
 maxCount=Math.max(maxCount,plans.size)
 assert.deepEqual(playbackGaits(recording),plans)
 const run=recordedGaitSampler(null)
 for(const [id,plan] of plans){
  counts[plan.key]++;ids.add(id)
  assert(id<7);assert.equal(plan.key==='desync',id===5)
  const h=frames.at(-1)[id]
  assert(strength(run(recording,id,plan.finish,h,7)[plan.key])>.9)
  assert.equal(run(recording,id,0,h,7),h)
  assert.equal(run(recording,7,60,h,7),h)
 }
}
assert.equal(ids.size,7)
for(const n of Object.values(counts))assert(n>800)
for(const finish of [12.5,19.35,41,Infinity]){
 const roll=t=>tumbleweedPreview(t,7,finish).tumbleweed
 if(Number.isFinite(finish)){
  assert(Math.abs(Math.sin(roll(finish+.5).angle))<1e-8)
  assert.equal(roll(finish+1.9).amount,0)
 }
 for(let i=1;i<1500;i++){
  const a=roll(i/100),b=roll((i-1)/100)
  assert(a.turns>=b.turns-1e-8&&a.turns-b.turns<.02)
 }
}
for(const finish of [12.5,19.35,41,Infinity]){
 const rotor=t=>helicopterPreview(t,7,finish).helicopter
 assert.equal(rotor(0).height,0)
 assert.equal(rotor(.8).angle,0)
 assert.equal(rotor(2).spread,1)
 assert.equal(rotor(2).spin,1)
 for(let i=1;i<=1200;i++){
  const q=rotor(i/100)
  assert.equal(q.yaw,0)
  assert(q.angle>=rotor((i-1)/100).angle)
  if(i>175)assert(q.height>.39&&q.height<.60)
 }
 if(Number.isFinite(finish)){
  assert.equal(rotor(finish).spin,1)
  assert(Math.abs(Math.cos(rotor(finish+.72).angle)-1)<1e-8)
  assert.equal(rotor(finish+1.9).spread,0)
  assert.equal(rotor(finish+1.9).height,0)
 }
}
for(const finish of [8,12.5,40,Infinity]){
 const atTime=t=>elasticPreview(t,7,finish).elastic
 let previous=1
 for(let i=0;i<=Math.min(finish,60)*30;i++){
  const h=atTime(i/30)
  assert(h.length>=previous&&h.length<=2)
  previous=h.length
 }
 assert.equal(previous,2)
 assert.equal(atTime(Math.min(finish,60)).stage,'Full stretch')
 if(Number.isFinite(finish)){
  assert.equal(atTime(finish).stretch,2.65)
  assert.equal(atTime(finish+1.9).length,1)
  assert.equal(atTime(finish).length,2)
 }
}
const strikes=plan=>{
 const frames=Array.from({length:301},(_,k)=>[{x:HOME_START+30+k/Hz*2,y:0,cycle:k/Hz*4*Math.PI,v:16,speed:16}])
 const hits=[]
 hoofDustEvents(frames,20,e=>hits.push(e.x),plan)
 return hits
}
const normal=strikes(),long=strikes(new Map([[0,{key:'elastic',start:1,finish:30}]]))
const shifts=normal.map((x,i)=>Math.round((x-long[i])*100))
assert.deepEqual(new Set(shifts),new Set([0,265]))

assert(Math.abs(counts.kangaroo/(counts.sprint+counts.shuffle+counts.kangaroo)-1/3)<.025)
assert.equal(maxCount,Object.keys(specialGaits).length)
assert.equal(activeRaces,10000)
assert.equal(multiple,activeRaces)
assert(Math.abs(counts.sprint/(counts.sprint+counts.shuffle)-.5)<.03)
console.log({activeRaces,multiple,maxCount})
console.log(counts)
let phase,location,document,Option
assert.equal(Object.keys(labStunts).length,34)
assert.equal(Object.keys(sportsDay).length,7)
for(const t of [0,2.45,32,32.5,33.89])assert.equal(raceStunt('leapfrog',t,32-t,16*t,16).phase,0)
for(const t of [3,10,32])assert(Number.isFinite(raceStunt('leapfrog',t,Infinity,t*16,16).phase))
for(const t of [0,2.45,32,32.5,33.89])assert.equal(raceStunt('cartwheel',t,32-t,16*t,16).phase,0)
for(const key of Object.keys(festivalLab))assert(counts[key]>0)
for(const key of Object.keys(extremeLab)){
 assert(counts[key]>0)
 for(const t of [0,12])assert.equal(labStuntPreview(key,t,7).stunt.amount,0)
 for(const p of [.13,.47,.89]){
  const t=labStrideTime(key,p),sample=labStuntPreview(key,t,7)
  assert.equal(sample.stunt.amount,1)
  assert(Math.abs(sample.stunt.phase-p)<1e-6)
 }
}
for(const finish of [23.14,49,68.16]){
 const end=k=>raceStunt(k,finish,0,816,16)
 assert.equal(end('vault').phase,0)
 assert.equal(end('jack').phase,.52)
 assert.equal(end('juggle').beats%6,0)
}
const loose=frames.map(row=>row.map(h=>({...h,riderState:'Left behind',riderBlend:1})))
for(let seed=0;seed<80;seed++){
 loose[3*Hz][0].x=40+seed/1000
 for(const p of playbackGaits({frames:loose,rank:[]}).values()){
  assert(!['pushhorse','pushjockey','threeleg','leapfrog','rowing','tumbleweed','tandem','piggyback','cart','carpet',...extremePaired].includes(p.key))
 }
}
for(const key of ['tandem','mower','piggyback','skate','cartwheel','carpet','cart']){
 assert.equal(strikes(new Map([[0,{key,start:1,finish:30}]])).length,0)
}
for(const key of ['mower','tandem','cart','skate','piano','zorb']){
 const start={x:520,cycle:480,species:'horse'},h={...start,x:550,cycle:480+10*Math.PI,speed:17}
 const race={frames:[[start]],rank:[{id:0,time:85}]}
 const {stunt}=recordedGaitSampler(key)(race,0,3,h,7)
 assert(Math.abs(stunt.travel-35)<1e-8)
 assert.equal(stunt.phase,stunt.cyclesTravelled%1)
 if(['tandem','cart','skate'].includes(key))assert(stunt.bank<0)
}
for(const key of Object.keys(sportsDay)){
 assert(Object.hasOwn(labStunts,key)&&!Object.hasOwn(specialGaits,key))
 for(const t of [0,12])assert.equal(labStuntPreview(key,t,7).stunt.amount,0)
 for(const p of [.001,.18,.25,.5,.75,.999]){
  const t=labStrideTime(key,p),sample=labStuntPreview(key,t,7)
  assert.equal(sample.stunt.amount,1)
  assert(Math.abs(sample.stunt.phase-p)<1e-6)
  assert.deepEqual(sample,labStuntPreview(key,t,7))
 }
}
for(const key of Object.keys(labStunts)){
 const base=Object.freeze({species:'horse',speed:16.07,v:16.4,x:680,y:-2,cycle:30,energy:61,state:'Cruising'})
 const recording={frames:[[{...base,x:0}],[base]],rank:[{id:0,time:85}]}
 const run=recordedGaitSampler(key)
 for(const t of [85,4,47,59,84.99,85]){
  const {stunt,[key]:pose,...unchanged}=run(recording,0,t,base,7)
  assert.deepEqual(unchanged,base)
  assert.equal(stunt,pose)
  assert.equal(stunt.amount,1)
  assert.equal(stunt.speed,base.speed)
  assert.equal(stunt.key,key)
  assert.deepEqual(run(recording,0,t,base,7).stunt,stunt)
 }
 assert.equal(run(recording,0,87,base,7),base)
 for(const stop of [{fallPose:1},{riderBlend:1},{sinkDepth:1},{state:'Retired'}]){
  const h={...base,...stop}
  assert.equal(run(recording,0,40,h,7),h)
 }
 const at=t=>labStuntPreview(key,t,7).stunt
 for(const t of [0,12])assert.equal(at(t).amount,0)
 for(const phase of [.001,.25,.5,.999]){
  const q=at(labStrideTime(key,phase))
  assert.equal(q.amount,1)
  assert(Math.abs(q.phase-phase)<1e-8)
 }
 for(let i=1;i<720;i++){
  const t=i/60,q=at(t)
  assert(Math.abs((at(t+1e-5).travel-at(t-1e-5).travel)/2e-5-q.speed)<1e-6)
  assert(q.phase>=0&&q.phase<1)
  if(t>=2.45&&t<=9.55)assert.equal(q.amount,1)
  if(key==='stilts'&&q.phase<.49){
   const foot=f=>labFoot(f,q.length,.29)
   assert(Math.abs(foot(q.phase+.01).x-foot(q.phase).x+.01*q.length)<1e-7)
   assert.equal(foot(q.phase).y,0)
  }
 }
}
for(const link of [...Object.keys(labCatalogue).map(k=>'?lab='+k),'','?lab=jockey','?lab=rear','?lab=shuffle','?lab=sprint','?lab=kangaroo','?lab=tumbleweed','?lab=desync','?lab=elastic','?lab=helicopter']){
 phase=0;location={search:link};const nodes={}
 const element=()=>({classList:{toggle(k,v){this[k]=v}},after(child){this.next=child},add(){},setAttribute(k,v){this[k]=v}})
 document={createElement:element,getElementById:id=>nodes[id]??=element()}
 Option=class {};const T={GridHelper:class{material={};position={}}}
 const lab=createAnimationLab(T,{add(){}},{addEventListener(){}},true)
 const button=$('angle').next,panel=$('broadcastScreen').next
 assert.equal(lab.update(),!!link)
 if(!link)button.onclick()
 assert.equal(panel.hidden,false)
 assert.equal(lab.pantomime,link==='?lab=desync')
 assert.equal(lab.horseOnly,link!=='?lab=rear')
 button.onclick();assert.equal(panel.hidden,true)
 assert.equal($('angle').hidden,false)
 button.onclick()
 assert.equal(lab.close(),true);assert.equal(lab.close(),false)
 assert.equal(lab.update(),false);assert.equal(panel.hidden,true)
 assert.equal($('broadcastScreen').classList.lab,false)
 button.onclick();phase=1;assert.equal(lab.update(),false)
 assert.equal(button.hidden,true)
 phase=0
 const late=createAnimationLab(T,{add(){}},{addEventListener(){}},true,false)
 const explicit=link==='?lab=jockey'||Object.hasOwn(labCatalogue,link.slice(5))
 if(link==='?lab=jockey'){
  assert.equal($('labSilks').hidden,false)
  for(let i=0;i<8;i++){$('labLane').value=String(i);assert.equal(late.lane,i)}
 }else assert.equal(late.lane,null)
 assert.equal(late.update(),explicit)
 if(!explicit)$('angle').next.onclick()
 assert.equal(late.update(),true)
 assert.equal(late.pantomime,link==='?lab=desync')
}
console.log('Animation lab controls, frame stepping, playback, links, automatic exit and thirty-four speed-neutral race gaits passed')
`)
