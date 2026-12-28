// Visual-only animation controls. All values are derived from recorded race frames.
// No random numbers, race-physics changes, or render-frame-dependent state.
const motionClamp=(x,lo=0,hi=1)=>Math.max(lo,Math.min(hi,x))
const motionEase=(a,b,x)=>{const t=motionClamp((x-a)/(b-a));return t*t*(3-2*t)}
const motionMix=(a,b,t)=>a+(b-a)*t
function motionIntent(h){
 const state=h.state,energy=h.energy??100
 return {
  drive:state==='Sprinting'||state==='Panic sprint'||state==='Breaking'?1:state==='Second wind'?.7:state==='Ready'?.22:0,
  launch:state==='Breaking'?1:0,
  brace:['Stumbling','Falling','Down','Recovering'].includes(state)?1:0,
  pull:state==='Rearing'?1:state==='Temper tantrum'?1:state==='Finished'?.75:state==='Boxed in'||state==='Backing away'?.55:0,
  side:state==='Swerving out'?1:state==='Swerving in'?-1:state==='Moving out'?.5:state==='Moving in'?-.5:0,
  fatigue:1-motionEase(5,48,energy),
  finish:state==='Finished'?1:0,
  panic:state==='Panic sprint'?1:0
 }
}
function motionAt(frames,frameIndex,id){
 const sample=f=>{
  f=motionClamp(f,0,frames.length-1)
  const i=Math.floor(f),a=motionIntent(frames[i][id]),b=motionIntent((frames[i+1]||frames[i])[id])
  for(const key in a)a[key]=motionMix(a[key],b[key],f-i)
  return a
 }
 // Trailing 0.4 seconds, smooth posture transitions without introducing future knowledge.
 const result=sample(frameIndex)
 const keys=Object.keys(result)
 for(const key of keys)result[key]=0
 let total=0
 for(let offset=0;offset<=6;offset++){
  const a=sample(frameIndex-offset),w=7-offset
  for(const key of keys)result[key]+=a[key]*w
  total+=w
 }
 for(const key of keys)result[key]/=total
 // Recover elapsed incident time from already-visible samples, even after a seek.
 const k=motionClamp(Math.floor(frameIndex),0,frames.length-1)
 if(frames[k][id].state==='Rearing'){
  let first=k
  while(first>0&&frames[first-1][id].state==='Rearing')first--
  result.rearAge=(frameIndex-first)/Hz
 }
 return result
}
function rearChoreography(age,id){
 const pulse=(a,b,c,d)=>motionEase(a,b,age)*(1-motionEase(c,d,age))
 const load=pulse(.08,.39,.45,.75),lift=pulse(.39,1.04,1.18,1.78)
 const settle=pulse(1.65,1.80,1.81,1.95)
 const paw=pulse(.72,.94,1.30,1.55)*Math.sin((age-.72)*10.4)*(id%2?-1:1)
 return {load,lift,settle,paw,fold:pulse(.42,.92,1.23,1.70),reach:pulse(1.28,1.57,1.61,1.79)}
}
function runnerMotion(h,id,time){
 const m=h.motion||motionIntent(h),speed=Math.max(0,h.speed)
 const gallop=motionEase(4-2.5*(m.launch||0),11-4*(m.launch||0),speed)
 const walk=(h.gateWalk?motionEase(0,.55,speed):h.parade?1:motionEase(.15,3,speed))*(1-gallop)
 const fall=motionClamp(h.fallPose??0),rear=motionClamp(h.rearPose??0)
 const fallWeight=motionEase(0,.22,fall),run=gallop,react=.52*m.brace*(1-fallWeight)
 const weights={Idle:(1-run-walk)*(1-react)*(1-fallWeight),Walk:walk*(1-react)*(1-fallWeight),Gallop:run*(1-react)*(1-fallWeight),Idle_HitReact_Left:react*(1-fallWeight),Death:fallWeight}
 const phase=h.cycle+id*.73,independent=time*(2.55+(id%3)*.23)+id*1.71
 const idle=1-motionEase(.4,4,speed)
 return {
  weights,phase,run,walk,idle,react,fall,rear,
  // Small body accents, while the leg animation remains driven by actual distance.
  pitch:(-.19*m.brace+.024*m.pull-.018*m.drive+.012*m.fatigue*run)*(1-fallWeight)*(1-rear)+.72*rear,
  roll:(.075*m.side+.075*m.brace*Math.sin(independent*2))*(1-fallWeight)*(1-rear),
  lean:motionClamp(.27+.68*run+.15*m.drive-.37*m.pull-.28*m.brace-.13*m.fatigue*run+.44*fall-.12*rear,.12,1.22),
  bounce:run*(.039+.022*m.fatigue+.016*m.drive)*Math.sin(phase-.55)+idle*.013*Math.sin(independent),
  sway:.035*m.side+.025*m.brace*Math.sin(independent*2)+.013*run*Math.sin(phase*.5+id),
  hipX:-.119-.075*m.pull-.055*m.brace+.05*m.drive-.08*rear,
  grip:motionClamp(.56+.17*m.drive-.2*m.pull-.13*m.brace+.035*Math.sin(independent),.28,.81),
  handY:.19+.13*m.pull+.1*m.brace-.06*m.drive+.024*Math.sin(phase+.4)*run+.09*rear,
  headYaw:.14*m.side+.12*idle*Math.sin(independent*.65)+.07*m.brace*Math.sin(independent*2),
  headPitch:-.065*run*Math.sin(phase-.25)+.055*m.pull-.05*m.drive,
  focus:m.finish,panic:m.panic,pull:m.pull,celebrate:motionClamp(h.celebrate||0)
 }
}
const motionPreviews=[
 ['Ready','Ready',0,100],['Walking','Cruising',3,100],
 ['Galloping','Cruising',16,100],['Final sprint','Sprinting',19,55],
 ['Tired','Cruising',14,8],['Boxed in','Boxed in',14,70],
 ['Moving out','Moving out',16,80],['Stumble','Stumbling',9,65],
 ['Temper tantrum','Temper tantrum',2,85],['Panic sprint','Panic sprint',20,80],
 ['Second wind','Second wind',18,80],['After finish','Finished',6,15],['Rear & settle','Rearing',0,70],['Fall & recover','Falling',0,70],['Retired after fall','Retired',0,70],
 ['Jockey: clinging on','Cruising',12,70],['Jockey: fall & get up','Cruising',3,70],['Jockey: chasing','Cruising',0,70],['Jockey: remount','Cruising',0,70]
]
function motionPreview(index,time,stride){
 let [,state,speed,energy]=motionPreviews[index]||motionPreviews[2]
 let rearPose=0,fallPose=0
 if(index>=15){
  const demo={riderPreview:true,riderState:'Mounted',riderAnim:0,riderBlend:0,riderHang:0,riderX:0,riderY:0,riderHeight:1.62,riderRoll:0,riderPitch:0,riderSpeed:0,riderCycle:0,riderSide:1,riderDir:1}
  if(index===15){const t=time%4;demo.riderState='Hanging on';demo.riderHang=motionEase(.4,1.0,t)*(1-motionEase(2.8,3.6,t));speed=12}
  if(index===16){
   const endFall=.70+JOCKEY_FALL_TIME,beginRise=endFall+1.1,endRise=beginRise+JOCKEY_RISE_TIME,t=time%(endRise+1.4)
   speed=t<.70?4:0
   if(t<.70){demo.riderHang=motionEase(.18,.70,t)*.82}
   else{
    const fp=clamp((t-.70)/JOCKEY_FALL_TIME,0,1)
    demo.riderX=-.78*riderEase(fp);demo.riderY=1.45*riderEase(fp)
    if(t<endFall){demo.riderState='Falling off';Object.assign(demo,riderIncidentProfile(demo.riderState,fp,1))}
    else if(t<beginRise){demo.riderState='On ground';Object.assign(demo,riderIncidentProfile(demo.riderState,(t-endFall)/1.1,1))}
    else if(t<endRise){demo.riderState='Getting up';Object.assign(demo,riderIncidentProfile(demo.riderState,(t-beginRise)/JOCKEY_RISE_TIME,1))}
    else{demo.riderState='Left behind';demo.riderBlend=1;demo.riderHeight=.78;demo.riderAnim=1}
   }
  }
  if(index===17){demo.riderState='Chasing';demo.riderBlend=1;demo.riderAnim=1;demo.riderX=-1.65;demo.riderY=1.20;demo.riderHeight=.78;demo.riderSpeed=5.8;demo.riderCycle=time*5.8*5.5;speed=1}
  if(index===18){const t=time%(JOCKEY_MOUNT_TIME+2),p=clamp((t-.8)/JOCKEY_MOUNT_TIME,0,1);demo.riderState=t<.8?'Chasing':p<1?'Remounting':'Mounted';demo.riderX=-.38;demo.riderY=.90;demo.riderHeight=.78;demo.riderBlend=1;demo.riderAnim=1;speed=0
   if(demo.riderState==='Remounting')Object.assign(demo,riderIncidentProfile(demo.riderState,p,1))
   else if(demo.riderState==='Mounted'){demo.riderBlend=0;demo.riderAnim=0;demo.riderHeight=1.62}
  }
  return {state,speed,energy,cycle:time*speed*2*Math.PI/stride,fallPose:0,rearPose:0,...demo}
 }
 if(index===12){
  const t=time%4,age=t-1,p=incidentProfile('Rearing',Math.max(0,age)),active=age>=0&&!!p.state
  const speed=age<0?14:14*(1-motionEase(0,.68,age)+motionEase(1.95,2.95,age))
  const integral=(x,d)=>{const u=motionClamp(x/d);return d*(u**3-.5*u**4)+Math.max(0,x-d)}
  const distance=14*(t-integral(age,.68)+integral(age-1.95,1))
  const pose={state:active?'Rearing':'Cruising',speed,energy,cycle:distance*2*Math.PI/stride,fallPose:0,rearPose:p.rear,rearAge:active?age:undefined}
  pose.motion=motionIntent(pose)
  pose.motion.pull=motionEase(0,.32,age)*(1-motionEase(1.95,2.27,age))
  return pose
 }
 if(index===13){
  const t=time%7,p=incidentProfile('Falling',Math.max(0,t-1),1.7)
  if(t<1){state='Cruising';speed=Math.max(0,14*(1-t));}
  else{state=p.state||'Cruising';speed=p.state?0:12;rearPose=p.rear;fallPose=p.fall}
 }else if(index===14)fallPose=1
 return {state,speed,energy,cycle:time*speed*2*Math.PI/stride,fallPose,rearPose}
}
