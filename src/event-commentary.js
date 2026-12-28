// Event-specific calls are gated on visible stages of the recorded simulation.
// Outcomes may be preselected by the simulator, but a call cannot enter the
// playback queue until the corresponding action has been observed.
function eventCommentaryCues(race,e,emit){
 const frames=race.frames,impact=e.impact??e.start,end=Math.min(e.end,race.endTime),after=end+4
 const target=e.target,contacts=Object.entries(e.contacts||{}),valid=h=>h&&h.state!=='Retired'&&h.state!=='Finished'
 function find(from,to,pred){
  const last=Math.min(frames.length-1,Math.floor(to*Hz))
  for(let k=Math.max(0,Math.ceil(from*Hz));k<=last;k++)if(pred(frames[k],frames[k][target],k/Hz))return k/Hz
  return null
 }
 function call(at,ids,priority=103,expires=after){
  if(!Number.isFinite(at)||at>race.endTime||at>expires)return
  emit(at,[].concat(ids).map(i=>'event'+i),priority,Math.max(.15,expires-at))
 }
 const setup=(id,offset=.15,until=impact+.5)=>call(e.start+offset,id,104,Math.min(end,until))
 const state=(name,from=impact,to=end)=>find(from,to,(_,h)=>valid(h)&&h.state===name)
 const any=(name,from=e.start,to=end)=>find(from,to,f=>f.some(h=>valid(h)&&h.state===name))
 const active=(_,h)=>valid(h)
 const confirmed=state(e.outcome)
 const moving=(from,to=end)=>find(from,to,(_,h)=>valid(h)&&h.speed>6)
 const before=frames[Math.max(0,Math.min(frames.length-1,Math.floor(impact*Hz)-1))]?.[target]?.speed??0
 const spedUp=(from=impact,to=end)=>find(from,to,(_,h)=>valid(h)&&h.speed>=Math.max(15,before+1.3))
 switch(e.key){
 case 'boot':
  setup(1)
  if(e.outcome==='Spectacular kick')call(confirmed,2,109,after)
  call(spedUp(),3,107,after)
  call(confirmed===null?null:confirmed+1.2,4,100,after)
  break
 case 'milk':{
  setup(5,.1,impact+.25)
  const milk=state('Being milked')
  call(milk,6,108,confirmed??end)
  call(milk===null?null:milk+1.5,7,104,confirmed??end)
  if(e.outcome!=='Interrupted milking'&&confirmed!==null)call(moving(confirmed,end),8,109,after)
  break
 }
 case 'piano':
  setup(9,.05,impact+.2)
  if(e.outcome==='Piano bonk')call(confirmed,10,109,after)
  if(e.outcome==='Narrow escape')call(confirmed,11,109,after)
  call(confirmed===null?null:confirmed+.5,12,e.outcome==='Glancing blow'?108:100,after)
  break
 case 'rockets':{
  // Flame appears at ignition, not when the rocket pack is first attached.
  call(confirmed,13,104,Math.min(end,impact+1.6))
  if(e.outcome==='Sputtering engine')call(confirmed,15,109,after)
  else{
   call(find(impact,end,(_,h)=>valid(h)&&h.speed>22&&h.y>1.2),14,109,after)
   call(find(impact,end,(_,h)=>valid(h)&&h.speed>21),16,107,after)
  }
  break
 }
 case 'ufo':{
  // The sighting begins when the saucer appears, before the tractor beam.
  call(e.start,17,111,Math.min(end,impact+.45))
  const lift=find(impact,end,(_,h)=>valid(h)&&h.state==='Abducted'&&(h.air||0)>1)
  call(lift,18,109,confirmed??end)
  call(lift===null?null:find(lift+1.3,end,(_,h)=>valid(h)&&h.state==='Abducted'&&(h.air||0)>1),19,105,confirmed??end)
  if(confirmed!==null)call(moving(confirmed,end),20,109,after)
  break
 }
 case 'marbles':{
  const sliding=any('Sliding on marbles')
  setup(21,.5,sliding??end)
  call(find(e.start,end,f=>f.filter(h=>h.state==='Sliding on marbles').length>=2),22,109,after)
  call(sliding,23,106,after)
  // Low-severity contact, followed by a genuine exit from the marble zone.
  const clear=contacts.filter(([,c])=>c.start!=null&&c.roll<.30).map(([id,c])=>find(c.start,end,f=>valid(f[id])&&f[id].x>e.x+26&&f[id].speed>10)).filter(Number.isFinite)
  if(clear.length)call(Math.min(...clear),24,107,after)
  break
 }
 case 'wall':{
  const pass=find(e.start,end,(f,_,t)=>contacts.some(([id,c])=>c.start!=null&&t>=c.start&&valid(f[id])&&f[id].x>e.x+2))
  const bounce=any('Bounced off tunnel'),reaction=Math.min(pass??end,bounce??end)
  setup(25,.45,reaction)
  call(e.start+1.05,26,103,reaction)
  call(bounce,27,109,after)
  call(pass,28,108,after)
  break
 }
 case 'sheep':{
  const yieldTime=find(e.start,end,f=>{
   const pack=f.filter(valid).sort((a,b)=>b.x-a.x)
   return pack.slice(0,3).some(h=>h.state==='Yielding to sheep')
  })
  setup(29,.5,yieldTime??Math.min(end,e.start+7))
  call(yieldTime,30,109,Math.min(end,e.start+13.2))
  call(yieldTime===null?null:find(yieldTime+1.25,end,f=>f.some(h=>h.state==='Yielding to sheep')),31,106,Math.min(end,e.start+13.2))
  // Props cross on an animation timeline, and may also clear when the event ends.
  const clearAt=Math.min(end,e.start+13.2)
  call(find(clearAt,after,f=>!f.some(h=>h.state==='Yielding to sheep')),32,108,after)
  break
 }
 case 'carrot':
  setup(33,.05,impact+1.0)
  if(e.outcome==='Distracted by carrot')call(confirmed,35,109,after)
  else{
   call(spedUp(),34,108,after)
   // Only the acquired outcome actually removes the carrot prop.
   if(e.outcome==='Carrot acquired')call(find(impact+2+.001,end,active),36,110,after)
  }
  break
 case 'hounds':
  setup(37,.15,impact+1.2)
  if(e.outcome==='Panic zigzag')call(confirmed,39,109,after)
  else call(spedUp(),38,108,after)
  call(find(end,after,active),40,108,after)
  break
 case 'sinkhole':{
  setup(41,.1,e.start+1.35)
  call(e.start+1.3,42,108,end)
  // 'Lost' means actual retirement, not merely approaching the opening.
  const lost=(race.events||[]).filter(v=>v.chaosUid===e.uid&&v.kind==='Retired'&&v.reason==='Sinkhole').sort((a,b)=>a.time-b.time)[0]
  if(lost){
   call(lost.time,43,110,after)
   call(find(lost.time,end,f=>f.some(h=>['Skirting sinkhole','Scrambling around sinkhole'].includes(h.state))),44,106,after)
  }else{
   // A field that all survives still genuinely negotiates the hole.
   call(find(e.start+1.3,end,f=>f.some(h=>h.x>e.x+13)&&f.some(h=>['Skirting sinkhole','Scrambling around sinkhole'].includes(h.state))),44,105,after)
  }
  break
 }
 case 'loop':{
  setup(45,.4,impact+.6)
  const length=e.outcome==='Slow loop'?4.7:3.35
  const inverted=find(impact+length*.47,impact+length*.58,(_,h)=>valid(h)&&h.state==='Looping the loop')
  call(inverted,46,109,Math.min(end,impact+length))
  if(e.outcome==='Perfect loop')call(confirmed,47,109,after)
  else call(confirmed,48,109,after)
  break
 }
 default:return false
 }
 return true
}
