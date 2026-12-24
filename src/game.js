let market=0
function marketUI(locked){
 markets.forEach((name,i)=>{
  const b=$('m'+i)
  b.disabled=locked
  b.className=market===i?'pick':''
  b.setAttribute?.('aria-pressed',market===i)
  b.onclick=()=>{if(!phase&&!b.disabled){market=i;select(choice)}}
 })
 $('mode').textContent=markets[market].toUpperCase()+' MARKET • DECIMAL ODDS'
}
let lastStatsTime=-Infinity,lastStatsPhase=-1
function showStandings(show){
 $('bettypes').hidden=show;$('card').hidden=show;$('stakeLabel').hidden=show;$('standings').hidden=!show
 lastStatsTime=-Infinity;lastStatsPhase=-1
}
function renderStandings(frame,t,force=false){
 if(!force&&lastStatsPhase===phase&&t>=lastStatsTime&&t-lastStatsTime<.15)return
 lastStatsPhase=phase;lastStatsTime=t
 const stats=raceStandings(field,frame,race?.rank||[],t)
 $('mode').textContent=(phase===2?'OFFICIAL ORDER':phase===3?'REPLAY STANDINGS':'LIVE STANDINGS')+' • '+stats.running+' running / '+stats.done+' finished / '+stats.outs+' out'
 const status=h=>h.out?'OUT / DNF':h.state==='Finished'?'Finished'+(h.riderState==='Mounted'?'':' / riderless'):h.riderState!=='Mounted'&&h.state!=='Waiting for jockey'?h.state+' / '+(h.riderState==='Left behind'?'Riderless':h.riderState):h.state
 const stateClass=h=>h.out?'state-out':h.state==='Finished'?'state-finished':['Falling','Down','Recovering','Rearing','Stumbling','Temper tantrum','Backing away','Swerving out','Swerving in'].includes(h.state)?'state-incident':''
 $('standingsRows').innerHTML=stats.rows.map(h=>{
  const c=(h.position===1&&h.x>0?' race-lead':'')+(tickets.some(b=>b?.runner===h.id)?' bet-row':'')
  const pos=h.position==='DNF'?'DNF':h.x===0&&t<.1?'—':h.position
  const gap=h.x===0&&t<.1?'—':h.gap,energy=Math.round(h.energy)
  return '<tr class="'+c+'"><td>'+pos+'</td><td class="runner-name"><i style="background:'+colors[h.id]+'">'+(h.id+1)+'</i>'+h.name+'</td><td class="'+stateClass(h)+'">'+status(h)+'</td><td class="numeric">'+gap+'</td><td class="numeric">'+(h.out||h.time!==undefined?'—':Math.round(h.speed*3.6))+'</td><td class="numeric stamina-col">'+(h.out||h.time!==undefined?'—':energy+'% <span class="energy '+(energy<25?'energy-low':'')+'"><span style="width:'+energy+'%"></span></span>')+'</td></tr>'
 }).join('')
}
let shotPlan=[],currentShot={kind:'Tracking'}
let session=null,activePlayer=-1,tickets=[],outcomes=[],num=0,field=createField(),choice=0,phase=0,start,race,draw3,ready=false,pricing=false
const view=$('view'),ctx=view.getContext('2d')
let storage;try{storage=window.localStorage}catch{}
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
 if(pricing||phase===1||phase===3)return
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
async function openRace(){
 num=session.raceNumber+1;phase=0;choice=0;market=0;field=createField();race=null;ready=false;pricing=true
 tickets=session.players.map(p=>p.balance>0?undefined:null);outcomes=[];activePlayer=nextPlayer(session,tickets)
 $('stake').disabled=true;showStandings(false);$('skipBet').hidden=true
 $('go').disabled=true;$('replay').hidden=true;$('newGame').disabled=true
 $('card').innerHTML='';$('result').textContent='';$('go').textContent='Pricing…'
 $('heading').textContent='RACE '+num+' / BELLWEATHER PARK · 1200 M TURF'
 renderPlayers();marketUI(true);await price(field)
 ready=true;pricing=false;$('newGame').disabled=false
 if(activePlayer<0){$('go').textContent='New game';$('go').disabled=false;$('result').textContent='All players are out of credits. Start a new game.';return}
 turn()
}
function select(id){
 if(phase||!ready||activePlayer<0)return
 choice=id;marketUI(false)
 $('card').innerHTML=field.map(h=>'<button class="'+(choice===h.id?'pick':'')+'" onclick="select('+h.id+')"><i style="background:'+colors[h.id]+'">'+(h.id+1)+'</i>'+h.name+' <small>G'+(h.gate+1)+' · '+h.style+'</small><em>'+h.odds[market].toFixed(2)+'</em></button>').join('')
 $('ticket').textContent=markets[market]+' · '+field[id].name+' · Return '+fmt(Math.round(+$('stake').value*field[id].odds[market]))+' cr'
}
$('stake').oninput=()=>select(choice)
function lockBet(skip=false){
 if(phase||!ready||activePlayer<0)return
 const p=currentPlayer(),stake=+$('stake').value
 if(!skip&&(!Number.isInteger(stake)||stake<1||stake>p.balance)){$('result').textContent='Enter a whole number from 1 to '+fmt(p.balance);return}
 tickets[activePlayer]=skip?null:{runner:choice,market,stake,odds:field[choice].odds[market]};turn()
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
 activePlayer=-1;phase=1;ready=false
 $('result').textContent='';$('stake').disabled=$('go').disabled=$('newGame').disabled=true;$('skipBet').hidden=true;$('go').textContent='Racing…'
 $('ticket').textContent=tickets.filter(Boolean).length+' / '+session.players.length+' tickets locked'
 showStandings(true);renderPlayers();race=simulate(field);shotPlan=broadcastPlan(race);start=performance.now();renderStandings(initial(field),0,true)
}
function finish(){
 if(phase!==1)return
 phase=2;outcomes=settleSession(session,tickets,race.rank);saveSession(storage,session)
 $('replay').hidden=!race.rank.length;$('go').disabled=$('newGame').disabled=false
 $('go').textContent=session.players.some(p=>p.balance>0)?'Next race':'New game'
 $('result').textContent=race.rank.length?'Official result: '+race.rank.slice(0,3).map((h,i)=>(i+1)+'. '+h.name).join(' · '):'Official result: no finishers'
 renderPlayers()
}
$('replay').onclick=()=>{
 if(phase!==2||!race.rank.length)return
 phase=3;start=performance.now();$('go').disabled=$('newGame').disabled=true;$('replay').hidden=true
}
function tick(now){
 let frame=initial(field),t=0
 if(phase){
  // A queued animation frame may predate the click that started playback.
  const elapsed=Math.max(0,now-start)
  const winnerTime=race.rank[0]?.time??race.endTime
  const end=phase===3?winnerTime:race.endTime
  if(phase===1){
   t=Math.min(end,elapsed*.0015)
   if(t>=end)finish()
  }else if(phase===3){
   t=Math.min(end,end-1.25+elapsed*.00025)
   if(t>=end){phase=2;$('go').disabled=$('newGame').disabled=false;$('replay').hidden=false}
  }else t=end
  const f=clamp(t*Hz,0,race.frames.length-1),k=Math.floor(f)
  frame=race.frames[k].map((h,i)=>{
   const next=race.frames[k+1]?.[i]||h,out={...h}
   for(const key of ['x','y','v','speed','cycle','energy','fallPose','rearPose','lateralSpeed','riderBlend','riderHang','riderX','riderY','riderHeight','riderRoll','riderPitch','riderSpeed','riderCycle'])out[key]+=(next[key]-h[key])*(f-k)
   out.riderAnim=clamp(h.riderAnim+(h.riderState===next.riderState?next.riderAnim-h.riderAnim:1-h.riderAnim)*(f-k),0,1)
   out.motion=motionAt(race.frames,f,i)
   return out
  })
 }
 let xs=frame.map(h=>h.x),lead=Math.max(...xs),leader=xs.indexOf(lead)
 const liveLeader=frame.map((h,id)=>({h,id})).filter(r=>r.h.state!=='Retired').sort((a,b)=>b.h.x-a.h.x)[0]?.id??leader
 currentShot=phase===1?broadcastShot(shotPlan,t,lead):{kind:phase===0?'Start':'Finish'}
 $('tag').textContent=phase===3?'REPLAY • ¼ SPEED':phase===2&&!race.rank.length?'OFFICIAL / NO FINISHERS':phase===2?'OFFICIAL • '+race.rank[0].name+' +'+((race.rank[1]?.time??race.rank[0].time)-race.rank[0].time).toFixed(3)+' s':phase===1&&race.rank.length&&t>=race.rank[0].time?'WINNER • '+race.rank[0].name+' • '+race.rank.filter(h=>h.time<=t).length+'/'+field.length+' finished • '+race.events.filter(e=>e.kind==='Retired'&&e.time<=t).length+' DNF':phase?'LIVE • LAP '+Math.min(2,Math.floor(lead/LAP)+1)+'/2 • '+Math.max(0,Math.ceil(DISTANCE-lead))+' m left':'BELLWEATHER PARK • 1200 M'
 $('order').textContent=phase===1&&race.rank.length&&t>=race.rank[0].time?'Waiting for remaining runners':phase?'Leader • '+field[liveLeader].name:'Pick a winner below'
 const recent=phase===1?race.events.filter(e=>e.time<=t&&e.time>t-2).at(-1):null
 if(recent)$('order').textContent=field[recent.id].name+' • '+recent.kind
 if(phase===1)$('order').textContent+=' | '+currentShot.kind+' CAM'
 if(phase)renderStandings(frame,t)
 const h=frame[choice]
 $('telemetry').textContent=phase?field[choice].name+'  /  '+h.state+'  /  '+Math.round(h.speed*3.6)+' km/h  /  '+Math.round(h.energy)+'% stamina':'G1 is the inside gate • Draw changes each race'
 ;(draw3||flat)(xs,lead,t,frame)
 requestAnimationFrame(tick)
}
session=readSession(storage);if(session)openRace();else{$('go').textContent='New game';$('go').disabled=true;$('stake').disabled=true;$('heading').textContent='BELLWEATHER PARK';showSetup()}
requestAnimationFrame(tick)
