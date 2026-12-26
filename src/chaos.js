// Original modular incident catalog. Only the simulator consumes random numbers;
// render, replay, audio and broadcast all read the same recorded incidents.
const CHAOS_CATEGORIES=Object.freeze(['Global','Singular','Cosmetic','Costumes'])
const chaosDefinitions=Object.freeze({
 marbles:{category:'Global',label:'Marbles on the track',duration:19,priority:5,zone:26},
 wall:{category:'Global',label:'Mysterious painted tunnel',duration:19,priority:5,zone:1},
 rockets:{category:'Singular',label:'Rocket boosters',duration:5.5,priority:5,outcomes:['Full thrust','Sputtering engine','Erratic thrust']},
 boot:{category:'Singular',label:'Giant boot',duration:4.8,leadIn:1.55,priority:5,outcomes:['Spectacular kick','Glancing kick','Small shove']},
 piano:{category:'Singular',label:'Falling piano',duration:4.3,priority:5,outcomes:['Piano bonk','Narrow escape','Glancing blow']},
 ...costumeDefinitions,
 ufo:{category:'Singular',label:'Unidentified flying object',duration:9,priority:6,leadIn:1.6,outcomes:['Abducted and returned','Alien turbo charge','Rejected specimen']},
 milk:{category:'Singular',label:'Unexpected milking break',duration:10,priority:6,leadIn:2.1,species:'cow',outcomes:['Full milk pail','Interrupted milking','Rested and refreshed']},
 sheep:{category:'Global',label:'Sheep crossing',duration:20,priority:6,zone:4,leadIn:1.2},
 carrot:{category:'Singular',label:'Carrot on a stick',duration:7.5,priority:5,leadIn:.8,outcomes:['Carrot-powered sprint','Distracted by carrot','Carrot acquired']},
 hounds:{category:'Singular',label:'Chased by hounds',duration:8,priority:5,leadIn:1.2,outcomes:['Escape sprint','Panic zigzag','Hounds give up']},
 sinkhole:{category:'Global',label:'Sinkhole opens',duration:22,priority:6,zone:13,leadIn:.8},
 loop:{category:'Singular',label:'Loop-the-loop lane',duration:8,priority:6,leadIn:1.6,outcomes:['Perfect loop','Slow loop','Stunned landing']}

})
const CHAOS_SLOTS=[{trigger:175,zone:210},{trigger:300},{trigger:520,zone:555},{trigger:765,zone:800},{trigger:930}]
function chaosPreview(){
 const key=typeof location==='undefined'?'':new URLSearchParams(location.search).get('incident')
 return isRaceIncident(key)?key:null
}
// Costumes live in the catalog for discoverability but never occupy a timed slot.
function isRaceIncident(key){return Object.hasOwn(chaosDefinitions,key)&&CHAOS_CATEGORIES.slice(0,3).includes(chaosDefinitions[key].category)}
// Independent random stream: adding a cosmetic incident cannot change race physics.
function chaosRng(seed){let s=seed>>>0;return ()=>((s=Math.imul(s,1664525)+1013904223>>>0)/4294967296)}
function chaosSchedule(random,mode,roster=[]){
 const globals=['marbles','wall','sheep','sinkhole'],singles=Object.keys(chaosDefinitions).filter(k=>isRaceIncident(k)&&chaosDefinitions[k].category!=='Global'&&(!chaosDefinitions[k].species||roster.some(h=>h.species===chaosDefinitions[k].species)))
 const pick=a=>a.splice(Math.floor(random()*a.length),1)[0]
 let keys=[],tier='ordinary'
 if(mode==='none')return {tier,items:[]}
 if(isRaceIncident(mode))return {tier:'preview',items:[{key:mode,trigger:175,...(chaosDefinitions[mode].category==='Global'?{x:210}:{})}]}
 else{
  const r=random()
  if(r<.20)return {tier,items:[]}
  if(r<.60){tier='odd';keys=[pick(singles)];if(random()<.45)keys.push(pick(singles))}
  else if(r<.85){tier='wild';keys=[pick(singles),pick(singles)];if(random()<.55)keys.push(pick(singles))}
  else if(r<.97){tier='disruption';keys=[pick(globals),pick(singles)];if(random()<.35)keys.push(pick(singles))}
  else{tier='absurd';keys=[pick(globals),pick(globals),pick(singles),pick(singles),pick(singles)]}
 }
 const slots=CHAOS_SLOTS.slice(),items=[]
 // Reserve suitable straight sections for environmental incidents first.
 for(const key of keys.filter(k=>chaosDefinitions[k].category==='Global')){
  const candidates=slots.filter(s=>s.zone),slot=pick(candidates)
  slots.splice(slots.indexOf(slot),1);items.push({key,trigger:slot.trigger,x:slot.zone})
 }
 for(const key of keys.filter(k=>chaosDefinitions[k].category!=='Global')){
  const slot=pick(slots);items.push({key,trigger:slot.trigger+Math.floor(random()*28)})
 }
 return {tier,items:items.sort((a,b)=>a.trigger-b.trigger)}
}
function createChaosDirector(seed,mode=chaosPreview(),roster=[]){
 const random=chaosRng(seed),plan=chaosSchedule(random,mode,roster),incidents=[],active=[]
 let next=0
 function advance(pack,lead,t,events){
  for(let i=active.length-1;i>=0;i--)if(t>=active[i].end)active.splice(i,1)
  while(next<plan.items.length&&lead>=plan.items[next].trigger){
   const item=plan.items[next++],def=chaosDefinitions[item.key],global=def.category==='Global'
   const candidates=pack.filter(h=>!h.dnf&&!h.time&&h.x>65&&h.x<DISTANCE-130&&!h.physical&&h.riderState==='Mounted'&&!active.some(e=>e.target===h.id)&&(!def.species||h.species===def.species))
   const subject=global?pack.find(h=>!h.time&&!h.dnf):candidates[Math.floor(random()*candidates.length)]
   if(!subject){
    // A cow temporarily recovering from an ordinary incident can get milked later.
    if(def.species&&lead<DISTANCE-210&&pack.some(h=>h.species===def.species&&!h.dnf&&!h.time)){item.trigger=lead+28;next--;break}
    continue
   }
   const outcome=def.outcomes?def.outcomes[Math.floor(random()*def.outcomes.length)]:null
   const e={uid:incidents.length,key:item.key,category:def.category,label:def.label,priority:def.priority,target:global?null:subject.id,focusId:subject.id,x:global?item.x:subject.x,lane:subject.y,start:t,end:t+def.duration,impact:t+(def.leadIn??(item.key==='boot'?1.05:item.key==='piano'?1.4:item.key==='rockets'?.6:0)),outcome,seed:Math.floor(random()*4294967296),contacts:{}}
   if(global){
    // All runners can encounter the same obstacle, with independent responses.
    for(const h of pack)e.contacts[h.id]={roll:random(),start:null,end:null}
   }
   incidents.push(e);active.push(e)
   events.push({time:t,id:subject.id,kind:def.label,chaosKey:e.key,chaosUid:e.uid,category:e.category,priority:e.priority,focusX:global?e.x:null})
  }
  for(const e of active){
   if(e.target!==null&&e.impactX===undefined&&t>=e.impact){
    const h=pack.find(h=>h.id===e.target);e.impactX=h.x;e.impactLane=h.y
   }
   // Environmental props appear ahead of the pack; keep them up until the
   // last eligible runner clears, but never create a permanent barricade.
   if(e.target===null&&t>e.start+5&&pack.every(h=>h.dnf||h.time||h.x>e.x+(chaosDefinitions[e.key].zone||0)+7))e.end=Math.min(e.end,t)
  }
 }
 function effect(h,t,runners=[]){
  if(!active.length)return null
  let result=null
  for(const e of active){
   if(t>=e.end||h.dnf||h.time||e.category==='Cosmetic')continue
   let label='',mult=1,extra=0,accel=0,air=0,wobble=0,drift=0,cap=Infinity,loopAngle=0,lockLane=false,sink=null
   if(e.category==='Global'){
    const c=e.contacts[h.id],gap=h.x-e.x
    if(e.key==='marbles'){
     if(gap>=-1&&gap<=26){
      if(c.start===null){c.start=t;c.end=t+2.8}
      const severity=.12+c.roll*.48
      mult=1-severity;wobble=Math.sin((t-c.start)*15+h.id)*(.09+severity*.36);drift=Math.sin((t-c.start)*4.8+h.id*1.7)*(.45+severity*1.65);label='Sliding on marbles'
     }
    }else if(e.key==='sheep'){
     // The flock crosses the common lane corridor; early runners wait, late runners
     // may find a clear path. Every horse has its own reaction.
     if(c.start===null&&gap>=-8&&gap<2){c.start=t;c.end=t+(t-e.start<10?.9+c.roll*2.5:0)}
     if(c.start!==null&&t<c.end){label='Yielding to sheep';mult=.12+c.roll*.28;cap=Math.max(0,e.x-1.8-h.x);drift=(c.roll<.5?-1:1)*.45}
    }else if(e.key==='sinkhole'){
     if(gap>=-9&&gap<=13){
      if(c.start===null){c.start=t;c.end=t+4}
      const edge=clamp(Math.abs(h.y)/5.85,0,1),side=h.y===0?(c.roll<.5?-1:1):Math.sign(h.y)
      label=edge>.72?'Skirting sinkhole':'Scrambling around sinkhole'
      mult=.30+.48*edge+.13*c.roll
      // Some runners hesitate or choose a bad route; the more decisive ones
      // swerve hard toward the rim. Decide once as the horse reaches the mouth.
      drift=side*(c.roll<.58?.32:2.6)
      wobble=.17*Math.sin((t-c.start)*14)*(1-edge)
      if(gap>=1.5&&!c.fate&&!h.physical&&h.riderState==='Mounted'&&!h.sinkPlan){
       // The mouth is an ellipse centered at e.x+3, measured at the body's
       // actual root (1.85m behind the timing point). Outer lanes stay safe.
       const inside=((h.x-1.85-(e.x+3))/5.6)**2+(h.y/4.35)**2<1
       const chance=clamp(.91-.62*edge,.15,.91)
       const remaining=runners.filter(o=>!o.dnf&&!o.sinkPlan).length
       if(inside&&c.roll<chance&&remaining>3&&t+1.4<e.end&&!active.some(o=>o!==e&&o.target===h.id&&['ufo','loop','boot'].includes(o.key))){
        c.fate='fell';c.fallTime=t;c.fallX=h.x;c.fallLane=h.y;sink={uid:e.uid,x:e.x};label='Falling into sinkhole'
       }else c.fate='escaped'
      }
     }
    }else{
     if(c.start===null&&gap>=-6&&gap<1){c.start=t;c.end=t+(c.roll<.40?0:.65+c.roll*1.30)}
     if(c.start!==null&&t<c.end){
      mult=c.roll<.72?.27:.05;wobble=Math.sin((t-c.start)*12)*.25;label='Bounced off tunnel'
      if(gap<-1.1)cap=Math.max(0,e.x-1.1-h.x)
      else cap=0
     }
     // The painted tunnel behaves impossibly: after the initial surprise every
     // runner can pass through. It can delay, but never trap or retire a racer.
    }
   }else if(e.target===h.id&&t<e.impact&&['milk','loop','ufo'].includes(e.key)){
    label=e.key==='milk'?'Milking attendant approaching':e.key==='loop'?'Approaching loop':'Caught in tractor beam'
    mult=e.key==='milk'?.10:e.key==='loop'?.55:.38
    lockLane=true
   }else if(e.target===h.id&&e.key==='piano'&&e.outcome==='Narrow escape'&&t>=e.impact-.65&&t<e.impact){
    label='Dodging falling object';drift=-2.1;mult=.96
   }else if(e.target===h.id&&t>=e.impact){
    const age=t-e.impact
    if(e.key==='rockets'){
     label=e.outcome
     if(e.outcome==='Full thrust'){extra=13;accel=17}
     else if(e.outcome==='Sputtering engine'){mult=age<1.35?.22:1;extra=age>2?4:0;accel=11;wobble=.10*Math.sin(age*20)}
     else{extra=5+8*Math.sin(age*5);accel=15;wobble=.16*Math.sin(age*8)}
    }else if(e.key==='boot'){
     const strength=e.outcome==='Spectacular kick'?1:e.outcome==='Glancing kick'?.65:.35
     if(age<2.5){label=e.outcome;extra=15*strength*(1-age/3);accel=22;air=4.2*strength*Math.sin(Math.PI*clamp(age/2.15,0,1));wobble=.12*Math.sin(age*5)*strength}
    }else if(e.key==='ufo'){
     const hold=e.outcome==='Rejected specimen'?2.9:e.outcome==='Alien turbo charge'?4.2:5.6
     if(age<hold){label='Abducted';mult=0;cap=0;lockLane=true;air=8.0*Math.min(1,age/1.15,(hold-age)/1.3);wobble=.13*Math.sin(age*6)}
     else if(age<hold+1.7){label=e.outcome;extra=e.outcome==='Alien turbo charge'?11:2;accel=13}
    }else if(e.key==='milk'){
     const hold=e.outcome==='Interrupted milking'?2.6:e.outcome==='Full milk pail'?5.1:4
     if(age<hold){label='Being milked';mult=0;cap=0;lockLane=true}
     else if(age<hold+1.9){label=e.outcome;extra=e.outcome==='Rested and refreshed'?9:0;accel=12}
    }else if(e.key==='carrot'){
     label=e.outcome;extra=e.outcome==='Carrot-powered sprint'?8:e.outcome==='Carrot acquired'?(age<2?6:1):-2.5;accel=10;wobble=e.outcome==='Distracted by carrot'?.12*Math.sin(age*5):0
    }else if(e.key==='hounds'){
     label=e.outcome;extra=e.outcome==='Escape sprint'?8:e.outcome==='Panic zigzag'?4+2*Math.sin(age*6):age<2?6:0;accel=12
     if(e.outcome==='Panic zigzag'){drift=Math.sin(age*4)*1.8;wobble=.16*Math.sin(age*7)}
    }else if(e.key==='loop'){
     const length=e.outcome==='Slow loop'?4.7:3.35
     if(age<length){
      label='Looping the loop';mult=0;cap=0;lockLane=true
      loopAngle=2*Math.PI*clamp(age/length,0,1);air=3.5*(1-Math.cos(loopAngle))
     }else if(age<length+1.2){label=e.outcome;mult=e.outcome==='Stunned landing'?.25:1;extra=e.outcome==='Perfect loop'?7:0;accel=12}
    }else if(e.key==='piano'&&age<2.15){
     label=e.outcome
     if(e.outcome==='Piano bonk'){mult=age<1.3?.12:.7;wobble=.42*Math.sin(age*13)*Math.exp(-age*.9)}
     else if(e.outcome==='Glancing blow'){mult=.55;wobble=.21*Math.sin(age*9)}
     else{mult=.93;wobble=.10*Math.sin(age*8);drift=-.8*Math.exp(-age*2)}
    }
   }
   if(label){
    if(!result)result={label,mult,extra,accel,air,wobble,drift,cap,loopAngle,lockLane,sink}
    else{result.mult*=mult;result.extra+=extra;result.accel=Math.max(result.accel,accel);result.air=Math.max(result.air,air);result.wobble+=wobble;result.drift+=drift;result.cap=Math.min(result.cap,cap);result.loopAngle=Math.max(result.loopAngle,loopAngle);result.lockLane||=lockLane;result.sink||=sink}
   }
  }
  return result
 }
 return {advance,effect,incidents,tier:plan.tier}
}
function activeChaos(race,t){return (race?.incidents||[]).filter(e=>t>=e.start&&t<e.end)}
function chaosEventDetail(event,race,t){
 if(!event?.chaosKey)return event?.kind||''
 const e=race.incidents?.find(i=>i.uid===event.chaosUid)
 // Reveal the randomized outcome only after the recorded impact.
 return e?.outcome&&t>=e.impact?e.outcome:event.kind
}

