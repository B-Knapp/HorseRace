// The first gait owns the rest of this runner's race. Playback reads the
// individual crossing from the recording, never the leader or a clip timer.
const gaitLabFinish={helicopter:12.5,tumbleweed:12.5,elastic:12.5,desync:12.5,kangaroo:200/16,shuffle:200/16,sprint:(200+2*1.53)/18}
const gaitLanding=1.9
function gaitClock(time,finish){
 const elapsed=Math.max(0,time),after=Math.max(0,elapsed-finish)
 // Hold the authored high pose while the limbs keep cycling independently.
 return {elapsed,after,pose:Math.min(6.1,elapsed)+Math.min(after,gaitLanding)}
}
function shufflePreview(time,stride,finish=gaitLabFinish.shuffle){
 const {elapsed,pose:t}=gaitClock(time,finish)
 const sample=(key,at=t)=>{
  const values=shuffleCurves[key],x=Math.min(values.length-1,at*20),i=Math.floor(x)
  return motionMix(values[i],values[i+1]??values[i],x-i)
 }
 // Lane speed is independent of the gallop blend. Each shuffle cycle spans
 // several metres, giving the short sideways steps a deliberate skating effect.
 const speed=16,travel=elapsed*speed
 const beat=Math.max(0,elapsed-1.9)*10/4.2,phase=beat%1
 const dance=motionEase(1.6,1.9,t)*(1-motionEase(6.1,6.4,t))
 const swing=sample('swing',phase*.7)*dance,nod=sample('nod',phase*.7)*dance
 const lift=sample('lift'),turn=sample('turn'),load=sample('load'),settle=sample('settle')
 const shuffle={lift,turn,load,settle,fold:sample('fold'),reach:sample('reach'),paw:swing,nod,
  brace:motionEase(.55,1,t)*(1-motionEase(7.18,7.55,t)),dance,
  // The unloaded hoof returns in an arc.
  stroke:(phase<.5?.145-.58*phase:-.145+.29*motionEase(.5,1,phase))*dance,
  step:Math.sin(phase*2*Math.PI)*dance,travel,
  yaw:-1.39*turn+.053*swing,
  stage:t<.8?'Gather':t<1.3?'Rise':t<1.9?'Turn':elapsed<=finish?'Shuffle':t<7.23?'Land':'Recover'}
 const run=1-motionEase(.18,.82,t)+motionEase(7.18,7.82,t)
 const integral=x=>{const u=motionClamp(x/.64);return .64*(u**3-.5*u**4)+Math.max(0,x-.64)}
 const distance=t-integral(t-.18)+integral(t-7.18)
 shuffle.gallopSpeed=stride*2*run
 const h={state:'Cruising',speed,energy:85,cycle:distance*4*Math.PI,rearPose:lift,shuffle}
 h.motion=motionIntent(h);h.motion.pull=motionEase(.2,.8,t)*(1-motionEase(7.25,7.8,t))
 return h
}

// Share the Blender takeoff and landing curves. Unlike the shuffle, this gait
// never yaws: the legs drive fore and aft, with a brief flight at each exchange.
function uprightSprintPreview(time,stride,finish=gaitLabFinish.sprint){
 const {elapsed:t,after}=gaitClock(time,finish)
 const {shuffle:base,...h}=shufflePreview(t,stride,finish)
 const drive=motionEase(1.18,1.88,t)-motionEase(0,.7,after)
 const ramp=x=>{
  const u=motionClamp(x/.7)
  return .7*(u**3-.5*u**4)+Math.max(0,x-.7)
 }
 // Integrate the speed curve directly so scrubbing and playback agree.
 const boost=ramp(t-1.18)-ramp(after)
 h.speed=16+2*drive
 const travel=16*t+2*boost
 const phase=2*Math.PI*travel/7.6
 const swing=Math.cos(phase)*drive,stance=Math.sin(phase)*drive
 h.sprint={...base,travel,yaw:0,turn:0,stroke:0,dance:drive,
  swing,step:stance,paw:-swing,nod:Math.cos(2*phase)*drive,
  stage:t<.8?'Gather':t<1.45?'Rise':t<1.88?'Accelerate':t<=finish?'Sprint':after<1.13?'Land':'Recover'}
 return h
}

