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
let shotPlan=[],currentShot={kind:'Tracking'}
let cash=10000,num=0,field,choice,phase,start,race,bet,draw3
const view=$('view'),ctx=view.getContext('2d')
async function openRace(){
 num++;phase=0;choice=0;field=createField();$('stake').disabled=true
 $('go').disabled=true;$('replay').hidden=true
 $('card').innerHTML='';$('result').textContent=''
 $('go').textContent='Pricing…'
 marketUI(true);await price(field)

 $('heading').textContent='RACE '+num+'　/　BELLWEATHER PARK　 •　1200 M TURF'
 $('result').textContent='';$('stake').disabled=false;$('go').disabled=false;$('go').textContent='Bet & race →'
 $('stake').value=Math.min(cash,100);select(0)
}
function select(id){
 marketUI(phase!==0);choice=id;$('card').innerHTML=field.map(h=>'<button '+(phase?'disabled':'')+' class="'+(choice===h.id?'pick':'')+'" onclick="select('+h.id+')"><i style="background:'+colors[h.id]+'">'+(h.id+1)+'</i>'+h.name+' <small>'+('G'+(h.gate+1)+' · '+h.style)+'</small><em>'+h.odds[market].toFixed(2)+'</em></button>').join('')
 $('bank').textContent=cash.toLocaleString()+' credits'
 $('ticket').textContent=markets[market]+' • '+names[id]+' • Return '+Math.round(+$('stake').value*field[id].odds[market])+' cr'
}
$('stake').oninput=()=>select(choice)
$('go').onclick=()=>{
 if(phase===2){if(!cash)cash=10000;return openRace()}
 if(phase)return
 bet=+$('stake').value
 if(!Number.isInteger(bet)||bet<1||bet>cash){$('result').textContent='Enter a whole number from 1 to '+cash;return}
 $('result').textContent='';phase=1;$('stake').disabled=$('go').disabled=true;$('go').textContent='Racing…'
 race=simulate(field);shotPlan=broadcastPlan(race);start=performance.now();select(choice);$('bank').textContent=(cash-bet).toLocaleString()+' credits'
}
function finish(){
 phase=2;$('replay').hidden=!race.rank.length;let won=pays(race.rank,choice,market),old=cash
 cash=settle(cash,bet,field[choice].odds[market],won);select(choice)
 $('go').disabled=false;$('go').textContent=cash?'Next race →':'Restart with 10,000'
 $('result').textContent=markets[market]+' • '+names[choice]+' • '+(won?'Won +':'Lost ')+(cash-old)+' credits　|　'+race.rank.map((h,i)=>(i+1)+'. '+h.name+' '+h.time.toFixed(2)+'s').join('　 ')+(race.retired.length?' | DNF: '+race.retired.map(h=>h.name).join(', '):'')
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
   for(const key of ['x','y','v','speed','cycle','energy','fallPose','rearPose'])out[key]+=(next[key]-h[key])*(f-k)
   out.motion=motionAt(race.frames,f,i)
   return out
  })
 }
 let xs=frame.map(h=>h.x),lead=Math.max(...xs),leader=xs.indexOf(lead)
 currentShot=phase===1?broadcastShot(shotPlan,t,lead):{kind:phase===0?'Start':'Finish'}
 $('tag').textContent=phase===3?'REPLAY • ¼ SPEED':phase===2&&!race.rank.length?'OFFICIAL / NO FINISHERS':phase===2?'OFFICIAL • '+race.rank[0].name+' +'+((race.rank[1]?.time??race.rank[0].time)-race.rank[0].time).toFixed(3)+' s':phase===1&&race.rank.length&&t>=race.rank[0].time?'WINNER • '+race.rank[0].name+' • '+race.rank.filter(h=>h.time<=t).length+'/'+field.length+' finished • '+race.events.filter(e=>e.kind==='Retired'&&e.time<=t).length+' DNF':phase?'LIVE • LAP '+Math.min(2,Math.floor(lead/LAP)+1)+'/2 • '+Math.max(0,Math.ceil(DISTANCE-lead))+' m left':'BELLWEATHER PARK • 1200 M'
 $('order').textContent=phase===1&&t>=race.rank[0].time?'Waiting for remaining runners':phase?'Leader • '+names[leader]:'Pick a winner below'
 const recent=phase===1?race.events.filter(e=>e.time<=t&&e.time>t-2).at(-1):null
 if(recent)$('order').textContent=names[recent.id]+' • '+recent.kind
 if(phase===1)$('order').textContent+=' | '+currentShot.kind+' CAM'
 const h=frame[choice]
 $('telemetry').textContent=phase?names[choice]+'  /  '+h.state+'  /  '+Math.round(h.speed*3.6)+' km/h  /  '+Math.round(h.energy)+'% stamina':'G1 is the inside gate • Draw changes each race'
 ;(draw3||flat)(xs,lead,t,frame)
 requestAnimationFrame(tick)
}
openRace();requestAnimationFrame(tick)
