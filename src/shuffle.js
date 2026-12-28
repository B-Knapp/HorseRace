// Lab-only choreography. The recorded race and its gait library remain untouched.
function shufflePreview(time,stride){
 const t=Math.min(8,Math.max(0,time))
 const sample=(key,at=t)=>{
  const values=shuffleCurves[key],x=Math.min(values.length-1,at*20),i=Math.floor(x)
  return motionMix(values[i],values[i+1]??values[i],x-i)
 }
 // Lane speed is independent of the gallop blend. Each shuffle cycle spans
 // several metres, giving the short sideways steps a deliberate skating effect.
 const speed=16,travel=t*speed
 const beat=motionClamp((t-1.9)/4.2)*10,phase=beat%1
 const dance=motionEase(1.6,1.9,t)*(1-motionEase(6.1,6.4,t))
 const swing=sample('swing',phase*.7)*dance,nod=sample('nod',phase*.7)*dance
 const lift=sample('lift'),turn=sample('turn'),load=sample('load'),settle=sample('settle')
 const shuffle={lift,turn,load,settle,fold:sample('fold'),reach:sample('reach'),paw:swing,nod,
  brace:motionEase(.55,1,t)*(1-motionEase(7.18,7.55,t)),dance,
  // The unloaded hoof returns in an arc.
  stroke:(phase<.5?.145-.58*phase:-.145+.29*motionEase(.5,1,phase))*dance,
  step:Math.sin(phase*2*Math.PI)*dance,travel,
  yaw:-1.39*turn+.053*swing,
  stage:t<.8?'Gather':t<1.3?'Rise':t<1.9?'Turn':t<6.1?'Shuffle':t<7.23?'Land':'Recover'}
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
function uprightSprintPreview(time,stride){
 const t=motionClamp(time,0,8)
 const {shuffle:base,...h}=shufflePreview(t,stride)
 const drive=motionEase(1.18,1.88,t)-motionEase(6.12,6.82,t)
 const ramp=x=>{
  const u=motionClamp(x/.7)
  return .7*(u**3-.5*u**4)+Math.max(0,x-.7)
 }
 // Integrate the speed curve directly so scrubbing and playback agree.
 const boost=ramp(t-1.18)-ramp(t-6.12)
 h.speed=16+2*drive
 const travel=16*t+2*boost
 const phase=2*Math.PI*travel/7.6
 const swing=Math.cos(phase)*drive,stance=Math.sin(phase)*drive
 h.sprint={...base,travel,yaw:0,turn:0,stroke:0,dance:drive,
  swing,step:stance,paw:-swing,nod:Math.cos(2*phase)*drive,
  stage:t<.8?'Gather':t<1.45?'Rise':t<1.88?'Accelerate':t<6.12?'Sprint':t<7.23?'Land':'Recover'}
 return h
}
