const R=150/Math.PI
function track(m,lane=0){
 const d=((m-20)%600+600)%600,r=R+lane
 if(d<150){let a=d/R;return [75+r*Math.sin(a),r*Math.cos(a),a]}
 if(d<300)return [225-d,-r,Math.PI]
 if(d<450){let a=(d-150)/R;return [-75+r*Math.sin(a),r*Math.cos(a),a]}
 return [d-525,r,0]
}
const LAP=600, DISTANCE=1200, TIME_LIMIT=180
const Hz=15, dt=1/Hz
const clamp=(x,min,max)=>Math.max(min,Math.min(max,x))
function curve(x){x=((x%LAP)+LAP)%LAP;return (x>=20&&x<170)||(x>=320&&x<470)}
function initial(field){
 return field.map(h=>({name:h.name,id:h.id,gate:h.gate,stride:h.stride,rating:h.rating,corner:h.corner,form:0,delay:0,kick:0,stumble:0,recover:0,noise:0,speed:0,x:0,y:(h.gate-3.5)*1.6,v:0,energy:100,
  aim:(h.gate-3.5)*1.6,cycle:0,state:'Ready',time:0,travel:0,fallPose:0,rearPose:0}))
}
// Retired horses remain as stationary obstacles, including on the next lap.
function raceGap(h,o){
 const gap=o.x-h.x
 return o.dnf&&o.fallPose>0?((gap+LAP*2.5)%LAP)-LAP*.5:gap
}
function isObstacle(h){return !h.time&&(!h.dnf||h.fallPose>0)}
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
 if(p.type==='Falling'&&age>=.95&&p.retire&&runners.filter(o=>!o.dnf).length>3){
  h.state='Retired';h.dnf=true;h.speed=h.v=0;h.fallPose=1;h.rearPose=0
  events.push({time:t,id:h.id,kind:'Retired'})
  return null
 }
 if(!pose.state){h.physical=null;h.fallPose=h.rearPose=0;return null}
 h.fallPose=pose.fall;h.rearPose=pose.rear
 if(pose.state==='Recovering'&&!p.recovering){p.recovering=true;events.push({time:t,id:h.id,kind:'Recovering'})}
 return pose
}
// Evaluate a corridor on either side before committing to a pass.
function steer(h,pack,random){
 let best=-Infinity
 const step=h.id===5?1.8:1.38
 const stalled=h.v<4&&pack.some(o=>o!==h&&isObstacle(o)&&o.v<.5&&raceGap(h,o)>0&&raceGap(h,o)<7&&Math.abs(h.y-o.y)<1.5)
 // A stopped horse against the rail may need to cross behind the obstacle to a farther lane.
 const changes=stalled?[0,-step,step,-step*2,step*2,-step*3,step*3]:[0,-step,step]
 for(const change of changes){
  const y=clamp(h.y+change,-5.85,5.85)
  let room=15,occupied=false,pressure=0
  for(const o of pack){
   if(o===h||!isObstacle(o))continue
   const gap=raceGap(h,o)
   if(Math.abs(y-o.y)<1.18){
    if(Math.abs(gap)<4.2)occupied=true
    if(gap>0)room=Math.min(room,gap)
   }
   if(Math.abs(gap)<6&&Math.abs(y-o.y)<2.1)pressure++
  }
  if(change&&occupied)continue
  const inward=(h.y-y)*(h.id===3?1.7:curve(h.x+12)?.85:.22)
  let score=inward-Math.abs(change)*.15
  if(room<11)score-=(11-room)*(h.id===6?1.7:.65)
  if(stalled&&room<8)score-=24
  if(h.id===5)score-=pressure*2
  if(h.id===1&&room>5&&room<11)score+=4
  if(h.id===4&&change===0&&room>8)score+=.8
  if(h.id===7)score+=random()*3
  if(score>best){h.aim=y;best=score}
 }
}
function simulate(field,random=Math.random,record=true){
 const runners=initial(field),pack=runners.slice(),frames=[],events=[]
 const save=()=>frames.push(runners.map(({x,y,v,speed,cycle,energy,state,fallPose,rearPose})=>({x,y,v,speed,cycle,energy,state,fallPose,rearPose})))
 if(record)save()
 for(const h of runners){
  h.form=random()*1.65-.825
  h.delay=random()*.47
  h.kick=DISTANCE-170+random()*95
  h.stumble=random()<.08?70+random()*(DISTANCE-200):Infinity
  h.recover=0
 }
 for(let k=0;k<Hz*TIME_LIMIT;k++){
  const t=k*dt
  pack.sort((a,b)=>b.x-a.x)
  const lead=pack[0].x
  for(const h of pack){
   if(k%Hz===0)h.noise=random()*1.2-.6
   if(h.dnf)continue
   if(h.time){const distance=Math.min(h.v*dt,Math.max(0,DISTANCE+65+h.gate*4-h.x));h.x+=distance;h.cycle+=distance*2*Math.PI/h.stride;h.v=Math.max(0,h.v-2.2*dt);h.speed=distance*Hz;continue}
   if(t<h.delay)continue
   if(!h.physical&&k%Hz===0&&h.x>35&&h.x<DISTANCE-45&&t> (h.incidentUntil||0)){
    const roll=random()
    let kind='',duration=0
    if(roll<.0018){
     kind='Falling';h.physical={type:kind,start:t,down:1.25+random()*2,retire:random()<.28}
    }else if(roll<.0045){
     kind='Rearing';h.physical={type:kind,start:t}
    }else if(roll<.009){kind='Temper tantrum';duration=1.4}
    else if(roll<.0185){kind='Panic sprint';duration=2.5}
    else if(roll<.0275){kind='Second wind';duration=2;h.energy=Math.min(100,h.energy+24)}
    else if(roll<.0375){kind='Stumbling';duration=.8}
    if(kind){h.incident=kind;h.incidentUntil=t+duration;events.push({time:t,id:h.id,kind})}
   }
   const physical=physicalState(h,t,runners,events)
   if(h.dnf)continue
   if(physical)h.aim=h.y
   else if(h.x>6&&(k+h.id)%9===0)steer(h,pack,random)
   const pace=h.id===0?(h.x<540?1.1:-.7):
    h.id===2?(h.x<700?-.85:1.45):
    h.id===1?clamp((lead-h.x-5)*.18,-.55,.7):0
   const sprint=h.x>h.kick&&h.energy>6
   const bend=curve(h.x)
   let target=16+h.form+h.rating+h.noise+pace+(sprint?2.1:0)
    -(bend?1.15*(1-h.corner):0)-Math.max(0,27-h.energy)*.15
   if(physical)target=0
   if(t<h.incidentUntil){if(h.incident==='Temper tantrum')target=0;else if(h.incident==='Panic sprint')target+=5;else if(h.incident==='Second wind')target+=2;else if(h.incident==='Stumbling')target*=.52}
   let draft=false,blocked=false
   let y=h.y+clamp(h.aim-h.y,-dt*1.65,dt*1.65)
   for(const o of pack){
    if(o===h||!isObstacle(o))continue
    const gap=raceGap(h,o)
    if(Math.abs(gap)<4.6&&Math.abs(o.y-y)<1.15){
     if(h.id===4&&!o.dnf&&k%12===0&&random()<.08)o.recover=t+.38
     // A runner trapped behind a stationary horse must be able to steer away.
     // Reject moves that reduce lateral clearance; let safe escape moves proceed.
     if(Math.abs(gap)<3.55&&Math.abs(o.y-y)<Math.abs(o.y-h.y)-1e-6)y=h.y
    }
    if(Math.abs(o.y-y)<1.12&&gap>0){
     if(gap<10)draft=true
     if(gap<5.6&&target>o.v){blocked=true;target=Math.min(target,o.v+Math.max(0,gap-4))}
    }
   }
   if(h.x>=h.stumble){h.recover=t+.72;h.stumble=Infinity}
   if(t<h.recover)target*=.52
   if(physical)target=0
   const acceleration=physical?-Math.min(physical.brake,h.v/dt):clamp((target-h.v)*1.9,-7,5.2)
   h.v=Math.max(0,h.v+acceleration*dt)
   const dy=y-h.y
   // Arcade banking assist offsets most of the extra distance on outer lines.
   const factor=bend?1+y/R:1
   const assist=bend?1+.78*y/R:1
   let dx=Math.sqrt(Math.max(0,(h.v*dt*assist)**2-dy**2))/factor
   // Front runners move first. Reserve one body length for each follower.
   for(const o of pack){
    if(o===h)break
    if(!o.dnf&&!o.time&&Math.abs(o.y-y)<1.12)dx=Math.min(dx,Math.max(0,o.x-h.x-3.65))
   }
   // A retired or downed horse remains physical even after being lapped.
   for(const o of pack){
    if(o===h||!o.dnf||!isObstacle(o)||Math.abs(o.y-y)>=1.12)continue
    const gap=raceGap(h,o)
    if(gap>=0&&gap<12)dx=Math.min(dx,Math.max(0,gap-3.65))
   }
   // When wedged between two stopped horses, back up a little before trying a new lane.
   // Never step backwards into a runner; this is a last-resort low-speed clearance motion.
   const blockedByFall=!physical&&pack.some(o=>o!==h&&o.dnf&&isObstacle(o)&&raceGap(h,o)>0&&raceGap(h,o)<5&&Math.abs(o.y-h.y)<1.5)
   h.stallTicks=blockedByFall&&dx<.015&&Math.abs(dy)<.035?(h.stallTicks||0)+1:0
   if(h.stallTicks>=Hz){
    const front=pack.filter(o=>o!==h&&isObstacle(o)&&raceGap(h,o)>0&&raceGap(h,o)<4.25&&Math.abs(o.y-h.y)<2.5)
    const room=pack.every(o=>o===h||!isObstacle(o)||Math.abs(o.y-h.y)>=1.12||raceGap(h,o)>=0||raceGap(h,o)<-3.8)
    if(front.length&&room){dx=-Math.min(.13,4.25-Math.min(...front.map(o=>raceGap(h,o))))}
   }
   const moved=Math.hypot(dx*factor,dy)
   h.speed=moved*Hz
   h.v=dx<0?0:moved*Hz/assist
   h.x+=dx;h.y=y;h.travel+=moved
   h.cycle+=(dx<0?-moved:moved)*2*Math.PI/h.stride
   const cost=1.075*(h.v/16)**3*(draft?.72:1)+(sprint?.95:0)
   h.energy=clamp(h.energy+dt*(h.v<13?1.8:-cost),0,100)
   h.state=t<h.recover?'Stumbling':blocked?'Boxed in':dy>.001?'Moving out':dy<-.001?'Moving in':sprint?'Sprinting':draft?'Drafting':'Cruising'
   if(t<h.incidentUntil)h.state=h.incident
   if(physical)h.state=physical.state
   else if(dx<0)h.state='Backing away'
   if(!h.time&&h.x>=DISTANCE){h.time=t+dt*(1-(h.x-DISTANCE)/dx);h.state='Finished'}
  }
  if(record)save()
  if(pack.every(h=>h.time||h.dnf))break
 }
 for(const h of pack)if(!h.time&&!h.dnf){h.dnf=true;h.state='Retired';h.speed=h.v=0;events.push({time:TIME_LIMIT,id:h.id,kind:'Retired'})}
 if(record&&events.some(e=>e.time===TIME_LIMIT))save()
 return {rank:pack.filter(h=>!h.dnf).sort((a,b)=>a.time-b.time),retired:pack.filter(h=>h.dnf),events,frames,endTime:Math.max(...pack.map(h=>h.time||0),...events.map(e=>e.time),0)}
}
