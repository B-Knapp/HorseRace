const fs=require('node:fs'),assert=require('node:assert/strict')
const read=n=>fs.readFileSync('src/'+n+'.js','utf8')
const TRIALS=Number(process.env.HORSE_TRIALS||300)
for(const name of ['camera','render','game','runner-motion','runner','gate','standings','broadcast'])new Function(read(name))
new Function('assert','TRIALS',['field','race','chaos','jockey','market','camera','standings'].map(read).join('\n')+`
// Opening shot: continuous pan/zoom through the old 24 m framing switch
// and when different lanes exchange the lead.
const f1=[{x:23.999,y:-5},{x:23.997,y:5},{x:21,y:0}]
const f2=[{x:24.001,y:-5},{x:24.003,y:5},{x:21.006,y:0}]
const o1=startCameraFraming(f1,23.999),o2=startCameraFraming(f2,24.003)
assert(Math.hypot(o1.x-o2.x,o1.z-o2.z)<.02)
assert(Math.abs(o1.width-o2.width)<.01)
assert.equal(startCameraFraming(f1,0).width,23)
assert.equal(startCameraFraming(f1,45).width,32)
let prev=null
for(let m=0;m<=48;m+=.05){
 const f=Array.from({length:8},(_,i)=>({x:m-.2*(i%3),y:(i-3.5)*1.6}))
 const o=startCameraFraming(f,m)
 assert(Number.isFinite(o.x+o.z+o.width))
 if(prev){assert(Math.hypot(o.x-prev.x,o.z-prev.z)<.085);assert(Math.abs(o.width-prev.width)<.04)}
 prev=o
}
console.log('Continuous first-turn camera framing and lead exchanges passed')
// Predictive swerve checks: detect a downed horse before contact, and choose the open side.
const a={id:0,x:100,y:0,aim:0,v:16,fallPose:0,avoidId:-1}
const b={id:1,x:124,y:0,v:0,dnf:true,fallPose:1}
assert(avoidHazard(a,[a,b]))
assert(Math.abs(a.aim-b.y)>=clearance(a,b))
assert(a.evading&&a.avoidId===b.id)
a.aim=0;a.avoidId=-1
const flank={id:2,x:101,y:-1.8,v:16,fallPose:0}
assert(avoidHazard(a,[a,b,flank]))
assert(a.aim>0)
// Ordinary runners pass proactively, rather than reaching the back of a slower horse.
const pursuer={id:0,x:150,y:0,aim:0,preferredLane:0,lineUntil:0,v:17,fallPose:0}
const slower={id:1,x:162,y:0,aim:0,v:14,fallPose:0}
const inside={id:2,x:150.5,y:-1.6,aim:-1.6,v:17,fallPose:0}
steer(pursuer,[pursuer,slower,inside],18,10)
assert(pursuer.aim>=clearance(pursuer,slower),'Pass into the open lane before braking')
let seed=1223
const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
const spreads=[[],[],[]]
let riderStates=new Set(),riderFalls=0,riderRemounts=0;let gates=Array(8).fill(0),byStyle=Array(8).fill(0),byTactic=Object.fromEntries(styles.map(s=>[s,0])),states=new Set(),min=99,changes=0,falls=0,rears=0,recovered=0,retired=0,covered=0,eligible=0,minLaunch=Infinity,launchTotal=0,swerveFrames=0,hazardClose=0,stumbleEvents=0,boxedFrames=0,racingFrames=0
for(let n=0;n<TRIALS;n++){
 const field=createField(random),before=seed
 const race=simulate(field,random),{rank,frames,events}=race
 seed=before
 const fast=simulate(field,random,false)
 assert.deepEqual(fast.rank,rank)
 assert.deepEqual(fast.events,events)
 assert(rank.length>=3)
 assert(!events.some(e=>e.time===TIME_LIMIT),'A race reached its emergency timeout')
 for(const h of frames[Hz]){minLaunch=Math.min(minLaunch,h.speed);launchTotal+=h.speed}
 assert(frames[Math.floor(.3*Hz)].every(h=>h.x>0))
 assert(frames[Math.floor(GATE_OPEN_TIME*Hz)].every(h=>h.x<.31))
 assert.equal(gateState(0).open,0);assert.equal(gateState(GATE_OPEN_TIME).open,1)
 assert.equal(gateState(GATE_CLEAR_START).withdraw,0);assert.equal(gateState(GATE_CLEAR_END).withdraw,1)
 for(const [i,metres] of [LAP,DISTANCE*.75,DISTANCE-50].entries()){
  const xs=frames.find(row=>row.some(h=>h.x>=metres)).filter(h=>h.state!=='Retired').map(h=>h.x)
  spreads[i].push(Math.max(...xs)-Math.min(...xs))
 }
 const beforeFinish=raceStandings(field,frames[Math.floor(Hz*3)],rank,3)
 assert.equal(beforeFinish.done,0);assert.equal(beforeFinish.running,8)
 const after=raceStandings(field,frames.at(-1),rank,race.endTime)
 assert.equal(after.running,0);assert.equal(after.done,rank.length);assert.equal(after.outs,8-rank.length)
 assert.deepEqual(after.rows.slice(0,rank.length).map(h=>h.id),rank.map(h=>h.id))
 assert(after.rows.slice(rank.length).every(h=>h.out&&h.position==='DNF'))
 const plan=broadcastPlan(race)
 for(const e of events){
  if(e.kind==='Falling'){falls++;if(e.time<rank[0].time-5){eligible++;const shot=broadcastShot(plan,Math.max(0,e.time-.03));if(shot.kind==='Incident'&&shot.id===e.id&&shot.start<e.time)covered++}}
  if(e.kind==='Stumbling')stumbleEvents++
  if(e.kind==='Jockey falls')riderFalls++
  if(e.kind==='Jockey remounted')riderRemounts++
  if(e.kind==='Rearing')rears++
  if(e.kind==='Recovering')recovered++
  if(e.kind==='Retired')retired++
 }
 gates[rank[0].gate]++;byStyle[rank[0].id]++;byTactic[rank[0].style]++
 assert(rank.every((h,i)=>h.x>=DISTANCE&&h.time>0&&(!i||h.time>=rank[i-1].time)))
 let prev=-1
 for(const frame of frames){
  let first=0
  frame.forEach((h,i)=>{
   if(h.x>frame[first].x)first=i
   states.add(h.state);riderStates.add(h.riderState)
   if(h.x>25&&h.x<DISTANCE&&h.state!=='Retired'){racingFrames++;if(h.state==='Boxed in')boxedFrames++}
   assert(h.riderBlend>=0&&h.riderBlend<=1);assert(h.riderAnim>=0&&h.riderAnim<=1)
   assert([h.riderX,h.riderY,h.riderHeight,h.riderRoll,h.riderPitch,h.riderSpeed,h.riderCycle].every(Number.isFinite))
   if(h.state.startsWith("Swerving"))swerveFrames++
   assert(Number.isFinite(h.lateralSpeed)&&Math.abs(h.lateralSpeed)<=3.26)
   assert(Math.abs(h.y)<=5.86&&h.energy>=0&&h.energy<=100)
   assert(h.fallPose>=0&&h.fallPose<=1&&h.rearPose>=0&&h.rearPose<=1)
   if(h.state==='Down'||h.state==='Retired'&&h.fallPose===1)assert(h.speed<.01)
   if(h.state==='Retired'&&h.fallPose===1)assert(h.v===0)
   for(let j=0;j<i;j++){
    const a=frame[j]
    if((h.fallPose>.5||a.fallPose>.5)&&Math.abs(h.x-a.x)<3.6&&Math.abs(h.y-a.y)<1.2)hazardClose++
    if(!['Finished','Retired'].includes(h.state)&&!['Finished','Retired'].includes(a.state)&&Math.abs(h.x-a.x)<3.55)min=Math.min(min,Math.abs(h.y-a.y))
   }
  })
  if(frame[first].x>50&&frame[first].x<DISTANCE){if(prev!==-1&&prev!==first)changes++;prev=first}
 }
}
console.log({gates,byStyle,byTactic,states,min,changes,falls,rears,recovered,retired,covered,eligible,minLaunch,meanLaunch:launchTotal/(TRIALS*8),swerveFrames,hazardClose,stumblesPerRace:stumbleEvents/TRIALS,boxedPct:100*boxedFrames/racingFrames})
const medians=spreads.map(row=>row.sort((a,b)=>a-b)[Math.floor(row.length/2)])
console.log('Median field spread at 750, 1125 and 1450 metres',medians)
assert(medians[0]<32&&medians[1]<36&&medians[2]<50)
assert(swerveFrames>0)
assert.equal(stumbleEvents,0);assert(!states.has('Temper tantrum')&&!states.has('Stumbling'))
assert(boxedFrames/racingFrames<.01)
assert(riderFalls>0&&!states.has('Waiting for jockey')&&riderStates.has('Left behind')&&riderStates.has('On ground'))
assert(minLaunch>10)
assert(falls>0&&rears===0&&recovered>0&&retired>0)
assert(covered/eligible>.65)
assert(states.has('Down')&&states.has('Recovering'))
assert(min>=1.1)
assert(byStyle.every(n=>n>0))
assert.equal(settle(100,20,{a:2,b:1},true,0),140)
assert.equal(settle(100,20,{a:2,b:1},false,0),80)
`)(assert,TRIALS)

