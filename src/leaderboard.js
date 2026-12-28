// UI-only broadcast graphics. SVG flags are small, self-contained national
// symbols, so Windows and offline browsers do not depend on emoji fonts/CDNs.
const flagArt=(()=>{
 const rect=(x,y,w,h,c)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" fill="'+c+'"/>'
 const path=(d,c)=>'<path d="'+d+'" fill="'+c+'"/>'
 const horiz=(...colors)=>colors.map((c,i)=>rect(0,i*20/colors.length,30,20/colors.length,c)).join('')
 const vert=(...colors)=>colors.map((c,i)=>rect(i*30/colors.length,0,30/colors.length,20,c)).join('')
 const cross=(base,outer,inner=null)=>rect(0,0,30,20,base)+rect(9,0,5,20,outer)+rect(0,7.5,30,5,outer)+(inner?rect(10.4,0,2.2,20,inner)+rect(0,8.9,30,2.2,inner):'')
 const gb=rect(0,0,30,20,'#16356b')+'<path d="M0 0L30 20M30 0L0 20" stroke="#fff" stroke-width="4"/><path d="M0 0L30 20M30 0L0 20" stroke="#cb2638" stroke-width="1.5"/>'+rect(12,0,6,20,'#fff')+rect(0,7,30,6,'#fff')+rect(13.5,0,3,20,'#cb2638')+rect(0,8.5,30,3,'#cb2638')
 const star=(cx,cy,r)=>{const pts=Array.from({length:10},(_,i)=>{const a=(i*36-90)*Math.PI/180,q=i%2?r*.42:r;return (cx+q*Math.cos(a)).toFixed(2)+','+(cy+q*Math.sin(a)).toFixed(2)}).join(' ');return '<polygon points="'+pts+'" fill="#fff"/>'}
 return {GB:gb,IE:vert('#169b62','#fff','#ff883e'),NL:horiz('#ad1d32','#fff','#21468b'),JP:rect(0,0,30,20,'#fff')+'<circle cx="15" cy="10" r="5.7" fill="#bc002d"/>',
 AU:rect(0,0,30,20,'#102968')+'<g transform="scale(.5)">'+gb+'</g>'+star(8,15.5,2.5)+star(23,3.5,1.4)+star(20.2,8.8,1.4)+star(26.2,7.6,1.4)+star(24,14.5,1.4)+star(25.7,11,0.8),
 ZA:horiz('#de3831','#fff','#002395')+path('M0 0L15 8H30V12H15L0 20Z','#fff')+path('M0 1L14 7.5H30V12.5H14L0 19Z','#007a4d')+path('M0 3.5L10 10L0 16.5Z','#ffb612')+path('M0 5.5L7 10L0 14.5Z','#111'),
 US:Array.from({length:13},(_,i)=>rect(0,i*20/13,30,20/13,i%2?'#fff':'#b22234')).join('')+rect(0,0,13,10.77,'#3c3b6e')+Array.from({length:50},(_,i)=>'<circle cx="'+(1.1+(i%6)*2.12)+'" cy="'+(.8+Math.floor(i/6)*1.15)+'" r=".29" fill="#fff"/>').join(''),
 NO:cross('#ba0c2f','#fff','#00205b'),FR:vert('#153e88','#fff','#ed2939'),DE:horiz('#111','#dd0000','#ffce00'),IT:vert('#009246','#fff','#ce2b37'),
 SE:cross('#006aa7','#fecc02'),FI:cross('#fff','#003580'),DK:cross('#c60c30','#fff'),CH:rect(0,0,30,20,'#da291c')+rect(13,4,4,12,'#fff')+rect(9,8,12,4,'#fff'),PL:horiz('#fff','#dc143c')}
})()
function countryFlag(code){
 const name=racerCountries[code]
 return name?'<span class="country-flag" role="img" aria-label="'+name+'" title="'+name+'"><svg viewBox="0 0 30 20" aria-hidden="true">'+flagArt[code]+'</svg></span>':''
}
const LEADERBOARD_LENGTH=2.4,LEADERBOARD_TIE=.35
function leaderboardOrder(stats,previousFrame){
 const rows=stats.rows.slice()
 // Near-identical active runners use the earlier recorded position rather
 // than swapping every frame. Official finishers and DNFs are never delayed.
 if(previousFrame)for(let i=0;i<rows.length;){
  if(rows[i].out||rows[i].time!==undefined){i++;continue}
  let j=i+1
  while(j<rows.length&&!rows[j].out&&rows[j].time===undefined&&rows[i].x-rows[j].x<LEADERBOARD_TIE)j++
  if(j-i>1)rows.splice(i,j-i,...rows.slice(i,j).sort((a,b)=>(previousFrame[b.id]?.x??b.x)-(previousFrame[a.id]?.x??a.x)||a.gate-b.gate))
  i=j
 }
 const lead=rows.find(h=>!h.out)?.x??0
 return rows.map((h,i)=>({...h,position:h.out?'DNF':i+1,displayGap:h.out?'DNF':h.time!==undefined?'FIN':stats.done?Math.max(0,Math.round(DISTANCE-h.x))+'m':i===0?'—':(Math.max(0,lead-h.x)/LEADERBOARD_LENGTH).toFixed(1)+'L'}))
}
function leaderboardMotion(previous,rows,t,reset=false){
 const old=previous?.order||[],moves={}
 for(const [i,h] of rows.entries()){
  const was=old.indexOf(h.id),prior=previous?.moves[h.id]
  if(!reset&&was>=0&&!h.out&&h.time===undefined&&was!==i)moves[h.id]={delta:was-i,until:t+2.8}
  else if(!reset&&prior&&prior.until>t&&!h.out&&h.time===undefined)moves[h.id]=prior
 }
 return {order:rows.map(h=>h.id),moves,t}
}
function createLeaderboard(){
 const tower=$('liveLeaderboard'),container=$('liveLeaderboardRows'),toggle=$('leaderboardToggle')
 if(!tower||!container||!toggle)return null
 let visible=true,model=null,previousPhase=null,identity=null,nodes=new Map(),lastUpdate=-Infinity
 toggle.onclick=()=>{visible=!visible;tower.hidden=!visible;toggle.textContent=visible?'Hide leaderboard':'Show leaderboard';toggle.setAttribute('aria-pressed',String(visible))}
 function clear(){container.replaceChildren();nodes.clear();model=null;identity=null;lastUpdate=-Infinity}
 function update({phase,t,race,field,frame,remaining}){
  const active=(phase===1&&!remaining)||phase===3
  toggle.hidden=!active
  tower.hidden=!active||!visible
  if(!active){if(previousPhase!==phase||identity!==race)clear();identity=race;previousPhase=phase;return}
  const reset=identity!==race||previousPhase!==phase||!model||t<model.t
  if(reset){clear();identity=race}
  previousPhase=phase
  if(!reset&&t-lastUpdate<.10)return
  lastUpdate=t
  const previousFrame=race.frames[Math.max(0,Math.floor((t-.40)*Hz))]
  const rows=leaderboardOrder(raceStandings(field,frame,race.rank,t),previousFrame)
  model=leaderboardMotion(model,rows,t,reset)
  for(const [i,h] of rows.entries()){
   let node=nodes.get(h.id)
   if(!node){
    node=document.createElement('div');node.className='leaderboard-row';node.setAttribute('role','listitem')
    node.innerHTML='<span class="lb-pos"></span><span class="lb-silk" style="background:'+colors[h.id]+'">'+(h.id+1)+'</span>'+(countryFlag(field[h.id].country)||'<span></span>')+'<span class="lb-name"></span><span class="lb-move"></span><span class="lb-gap"></span>'
    node.querySelector('.lb-name').textContent=h.name.replace(/ \([^)]*\)$/,'');node.title=h.name+(field[h.id].country?' · '+racerCountries[field[h.id].country]:'')
    node.style.setProperty('--row-index',i);container.append(node);nodes.set(h.id,node)
   }
   node.classList.toggle('lb-lead',h.position===1)
   node.classList.toggle('lb-out',h.out)
   node.classList.toggle('lb-finished',h.time!==undefined)
   node.style.setProperty('--row-index',i)
   node.querySelector('.lb-pos').textContent=h.out?'–':h.position
   node.querySelector('.lb-gap').textContent=h.displayGap
   const move=model.moves[h.id],delta=node.querySelector('.lb-move')
   delta.className='lb-move'+(move?(move.delta>0?' gaining':' losing'):'')
   delta.textContent=move?(move.delta>0?'▲':'▼')+Math.abs(move.delta):''
   node.setAttribute('aria-label',h.position+' '+h.name+' '+h.displayGap)
  }
 }
 return {update,clear}
}
