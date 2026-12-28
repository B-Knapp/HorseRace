// The first gait owns the rest of this runner's race. Playback reads the
// individual crossing from the recording, never the leader or a clip timer.
const gaitLabFinish={moonwalk:200/16,tumbleweed:12.5,elastic:12.5,desync:12.5,kangaroo:200/16,shuffle:200/16,sprint:(200+2*1.53)/18}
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

// A backward glide: the horse turns 180 degrees while race progress remains
// forward. Alternating a raised heel/flat sliding hoof is the distinctive step.
function moonwalkFoot(beat){
 const p=((beat%1)+1)%1
 const swing=p<.5?motionMix(-1,1,motionEase(0,.5,p)):motionMix(1,-1,motionEase(.5,1,p))
 const toe=motionEase(.43,.54,p)*(1-motionEase(.93,1,p))
 return {swing,toe}
}
function moonwalkPreview(time,stride,finish=gaitLabFinish.moonwalk){
 const {elapsed:t,after,pose}=gaitClock(time,finish)
 const {shuffle:base,...h}=shufflePreview(t,stride,finish)
 const dance=base.dance,beat=Math.max(0,t-1.6)/.76,phase=beat%1
 const left=moonwalkFoot(phase),right=moonwalkFoot(phase+.5)
 h.moonwalk={...base,travel:16*t,turn:base.turn,yaw:-Math.PI*base.turn,
  stroke:0,step:Math.sin(2*Math.PI*phase)*dance*.26,paw:Math.cos(2*Math.PI*phase)*dance*.20,
  nod:.23*Math.sin(4*Math.PI*phase)*dance,beat,dance,
  leftSweep:left.swing*dance,rightSweep:right.swing*dance,leftToe:left.toe*dance,rightToe:right.toe*dance,
  stage:pose<.8?'Gather':pose<1.4?'Rise':pose<1.9?'Turn backwards':t<=finish?'Moonwalk':after<1.13?'Turn and land':'Recover'}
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
  // The shoulders surge first. The pelvis pauses and catches up with a snap.
  const p=t/.98%1
  q.stretch=amount*(1.38*motionEase(.04,.52,p)-1.88*motionEase(.55,.80,p)+.5*motionEase(.80,1,p))
  q.surge=amount*(.46*Math.sin(tau*(p-.23))-.14*Math.sin(2*tau*p))
  q.arch=amount*motionEase(.55,.8,p)*(1-motionEase(.8,1,p))
  q.stage=q.stage||(p<.53?'Stretch':p<.8?'Snap':'Rebound')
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
function elasticPreview(t,stride,finish=gaitLabFinish.elastic){return trickPreview('elastic',t,stride,finish)}
function desyncPreview(t,stride,finish=gaitLabFinish.desync){return trickPreview('desync',t,stride,finish)}

// Use the recorded break as a visual seed. Neither the simulation nor pricing
// consumes extra random draws. Rebuilding a replay makes the same selection.
const SPECIAL_GAIT_CHANCE=.80, ADDITIONAL_GAIT_CHANCE=.45
const specialGaits=Object.freeze({moonwalk:moonwalkPreview,tumbleweed:tumbleweedPreview,elastic:elasticPreview,desync:desyncPreview,kangaroo:kangarooPreview,sprint:uprightSprintPreview,shuffle:shufflePreview})
function recordedGaitPlan(recording,key){
 const frames=recording.frames,plan=new Map()
 if(key==='none'||!frames.length)return plan
 function assign(id,k,gait){
  const finish=recording.rank.find(r=>r.id===id)?.time??Infinity
  plan.set(id,{id,key:gait,start:k/Hz,finish})
 }
 if(Object.hasOwn(specialGaits,key)){
  const id=key==='desync'?frames[0].findIndex(h=>h.species==='costume'):0
  const k=id<0?-1:frames.findIndex(frame=>frame[id].x>=DISTANCE-600)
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
 // Each eligible runner gets a separate start point. Draw without replacement.
 const eligible=[]
 for(let id=0;id<frames[0].length;id++){
  if(!['horse','costume'].includes(frames[0][id].species))continue
  const remaining=250+Math.floor(random()*251)
  const k=frames.findIndex(frame=>frame[id].x>=DISTANCE-remaining)
  if(k<0)continue
  const h=frames[k][id]
  if(h.riderState==='Mounted'&&h.speed>8&&!h.fallPose&&!h.rearPose&&!h.air&&!h.sinkDepth)eligible.push({id,k})
 }
 const available=Object.keys(specialGaits).filter(k=>k!=='desync')
 while(eligible.length){
  const [{id,k}]=eligible.splice(Math.floor(random()*eligible.length),1)
  const pantomime=frames[0][id].species==='costume'
  if(!pantomime&&!available.length)continue
  const gait=pantomime?'desync':available.splice(Math.floor(random()*available.length),1)[0]
  assign(id,k,gait)
  if(random()>=ADDITIONAL_GAIT_CHANCE)break
 }
 return plan
}
function recordedGaitSampler(key,direct){
 const plans=new WeakMap()
 function planFor(recording){
  if(!plans.has(recording)){
   const gaits=recordedGaitPlan(recording,key)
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
  if(time<start||time>=finish+gaitLanding||h.state==='Retired'||h.sinkDepth>0||h.fallPose>0||h.riderBlend>0)return h
  const pose=sample(time-start,stride,finish-start)
  const gait=pose[plan.key]
  // Keep recorded progress, rider state, energy and stride phase intact.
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