const elements={}, document={getElementById:id=>elements[id]??=makeElement(),createElement:()=>makeElement()}
function makeElement(){return {querySelector:()=>({}),style:{setProperty(){}},classList:{toggle(){}},getContext:()=>({}),replaceChildren(){},append(){},setAttribute(){}}}
let stored=JSON.stringify({raceNumber:0,players:[{name:'Ben',balance:10000},{name:'Guest',balance:10000}]})
const window={localStorage:{getItem:()=>stored,setItem:(k,v)=>stored=v}}
const requestAnimationFrame=()=>{}
eval(['field','race','chaos','jockey','market','camera','runner-motion','standings','hotseat','broadcast','presentation','markings','leaderboard'].map(read).join('\n')+'\n'+read('game')+`
;(async()=>{
 assert.equal(activePlayer,0);assert.equal(session.players[0].name,'Ben');const originalProfiles=JSON.stringify(session.profiles);assert(validProfiles(session.profiles))
 let position=-1
 draw3=(xs,lead,t,frame)=>{assert(frame.every(h=>Number.isFinite(h.speed+h.riderX+h.riderBlend)));position=lead}
 const bettingStart=paradeStart
 assert(ready&&!$('go').disabled)
 const quotes=field.map(h=>h.odds)
 assert(quotes.every(o=>Object.isFrozen(o)&&o.label===o.a+'/'+o.b))
 tick(bettingStart+1250)
 assert.equal($('tvStatus').textContent,'BETTING OPEN')
 assert.equal(broadcastPresentation.kind,'parade');assert.equal(broadcastPresentation.slot,0)
 assert.equal(race,null)
 assert($('tvLower').innerHTML.includes(field[broadcastPresentation.id].odds.label))
 assert(!field.some(h=>$('card').innerHTML.includes(h.style)))
 for(const invalid of [0,-1,10001,1.5]){
  $('stake').value=invalid;$('stake').oninput()
  assert($('go').disabled);$('go').onclick()
  assert.equal(activePlayer,0);assert.equal(tickets[0],undefined)
 }
 $('stake').value=100;$('stake').oninput()
 assert(!$('go').disabled)
 assert(!$('profileToggle').hidden&&$('runnerProfile').hidden);assert.equal($('profileToggle').textContent,'Show stats & attributes')
 select(2);assert($('runnerProfile').hidden)
 $('profileToggle').onclick();assert(!$('runnerProfile').hidden);assert($('runnerProfile').innerHTML.includes(field[2].name));assert.equal($('profileToggle').textContent,'Hide stats & attributes')
 select(4);assert(!$('runnerProfile').hidden);assert($('runnerProfile').innerHTML.includes(field[4].name))
 $('m1').onclick();assert(!$('runnerProfile').hidden)
 $('profileToggle').onclick();assert($('runnerProfile').hidden);select(0);assert($('runnerProfile').hidden)
 tick(bettingStart+PARADE_SLOT_MS+1250);assert.equal($('tvStatus').textContent,'BETTING OPEN');assert.equal(broadcastPresentation.slot,1)
 tick(bettingStart+1250)
 assert.equal(position,0);assert.equal($('tvStatus').textContent,'BETTING OPEN');assert.equal(broadcastPresentation.positions.length,8)
 assert.equal($('card').hidden,false);assert.equal($('standings').hidden,true);assert.equal(race,null)
 const firstEntrant=broadcastPresentation.id
 tick(bettingStart+PARADE_MS*3+1250)
 assert.equal(broadcastPresentation.id,firstEntrant);assert.equal(phase,0);assert.equal(race,null)
 overview=true;tick(bettingStart+PARADE_MS*3+1250);assert.equal(broadcastPresentation.id,firstEntrant);assert.equal($('tvCamera').textContent,'Course overview')
 overview=false;tick(bettingStart+PARADE_MS*3+1250);assert.equal(broadcastPresentation.id,firstEntrant)
 for(let m=0;m<3;m++){
  $('m'+m).onclick();assert.equal(market,m)
  field.forEach((h,i)=>{
   assert.equal(pays(field,h.id,m),i<=m)
   assert.equal(h.odds,quotes[i])
   assert($('card').innerHTML.includes('<em>'+h.odds.label+'</em>'))
  })
  assert($('ticket').textContent.includes('Total return '+fmt(ticketReturn(100,quotes[choice],m))+' cr'))
 }
 $('profileToggle').onclick();assert(!$('runnerProfile').hidden);select(3);$('stake').value=100;$('go').onclick()
 assert.equal(phase,0);assert.equal(activePlayer,1);assert.equal(tickets[0].runner,3)
 assert.equal(tickets[0].market,2);assert.equal(paradeStart,bettingStart);assert(!$('runnerProfile').hidden);assert($('runnerProfile').innerHTML.includes(field[0].name))
 tick(bettingStart+PARADE_MS*3+PARADE_SLOT_MS+1300);assert.equal($('tvStatus').textContent,'BETTING OPEN');assert.equal(broadcastPresentation.slot,1);assert.equal(race,null)
 $('m0').onclick();select(0);$('stake').value=250;$('go').onclick()
 assert.equal(phase,1);assert.equal($('liveRacePanel').hidden,false);assert.equal($('card').hidden,true)
 assert.equal($('bettypes').hidden,true);assert($('mode').textContent.includes('LIVE STANDINGS'));assert($('runnerProfile').hidden&&$('profileToggle').hidden)
 assert($('liveRaceSummary').innerHTML.includes('8 running'))
 tick(start-8);assert.equal(position,0);assert.equal($('tvStatus').textContent,'AT THE GATE');assert.equal(broadcastPresentation.kind,'gate')
 assert(!$('skipLoading').hidden);const originalRace=race; $('skipLoading').onclick();tick(start+GATE_PRESENTATION_MS-10);assert.equal(position,0);assert.equal($('tvStatus').textContent,'AT THE GATE');assert(broadcastPresentation.secured&&$('skipLoading').hidden);assert.equal(race,originalRace)
 tick(start+GATE_PRESENTATION_MS+1200);assert(position>0);assert.equal($('tvStatus').textContent,'LIVE')
 const first=race.rank[0].time,last=race.endTime
 tick(start+GATE_PRESENTATION_MS+(first+last)/2/LIVE_RATE);assert.equal(phase,1);assert.equal(session.players[0].balance,10000)
 tick(start+GATE_PRESENTATION_MS+last/LIVE_RATE+1);if(phase===3){assert(replayClip.close);$('skipReplay').onclick();tick(start+1)}assert.equal(phase,2)
 assert.equal(($('standingsRows').innerHTML.match(/<tr /g)||[]).length,8)
 assert($('mode').textContent.includes('OFFICIAL ORDER'));assert.equal(broadcastPresentation?.kind,'enclosure');assert.equal(broadcastPresentation.id,race.rank[0].id)
 assert.equal(session.players[0].balance,settle(10000,100,quotes[3],pays(race.rank,3,2),2))
 assert.equal(session.players[1].balance,settle(10000,250,quotes[0],pays(race.rank,0,0),0))
 const balance=session.players.map(p=>p.balance);assert.deepEqual(readSession(storage),session)
 const sameRace=race,originalRank=JSON.stringify(race.rank),cameraRecording=cameraPath
 $('cameraCompare').onclick();assert.equal(phase,3);assert.equal(replayClip.kind,'Comparison')
 for(const mode of ['stationary','moving','split']){
  $('cameraMode').value=mode;$('cameraMode').onchange();assert.equal(cameraMode,mode)
  tick(start+1000);assert.equal($('tvStatus').textContent,'REPLAY');assert.equal(race,sameRace);assert.equal(cameraPath,cameraRecording)
 }
 $('cameraCompare').onclick();tick(start+100);assert.equal(phase,3)
 $('skipReplay').onclick();assert.equal(phase,2);assert.equal(JSON.stringify(race.rank),originalRank)
 assert.deepEqual(session.players.map(p=>p.balance),balance);assert.deepEqual(readSession(storage),session)

 if(incidentReplayClip(race)){ $('incidentReplay').onclick();assert.equal(phase,3);assert.equal(replayClip.kind,'Incident');tick(start+10);assert.equal($('tvStatus').textContent,'REPLAY');$('skipReplay').onclick();assert.equal(phase,2) }
 $('replay').onclick();assert.equal(phase,3);tick(start-8);assert.equal($('tvStatus').textContent,'REPLAY');tick(start+(replayClip.to-replayClip.from)/REPLAY_RATE+10)
 assert.deepEqual(session.players.map(p=>p.balance),balance);assert.equal(phase,2)
 assert.equal(session.history.length,1);assert(session.history[0].includes('Guest'))
 let labActive=true
 draw3.closeLab=()=>{const wasActive=labActive;labActive=false;return wasActive}
 overview=true
 $('go').onclick();assert.equal(phase,0);assert.equal($('card').hidden,false);assert.equal($('standings').hidden,true)
 assert.equal(activePlayer,0);assert.equal(session.raceNumber,1)
 assert.equal(session.players[1].name,'Guest');assert.deepEqual(session.players.map(p=>p.balance),balance);assert.equal(JSON.stringify(session.profiles),originalProfiles);for(const h of field)assert.deepEqual(h.profile,session.profiles[h.profileKey])
 const nextStart=paradeStart
 assert(ready);tick(nextStart+750);assert.equal(broadcastPresentation.slot,0);assert.equal($('tvStatus').textContent,'BETTING OPEN')
 assert(!labActive&&!overview);assert(paradeStart>=nextStart);assert($('runnerProfile').hidden&&!$('profileToggle').hidden);assert.equal($('profileToggle').textContent,'Show stats & attributes')
 tick(paradeStart+PARADE_MS*2+750);assert.equal($('tvStatus').textContent,'BETTING OPEN');assert.equal(broadcastPresentation.slot,0)
 $('skipBet').onclick();assert.equal(activePlayer,1);assert.equal(tickets[0],null)
 tick(paradeStart+PARADE_MS*2+PARADE_SLOT_MS+1500);assert.equal(broadcastPresentation.slot,1)
 $('skipBet').onclick();assert.equal(activePlayer,-1);assert.equal(phase,1)
 tick(start+5);assert.equal($('tvStatus').textContent,'AT THE GATE');assert.equal(broadcastPresentation.kind,'gate')
 // Even setup/no available bettor cannot show the gate before a race is committed.
 phase=0;session=null;activePlayer=-1;ready=false;race=null;paradeStart=performance.now()
 tick(paradeStart+500);assert.equal(broadcastPresentation.kind,'parade');assert.equal($('tvStatus').textContent,'PRE-RACE')
 console.log('Collapsible attributes, selection and hot-seat persistence, default on next race; parade during setup, instant quotes, hot-seat handoff, overview and next race; gate only after final bet/pass; standings, payouts and replay passed')
})()
`)

eval(read('mesh')+'\n'+read('horse')+`
for(const data of Object.values(horseMesh)){
 assert(data.position.every(Number.isFinite))
 assert(data.index.length>100&&data.index.every(i=>i>=0&&i<data.position.length/3))
}
for(let j=0;j<4;j++)for(let n=0;n<1000;n++){
 const a=n*Math.PI/500
 const q=hoofPose(j,a,7.4,1,.023-.066*Math.cos(a-2.1))
 assert(q.y>=.09&&Number.isFinite(q.kx+q.ky))
}
console.log('Mesh and stride checks passed')
`)
