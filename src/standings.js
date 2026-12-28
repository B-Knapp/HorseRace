// Build the visible running order strictly from current playback data.
// Final race results are consulted only for finishers whose finish time has elapsed.
function raceStandings(field,frame,rank,t){
 const finished=new Map(rank.filter(h=>h.time<=t).map(h=>[h.id,h.time]))
 const rows=frame.map((h,id)=>({
  id,name:field[id].name,country:field[id].country,gate:field[id].gate,x:h.x,speed:h.speed,energy:h.energy,
  time:finished.get(id),state:finished.has(id)?'Finished':h.state,
  riderState:h.riderState||'Mounted',outReason:h.state==='Retired'&&h.sinkDepth>=4.8?'Sinkhole':null,out:!finished.has(id)&&h.state==='Retired'
 }))
 rows.sort((a,b)=>{
  if(a.time!==undefined||b.time!==undefined){
   if(a.time===undefined)return 1;if(b.time===undefined)return -1
   return a.time-b.time
  }
  if(a.out!==b.out)return a.out?1:-1
  return b.x-a.x||a.gate-b.gate
 })
 const done=rows.filter(h=>h.time!==undefined).length,outs=rows.filter(h=>h.out).length
 const lead=rows.find(h=>!h.out&&h.time===undefined)?.x||0
 return {done,outs,running:rows.length-done-outs,rows:rows.map((h,i)=>({
  ...h,position:h.out?'DNF':i+1,
  gap:h.out?'—':h.time!==undefined?h.time.toFixed(2)+' s':done?Math.max(0,Math.round(DISTANCE-h.x))+' m left':i===0?'LEAD':'+'+Math.max(0,Math.round(lead-h.x))+' m'
 }))}
}
