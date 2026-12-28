// A broadcast is an editorial layer over the recorded race, never a second simulation.
const GATE_PRESENTATION_MS=11000, LIVE_RATE=.0015, REPLAY_RATE=.00025, CLOSE_FINISH=.25
function raceClock(seconds,tenths=true){
 const n=Math.max(0,Math.floor((seconds+1e-8)*(tenths?10:1))),whole=tenths?Math.floor(n/10):n
 return Math.floor(whole/60)+':'+String(whole%60).padStart(2,'0')+(tenths?'.'+n%10:'')
}
function firstCrossing(frames,distance){
 // Interpolate the leader's actual first crossing, independent of the frame rate.
 let prev=0
 for(let k=1;k<frames.length;k++){
  const x=Math.max(...frames[k].map(h=>h.x))
  if(x>=distance&&x>prev)return (k-1+clamp((distance-prev)/(x-prev),0,1))/Hz
  prev=x
 }
 return null
}
function finishReplayClip(race){
 const first=race.rank[0],second=race.rank[1]
 if(!first)return null
 const close=!!second&&second.time-first.time<=CLOSE_FINISH
 // Include the second crossing if it is close enough; play a little runout.
 const after=second&&second.time-first.time<=1.25?second.time+.25:first.time+.65
 return {kind:'Finish',label:close?'CLOSE FINISH':'FINISH REPLAY',from:Math.max(0,first.time-1.25),to:Math.min(race.endTime,Math.max(first.time,after)),close}
}
function incidentReplayClip(race){
 const priority={'Falling':4,'Jockey falls':3,'Jockey remounting':2,'Rearing':1,'Collision':1}
 const score=e=>e.priority||priority[e.kind]||0
 const event=race.events.filter(e=>score(e)&&e.time<race.endTime).sort((a,b)=>score(b)-score(a)||a.time-b.time)[0]
 if(!event)return null
 const special=race.incidents?.find(e=>e.uid===event.chaosUid)
 const contacts=special?.category==='Global'?Object.values(special.contacts).map(c=>c.start).filter(t=>t!==null):[]
 const firstFall=special?.key==='sinkhole'?Object.values(special.contacts).map(c=>c.fallTime).filter(Number.isFinite).sort((a,b)=>a-b)[0]:undefined
 const moment=firstFall??(contacts.length?Math.min(...contacts):event.time)
 const extended=special&&['ufo','milk','sheep','sinkhole','carrot','hounds','loop'].includes(special.key)
 return {kind:'Incident',id:event.id,eventTime:moment,label:Number.isFinite(firstFall)?'Falls into sinkhole':event.kind,chaosKey:event.chaosKey,focusX:event.focusX,from:Math.max(0,(Number.isFinite(firstFall)?firstFall:extended?special.start:moment)-1.1),to:Math.min(race.endTime,special?.key==='hounds'?special.end+3.1:extended?Math.min(special.end,moment+(Number.isFinite(firstFall)?4.5:9.5)):moment+(special?3.8:2.25))}
}
function broadcastInfo({phase,t,race,field,frame,number,remaining=0,clip,shot,split,parade,loading,pricing=false,bettingOpen=true,enclosure=false}){
 const stats=raceStandings(field,frame,race?.rank||[],t),leader=stats.rows.find(h=>!h.out)
 const finishers=stats.rows.filter(h=>h.time!==undefined),winner=finishers[0]
 const distance=Math.max(0,Math.ceil(DISTANCE-Math.max(0,...frame.map(h=>h.x))))
 const base={race:'RACE '+(number||1),clock:raceClock(t),clockLabel:'RACE TIME',status:'LIVE',section:'',headline:'',detail:'',rows:[],variant:'',camera:''}
 if(phase===0&&parade){
  const h=field[parade.id]
  return {...base,status:pricing?'PRICING':bettingOpen?'BETTING OPEN':'PRE-RACE',clockLabel:'RUNNER',clock:String(parade.slot+1)+' / '+field.length,section:'PARADE OF RUNNERS',headline:h.name,detail:(racerCountries[h.country]?racerCountries[h.country]+' · ':'')+'Gate '+(h.gate+1)+' · '+h.style+(h.species==='horse'?'':h.name.includes('(')?'':' · '+h.species)+(h.costume?' · '+costumeLabel(h.costume):''),profile:{id:h.id,country:h.country,odds:h.odds||[]},variant:'parade',camera:''}
 }
 if(phase===0){return {...base,status:'PRE-RACE',clockLabel:'DISTANCE',clock:DISTANCE+' m',section:'BELLWEATHER PARK',headline:'1200 m · Turf',detail:'8 runners · Win / Place / Show',variant:'pre'} }
 if(phase===1&&remaining>0){
  const ordered=field.slice().sort((a,b)=>a.gate-b.gate),page=remaining>GATE_PRESENTATION_MS/2?0:1
  return {...base,status:'AT THE GATE',clockLabel:'RACE TIME',clock:'0:00.0',section:'STARTING GATE',headline:loading?(loading.secured?'Under starter’s orders':'Loading stalls · '+loading.loaded+' / '+field.length):'Bellweather Park · Race '+number,detail:loading?(loading.secured?'All runners secured':'1200 m · Turf'):'1200 m · Turf',rows:ordered.slice(page*4,page*4+4).map(h=>({id:h.id,name:h.name,country:h.country,caption:'Gate '+(h.gate+1)+(loading?(loading.stalls[h.gate].loaded?' · In':' · Approaching'):'')})),variant:'intro'}
 }
 if(phase===2){
  const first=race.rank[0],second=race.rank[1]
  return {...base,status:'RESULT',clockLabel:'WINNING TIME',clock:first?raceClock(first.time):'—',section:'OFFICIAL RESULT',headline:first?'Winner · '+first.name:'No finishers',detail:second?'Winning margin +'+(second.time-first.time).toFixed(3)+' s':stats.outs+' DNF',rows:finishers.slice(0,3).map((h,i)=>({id:h.id,name:h.name,country:h.country,caption:(i+1)+(i===0?'st':i===1?'nd':'rd'),value:i===0?raceClock(h.time):'+'+(h.time-first.time).toFixed(3)+' s'})),variant:'result',camera:enclosure?"Winner's enclosure":'Trackside'}
 }
 const replay=phase===3&&clip?.kind!=='Comparison'
 if(replay){
  const finish=clip.kind==='Finish'
  const margin=finishers.length>=2?(finishers[1].time-finishers[0].time).toFixed(3):null
  return {...base,status:'REPLAY',section:finish?clip.label:'INCIDENT REPLAY',headline:finish?(winner?'#'+(winner.id+1)+' '+winner.name:'Approaching the line'):Number.isFinite(clip.focusX)?'Track hazard':field[clip.id].name,detail:finish?(margin!==null?'Margin +'+margin+' s':'¼ speed · finish-line camera'):(t>=clip.eventTime?clip.label:'¼ speed · trackside camera'),rows:finish?finishers.slice(0,3).map((h,i)=>({id:h.id,name:h.name,country:h.country,caption:String(i+1),value:i===0?raceClock(h.time):'+'+(h.time-winner.time).toFixed(3)+' s'})):[],variant:'replay',camera:finish?'Finish line':'Trackside'}
 }
 const recent=race.events.filter(e=>e.time<=t&&(e.chaosKey?(race.incidents?.find(i=>i.uid===e.chaosUid)?.end??e.time+5)>t:e.time>t-2.8)&&(e.chaosKey||['Falling','Jockey falls','Jockey remounted','Jockey remounting','Rearing','Retired','Collision','Temper tantrum'].includes(e.kind))).at(-1)
 const final=distance<=LAP,section=winner?'FIRST PAST THE POST':final?'FINAL LAP':'LAP 1 OF 2'
 const rows=stats.rows.slice(0,4).map(h=>({id:h.id,name:h.name,country:h.country,caption:String(h.position),value:h.out?'DNF':h.time!==undefined?'FIN':h.position===1?'LEAD':h.gap}))
 return {...base,section,headline:winner?'#'+(winner.id+1)+' '+winner.name:recent?(recent.category==='Global'?'TRACK HAZARD':'#'+(recent.id+1)+' '+field[recent.id].name):leader?'#'+(leader.id+1)+' '+leader.name:'Race in progress',detail:winner?stats.done+' of '+field.length+' finished'+(stats.outs?' · '+stats.outs+' DNF':''):recent?(recent.chaosKey?chaosEventDetail(recent,race,t):recent.reason==='Sinkhole'?'DNF — sinkhole':recent.kind):split!==null&&split!==undefined&&t>=split&&t<split+6?'600 m split · '+raceClock(split):distance+' m to go',rows,variant:'live',camera:shot?.kind==='Finish'?'Finish line':shot?.kind==='Grandstand'?'Grandstand':shot?.kind==='Rail'?'Rail camera':shot?.kind==='Infield'?'Infield telephoto':'Trackside'}
}
let broadcastHTML=''
function broadcastText(id,value){const el=$(id);if(el.textContent!==value)el.textContent=value}
const broadcastEscape=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
function renderBroadcast(info){
 const {race,clock,clockLabel,status,section,headline,detail,rows,variant,camera,profile}=info
 const flag=code=>typeof countryFlag==='function'?countryFlag(code):''
 broadcastText('tvRace',race);broadcastText('tvStatus',status);broadcastText('tvClock',clock);broadcastText('tvClockLabel',clockLabel)
 $('tvStatus').className='tv-status '+variant
 broadcastText('tvCamera',camera);$('tvCamera').hidden=!camera
 const html=profile?'<div class="tv-profile-number" style="background:'+colors[profile.id]+'">'+(profile.id+1)+'</div><div class="tv-caption"><div class="tv-section">'+broadcastEscape(section)+'</div><div class="tv-headline">'+flag(profile?.country)+broadcastEscape(headline)+'</div><div class="tv-detail">'+broadcastEscape(detail)+'</div></div>'+(profile.odds.length?'<div class="tv-profile-odds">'+profile.odds.map((v,i)=>'<div><span>'+['WIN','PLACE','SHOW'][i]+'</span><b>'+broadcastEscape(v.toFixed(2))+'</b></div>').join('')+'</div>':''):'<div class="tv-caption"><div class="tv-section">'+broadcastEscape(section)+'</div><div class="tv-headline">'+broadcastEscape(headline)+'</div><div class="tv-detail">'+broadcastEscape(detail)+'</div></div>'+(rows.length&&variant!=='live'?'<div class="tv-runners">'+rows.map(row=>'<div class="tv-runner"><span class="tv-position">'+broadcastEscape(row.caption)+'</span><span class="tv-silk" style="background:'+colors[row.id]+'">'+(row.id+1)+'</span>'+flag(row.country)+'<span class="tv-name">'+broadcastEscape(row.name)+'</span>'+(row.value?'<span class="tv-value">'+broadcastEscape(row.value)+'</span>':'')+'</div>').join('')+'</div>':'')
 if(html!==broadcastHTML){$('tvLower').innerHTML=html;broadcastHTML=html}
 $('tvLower').className='tv-lower '+variant
 $('tvOverlay')?.classList.toggle('live-graphics',variant==='live'||variant==='replay')
}
