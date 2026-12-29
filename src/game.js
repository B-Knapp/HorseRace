let market=0
function marketUI(locked){
 markets.forEach((name,i)=>{
  const b=$('m'+i)
  b.disabled=locked
  b.className=market===i?'pick':''
  b.setAttribute?.('aria-pressed',market===i)
  b.onclick=()=>{if(!phase&&!b.disabled){market=i;select(choice)}}
 })
 $('mode').textContent=markets[market]+' · '+betRules[market]
}
let lastStatsTime=-Infinity,lastStatsPhase=-1,profileExpanded=false
function showStandings(show){
 profileExpanded=false
 const profile=$('runnerProfile'),toggle=$('profileToggle');if(profile)profile.hidden=true
 if(toggle){toggle.hidden=true;toggle.textContent='Show stats & attributes';toggle.setAttribute('aria-expanded','false')}
 $('bettypes').hidden=show;$('card').hidden=show;$('stakeLabel').hidden=show;$('standings').hidden=true;const live=$('liveRacePanel');if(live)live.hidden=!show
 lastStatsTime=-Infinity;lastStatsPhase=-1
}
let liveStatsHTML={}
function livePanelHTML(id,html){if(liveStatsHTML[id]!==html){$(id).innerHTML=html;liveStatsHTML[id]=html}}
function renderStandings(frame,t,force=false){
 if(!force&&lastStatsPhase===phase&&t>=lastStatsTime&&t-lastStatsTime<.15)return
 lastStatsPhase=phase;lastStatsTime=t
 const stats=raceStandings(field,frame,race?.rank||[],t)
 $('mode').textContent=(phase===2?'OFFICIAL ORDER':phase===3?'REPLAY STANDINGS':'LIVE STANDINGS')+' • '+stats.running+' running / '+stats.done+' finished / '+stats.outs+' out'
 const status=h=>h.out?'OUT / DNF'+(h.outReason?' · '+h.outReason:''):h.state==='Finished'?'Finished'+(h.riderState==='Mounted'?'':' / riderless'):h.riderState!=='Mounted'&&h.state!=='Waiting for jockey'?h.state+' / '+(h.riderState==='Left behind'?'Riderless':h.riderState):h.state
 const stateClass=h=>h.out?'state-out':h.state==='Finished'?'state-finished':['Falling','Down','Recovering','Rearing','Stumbling','Temper tantrum','Backing away','Swerving out','Swerving in','Sliding on marbles','Bounced off tunnel','Full thrust','Sputtering engine','Erratic thrust','Spectacular kick','Glancing kick','Small shove','Piano bonk','Narrow escape','Glancing blow','Dodging falling object','Abducted','Being milked','Milking attendant approaching','Caught in tractor beam','Yielding to sheep','Skirting sinkhole','Scrambling around sinkhole','Falling into sinkhole',...Object.values(chaosDefinitions).flatMap(e=>e.outcomes||[])].includes(h.state)?'state-incident':''
 const official=phase===2,live=$('liveRacePanel')
 $('standings').hidden=!official
 if(live)live.hidden=official
 if(official){
  $('standingsRows').innerHTML=stats.rows.map(h=>{
   const c=(h.position===1?' race-lead':'')+(tickets.some(b=>b?.runner===h.id)?' bet-row':'')
   return '<tr class="'+c+'"><td>'+(h.out?'DNF':finishPosition(race.rank,h.id))+'</td><td class="runner-name"><i style="background:'+colors[h.id]+'">'+(h.id+1)+'</i>'+countryFlag(h.country)+broadcastEscape(h.name)+'</td><td class="'+stateClass(h)+'">'+broadcastEscape(status(h))+'</td><td class="numeric">'+h.gap+'</td></tr>'
  }).join('')
  return
 }
 if(!live)return
 const distance=Math.max(0,Math.ceil(DISTANCE-Math.max(0,...frame.map(h=>h.x))))
 const lap=Math.min(2,1+Math.floor((DISTANCE-distance)/LAP))
 livePanelHTML('liveRaceSummary','<div class="live-stat"><small>RACE TIME</small><b>'+raceClock(t)+'</b></div><div class="live-stat"><small>LAP</small><b>'+lap+' / 2</b></div><div class="live-stat"><small>REMAINING</small><b>'+distance+' m</b></div><div class="live-stat"><small>FIELD</small><b>'+stats.running+' running · '+stats.done+' finished · '+stats.outs+' out</b></div>')
 // Only report states visible in this frame; never consult a future event.
 const incidents=stats.rows.filter(h=>h.out||stateClass(h)==='state-incident'||h.riderState!=='Mounted'&&h.time===undefined)
 livePanelHTML('liveRaceIncidents','<b class="panel-label">TRACK UPDATE</b>'+(incidents.length?incidents.map(h=>'<div class="live-note"><span class="mini-silk" style="background:'+colors[h.id]+'">'+(h.id+1)+'</span>'+countryFlag(h.country)+'<span>'+broadcastEscape(h.name)+'</span><span class="'+stateClass(h)+'">'+broadcastEscape(status(h))+'</span></div>').join(''):'<div class="live-neutral">No active incidents</div>'))
 livePanelHTML('liveRaceTickets','<b class="panel-label">PLAYER TICKETS</b>'+session.players.map((p,i)=>{
  const b=tickets[i],h=b?field[b.runner]:null
  return '<div class="live-note"><span>'+broadcastEscape(p.name)+'</span>'+(h?'<span class="mini-silk" style="background:'+colors[h.id]+'">'+(h.id+1)+'</span>'+countryFlag(h.country)+'<span>'+broadcastEscape(h.name)+'</span><span>'+markets[b.market]+' · '+fmt(b.stake)+' cr</span>':'<span>Passed</span>')+'</div>'
 }).join(''))

}
let theaterState=-1
let cameraPath=[],cameraMode='split';
const cameraSelector=$('cameraMode'),compareButton=$('cameraCompare')
if(cameraSelector){cameraSelector.value=cameraMode;cameraSelector.onchange=()=>{cameraMode=cameraSelector.value;overview=false}}
if(compareButton)compareButton.onclick=()=>{if(phase===2&&race){overview=false;startReplay({kind:'Comparison',from:0,to:race.endTime})}else if(phase===3&&replayClip?.kind==='Comparison'){start=performance.now()}}
let shotPlan=[],currentShot={kind:'Start'},gateShot={kind:'Start'},winnerShot={kind:'Finish'},replayClip=null,replayShot=null,halfwaySplit=null,overview=false,broadcastPresentation=null,resultStart=0,photoController=null,paradeStart=performance.now()
let session=null,activePlayer=-1,tickets=[],outcomes=[],num=0,field=createField(),choice=0,phase=0,start,race,draw3,ready=false
const view=$('view'),ctx=view.getContext('2d')
// Optional course inspection uses a disposable seat, never the hot-seat save.
const parkPreview=new URLSearchParams(location.search).get('venue')==='preview'
let storage
if(!parkPreview)try{storage=window.localStorage}catch{}
const fmt=n=>n.toLocaleString()
const currentPlayer=()=>session?.players[activePlayer]
function renderPlayers(){
 const bar=$('playerbar');bar.replaceChildren()
 if(!session){$('bank').textContent='';return}
 for(const [i,p] of session.players.entries()){
  const b=tickets[i],o=outcomes[i],card=document.createElement('div')
  card.className='player-chip'+(phase===0&&i===activePlayer?' active':'')
  const name=document.createElement('strong'),balance=document.createElement('span'),note=document.createElement('small')
  name.textContent=p.name
  balance.textContent=fmt(p.balance-(phase===1?(b?.stake||0):0))+' cr'
  note.textContent=o?(o.won?'Won +':'Lost ')+fmt(o.delta)+' cr':b?markets[b.market]+' · #'+(b.runner+1)+' '+field[b.runner].name+' · '+fmt(b.stake)+' cr':p.balance===0?'Out of credits':b===null?'Passed':i===activePlayer&&phase===0?'Your betting turn':'Waiting to bet'
  if(o)note.className=o.won?'win-note':'loss-note'
  card.append(name,balance,note);bar.append(card)
 }
 const p=currentPlayer()
 $('bank').textContent=phase===0&&p?p.name+' · '+fmt(p.balance)+' credits':session.players.length===1?fmt(session.players[0].balance-(phase===1?(tickets[0]?.stake||0):0))+' credits':session.players.length+' players'
}
let setupCount=1
function setupFields(defaults=[]){
 const box=$('playerFields');box.replaceChildren()
 for(let i=0;i<setupCount;i++){
  const label=document.createElement('label'),input=document.createElement('input')
  label.textContent='Player '+(i+1);input.id='playerName'+i;input.type='text';input.maxLength=24;input.required=true;input.value=defaults[i]||'Player '+(i+1)
  input.autocomplete='off';label.append(input);box.append(label)
 }
 $('removePlayer').disabled=setupCount<=1;$('addPlayer').disabled=setupCount>=MAX_PLAYERS
}
function showSetup(){
 if(phase===1||phase===3)return
 setupCount=session?.players.length||1;setupFields(session?.players.map(p=>p.name)||[])
 $('setupError').textContent='';$('cancelSetup').hidden=!session;$('setup').hidden=false
}
function setupNames(){return Array.from({length:setupCount},(_,i)=>$('playerName'+i).value)}
$('addPlayer').onclick=()=>{if(setupCount<MAX_PLAYERS){const n=setupNames();setupCount++;setupFields(n)}}
$('removePlayer').onclick=()=>{if(setupCount>1){const n=setupNames();setupCount--;setupFields(n)}}
$('newGame').onclick=showSetup
$('cancelSetup').onclick=()=>{$('setup').hidden=true}
$('setupForm').onsubmit=e=>{
 e.preventDefault();try{session=createSession(setupNames())}catch(error){$('setupError').textContent=error.message;return}
 saveSession(storage,session);$('setup').hidden=true;openRace()
}
function turn(){
 activePlayer=nextPlayer(session,tickets)
 if(activePlayer<0)return beginRace()
 market=0;choice=0
 const p=currentPlayer();$('stake').max=p.balance;$('stake').value=Math.min(p.balance,100)
 $('result').textContent='';$('stake').disabled=false;$('skipBet').hidden=false;$('go').disabled=false
 $('go').textContent=session.players.some((q,i)=>i!==activePlayer&&q.balance>0&&tickets[i]===undefined)?'Lock bet & next player':'Bet & race'
 select(0);renderPlayers()
}
function openRace(){
 num=session.raceNumber+1;phase=0;choice=0;market=0;field=dressHorses(assignCountries(createField(Math.random,costumePreview(),session.profiles),session.countries),session.profiles);race=null;ready=false;paradeStart=performance.now()
 gateShot={kind:'Start'};winnerShot={kind:'Finish'};replayClip=replayShot=null;halfwaySplit=null;broadcastPresentation=null;photoController?.reset();$('photoPanel').hidden=true;$('photoButton').hidden=true
 tickets=session.players.map(p=>p.balance>0?undefined:null);outcomes=[];activePlayer=nextPlayer(session,tickets)
 $('stake').disabled=true;showStandings(false);$('skipBet').hidden=true
 $('go').disabled=true;$('replay').hidden=$('incidentReplay').hidden=$('skipReplay').hidden=true;$('newGame').disabled=true
 $('card').innerHTML='';$('result').textContent='';$('ticket').textContent=''
 $('heading').textContent='RACE '+num+' / BELLWEATHER PARK · '+DISTANCE+' M TURF'+(chaosPreview()?' · INCIDENT PREVIEW: '+chaosDefinitions[chaosPreview()].label.toUpperCase():'')+(costumeLabel(costumePreview())?' · COSTUME PREVIEW: '+costumeLabel(costumePreview()).toUpperCase():'')
 price(field);renderPlayers();marketUI(true);renderHistory()
 // The lab and oval view both override the pre-race camera. Hand the
 // broadcast back to the parade before enabling the first betting turn.
 const wasPreviewing=draw3?.closeLab?.()
 if(overview||wasPreviewing)paradeStart=performance.now()
 overview=false
 ready=true;$('newGame').disabled=false
 if(activePlayer<0){$('go').textContent='New game';$('go').disabled=false;$('result').textContent='All players are out of credits. Start a new game.';return}
 turn()
}
function select(id){
 if(phase||!ready||activePlayer<0)return
 choice=id;marketUI(false)
 $('card').innerHTML=field.map(h=>'<button class="'+(choice===h.id?'pick':'')+'" onclick="select('+h.id+')"><i style="background:'+colors[h.id]+'">'+(h.id+1)+'</i>'+countryFlag(h.country)+'<span class="bet-runner-name">'+h.name+'</span> <small>G'+(h.gate+1)+(h.costume?' · '+costumeLabel(h.costume):'')+'</small><em>'+h.odds.label+'</em></button>').join('')
 renderRunnerProfile()
 previewBet()
}
function previewBet(){
 if(phase||!ready||activePlayer<0)return
 const stake=+$('stake').value,limit=currentPlayer().balance,h=field[choice]
 const valid=validStake(stake,limit)
 $('go').disabled=!valid
 $('ticket').textContent=valid?markets[market]+' · '+h.name+' at '+h.odds.label+' · Total return '+fmt(ticketReturn(stake,h.odds,market))+' cr':'Enter a whole stake from 1 to '+fmt(limit)+' cr'
}
function renderHistory(){
 const box=$('historyList')
 if(!box)return
 box.replaceChildren()
 for(const entry of session.history){
  const row=document.createElement('p')
  row.textContent=entry
  box.append(row)
 }
 $('history').hidden=!session.history.length
}
function renderRunnerProfile(){
 const panel=$('runnerProfile'),toggle=$('profileToggle'),h=field[choice]
 if(!panel||!toggle)return
 const available=phase===0&&ready&&activePlayer>=0&&!!h?.profile
 const expanded=available&&profileExpanded
 toggle.hidden=!available;toggle.textContent=expanded?'Hide stats & attributes':'Show stats & attributes'
 toggle.setAttribute('aria-expanded',String(expanded));panel.hidden=!expanded
 if(expanded)panel.innerHTML='<strong>'+countryFlag(h.country)+h.name+' · '+h.style+'</strong>'+(h.markings?'<p>'+markingDescription(h.markings)+'</p>':'')+'<div>'+Object.entries(profileStats).map(([key,label])=>'<span><small>'+label+'</small><b>'+h.profile[key]+'</b><i><i style="width:'+h.profile[key]+'%"></i></i></span>').join('')+'</div>'
}
const profileToggle=$('profileToggle')
if(profileToggle)profileToggle.onclick=()=>{if(phase===0&&ready&&activePlayer>=0){profileExpanded=!profileExpanded;renderRunnerProfile()}}
$('stake').oninput=previewBet
function lockBet(skip=false){
 if(phase||!ready||activePlayer<0)return
 if(typeof raceAudio!=='undefined')void raceAudio?.unlock()
 const p=currentPlayer(),stake=+$('stake').value
 if(!skip&&!validStake(stake,p.balance)){$('result').textContent='Enter a whole number from 1 to '+fmt(p.balance);return}
 tickets[activePlayer]=skip?null:{runner:choice,market,stake,odds:field[choice].odds};turn()
}
$('skipBet').onclick=()=>lockBet(true)
$('go').onclick=()=>{
 if(!session)return showSetup()
 if(phase===2)return session.players.some(p=>p.balance>0)?openRace():showSetup()
 if(phase||!ready)return
 if(activePlayer<0)return showSetup()
 lockBet()
}
function beginRace(){
 activePlayer=-1;phase=1;ready=false;overview=false
 $('result').textContent='';$('stake').disabled=$('go').disabled=$('newGame').disabled=true;$('skipBet').hidden=true;$('go').textContent='At the gate…'
 $('ticket').textContent=tickets.filter(Boolean).length+' / '+session.players.length+' tickets locked'
 showStandings(true);renderPlayers();race=simulate(field);cameraPath=cameraCarPath(race);shotPlan=draw3?.shotsFor?.(race)??broadcastPlan(race);halfwaySplit=firstCrossing(race.frames,LAP);start=performance.now();renderStandings(initial(field),0,true)
 if(shotPlan[0]?.kind==='Start')shotPlan[0].mount=gateShot.mount
 if(race.rank.length)winnerShot={kind:'Winner',id:race.rank[0].id}
}
$('photoClose').onclick=()=>{$('photoPanel').hidden=true}
$('photoButton').onclick=()=>{if(phase===2&&photoController?.ready)$('photoPanel').hidden=!$('photoPanel').hidden}
function resultControls(){
 $('replay').hidden=!race.rank.length;$('incidentReplay').hidden=!incidentReplayClip(race);$('skipReplay').hidden=true
 $('go').disabled=$('newGame').disabled=false
 $('go').textContent=session.players.some(p=>p.balance>0)?'Next race':'New game'
}
function startReplay(clip,now=performance.now()){
 if(phase!==2||!clip)return
 phase=3;start=now;$('photoPanel').hidden=true;replayClip=clip;replayShot={kind:clip.kind,id:clip.id,label:clip.label,chaosKey:clip.chaosKey,focusX:clip.focusX}
 $('go').disabled=$('newGame').disabled=true;$('replay').hidden=$('incidentReplay').hidden=true;$('skipReplay').hidden=false
}
function endReplay(){
 if(phase!==3)return
 phase=2;resultStart=performance.now();resultControls()
}
function finish(now){
 if(phase!==1)return
 phase=2;resultStart=now;outcomes=settleSession(session,tickets,race.rank,field)
 // Publish only after settlement. The simulator already knows the order on the start line.
 session.parkResult=parkResultCard(session.raceNumber,race.rank)
 saveSession(storage,session);renderHistory()
 resultControls()
 $('result').textContent=race.rank.length?'Official result: '+race.rank.filter(h=>pays(race.rank,h.id,2)).map(h=>finishPosition(race.rank,h.id)+'. '+h.name).join(' · '):'Official result: no finishers'
 renderPlayers()
 const clip=finishReplayClip(race)
 // A tight finish earns an automatic replay; ordinary finishes go straight to results.
 if(clip?.close)startReplay(clip,now)
}
$('replay').onclick=()=>startReplay(race&&finishReplayClip(race))
$('incidentReplay').onclick=()=>startReplay(race&&incidentReplayClip(race))
$('skipReplay').onclick=endReplay
const skipLoadingButton=$('skipLoading')
if(skipLoadingButton)skipLoadingButton.onclick=()=>{const now=performance.now();if(phase===1&&now-start<GATE_PRESENTATION_MS-GATE_STARTER_PAUSE_MS)start=now-(GATE_PRESENTATION_MS-GATE_STARTER_PAUSE_MS)}
// The same interpolation is used in live playback, replays and the slit camera.
function recordedFrame(race,t){
 const f=clamp(t*Hz,0,race.frames.length-1),k=Math.floor(f)
 return race.frames[k].map((h,i)=>{
  const next=race.frames[k+1]?.[i]||h,out={...h}
  for(const key of ['x','y','v','speed','cycle','energy','fallPose','rearPose','lateralSpeed','riderBlend','riderHang','riderX','riderY','riderHeight','riderRoll','riderPitch','riderSpeed','riderCycle','air','wobble','sinkDepth'])out[key]=(h[key]??0)+((next[key]??0)-(h[key]??0))*(f-k)
  out.riderAnim=clamp(h.riderAnim+(h.riderState===next.riderState?next.riderAnim-h.riderAnim:1-h.riderAnim)*(f-k),0,1)
  out.motion=motionAt(race.frames,f,i)
  return out
 })
}
const liveLeaderboard=typeof createLeaderboard==='function'?createLeaderboard():null
function tick(now){
 let frame=initial(field),t=0,remaining=0,parade=null
 broadcastPresentation=null
 // The staged parade is the default throughout pre-race, including setup. Only the final bet/pass puts the runners in the gate.
 if(phase===0){parade=paradeAt(field,now-paradeStart);broadcastPresentation={kind:'parade',...parade}}
 if(phase){
  const elapsed=Math.max(0,now-start)
  if(phase===1){
   remaining=Math.max(0,GATE_PRESENTATION_MS-elapsed)
   t=Math.min(race.endTime,Math.max(0,elapsed-GATE_PRESENTATION_MS)*LIVE_RATE)
   if(t>=race.endTime){finish(now);if(phase===3)t=replayClip.from}
  }else if(phase===3){
   t=Math.min(replayClip.to,replayClip.from+elapsed*(replayClip.kind==='Comparison'?LIVE_RATE:REPLAY_RATE))
   if(t>=replayClip.to){endReplay();t=race.endTime}
  }else t=race.endTime
  frame=recordedFrame(race,t)
 }
 if(phase===1&&remaining>0)broadcastPresentation={kind:'gate',...gateLoadingAt(field,GATE_PRESENTATION_MS-remaining)}
 if(skipLoadingButton)skipLoadingButton.hidden=!(phase===1&&remaining>GATE_STARTER_PAUSE_MS)
 if(phase===2&&race.rank.length){const winner=enclosureAt(race,field,(now-resultStart)/1000);if(winner)broadcastPresentation={kind:'enclosure',...winner}}
 $('photoButton').hidden=phase!==2||!race?.rank?.length||!photoController
 if(phase===2&&photoController&&race.rank.length){
  const valid=photoController.current===race
  $('photoButton').disabled=!valid||!photoController.ready
  $('photoButton').textContent=valid&&photoController.failed?'Photo unavailable':valid&&photoController.ready?'Photo finish':valid?'Developing photo… '+Math.floor(photoController.progress*100)+'%':'Developing photo…'
 }
 let xs=frame.map(h=>h.x),lead=Math.max(...xs)
 if(phase===1){const label=remaining?(broadcastPresentation?.secured?'At the gate…':'Loading stalls…'):'Racing…';if($('go').textContent!==label)$('go').textContent=label}
 const comparison=phase===3&&replayClip?.kind==='Comparison'
 const feed=(phase===1&&!remaining||comparison)&&!overview&&cameraMode!=='stationary'?courseCoverage(shotPlan,cameraPath):shotPlan
 currentShot=phase===3?(comparison?broadcastShot(feed,t,lead):replayShot):phase===2?winnerShot:phase===1&&!remaining?broadcastShot(feed,t,lead):gateShot
 const graphics=broadcastInfo({phase,t,race,field,frame,number:num,remaining,clip:replayClip,shot:currentShot,split:halfwaySplit,parade,loading:broadcastPresentation?.kind==='gate'?broadcastPresentation:null,bettingOpen:ready&&activePlayer>=0,enclosure:broadcastPresentation?.kind==='enclosure'})
 if(comparison){graphics.status='REPLAY';graphics.clockLabel='RACE TIME'}
 if((phase===1&&!remaining||comparison)&&!overview&&movingShot(currentShot)&&cameraMode!=='stationary')graphics.camera='Camera car'
 if(currentShot.kind==='Approach')graphics.camera='Low rail camera'
 if(cameraSelector){cameraSelector.hidden=!draw3;cameraSelector.disabled=phase===3&&!comparison}
 if(compareButton){compareButton.hidden=!draw3||(phase!==2&&!comparison);compareButton.textContent=comparison?'Restart race comparison':'Compare camera replay'}
 if(overview&&phase!==3&&(!broadcastPresentation||broadcastPresentation.kind==='parade'))graphics.camera='Course overview'
 renderBroadcast(graphics)
 liveLeaderboard?.update({phase,t,race,field,frame,remaining})
 if(phase)renderStandings(frame,t)
 const h=frame[choice]
 $('telemetry').textContent=phase?'':'G1 is the inside gate • Draw changes each race'
 ;(draw3||flat)(xs,lead,t,frame,remaining)
 if(typeof theaterControls==='function'&&theaterState!==phase){theaterState=phase;theaterControls()}
 if(typeof raceAudio!=='undefined'&&!draw3)raceAudio?.tick({phase,t,remaining,race,presentation:broadcastPresentation,cam:null,betting:!!session})
 requestAnimationFrame(tick)
}
session=parkPreview?createSession(['Park preview']):readSession(storage);if(session)openRace();else{$('go').textContent='New game';$('go').disabled=true;$('stake').disabled=true;$('heading').textContent='BELLWEATHER PARK';showSetup()}
requestAnimationFrame(tick)
