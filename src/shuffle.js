// Lab-only choreography. The recorded race and its gait library remain untouched.
function shufflePreview(time,stride){
 const t=Math.min(8,Math.max(0,time))
 const sample=(key,at=t)=>{
  const values=shuffleCurves[key],x=Math.min(values.length-1,at*20),i=Math.floor(x)
  return motionMix(values[i],values[i+1]??values[i],x-i)
 }
 const beat=motionClamp((t-1.9)/4.2)*6,phase=beat%1
 const dance=motionEase(1.6,1.9,t)*(1-motionEase(6.1,6.4,t))
 const swing=sample('swing',phase*.7)*dance,nod=sample('nod',phase*.7)*dance
 const lift=sample('lift'),turn=sample('turn'),load=sample('load'),settle=sample('settle')
 const shuffle={lift,turn,load,settle,fold:sample('fold'),reach:sample('reach'),paw:swing,nod,
  brace:motionEase(.55,1,t)*(1-motionEase(7.18,7.55,t)),dance,
  // Stance travels back at constant speed. The unloaded hoof returns in an arc.
  stroke:(phase<.5?.105-.42*phase:-.105+.21*motionEase(.5,1,phase))*dance,
  step:Math.sin(phase*2*Math.PI)*dance,travel:beat*.42,
  yaw:-1.39*turn+.053*swing,
  stage:t<.8?'Gather':t<1.3?'Rise':t<1.9?'Turn':t<6.1?'Shuffle':t<7.23?'Land':'Recover'}
 const run=1-motionEase(.18,.82,t)+motionEase(7.18,7.82,t)
 const integral=x=>{const u=motionClamp(x/.64);return .64*(u**3-.5*u**4)+Math.max(0,x-.64)}
 const distance=t-integral(t-.18)+integral(t-7.18)
 shuffle.travel+=distance*stride*2
 const h={state:'Cruising',speed:stride*2*run,energy:85,cycle:distance*4*Math.PI,rearPose:lift,shuffle}
 h.motion=motionIntent(h);h.motion.pull=motionEase(.2,.8,t)*(1-motionEase(7.25,7.8,t))
 return h
}
