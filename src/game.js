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
 const status=h=>h.out?'OUT / DNF':h.state
 const stateClass=h=>h.out?'state-out':h.state==='Finished'?'state-finished':['Falling','Down','Recovering','Rearing','Stumbling','Temper tantrum','Backing away','Swerving out','Swerving in'].includes(h.state)?'state-incident':''
 $('standingsRows').innerHTML=stats.rows.map(h=>{
  const c=(h.position===1&&h.x>0?' race-lead':'')+(h.id===choice?' bet-row':'')
  const pos=h.position==='DNF'?'DNF':h.x===0&&t<.1?'—':h.position
  const gap=h.x===0&&t<.1?'—':h.gap,energy=Math.round(h.energy)
  return '<tr class="'+c+'"><td>'+pos+'</td><td class="runner-name"><i style="background:'+colors[h.id]+'">'+(h.id+1)+'</i>'+h.name+'</td><td class="'+stateClass(h)+'">'+status(h)+'</td><td class="numeric">'+gap+'</td><td class="numeric">'+(h.out||h.time!==undefined?'—':Math.round(h.speed*3.6))+'</td><td class="numeric stamina-col">'+(h.out||h.time!==undefined?'—':energy+'% <span class="energy '+(energy<25?'energy-low':'')+'"><span style="width:'+energy+'%"></span></span>')+'</td></tr>'
 }).join('')
}
let shotPlan=[],currentShot={kind:'Tracking'}
let cash=10000,num=0,field,choice,phase,start,race,bet,draw3
const view=$('view'),ctx=view.getContext('2d')
async function openRace(){
 num++;phase=0;choice=0;field=createField();$('stake').disabled=true;showStandings(false)
 $('go').disabled=true;$('replay').hidden=true
 $('card').innerHTML='';$('result').textContent=''
 $('go').textContent='Pricing…'
 marketUI(true);await price(field)

 $('heading').textContent='RACE '+num+'　/　BELLWEATHER PARK　 •　1200 M TURF'
 $('result').textContent='';$('stake').disabled=false;$('go').disabled=false;$('go').textContent='Bet & race →'
 $('stake').value=Math.min(cash,100);select(0)
}
function select(id){
 choice=id;if(!phase){marketUI(false);$('card').innerHTML=field.map(h=>'<button '+(phase?'disabled':'')+' class="'+(choice===h.id?'pick':'')+'" onclick="select('+h.id+')"><i style="background:'+colors[h.id]+'">'+(h.id+1)+'</i>'+h.name+' <small>'+('G'+(h.gate+1)+' · '+h.style)+'</small><em>'+h.odds[market].toFixed(2)+'</em></button>').join('')}
 $('bank').textContent=cash.toLocaleString()+' credits'
 $('ticket').textContent=phase?markets[market]+' • '+names[id]+' • Stake '+bet+' cr':markets[market]+' • '+names[id]+' • Return '+Math.round(+$('stake').value*field[id].odds[market])+' cr'
}
$('stake').oninput=()=>select(choice)
$('go').onclick=()=>{
 if(phase===2){if(!cash)cash=10000;return openRace()}
 if(phase)return
 bet=+$('stake').value
 if(!Number.isInteger(bet)||bet<1||bet>cash){$('result').textContent='Enter a whole number from 1 to '+cash;return}
 $('result').textContent='';phase=1;$('stake').disabled=$('go').disabled=true;$('go').textContent='Racing…'
 showStandings(true);race=simulate(field);shotPlan=broadcastPlan(race);start=performance.now();select(choice);renderStandings(initial(field),0,true);$('bank').textContent=(cash-bet).toLocaleString()+' credits'
}
function finish(){
 phase=2;$('replay').hidden=!race.rank.length;let won=pays(race.rank,choice,market),old=cash
 cash=settle(cash,bet,field[choice].odds[market],won);select(choice)
 $('go').disabled=false;$('go').textContent=cash?'Next race →':'Restart with 10,000'
 $('result').textContent=markets[market]+' • '+names[choice]+' • '+(won?'Won +':'Lost ')+(cash-old)+' credits'
}
$('replay').onclick=()=>{
 if(phase!==2||!race.rank.length)return
 phase=3;start=performance.now();$('go').disabled=true;$('replay').hidden=true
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
   if(t>=end){phase=2;$('go').disabled=false;$('replay').hidden=false}
  }else t=end
  const f=clamp(t*Hz,0,race.frames.length-1),k=Math.floor(f)
  frame=race.frames[k].map((h,i)=>{
   const next=race.frames[k+1]?.[i]||h,out={...h}
   for(const key of ['x','y','v','speed','cycle','energy','fallPose','rearPose','lateralSpeed'])out[key]+=(next[key]-h[key])*(f-k)
   out.motion=motionAt(race.frames,f,i)
   return out
  })
 }
 let xs=frame.map(h=>h.x),lead=Math.max(...xs),leader=xs.indexOf(lead)
 const liveLeader=frame.map((h,id)=>({h,id})).filter(r=>r.h.state!=='Retired').sort((a,b)=>b.h.x-a.h.x)[0]?.id??leader
 currentShot=phase===1?broadcastShot(shotPlan,t,lead):{kind:phase===0?'Start':'Finish'}
 $('tag').textContent=phase===3?'REPLAY • ¼ SPEED':phase===2&&!race.rank.length?'OFFICIAL / NO FINISHERS':phase===2?'OFFICIAL • '+race.rank[0].name+' +'+((race.rank[1]?.time??race.rank[0].time)-race.rank[0].time).toFixed(3)+' s':phase===1&&race.rank.length&&t>=race.rank[0].time?'WINNER • '+race.rank[0].name+' • '+race.rank.filter(h=>h.time<=t).length+'/'+field.length+' finished • '+race.events.filter(e=>e.kind==='Retired'&&e.time<=t).length+' DNF':phase?'LIVE • LAP '+Math.min(2,Math.floor(lead/LAP)+1)+'/2 • '+Math.max(0,Math.ceil(DISTANCE-lead))+' m left':'BELLWEATHER PARK • 1200 M'
 $('order').textContent=phase===1&&race.rank.length&&t>=race.rank[0].time?'Waiting for remaining runners':phase?'Leader • '+names[liveLeader]:'Pick a winner below'
 const recent=phase===1?race.events.filter(e=>e.time<=t&&e.time>t-2).at(-1):null
 if(recent)$('order').textContent=names[recent.id]+' • '+recent.kind
 if(phase===1)$('order').textContent+=' | '+currentShot.kind+' CAM'
 if(phase)renderStandings(frame,t)
 const h=frame[choice]
 $('telemetry').textContent=phase?names[choice]+'  /  '+h.state+'  /  '+Math.round(h.speed*3.6)+' km/h  /  '+Math.round(h.energy)+'% stamina':'G1 is the inside gate • Draw changes each race'
 ;(draw3||flat)(xs,lead,t,frame)
 requestAnimationFrame(tick)
}
openRace();requestAnimationFrame(tick)
