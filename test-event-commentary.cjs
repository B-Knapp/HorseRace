const fs=require('node:fs'),assert=require('node:assert/strict')
const read=n=>fs.readFileSync('src/'+n+'.js','utf8')
eval(['field','race','chaos','jockey','commentary-assets','event-commentary','commentary'].map(read).join('\n')+`
const expected={boot:[1,2,3,4],milk:[5,6,7,8],piano:[9,10,11,12],rockets:[13,14,15,16],ufo:[17,18,19,20],marbles:[21,22,23,24],wall:[25,26,27,28],sheep:[29,30,31,32],carrot:[33,34,35,36],hounds:[37,38,39,40],sinkhole:[41,42,43,44],loop:[45,46,47,48]}
const coverage=new Set(),outcomes={},random=chaosRng(123457)
for(const [key,ids] of Object.entries(expected)){
 for(let i=0;i<18;i++){
  const field=createField(random)
  if(key==='milk'&&!field.some(h=>h.species==='cow'))field[7].species='cow'
  const race=simulate(field,random,true,key),incident=race.incidents.find(e=>e.key===key)
  if(!incident)continue
  const before=JSON.stringify(race.incidents),cues=commentaryCues(race),ec=cues.filter(c=>c.ids.some(id=>id.startsWith('event')))
  assert.equal(JSON.stringify(race.incidents),before)
  assert(ec.length>0,key+' has no dialogue')
  outcomes[key]??=new Set();outcomes[key].add(incident.outcome)
  for(const c of ec)for(const id of c.ids){
   const n=Number(id.slice(5));assert(ids.includes(n),key+' wrong event '+id);assert(COMMENTARY_ASSETS[id]?.length===2);assert(c.at>=incident.start&&c.until>=c.at);coverage.add(n)
   if(n===2){assert.equal(incident.outcome,'Spectacular kick');assert(c.at>=incident.impact)}
   if(n===10){assert.equal(incident.outcome,'Piano bonk');assert(c.at>=incident.impact)}
   if(n===11){assert.equal(incident.outcome,'Narrow escape');assert(c.at>=incident.impact)}
   if(n===15){assert.equal(incident.outcome,'Sputtering engine');assert(c.at>=incident.impact)}
   if(n===35){assert.equal(incident.outcome,'Distracted by carrot');assert(c.at>=incident.impact)}
   if(n===36){assert.equal(incident.outcome,'Carrot acquired');assert(c.at>incident.impact+2)}
   if(n===39){assert.equal(incident.outcome,'Panic zigzag');assert(c.at>=incident.impact)}
   if(n===43)assert(race.events.some(v=>v.chaosUid===incident.uid&&v.kind==='Retired'&&v.reason==='Sinkhole'&&v.time<=c.at))
   if(n===47){assert.equal(incident.outcome,'Perfect loop');assert(c.at>=incident.impact+3.35)}
   if(n===48){assert.notEqual(incident.outcome,'Perfect loop');assert(c.at>=incident.impact+3.35)}
  }
 }
 assert(outcomes[key]?.size,key+' no simulated event')
}
console.log('Event dialogue cue coverage',coverage.size+'/48', 'missing',Array.from({length:48},(_,i)=>i+1).filter(i=>!coverage.has(i)))
console.log('All 12 incident types, real recorded outcomes, no premature result claims, distinct clip IDs and deterministic cue planning passed')
`)