// Visual progress on the vertical lane is a pure function of the recorded event.
// Race distance is held at the entrance until the full loop has been travelled.
function loopPose(race,id,t){
 const e=activeChaos(race,t).find(e=>e.key==='loop'&&e.target===id)
 if(!e||t<e.impact)return null
 const length=e.outcome==='Slow loop'?4.7:3.35,age=t-e.impact
 if(age>=length)return null
 const a=2*Math.PI*clamp(age/length,0,1)
 return {angle:a,offset:3.5*Math.sin(a),height:3.5*(1-Math.cos(a))}
}

// A giant boot pivots at the top of its shaft, not at the sole. Solve the
// pivot from the intended toe/rump contact point and swing around that pivot.
function bootKickPose(e,t,h){
 const ease=u=>{u=clamp(u,0,1);return u*u*(3-2*u)},age=t-e.start,lead=e.impact-e.start,after=t-e.impact
 const scale=1.20,contactAngle=.16,wind=-1.06
 const toeX=2.82,toeY=-3.28
 const reach=scale*(toeX*Math.cos(contactAngle)-toeY*Math.sin(contactAngle))
 const toeAtImpactY=scale*(toeX*Math.sin(contactAngle)+toeY*Math.cos(contactAngle))
 let angle=wind-.18*ease(age/.55),height=1.05-toeAtImpactY+8.5*(1-ease(age/.72)),forward=0
 if(after<0&&age>.65){
  const u=clamp((age-.65)/(lead-.65),0,1)
  angle=-1.24+(contactAngle+1.24)*u*u
 }else if(after>=0){
  angle=contactAngle+.96*ease(after/.58)-.72*ease((after-.78)/1.1)
  height+=9.5*ease((after-.68)/1.75)
  forward=.65*ease(after/.55)
 }
 return {m:(e.impactX??h.x)-3.05-reach+forward,lane:e.impactLane??h.y,height,angle,scale}
}
