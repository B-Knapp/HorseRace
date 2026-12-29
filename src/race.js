// Two straights and two semicircles, measured down the centreline.
// Keep the gate and photo slit fixed at x=55 when extending the straights.
const STRAIGHT=225,BEND=150,R=BEND/Math.PI,HALF_STRAIGHT=STRAIGHT/2
const LAP=2*(STRAIGHT+BEND),DISTANCE=2*LAP,TIME_LIMIT=180
const TURN_IN=HALF_STRAIGHT-55,BACK_START=TURN_IN+BEND,FINAL_TURN=TURN_IN+LAP/2,HOME_START=FINAL_TURN+BEND
function track(m,lane=0){
 const d=((m-TURN_IN)%LAP+LAP)%LAP,r=R+lane
 if(d<BEND){const a=d/R;return [HALF_STRAIGHT+r*Math.sin(a),r*Math.cos(a),a]}
 if(d<LAP/2)return [HALF_STRAIGHT+BEND-d,-r,Math.PI]
 if(d<LAP/2+BEND){const a=(d-STRAIGHT)/R;return [-HALF_STRAIGHT+r*Math.sin(a),r*Math.cos(a),a]}
 return [d-LAP+HALF_STRAIGHT,r,0]
}
const Hz=15, dt=1/Hz
const STALL_WIDTH=1.6,GATE_OPEN_TIME=.18,GATE_CLEAR_START=4.5,GATE_CLEAR_END=13.5
function gateState(t){
 const ease=x=>{x=clamp(x,0,1);return x*x*(3-2*x)}
 return {open:ease(t/GATE_OPEN_TIME),withdraw:ease((t-GATE_CLEAR_START)/(GATE_CLEAR_END-GATE_CLEAR_START))}
}
const clamp=(x,min,max)=>Math.max(min,Math.min(max,x))
function curve(x){x=((x%LAP)+LAP)%LAP;return (x>=TURN_IN&&x<BACK_START)||(x>=FINAL_TURN&&x<HOME_START)}
function initial(field){
 return field.map(h=>({name:h.name,species:h.species,id:h.id,gate:h.gate,stride:h.stride,rating:h.rating,corner:h.corner,style:h.style,accelerationStat:(h.profile?.acceleration??50)/100,staminaStat:(h.profile?.stamina??50)/100,composure:(h.profile?.composure??50)/100,agility:(h.profile?.agility??50)/100,aggression:(h.profile?.aggression??50)/100,consistency:(h.profile?.consistency??50)/100,form:0,delay:0,kick:0,noise:0,speed:0,x:0,y:(h.gate-3.5)*STALL_WIDTH,v:0,energy:100,
  aim:(h.gate-3.5)*STALL_WIDTH,cycle:0,state:'Ready',time:0,travel:0,fallPose:0,rearPose:0,lateralSpeed:0,avoidId:-1,evading:false,riderState:'Mounted',riderAnim:0,riderPlan:null,riderBlend:0,riderHang:0,riderX:-1.85,riderY:(h.gate-3.5)*STALL_WIDTH,riderHeight:1.62,riderRoll:0,riderPitch:0,riderSpeed:0,riderCycle:0,riderSide:1,riderDir:1,air:0,wobble:0,sinkDepth:0}))
}
// Retired horses remain as stationary obstacles, including on the next lap.
function raceGap(h,o){
 const gap=o.x-h.x
 return (o.dnf||o.physical||o.v<8)&&Math.abs(gap)>LAP/2?((gap+LAP*2.5)%LAP)-LAP*.5:gap
}
function isObstacle(o,h){return (!o.riderObstacle||o.owner!==h?.id)&&!o.time&&(!o.dnf||o.fallPose>0)}
// Pure timing profile: used in the recorded simulation and the animation lab.
function incidentProfile(type,age,down=2){
 if(type==='Rearing'){
  const end=1.95
  return {state:age<end?'Rearing':'',fall:0,rear:age<end?Math.sin(Math.PI*clamp((age-.3)/1.65,0,1))**1.4:0,brake:18}
 }
 const fallTime=.95,downEnd=fallTime+down,end=downEnd+1.3
 if(age<fallTime)return {state:'Falling',fall:clamp(age/fallTime,0,1),rear:0,brake:24}
 if(age<downEnd)return {state:'Down',fall:1,rear:0,brake:30}
 if(age<end)return {state:'Recovering',fall:1-clamp((age-downEnd)/1.3,0,1),rear:0,brake:30}
 return {state:'',fall:0,rear:0,brake:7}
}
function physicalState(h,t,runners,events){
 if(!h.physical)return null
 const p=h.physical,age=t-p.start
 const pose=incidentProfile(p.type,age,p.down)
 if(p.type==='Falling'&&age>=.95&&p.retire&&runners.filter(o=>!o.dnf&&!o.sinkPlan).length>3){
  h.state='Retired';h.dnf=true;h.speed=h.v=0;h.fallPose=1;h.rearPose=0;h.lateralSpeed=0
  events.push({time:t,id:h.id,kind:'Retired'})
  return null
 }
 if(!pose.state){h.physical=null;h.fallPose=h.rearPose=0;return null}
 h.fallPose=pose.fall;h.rearPose=pose.rear
 if(pose.state==='Recovering'&&!p.recovering){p.recovering=true;events.push({time:t,id:h.id,kind:'Recovering'})}
 return pose
}
// A collapsed horse occupies noticeably more lateral space than a standing racer.
function clearance(h,o){return o.riderObstacle?(o.fallPose?1.50:1.12):1.28+.86*Math.max(h.fallPose||0,o.fallPose||0)}
function slowHazard(h,o){return o.riderObstacle||o.dnf||!!o.physical||o.v<Math.max(7.5,h.v*.60)}
function avoidHazard(h,pack){
 let danger=null,bestGap=Infinity
 // Retain a clear passing lane until the hazard is behind us.
 for(const o of pack){
  if(o===h||!isObstacle(o,h)||!slowHazard(h,o))continue
  const gap=raceGap(h,o),space=clearance(h,o)
  const tracking=h.avoidId===o.id&&gap>-5&&gap<46
  const look=clamp(10+Math.max(0,h.v-o.v)*1.6+h.v*.55,14,43)
  if(!tracking&&(gap<=0||gap>look||Math.min(Math.abs(h.y-o.y),Math.abs(h.aim-o.y))>space+.48))continue
  if(gap<bestGap){danger=o;bestGap=gap}
 }
 if(!danger){h.avoidId=-1;h.evading=false;return false}
 const safety=clearance(h,danger)+.34
 let lane=null,score=Infinity
 // Test both passing sides and farther lanes, if the immediate corridors are taken.
 const candidates=[h.y,h.aim]
 for(const side of [-1,1])for(const offset of [0,1.35,2.7])candidates.push(clamp(danger.y+side*(safety+offset),-5.85,5.85))
 for(const y of candidates){
  if(Math.abs(y-danger.y)<safety-.0001)continue
  let cost=Math.abs(y-h.y)+Math.abs(y)*.045,available=true
  if(h.avoidId===danger.id)cost+=Math.abs(y-h.aim)*.55
  for(const o of pack){
   if(o===h||o===danger||!isObstacle(o,h))continue
   const g=raceGap(h,o),future=g+(o.v-h.v)*.85,c=clearance(h,o)+.12
   const pathGap=o.y<Math.min(h.y,y)?Math.min(h.y,y)-o.y:o.y>Math.max(h.y,y)?o.y-Math.max(h.y,y):0
   if((Math.abs(g)<4.0&&pathGap<c&&Math.abs(y-o.y)<Math.abs(h.y-o.y))||
      ((Math.abs(g)<5.1||Math.abs(future)<4.6)&&Math.abs(y-o.y)<c)){
    available=false;break
   }
   if(g>0&&g<23&&Math.abs(y-o.y)<c&&slowHazard(h,o))cost+=8*(1-g/23)
  }
  if(available&&cost<score){score=cost;lane=y}
 }
 if(lane===null){
  h.evading=false;h.avoidId=-1
  // Slow down rather than barging into a blocked passing lane.
  if(h.v>=4){h.aim=h.y;return true}
  return false
 }
 h.avoidId=danger.id;h.evading=true;h.aim=lane
 return true
}
// Pick a sustainable running line before a faster horse reaches the one ahead.
// We predict shared lanes, prefer open space and hold a passing line until it clears.
function steer(h,pack,target,t){
 const stalled=h.v<4&&pack.some(o=>o!==h&&isObstacle(o,h)&&o.v<4&&raceGap(h,o)>0&&raceGap(h,o)<10&&Math.abs(h.y-o.y)<1.65)
 if(!stalled&&t<(h.lineUntil||0)&&Math.abs(h.aim-h.y)>.16)return
 const step=h.style==='Nervous'?1.8:1.52
 const preference=h.style==='Rail hugger'?Math.max(-5.3,h.preferredLane-1.5):h.preferredLane
 const horizon=2.3,referenceSpeed=Math.max(h.v,target-.6),nearby=[]
 // Reuse the same traffic forecast for every candidate line.
 for(const o of pack){
  if(o===h||!isObstacle(o,h))continue
  const g=raceGap(h,o);if(Math.abs(g)>49)continue
  const oAim=o.riderObstacle?o.y:clamp(o.aim??o.y,-5.85,5.85)
  nearby.push({o,g,c:clearance(h,o)+.12,oFuture:o.y+clamp(oAim-o.y,-1.9*horizon,1.9*horizon),relative:o.v-referenceSpeed})
 }
 const candidates=[h.y,h.aim,preference]
 for(const side of [-1,1])for(const d of [step,step*2,step*3])candidates.push(h.y+d*side)
 let best=-Infinity,bestLane=h.y
 for(const raw of candidates){
  const lane=clamp(raw,-5.85,5.85),shift=Math.abs(lane-h.y),eta=shift/1.9
  if(shift>4.7&&!stalled)continue
  let speed=target,pressure=0,unsafe=false
  const lo=Math.min(h.y,lane),hi=Math.max(h.y,lane),predict=Math.min(eta+.35,1.25)
  for(const {o,g,c,oFuture,relative} of nearby){
   // A nearby horse already occupying the corridor gets priority.
   // A lane change cannot move through a horse running alongside.
   const pathGap=o.y<lo?lo-o.y:o.y>hi?o.y-hi:0
   const approach=g+relative*predict
   if(shift>.16&&((Math.abs(g)<4.4&&pathGap<c&&Math.abs(lane-o.y)<Math.abs(h.y-o.y)+.02)||
      (Math.abs(approach)<4.6&&Math.min(Math.abs(lane-o.y),Math.abs(lane-oFuture))<c&&Math.abs(lane-o.y)<Math.abs(h.y-o.y)+.15))){
    unsafe=true;break
   }
   if(g>0){
    const gapNow=Math.abs(lane-o.y),gapFuture=Math.abs(lane-oFuture)
    if(gapNow<c||gapFuture<c){
     // Estimate comfortable speed over the next few seconds rather than braking at the last metre.
     speed=Math.min(speed,o.v+Math.max(0,g-5.2)/horizon)
     if(g<13)pressure+=(13-g)*.16
    }
   }
   if(Math.abs(g)<9&&Math.min(Math.abs(lane-o.y),Math.abs(lane-oFuture))<c+.28)pressure+=.25
  }
  if(unsafe)continue
  const railWeight=h.style==='Rail hugger'?.29:.115
  let score=3.4*(speed-target)-shift*.30-Math.abs(lane-preference)*railWeight-pressure
  // Don't give up an open passing lane just to drift towards the rail.
  if(Math.abs(lane-h.aim)<.18)score+=.30
  if(stalled&&speed<5)score-=12
  // Stalkers favour a little drafting; nervous runners favour extra clearance.
  if(h.style==='Stalker'&&shift<.2&&speed>target-.4)score+=.28
  if(h.style==='Nervous')score-=pressure*.7
  if(shift>0&&speed>target-.2)score+=(h.style==='Bully'?.12:0)+((h.aggression??.5)-.5)*.18
  if(score>best){best=score;bestLane=lane}
 }
 if(Math.abs(bestLane-h.aim)>.3&&Math.abs(bestLane-h.y)>.25)h.lineUntil=t+Math.abs(bestLane-h.y)/1.9+.55
 h.aim=bestLane
}
// Committed sinkhole victims descend while the rest of the race continues.
function advanceSinkRetirement(h,t,events){
 const u=clamp((t-h.sinkPlan.start)/1.25,0,1)
 h.sinkDepth=4.8*u**1.65
 h.state='Falling into sinkhole';h.v=h.speed=h.lateralSpeed=0;h.fallPose=h.rearPose=0
 h.cycle+=dt*3.5
 if(u>=1){
  h.dnf=true;h.state='Retired'
  events.push({time:t,id:h.id,kind:'Retired',reason:'Sinkhole',chaosUid:h.sinkPlan.uid})
 }
}
// Tactical tendencies follow the enrolled racer, not their numerical identity.
function stylePace(h,lead){
 switch(h.style){
  case 'Front runner':return h.x<DISTANCE*.45?1.1:-.7
  case 'Closer':return h.x<DISTANCE*7/12?-.85:1.45
  case 'Stalker':return clamp((lead-h.x-5)*.18,-.55,.7)
  case 'Opportunist':return h.x>DISTANCE*17/24&&lead-h.x<25?.45:0
  case 'Wildcard':return .45*Math.sin(h.x*.024+h.form*2)
  default:return 0
 }
}
function simulate(field,random=Math.random,record=true,chaosMode=undefined){
 const runners=initial(field),pack=runners.slice(),frames=[],events=[]
 // Always consume the same one seed, including cosmetic-only and normal races.
 const chaos=typeof createChaosDirector==='function'?createChaosDirector(Math.floor(random()*4294967296),chaosMode,field):null
 // Pricing needs the same gait draw and finish check as the full recording.
 const params=typeof location==='undefined'?null:new URLSearchParams(location.search)
 const gaitKey=params?.get('gait')
 const reach=typeof scoreElasticReach==='function'&&params?.get('horse')!=='classic'&&(!gaitKey||gaitKey==='elastic')
 const save=()=>{
  if(!record){
   if(reach)frames.push(runners.map(({species,x,y,speed,state,riderState,fallPose,rearPose,air,sinkDepth,riderBlend})=>({species,x,y,speed,state,riderState,fallPose,rearPose,air,sinkDepth,riderBlend})))
   return
  }
  frames.push(runners.map(({species,x,y,v,speed,cycle,energy,state,fallPose,rearPose,lateralSpeed,riderState,riderAnim,riderBlend,riderHang,riderX,riderY,riderHeight,riderRoll,riderPitch,riderSpeed,riderCycle,riderSide,riderDir,air,wobble,sinkDepth})=>({species,x,y,v,speed,cycle,energy,state,fallPose,rearPose,lateralSpeed,riderState,riderAnim,riderBlend,riderHang,riderX,riderY,riderHeight,riderRoll,riderPitch,riderSpeed,riderCycle,riderSide,riderDir,air,wobble,sinkDepth})))
 }
 save()
 for(const h of runners){
  h.form=(random()*1.65-.825)*(1.30-.60*h.consistency)
  h.delay=clamp(.09+random()*.11+(0.5-h.accelerationStat)*.10,.06,.199)
  h.kick=DISTANCE-170+random()*95
  h.preferredLane=clamp(h.y*.76-.25,-5.4,5.4);h.lineUntil=0
 }
 for(let k=0;k<Hz*TIME_LIMIT;k++){
  const t=k*dt
  pack.sort((a,b)=>b.x-a.x)
  const lead=pack[0].x
  // Snapshot the front pair before advancing anyone. Fade assistance over
  // the last 200 m, leaving the final sprint to the individual runner.
  const bunch=clamp((DISTANCE-lead)/200,0,1)
  const clearLead=pack.length>1?Math.max(0,lead-pack[1].x-8):0
  chaos?.advance(pack,lead,t,events)
  for(const h of pack)if(!h.sinkPlan)advanceJockey(h,t,pack,events)
  const hazards=detachedObstacles(pack),traffic=hazards.length?pack.concat(hazards):pack
  for(const h of pack){
   if(k%Hz===0)h.noise=(random()*1.2-.6)*(1.30-.60*h.consistency)
   h.air=h.wobble=0
   if(h.dnf)continue
   if(h.sinkPlan){
    advanceSinkRetirement(h,t,events)
    continue
   }
   if(h.time){const distance=Math.min(h.v*dt,Math.max(0,DISTANCE+65+h.gate*4-h.x));h.x+=distance;h.cycle+=distance*2*Math.PI/h.stride;h.v=Math.max(0,h.v-2.2*dt);h.speed=distance*Hz;h.lateralSpeed=0;continue}
   if(t<h.delay)continue
   const special=chaos?.effect(h,t,runners)
   if(special?.sink){
    h.sinkPlan={start:t,uid:special.sink.uid,x:special.sink.x}
    h.state='Falling into sinkhole'
    h.v=h.speed=h.lateralSpeed=0;h.evading=false;h.avoidId=-1
    events.push({time:t,id:h.id,kind:'Falls into sinkhole',chaosKey:'sinkhole',chaosUid:h.sinkPlan.uid,category:'Global',priority:6,focusX:h.sinkPlan.x})
    continue
   }
   if(special&&!h.physical){h.air=h.riderState==='Mounted'?special.air:0;h.wobble=special.wobble}
   if(!special&&!h.physical&&k%Hz===0&&h.x>35&&h.x<DISTANCE-45&&t> (h.incidentUntil||0)){
    const roll=random(),risk=1.30-.60*h.composure+(h.style==='Nervous'?.14:0)
    const fall=.00038*risk,panic=fall+.0095,wind=panic+.009
    let kind='',duration=0
    if(roll<fall){
     kind='Falling';h.physical={type:kind,start:t,down:1.25+random()*2,retire:random()<.28}
    }else if(roll<panic){kind='Panic sprint';duration=2.5}
    else if(roll<wind){kind='Second wind';duration=2;h.energy=Math.min(100,h.energy+24)}
    else if(roll<wind+.00085*risk&&h.riderState==='Mounted'){kind='Jockey loses balance';duration=0}
    if(kind){h.incident=kind;h.incidentUntil=t+duration;events.push({time:t,id:h.id,kind});if(['Falling','Jockey loses balance'].includes(kind))startJockeyIncident(h,t,random,events,kind,pack)}
   }
   const physical=physicalState(h,t,runners,events)
   if(h.dnf)continue
   if(physical){h.aim=h.y;h.avoidId=-1;h.evading=false}
   const pace=stylePace(h,lead)
   const sprint=h.x>h.kick&&h.energy>6
   const bend=curve(h.x)
   const gapToLead=lead-h.x
   const tow=clamp((gapToLead-9)*.078,0,2.8)*bunch
   const exposure=h===pack[0]?Math.min(1.1,clearLead*.09)*bunch:0
   const cruising=.54*h.form+.54*h.rating+.50*pace+.75*h.noise
   let target=16+cruising+tow-exposure+(sprint?2.1:0)
    -(bend?.65*(1-h.corner):0)-Math.max(0,23-h.energy)*.075
   if(h.riderState==='Hanging on')target*=.95
   else if(h.riderBlend>.1)target*=.985
   if(physical)target=0
   if(special&&!physical)target=Math.max(0,target*special.mult+special.extra)
   if(t<h.incidentUntil){if(h.incident==='Panic sprint')target+=2.4;else if(h.incident==='Second wind')target+=1.35}
   const waiting=riderWaiting(h,t)
   if(waiting||special?.lockLane){h.aim=h.y;h.evading=false;h.avoidId=-1}
   else if(!physical&&h.x>10&&(k+h.id)%3===0){
    if(!avoidHazard(h,traffic)&&(k+h.id)%6===0)steer(h,traffic,target,t)
   }
   let draft=false,blocked=false
   const sideSpeed=h.evading?3.25*(.86+.14*h.agility):!physical&&!waiting&&special?.drift?2.75:1.9*(.94+.12*h.agility)
   const aim=clamp(h.aim+(!physical&&!waiting?(special?.drift||0):0),-5.85,5.85)
   let y=h.y+clamp(aim-h.y,-dt*sideSpeed,dt*sideSpeed)
   for(const o of traffic){
    if(o===h||!isObstacle(o,h))continue
    const gap=raceGap(h,o)
    const space=clearance(h,o)
    if(Math.abs(gap)<4.8&&Math.abs(o.y-y)<space){
     // A runner trapped behind a stationary horse must be able to steer away.
     // Reject moves that reduce lateral clearance; let safe escape moves proceed.
     if(Math.abs(gap)<4.05&&Math.abs(o.y-y)<Math.abs(o.y-h.y)-1e-6)y=h.y
    }
    if(Math.abs(o.y-y)<space&&gap>0){
     if(gap<10)draft=true
     if(slowHazard(h,o)&&gap<35){
      const safe=Math.sqrt(o.v*o.v+2*9*Math.max(0,gap-4.05))
      if(safe<target){blocked=true;target=safe}
     }else if(gap<23&&target>o.v){
      const safe=Math.min(Math.sqrt(o.v*o.v+10*Math.max(0,gap-4.35)),o.v+Math.max(0,gap-4.35)*.85)
      if(safe<target){if(target-safe>.4)blocked=true;target=safe}
     }
    }
   }
   if(waiting||physical)target=0
   const launching=t-h.delay<1.25&&h.x<13
   const acceleration=physical?-Math.min(physical.brake,h.v/dt):clamp((target-h.v)*(launching?4.8:1.9),blocked?-10:-7,launching?21*(.92+.16*h.accelerationStat):Math.max(5.2*(.88+.24*h.accelerationStat),special?.accel||0))
   h.v=Math.max(0,h.v+acceleration*dt)
   const dy=y-h.y
   // Arcade banking assist offsets most of the extra distance on outer lines.
   const factor=bend?1+y/R:1
   const assist=bend?1+.78*y/R:1
   let dx=Math.sqrt(Math.max(0,(h.v*dt*assist)**2-dy**2))/factor
   if(special)dx=Math.min(dx,special.cap)
   // Reserve a full body length along any occupied path, including lapped obstacles.
   for(const o of traffic){
    if(o===h||!isObstacle(o,h)||Math.abs(o.y-y)>=clearance(h,o))continue
    const gap=raceGap(h,o)
    if(gap>0&&gap<14)dx=Math.min(dx,Math.max(0,gap-3.95))
   }
   // When wedged between two stopped horses, back up a little before trying a new lane.
   // Never step backwards into a runner; this is a last-resort low-speed clearance motion.
   const blockedByFall=!physical&&traffic.some(o=>o!==h&&(o.dnf||o.riderObstacle)&&isObstacle(o,h)&&raceGap(h,o)>0&&raceGap(h,o)<5&&Math.abs(o.y-h.y)<clearance(h,o)+.25)
   h.stallTicks=blockedByFall&&dx<.015&&Math.abs(dy)<.035?(h.stallTicks||0)+1:0
   if(h.stallTicks>=Hz){
    const front=traffic.filter(o=>o!==h&&isObstacle(o,h)&&raceGap(h,o)>0&&raceGap(h,o)<4.25&&Math.abs(o.y-h.y)<2.5)
    const room=traffic.every(o=>o===h||!isObstacle(o,h)||Math.abs(o.y-h.y)>=clearance(h,o)||raceGap(h,o)>=0||raceGap(h,o)<-4.1)
    if(front.length&&room){dx=-Math.min(.13,4.25-Math.min(...front.map(o=>raceGap(h,o))))}
   }
   const moved=Math.hypot(dx*factor,dy)
   h.speed=moved*Hz;h.lateralSpeed=dy*Hz
   h.v=dx<0?0:dx*factor*Hz/assist
   h.x+=dx;h.y=y;h.travel+=moved
   h.cycle+=(dx<0?-moved:moved)*2*Math.PI/h.stride
   // Keep the energy budget per race stable on the longer course.
   const cost=(1200/DISTANCE)*(1.02*(Math.max(0,h.v-tow)/16)**3*(draft?.72:1)+exposure*.65+(sprint?.95:0))*(1.20-.40*h.staminaStat)
   h.energy=clamp(h.energy+dt*(h.v<13?1.8:-cost),0,100)
   h.state=blocked?'Boxed in':dy>.001?'Moving out':dy<-.001?'Moving in':sprint?'Sprinting':draft?'Drafting':'Cruising'
   if(h.evading&&Math.abs(dy)>.001)h.state=dy>0?'Swerving out':'Swerving in'
   if(launching&&h.speed>0)h.state='Breaking'
   if(t<h.incidentUntil)h.state=h.incident
   if(special)h.state=special.label
   if(physical)h.state=physical.state
   else if(waiting)h.state='Waiting for jockey'
   else if(dx<0)h.state='Backing away'
   if(!h.time&&h.x>=DISTANCE){h.time=t+dt*(1-(h.x-DISTANCE)/dx);h.state='Finished'}
  }
  save()
  if(pack.every(h=>h.time||h.dnf))break
 }
 for(const h of pack)if(!h.time&&!h.dnf){h.dnf=true;h.state='Retired';h.speed=h.v=h.lateralSpeed=0;events.push({time:TIME_LIMIT,id:h.id,kind:'Retired'})}
 if(record&&events.some(e=>e.time===TIME_LIMIT))save()
 const result={costumes:field.map(h=>h.costume??null),rank:pack.filter(h=>!h.dnf).sort((a,b)=>a.time-b.time),retired:pack.filter(h=>h.dnf),events,frames,incidents:chaos?.incidents||[],chaosTier:chaos?.tier||'ordinary',endTime:Math.max(...pack.map(h=>h.time||0),...events.map(e=>e.time),0)}
 if(reach)scoreElasticReach(result,gaitKey)
 if(!record)result.frames=[]
 return result
}
