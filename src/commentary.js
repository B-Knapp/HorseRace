// Commentary uses observed recording time, never future outcomes, and never
// calls the simulation PRNG or camera director. Numbers match the voice list.
// Seconds of recorded motion before each action is recognizable.
const gaitReactionDelay={shuffle:1.75,sprint:1.55,kangaroo:1.52,tumbleweed:1.16,elastic:1.9,desync:2.15,helicopter:1.55}
function gaitVisible(h){
 return h&&h.state!=='Retired'&&h.state!=='Finished'&&h.state!=='Abducted'&&
  !(h.fallPose>0||h.sinkDepth>0||h.riderBlend>0||h.air>0)
}
function commentaryCues(race,gaits){
 const cues=[],emit=(at,ids,priority=25,ttl=4)=>{if(Number.isFinite(at)&&ids.length)cues.push({at,ids:ids.map(String),priority,until:at+ttl})}
 const frames=race.frames,order=f=>f.map((h,id)=>({...h,id})).filter(h=>h.state!=='Retired'&&h.state!=='Finished').sort((a,b)=>b.x-a.x)
 emit(0,[6,7],110,2.5)
 let prev=order(frames[0]),lastLead=prev[0]?.x||0
 const fired=new Set(),once=(key,at,ids,priority,ttl)=>{if(!fired.has(key)){fired.add(key);emit(at,ids,priority,ttl)}}
 const landmarks=[[TURN_IN,[31],62,5],[BACK_START,[32],62,12],[FINAL_TURN,[33],58,12],[LAP+FINAL_TURN,[34],74,12],[LAP+HOME_START,[35],74,7],[DISTANCE-300,[37],62,10],[DISTANCE-200,[38],79,5],[DISTANCE-100,[39],90,4],[DISTANCE-50,[40],96,2.6]]
 for(let k=Hz;k<frames.length;k+=Hz){
  const t=k/Hz,now=order(frames[k]);if(!now.length)break
  const lead=now[0],second=now[1],distance=DISTANCE-lead.x
  if(race.rank[0]&&t>=race.rank[0].time)break
  const gap=lead.x-(second?.x??lead.x),span=lead.x-now.at(-1).x,pace=now.reduce((sum,h)=>sum+h.speed,0)/now.length
  const old=prev.find(h=>h.id===lead.id),oldSecond=prev.find(h=>h.id===second?.id)
  const oldGap=old&&oldSecond?old.x-oldSecond.x:gap
  if(t>=3&&t<=6)once('launch',t,span<3.5?[8]:span>6?[10,9]:[9],72,3)
  for(const [at,ids,priority,ttl] of landmarks)if(lastLead<at&&lead.x>=at)once(at,t,ids,priority,ttl)
  if(t>=5&&t<=9)once('sorting',t,[11],40,5)
  if(t>=7&&distance>210){
   if(prev[0]&&prev[0].id!==lead.id&&gap>.18)emit(t,[25],68,3.5)
   if(second&&gap<1.4&&oldGap>gap+.45)emit(t,[24,28],57,3.5)
   if(second&&gap<1.7)emit(t,[18,27],42,3)
   if(second&&gap>5&&gap>oldGap+.6)emit(t,[26],48,4)
   if(now.length>=3&&now[1].x-now[2].x>4&&gap<3)emit(t,[17],38,4)
   if(now.length>=4&&span<9)emit(t,[13,19],29,3.5)
   if(span>16)emit(t,[15],33,4)
   if(span>18&&now.length>=4&&Math.max(...now.map(h=>h.y))-Math.min(...now.map(h=>h.y))<1.6)emit(t,[16],36,3)
   if(pace<12)emit(t,[14],30,3)
   else if(pace>16)emit(t,[12],27,3)
   const gainers=now.filter(h=>{const p=prev.find(x=>x.id===h.id);return p&&prev[0].x-p.x-(lead.x-h.x)>1.4&&h.id!==lead.id})
   if(gainers.some(h=>h.y>2))emit(t,[21],44,3)
   if(gainers.some(h=>h.y<-2))emit(t,[22],44,3)
   if(gainers.length>=2)emit(t,[23],43,3)
   if(now.some(h=>h.state==='Boxed in'))emit(t,[29],40,3)
   if(now.some(h=>{const p=prev.find(x=>x.id===h.id);return p&&h.speed<12&&p.speed-h.speed>3}))emit(t,[30],45,3)
   if(distance>750)emit(t,[20],15,3)
   else if(distance>420)emit(t,[36],15,3)
  }
  if(distance<=210&&distance>18&&second){
   if(gap<1.4)emit(t,[41,42],76,3)
   if(gap>8&&distance<110&&gap>=oldGap-.4)emit(t,[43],83,3)
   if(distance<65&&gap<3)emit(t,[44],91,2)
  }
  prev=now;lastLead=lead.x
 }
 // Use the renderer's final plan, including any director-adjusted start.
 for(const {id,key,start,finish} of gaits?.values()||[]){
  const at=start+gaitReactionDelay[key]
  const until=Math.min(at+2.8,finish??Infinity)
  if(!(until>at))continue
  cues.push({at,until,gaitId:id,priority:93,ids:[1,2,3,4].map(n=>'gait-'+key+n)})
 }
 const seen=new Set()
 for(const incident of race.incidents||[]){
  if(typeof eventCommentaryCues==='function'&&eventCommentaryCues(race,incident,emit))seen.add(incident.uid??incident.key+':'+incident.focusId)
 }
 for(const e of race.events||[]){
  if(e.chaosKey){
   const key=e.chaosUid??e.chaosKey+':'+e.id
   if(seen.has(key))continue
   seen.add(key)
   emit(e.time,[54,55,57],96,5)
   if(e.category==='Global')emit(e.time+2,[53],60,5)
  }else if(e.kind==='Jockey falls')emit(e.time,[49],101,5)
  else if(e.kind==='Falling'||e.kind==='Fall')emit(e.time+.65,[50,48],97,4)
  else if(e.kind==='Riderless')emit(e.time,[52],91,5)
  else if(['Rearing','Collision'].includes(e.kind))emit(e.time,[48,57],69,4)
 }
 // Recovery only once the recorded fall has actually ended.
 for(let k=1;k<frames.length;k++)for(let id=0;id<frames[k].length;id++){
  const a=frames[k-1][id],b=frames[k][id]
  if(a.state==='Recovering'&&b.state!=='Recovering'&&b.state!=='Retired'&&b.fallPose<.05)emit(k/Hz,[51],75,4)
 }
 for(const e of race.incidents||[]){
  if(seen.has(e.uid??e.key+':'+e.focusId)||e.target==null||!Number.isFinite(e.end))continue
  const h=frames[Math.min(frames.length-1,Math.ceil(e.end*Hz))]?.[e.target]
  if(h&&h.state!=='Retired'&&h.state!=='Finished'&&h.speed>8)emit(e.end,[56],69,4)
 }
 const first=race.rank[0],runnerUp=race.rank[1]
 if(first)emit(first.time,[45],112,5)
 if(first&&runnerUp&&runnerUp.time-first.time<=.25){
  // Close finish calls are only eligible once the second runner crosses.
  emit(runnerUp.time,[46,47],108,8)
  emit(runnerUp.time+2,[59,60],72,7)
 }
 return cues.sort((a,b)=>a.at-b.at||b.priority-a.priority)
}

