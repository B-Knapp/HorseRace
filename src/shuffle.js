// The first gait owns the rest of this runner's race. Playback reads the
// individual crossing from the recording, never the leader or a clip timer.
const gaitLabFinish={shuffle:200/16,sprint:(200+2*1.53)/18}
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

// Use the recorded break as a visual seed. Neither the simulation nor pricing
// consumes extra random draws. Rebuilding a replay makes the same selection.
const SPECIAL_GAIT_CHANCE=.80, ADDITIONAL_GAIT_CHANCE=.45
const specialGaits=Object.freeze({sprint:uprightSprintPreview,shuffle:shufflePreview})
function recordedGaitPlan(recording,key){
 const frames=recording.frames,plan=new Map()
 if(key==='none'||!frames.length)return plan
 function assign(id,k,gait){
  const finish=recording.rank.find(r=>r.id===id)?.time??Infinity
  plan.set(id,{id,key:gait,start:k/Hz,finish})
 }
 if(Object.hasOwn(specialGaits,key)){
  const k=frames.findIndex(frame=>frame[0].x>=DISTANCE-600)
  if(k>=0)assign(0,k,key)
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
  if(frames[0][id].species!=='horse')continue
  const remaining=250+Math.floor(random()*251)
  const k=frames.findIndex(frame=>frame[id].x>=DISTANCE-remaining)
  if(k<0)continue
  const h=frames[k][id]
  if(h.riderState==='Mounted'&&h.speed>8&&!h.fallPose&&!h.rearPose&&!h.air&&!h.sinkDepth)eligible.push({id,k})
 }
 const available=Object.keys(specialGaits)
 while(eligible.length&&available.length){
  const [{id,k}]=eligible.splice(Math.floor(random()*eligible.length),1)
  const [gait]=available.splice(Math.floor(random()*available.length),1)
  assign(id,k,gait)
  if(random()>=ADDITIONAL_GAIT_CHANCE)break
 }
 return plan
}
function recordedGaitSampler(key){
 const plans=new WeakMap()
 return (recording,id,time,h,stride)=>{
  if(!recording?.frames?.length)return h
  if(!plans.has(recording))plans.set(recording,recordedGaitPlan(recording,key))
  const plan=plans.get(recording).get(id)
  if(!plan)return h
  const {start,finish}=plan
  const sample=specialGaits[plan.key]
  if(time<start||time>=finish+gaitLanding||h.state==='Retired'||h.sinkDepth>0||h.fallPose>0||h.riderBlend>0)return h
  const pose=sample(time-start,stride,finish-start)
  const gait=pose.sprint||pose.shuffle
  // Keep recorded progress, rider state, energy and stride phase intact.
  gait.gallopSpeed*=h.speed/(stride*2)
  return {...h,shuffle:pose.shuffle,sprint:pose.sprint,rearPose:pose.rearPose}
 }
}