// The hind legs share a single spring. Fit complete hops to the recorded
// crossing so recovery always starts on a two-hoof landing, even on replay.
function kangarooPreview(time,stride,finish=gaitLabFinish.kangaroo){
 const {elapsed:t,after}=gaitClock(time,finish)
 const {shuffle:base,...h}=shufflePreview(t,stride,finish)
 const start=1.42,span=finish-start
 const period=Number.isFinite(span)&&span>1?span/Math.round(span/.64):.64
 const cycles=Math.max(0,Math.min(t,finish)-start)/period
 const phase=t>=finish?0:cycles%1
 const drive=motionEase(1.12,start,t)*(1-motionEase(0,.38,after))
 const arc=motionClamp((phase-.27)/.73),flight=4*arc*(1-arc)
 const landing=t>=finish?after/period:phase
 const load=motionEase(0,.12,landing)*(1-motionEase(.12,.27,landing))
 const push=motionEase(.12,.27,phase)*(1-motionEase(.27,.57,phase))
 const tuck=motionEase(.29,.61,phase)*(1-motionEase(.64,.94,phase))
 // Reach ahead to land, sweep back through takeoff, then gather in flight.
 const sweep=1-2*motionEase(0,.27,phase)+2*motionEase(.32,.96,phase)
 const recoil=Math.sin(2*Math.PI*(phase-.07))
 h.kangaroo={...base,yaw:0,turn:0,stroke:0,step:0,paw:0,nod:0,dance:drive,
  compression:load*drive,push:push*drive,tuck:tuck*drive,sweep:sweep*drive,
  height:(.84*flight+.16*tuck)*drive,recoil:recoil*drive,
  stage:t<.8?'Gather':t<start?'Rise':t>=finish?(after<1.13?'Land':'Recover'):
   phase<.12?'Compress':phase<.27?'Push off':arc<.5?'Bound':'Reach'}
 return h
}

// Deformation and rotation are evaluated from absolute replay time. Ease the
// angular speed at either end and complete an integer number of revolutions.
function trickPreview(key,time,stride,finish){
 const t=Math.max(0,time),after=Math.max(0,t-finish),tau=2*Math.PI
 const amount=motionEase(.22,1.12,t)*(1-motionEase(.65,1.8,after))
 const q={travel:16*t,amount,stage:t<1?'Gather':after?'Recover':'',yaw:0}
 const h={state:'Cruising',speed:16,energy:85,cycle:tau*q.travel/stride,[key]:q}
 if(key==='tumbleweed'){
  const span=finish-.55,ramp=.42
  const integral=x=>{const u=motionClamp(x/ramp);return Math.max(0,x-ramp)+ramp*(u**3-.5*u**4)}
  const hz=Number.isFinite(span)&&span>1?Math.round(span/.78)/span:1/.78
  const turns=hz*(integral(t-.55)-integral(after)),a=tau*turns
  q.turns=turns;q.angle=-a-.085*Math.sin(2*a)
  q.bounce=.14*Math.abs(Math.sin(a))+.055*Math.sin(a)**2
  q.surge=.095*Math.sin(2*a)*amount
  q.stage=t<.55?'Duck':t<1.12?'Tuck':after>.42?'Unfurl':'Roll'
 }else if(key==='elastic'){
  // Grow once over 10 seconds of live broadcast, or fit a shorter run.
  // Use a fixed muzzle-to-tail-root length so gallop bob cannot pump the spine.
  q.stretch=elasticReach(t,finish)
  q.length=1+q.stretch/ELASTIC_REACH
  q.stage=after?'Recover':q.length>=2?'Full stretch':'Stretch'
 }else{
  const p=t/2.6%1
  q.gap=amount*(1.22*motionEase(.04,.52,p)-1.62*motionEase(.56,.75,p)+.4*motionEase(.81,1,p))
  q.drag=amount*motionEase(.29,.44,p)*(1-motionEase(.56,.64,p))
  q.glance=amount*motionEase(.31,.49,p)*(1-motionEase(.62,.8,p))
  q.scramble=amount*motionEase(.57,.62,p)*(1-motionEase(.77,.94,p))
  q.beat=tau*t/2.6
  // Take three extra little steps every argument. End on a whole cycle
  // so the rear pair never run backwards as the cloth relaxes.
  const run=t-Math.max(0,t-finish)
  const count=Number.isFinite(finish)&&finish>0?Math.round(3*finish/2.6)*run/finish:3*t/2.6
  q.extra=tau*count*motionEase(.22,1.12,t)
  q.stage=q.stage||(q.drag>.6?'Hang on!':p<.55?'Pull apart':p<.82?'Catch up':'Regroup')
 }
 return h
}
function tumbleweedPreview(t,stride,finish=gaitLabFinish.tumbleweed){return trickPreview('tumbleweed',t,stride,finish)}
const ELASTIC_REACH=2.65 // One extra body length, measured from muzzle to tail base.
function elasticReach(t,finish){
 const u=motionClamp(t/Math.max(.001,Math.min(15,finish*.85)))
 return ELASTIC_REACH*u*(2-u)*(1-motionEase(.1,1.8,t-finish))
}
// The simulation advances the unstretched stride. Score the nose from that
// same run, before building standings, payouts, camera paths or photo slits.
function scoreElasticReach(race,key){
 const plan=[...recordedGaitPlan(race,key).values()].find(p=>p.key==='elastic')
 if(!plan)return
 const {id,start}=plan,frames=race.frames,runner=race.rank.find(h=>h.id===id)
 const first=Math.round(start*Hz)
 let finish=plan.finish
 // Fit growth to the earlier crossing, so even a late start has full reach.
 if(runner)for(let k=first+1;k<frames.length;k++){
  const x=frames[k][id].x,prev=frames[k-1][id].x
  if(x+ELASTIC_REACH<DISTANCE||x<=prev)continue
  finish=(k-1+clamp((DISTANCE-ELASTIC_REACH-prev)/(x-prev),0,1))/Hz
  break
 }
 let crossed=false
 for(let k=first;k<frames.length;k++){
  const h=frames[k][id],t=k/Hz
  if(h.state==='Retired'||h.fallPose||h.riderBlend||h.sinkDepth)continue
  h.x+=elasticReach(t-start,finish-start)
  if(!runner||h.x<DISTANCE||k===first)continue
  if(!crossed){
   const prev=frames[k-1][id].x
   runner.time=(k-1+(DISTANCE-prev)/(h.x-prev))/Hz
   crossed=true
  }
  h.state='Finished'
 }
 if(crossed)race.rank.sort((a,b)=>a.time-b.time)
}
function elasticPreview(t,stride,finish=gaitLabFinish.elastic){return trickPreview('elastic',t,stride,finish)}
function desyncPreview(t,stride,finish=gaitLabFinish.desync){return trickPreview('desync',t,stride,finish)}

