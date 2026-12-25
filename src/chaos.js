// Original modular incident catalog. Only the simulator consumes random numbers;
// render, replay, audio and broadcast all read the same recorded incidents.
const chaosDefinitions=Object.freeze({
 marbles:{category:'Global',label:'Marbles on the track',duration:19,priority:5,zone:26},
 wall:{category:'Global',label:'Mysterious painted tunnel',duration:19,priority:5,zone:1},
 rockets:{category:'Singular',label:'Rocket boosters',duration:5.5,priority:5,outcomes:['Full thrust','Sputtering engine','Erratic thrust']},
 boot:{category:'Singular',label:'Giant boot',duration:4.1,priority:5,outcomes:['Spectacular kick','Glancing kick','Small shove']},
 piano:{category:'Singular',label:'Falling piano',duration:4.3,priority:5,outcomes:['Piano bonk','Narrow escape','Glancing blow']},
 hat:{category:'Cosmetic',label:'Enormous top hat',duration:10,priority:4}
})
const CHAOS_SLOTS=[{trigger:175,zone:210},{trigger:300},{trigger:520,zone:555},{trigger:765,zone:800},{trigger:930}]
function chaosPreview(){
 const key=typeof location==='undefined'?'':new URLSearchParams(location.search).get('incident')
 return key&&Object.hasOwn(chaosDefinitions,key)?key:null
}
// Independent random stream: adding a cosmetic incident cannot change race physics.
function chaosRng(seed){let s=seed>>>0;return ()=>((s=Math.imul(s,1664525)+1013904223>>>0)/4294967296)}
function chaosSchedule(random,mode){
 const globals=['marbles','wall'],singles=['rockets','boot','piano','hat']
 const pick=a=>a.splice(Math.floor(random()*a.length),1)[0]
 let keys=[],tier='ordinary'
 if(mode==='none')return {tier,items:[]}
 if(Object.hasOwn(chaosDefinitions,mode))return {tier:'preview',items:[{key:mode,trigger:175,...(chaosDefinitions[mode].category==='Global'?{x:210}:{})}]}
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
function createChaosDirector(seed,mode=chaosPreview()){
 const random=chaosRng(seed),plan=chaosSchedule(random,mode),incidents=[],active=[]
 let next=0
 function advance(pack,lead,t,events){
  for(let i=active.length-1;i>=0;i--)if(t>=active[i].end)active.splice(i,1)
  while(next<plan.items.length&&lead>=plan.items[next].trigger){
   const item=plan.items[next++],def=chaosDefinitions[item.key],global=def.category==='Global'
   const candidates=pack.filter(h=>!h.dnf&&!h.time&&h.x>65&&h.x<DISTANCE-130&&!h.physical&&h.riderState==='Mounted'&&!active.some(e=>e.target===h.id))
   const subject=global?pack.find(h=>!h.time&&!h.dnf):candidates[Math.floor(random()*candidates.length)]
   if(!subject)continue
   const outcome=def.outcomes?def.outcomes[Math.floor(random()*def.outcomes.length)]:null
   const e={uid:incidents.length,key:item.key,category:def.category,label:def.label,priority:def.priority,target:global?null:subject.id,focusId:subject.id,x:global?item.x:subject.x,lane:subject.y,start:t,end:t+def.duration,impact:t+(item.key==='boot'?1.05:item.key==='piano'?1.4:item.key==='rockets'?.6:0),outcome,seed:Math.floor(random()*4294967296),contacts:{}}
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
 function effect(h,t){
  if(!active.length)return null
  let result=null
  for(const e of active){
   if(t>=e.end||h.dnf||h.time||e.category==='Cosmetic')continue
   let label='',mult=1,extra=0,accel=0,air=0,wobble=0,drift=0,cap=Infinity
   if(e.category==='Global'){
    const c=e.contacts[h.id],gap=h.x-e.x
    if(e.key==='marbles'){
     if(gap>=-1&&gap<=26){
      if(c.start===null){c.start=t;c.end=t+2.8}
      const severity=.12+c.roll*.48
      mult=1-severity;wobble=Math.sin((t-c.start)*15+h.id)*(.09+severity*.36);drift=Math.sin((t-c.start)*4.8+h.id*1.7)*(.45+severity*1.65);label='Sliding on marbles'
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
    }else if(e.key==='piano'&&age<2.15){
     label=e.outcome
     if(e.outcome==='Piano bonk'){mult=age<1.3?.12:.7;wobble=.42*Math.sin(age*13)*Math.exp(-age*.9)}
     else if(e.outcome==='Glancing blow'){mult=.55;wobble=.21*Math.sin(age*9)}
     else{mult=.93;wobble=.10*Math.sin(age*8);drift=-.8*Math.exp(-age*2)}
    }
   }
   if(label){
    if(!result)result={label,mult,extra,accel,air,wobble,drift,cap}
    else{result.mult*=mult;result.extra+=extra;result.accel=Math.max(result.accel,accel);result.air=Math.max(result.air,air);result.wobble+=wobble;result.drift+=drift;result.cap=Math.min(result.cap,cap)}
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