function createCommentary(ac,output,duck,assets=COMMENTARY_ASSETS){
 const buffers=new Map(),loading=new Set(),used=new Set(),played=new Set()
 let raceRef=null,phaseRef=-1,wasGate=false,cues=[],source=null,busyUntil=0,nextTalk=0,introPlayed=false,postPlayed=false,gateLines=new Set(),autoReplay=false,previousIntro='',lastLive=0,lastGateRemaining=0
 let seed=(Date.now()>>>0)||1
 function random(n){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return Math.floor(seed/4294967296*n)}
 function preload(){
  const banks=new Set(Object.values(assets).flat().map(x=>x.bank))
  for(const bank of banks){
   if(loading.has(bank)||buffers.has(bank))continue
   loading.add(bank)
   fetch('./assets/commentary/'+bank+'.mp3?v=0.19.2').then(r=>{if(!r.ok)throw Error(bank);return r.arrayBuffer()}).then(a=>ac.decodeAudioData(a)).then(b=>buffers.set(bank,b)).catch(()=>{}).finally(()=>loading.delete(bank))
  }
 }
 function stop(){
  if(source){const old=source;source=null;old.onended=null;try{old.stop()}catch{}}
  busyUntil=0;nextTalk=0;duck(false)
 }
 function play(ids,maxDuration=Infinity,gap=.65){
  const available=ids.map(String).filter(id=>!used.has(id)&&assets[id]?.some(clip=>buffers.has(clip.bank)&&clip.duration<=maxDuration))
  if(!available.length)return false
  const id=available[random(available.length)],choices=assets[id].filter(clip=>buffers.has(clip.bank)&&clip.duration<=maxDuration)
  const clip=choices[random(choices.length)],buffer=buffers.get(clip.bank),node=ac.createBufferSource()
  node.buffer=buffer;node.connect(output);source=node
  const duration=Math.min(clip.duration,buffer.duration-clip.start)
  if(duration<=0){source=null;return false}
  const now=ac.currentTime;busyUntil=now+duration;nextTalk=busyUntil+gap
  node.onended=()=>{if(source===node){source=null;duck(false)}}
  duck(true);node.start(now,clip.start,duration);used.add(id)
  if(id.startsWith('intro'))previousIntro=id
  return true
 }
 function available(){return !source&&ac.currentTime>=nextTalk}
 function reset(newRace,gaits){
  stop();used.clear();played.clear();gateLines.clear();introPlayed=false;postPlayed=false;lastLive=0
  raceRef=newRace;cues=newRace?commentaryCues(newRace,gaits):[];autoReplay=false
 }
 function live(t,finishing=false){
  if(!available())return false
  const first=raceRef?.rank?.[0],finished=finishing||!!first&&t>=first.time
  const finalIds=new Set(finishing?['45','46','47']:['45','46','47','59','60'])
  const frame=raceRef?.frames?.[Math.min(raceRef.frames.length-1,Math.floor(t*Hz))]
  const distance=frame?DISTANCE-Math.max(...frame.map(h=>h.x)):DISTANCE
  const candidates=cues.filter(c=>!played.has(c)&&c.at<=t&&c.until>=t&&(!finished||c.ids.some(id=>finalIds.has(id)))&&
   (c.gaitId==null||distance>100&&gaitVisible(frame?.[c.gaitId]))&&
   (!c.ids.includes('40')||distance>12)&&(!c.ids.includes('39')||distance>50)&&(!c.ids.includes('38')||distance>100))
    .sort((a,b)=>b.priority-a.priority||b.at-a.at)
  // The UFO sighting is a time-critical editorial cue. Reserve just enough
  // space to finish an earlier line (and its gap), without playing the sighting
  // before its visible start or interrupting a recorded sentence.
  const nextUfo=!finished&&!used.has('event17')?cues.find(c=>c.at>t&&c.ids.includes('event17')):null
  const raceSecondsPerSecond=typeof LIVE_RATE==='number'?LIVE_RATE*1000:1.5
  const untilUfo=nextUfo?(nextUfo.at-t)/raceSecondsPerSecond:Infinity
  // Leave room for a reaction without interrupting incident or finish calls.
  const reveal=!finished&&cues.find(c=>c.gaitId!=null&&c.at>t)
  const untilReveal=reveal?(reveal.at-t)/raceSecondsPerSecond:Infinity
  for(const c of candidates){
   const gap=c.priority>=75?.27:.75
   let windowSeconds=untilUfo
   if(c.priority<90)windowSeconds=Math.min(windowSeconds,untilReveal)
   if(c.gaitId!=null&&first)windowSeconds=Math.min(windowSeconds,(first.time-t)/raceSecondsPerSecond)
   const limit=Math.max(0,windowSeconds-gap-.06)
   // The second tumbleweed line specifically calls a straight.
   const ids=c.gaitId!=null&&curve(frame[c.gaitId].x)
    ?c.ids.filter(id=>id!=='gait-tumbleweed2'):c.ids
   if(play(ids,limit,gap)){played.add(c);return true}
  }
 }
 function tick({phase,t,remaining,race,gaits,presentation,betting=true}){
  const changed=phase!==phaseRef,newRace=race!==raceRef,gate=phase===1&&remaining>0
  // A new recording begins when bets lock, not during the parade itself.
  if(newRace)reset(race,gaits)
  if(changed&&phase===0&&!newRace)reset(race,gaits)
  if((wasGate&&!gate&&phase===1)||changed&&phase===1&&!gate){stop();nextTalk=0}
  if(changed&&phase===3){autoReplay=phaseRef===1;if(!autoReplay)stop()} // manual replay is intentionally voice-free
  if(phase===0&&betting&&presentation?.kind==='parade'&&!introPlayed&&available()){
   const intros=['intro1','intro2','intro3','intro4'].filter(x=>x!==previousIntro)
   if(play(intros,Infinity,2))introPlayed=true
  }
  if(gate&&wasGate&&lastGateRemaining-remaining>2400)stop()
  if(gate&&available()){
   const seconds=remaining/1000
   const loading=presentation?.kind==='gate'?presentation:null
   if(loading&&loading.loaded<loading.positions.length){
    if(loading.seconds<3&&!gateLines.has('approach')&&play([1,2],3-loading.seconds,.25))gateLines.add('approach')
    // Several runners load together; line 3 explicitly describes one-by-one entry.
   }else if(seconds>(loading?3.8:2.4)&&!gateLines.has('ready')&&play([4],seconds-1.2,.1))gateLines.add('ready')
   else if(seconds<=3.6&&seconds>1.1&&!gateLines.has('orders')&&play([5],seconds-.25,.1))gateLines.add('orders')
  }
  if(phase===1&&!gate){live(t);lastLive=t}
  if(changed&&(phase===2||phase===3)&&phaseRef===1&&race){
   // A very quick race end can transition before the final live tick.
   // Finish announcements remain eligible, but old routine calls do not.
   if(race.rank[0]&&lastLive<race.rank[0].time){stop();live(race.rank[0].time,true)}
  }
  if((phase===2||phase===3&&autoReplay)&&race&&available()&&!postPlayed){
   // Do not play stale race calls on a results screen. A close finish line
   // can accompany the automatic replay, but never a manual replay.
   if(autoReplay&&live(race.rank[1]?.time??race.endTime,true)){}
   else if(phase===2&&play([58],Infinity,1))postPlayed=true
  }
  wasGate=gate;lastGateRemaining=remaining;phaseRef=phase
 }
 return {preload,stop,tick,get speaking(){return !!source}}
}