// Integrate a smooth angular-speed ramp. Choose complete turns so the
// legs always come back to their own corners before the landing.
function helicopterPreview(time,stride,finish=gaitLabFinish.helicopter){
 const t=Math.max(0,time),after=Math.max(0,t-finish),tau=2*Math.PI
 const amount=motionEase(.10,.69,t)*(1-motionEase(1.22,1.88,after))
 const spread=motionEase(.35,1.03,t)*(1-motionEase(.72,1.46,after))
 const spin=motionEase(1.03,1.75,t)*(1-motionEase(0,.72,after))
 const integral=x=>{const u=motionClamp(x/.72);return .72*(u**3-.5*u**4)+Math.max(0,x-.72)}
 const span=finish-1.03
 const hz=Number.isFinite(span)&&span>1?Math.round(1.57*span)/span:1.57
 const angle=tau*hz*(integral(t-1.03)-integral(after))
 const lift=motionEase(.27,1.03,t)*(1-motionEase(.56,1.74,after))
 const height=lift*(.49+.064*Math.sin(t*4.5)+.023*Math.sin(angle*2))
 const look=motionEase(1.48,1.92,t)*(1-motionEase(2.44,2.95,t))+
  motionEase(3.6,4.15,t%6)*(1-motionEase(4.54,5.12,t%6))
 const travel=16*t
 return {state:'Cruising',speed:16,cycle:tau*travel/stride,energy:85,
  helicopter:{travel,amount,spread,angle,spin,height,look:look*lift,yaw:0,
   stage:t<.35?'Gather':t<1.03?'Spread':t<1.75?'Spin up':t<=finish?'Hover':after<.72?'Spin down':'Land'}}
}

// Use the recorded break as a visual seed. Neither the simulation nor pricing
// consumes extra random draws. Rebuilding a replay makes the same selection.
const SPECIAL_GAIT_CHANCE=.95, ADDITIONAL_GAIT_CHANCE=.65
const specialGaits=Object.freeze({helicopter:helicopterPreview,tumbleweed:tumbleweedPreview,elastic:elasticPreview,desync:desyncPreview,kangaroo:kangarooPreview,sprint:uprightSprintPreview,shuffle:shufflePreview})
function recordedGaitPlan(recording,key){
 const frames=recording.frames,plan=new Map()
 if(key==='none'||!frames.length)return plan
 function assign(id,k,gait){
  const finish=recording.rank.find(r=>r.id===id)?.time??Infinity
  plan.set(id,{id,key:gait,start:k/Hz,finish})
 }
 if(Object.hasOwn(specialGaits,key)){
  const id=key==='desync'?frames[0].findIndex(h=>h.species==='costume'):0
  const k=id<0?-1:frames.findIndex(frame=>frame[id].x>=DISTANCE/3)
  if(k>=0)assign(id,k,key)
  return plan
 }
 let seed=0x63ac80bf
 for(const h of frames[Math.min(3*Hz,frames.length-1)]){
  seed=Math.imul(seed^Math.round(h.x*1000),16777619)
  seed=Math.imul(seed^Math.round(h.y*1000),16777619)
 }
 const random=chaosRng(seed)
 if(random()>=SPECIAL_GAIT_CHANCE)return plan
 // Draw without replacement. Start at one third, then space the
 // remaining reveals by roughly one broadcast close-up per runner.
 const eligible=[]
 for(let id=0;id<frames[0].length;id++){
  if(['horse','costume'].includes(frames[0][id].species))eligible.push({id,gap:85+Math.floor(random()*11)})
 }
 const available=Object.keys(specialGaits).filter(k=>k!=='desync')
 let mark=DISTANCE/3
 while(eligible.length){
  const [{id,gap}]=eligible.splice(Math.floor(random()*eligible.length),1)
  const k=frames.findIndex(frame=>frame[id].x>=mark)
  if(k<0)continue
  const h=frames[k][id]
  if(h.riderState!=='Mounted'||!(h.speed>8)||h.fallPose||h.rearPose||h.air||h.sinkDepth)continue
  const pantomime=frames[0][id].species==='costume'
  if(!pantomime&&!available.length)continue
  const gait=pantomime?'desync':available.splice(Math.floor(random()*available.length),1)[0]
  assign(id,k,gait)
  mark+=gap
  if(random()>=ADDITIONAL_GAIT_CHANCE)break
 }
 return plan
}
// Expand only the visual slots after scoring. In particular, keep the exact
// seeded elastic draw and the pantomime-only desync assignment.
function playbackGaits(recording,key){
 if(typeof labStunts==='undefined')return recordedGaitPlan(recording,key)
 const forced=Object.hasOwn(labStunts,key)
 const plans=recordedGaitPlan(recording,forced?'shuffle':key)
 if(forced){
  for(const p of plans.values())p.key=key
  return plans
 }
 if(key||!recording.frames.length)return plans
 // The original draw remains the scoring contract for elastic reach.
 // Build a separate, complete cast for the broadcast, independent of rank.
 const {frames,rank}=recording
 const elastic=[...plans.values()].find(p=>p.key==='elastic')
 plans.clear()
 const pool=Object.keys(specialGaits).filter(k=>k!=='elastic'&&k!=='desync').concat(Object.keys(labStunts))
 let seed=0x26c19df3
 for(const h of frames[Math.min(3*Hz,frames.length-1)]){
  seed=Math.imul(seed^Math.round(h.x*1000),16777619)
  seed=Math.imul(seed^Math.round(h.y*1000),16777619)
 }
 const draw=chaosRng(seed),pick=list=>list.splice(Math.floor(draw()*list.length),1)[0]
 const ready=h=>h.x>=DISTANCE/3&&(h.riderState==='Mounted'||h.riderState==='Left behind')&&h.speed>8&&
  !h.fallPose&&!h.rearPose&&!h.air&&!h.sinkDepth&&h.state!=='Retired'&&h.state!=='Finished'
 const ids=[]
 frames[0].forEach(({species},id)=>{
  if((species==='horse'||species==='costume')&&id!==elastic?.id&&frames.some(row=>ready(row[id])))ids.push(id)
 })
 const cast=[]
 while(ids.length){
  const id=pick(ids)
  cast.push({id,finish:rank.find(r=>r.id===id)?.time??Infinity})
 }
 // Reserve solo poses for horses that lose their jockeys.
 const paired=['pushhorse','pushjockey','tumbleweed','threeleg','rowing','leapfrog','tandem','piggyback','cart','carpet',...extremePaired]
 const detached=new Set(cast.filter(p=>frames.some(row=>row[p.id].riderState==='Left behind')))
 for(const p of [...detached,...cast.filter(p=>!detached.has(p))]){
  if(frames[0][p.id].species==='costume'){p.key='desync';continue}
  const options=detached.has(p)?pool.filter(k=>!paired.includes(k)):pool
  const index=Math.floor(draw()*options.length)
  p.key=pool.splice(pool.indexOf(options[index]),1)[0]
  // Preserve every draw in the pacing stream, even when the outfit replaces the action.
  const outfit=recording.costumes?.[p.id]
  if(outfit&&!detached.has(p)&&typeof signatures!=='undefined'){
   const matches=Object.keys(signatures).filter(k=>signatures[k][7]===outfit)
   if(matches.length)p.key=matches[Math.floor(chaosRng(seed^Math.imul(p.id+1,0x45d9f3b))()*matches.length)]
  }
 }
 const count=cast.length+Number(!!elastic)
 if(!count)return plans
 // Measure the beats along the course. Longer opening holds give way to
 // quicker reveals, then leave the last 200 m for the race to resolve.
 const marks=[DISTANCE/3]
 const gaps=Array.from({length:count-1},(_,i)=>1.20-.40*i/Math.max(1,count-2)+.12*(draw()-.5))
 const span=DISTANCE-200-marks[0],total=gaps.reduce((a,b)=>a+b,0)
 for(const gap of gaps)marks.push(marks.at(-1)+span*gap/total)
 const leader=frames.map(row=>Math.max(...row.map(h=>h.x)))
 const beats=marks.map(m=>leader.findIndex(x=>x>=m-1e-6))
 if(elastic){
  const fixed=Math.round(elastic.start*Hz)
  const slot=beats.reduce((best,k,i)=>Math.abs(k-fixed)<Math.abs(beats[best]-fixed)?i:best,0)
  cast.splice(slot,0,elastic)
  beats[slot]=fixed
  // Ease neighbouring beats away from the fixed, scored reveal.
  for(let j=slot-1;j>=0;j--)beats[j]=Math.min(beats[j],beats[j+1]-5*Hz)
  for(let j=slot+1;j<count;j++)beats[j]=Math.max(beats[j],beats[j-1]+5*Hz)
 }
 let previous=-Infinity
 for(const [i,p] of cast.entries()){
  if(p!==elastic){
   // Wait for this runner to be clear of a fall or airborne incident.
   let k=Math.max(0,beats[i],previous+5*Hz)
   while(k<frames.length&&!ready(frames[k][p.id]))k++
   if(k>=frames.length)continue
   p.start=k/Hz
  }
  previous=Math.round(p.start*Hz)
  p.paced=true
  plans.set(p.id,p)
 }
 return plans
}
function recordedGaitSampler(key,direct){
 const plans=new WeakMap()
 function planFor(recording){
  if(!plans.has(recording)){
   const gaits=playbackGaits(recording,key)
   const shots=direct?.(recording,gaits)
   plans.set(recording,{gaits,shots})
  }
  return plans.get(recording)
 }
 function sampleAt(recording,id,time,h,stride){
  if(!recording?.frames?.length)return h
  const plan=planFor(recording).gaits.get(id)
  if(!plan)return h
  const {start,finish}=plan
  const sample=specialGaits[plan.key]
  if(time<start||time>=finish+gaitLanding||h.state==='Retired'||h.sinkDepth>0||h.fallPose>0||(h.riderBlend>0&&!(plan.paced&&h.riderState==='Left behind')))return h
  if(!sample){
   const origin=recording.frames[Math.round(start*Hz)][id]
   // Recorded stride includes the extra ground covered in outside lanes.
   const wheeled=['mower','tandem','skate','cart','zorb','piano'].includes(plan.key)
   const metres=(h.cycle-origin.cycle)*stride/(2*Math.PI)
   const distance=wheeled&&Number.isFinite(metres)?metres:h.x-origin.x
   const stunt=raceStunt(plan.key,time-start,finish-time,distance,h.speed)
   if(['tandem','skate','cart','carpet'].includes(plan.key)){
    const d=((h.x-TURN_IN)%(LAP/2)+LAP/2)%(LAP/2)
    stunt.bank=-.095*motionEase(0,15,d)*(1-motionEase(BEND-15,BEND,d))
   }
   return {...h,stunt,[plan.key]:stunt}
  }
  const pose=sample(time-start,stride,finish-start)
  const gait=pose[plan.key]
  // Keep recorded progress, rider state, energy and stride phase intact.
  if(pose.helicopter){
   const d=((h.x-TURN_IN)%(LAP/2)+LAP/2)%(LAP/2)
   gait.bank=.085*motionEase(0,15,d)*(1-motionEase(BEND-15,BEND,d))*gait.spin
  }
  if(gait.amount!==undefined)return {...h,[plan.key]:gait}
  gait.gallopSpeed*=h.speed/(stride*2)
  const result={...h,[plan.key]:gait,rearPose:pose.rearPose}
  if(pose.kangaroo){
   const intent=h.motion||motionIntent(h)
   result.motion={...intent,pull:motionMix(intent.pull,1,gait.brace),drive:intent.drive*(1-gait.brace)}
  }
  return result
 }
 sampleAt.assignments=recording=>planFor(recording).gaits
 sampleAt.shotsFor=recording=>planFor(recording).shots
 return sampleAt
}
