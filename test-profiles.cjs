const fs=require('node:fs'),assert=require('node:assert/strict'),read=n=>fs.readFileSync('src/'+n+'.js','utf8')
const config=fs.readFileSync('index.html','utf8').match(/<script>(const cowAssetPath=.*?)<\/script>/s)[1]
eval(config+'\n'+['field','race','chaos','jockey','market','hotseat'].map(read).join('\n')+String.raw`
const random=chaosRng(2217),session=createSession(['Ben','Guest'],random)
assert(validProfiles(session.profiles))
assert.equal(new Set(names.map(n=>session.profiles['horse:'+n].style)).size,8)
assert.notDeepEqual(createSession(['Ben','Guest'],random).profiles,session.profiles)
const initialProfiles=JSON.stringify(session.profiles),encounters=new Map(),gates=new Set(),exoticSlots=new Map()
for(let i=0;i<200;i++){
 const field=createField(random,'none',session.profiles)
 for(const h of field){
  assert.deepEqual(h.profile,session.profiles[h.profileKey]);assert.equal(h.style,h.profile.style)
  assert.equal(h.rating,.475+(h.profile.speed/100-.5)*1.65)
  assert.equal(h.corner,h.profile.cornering/100)
  if(h.id===0)gates.add(h.gate)
  if(h.species!=='horse'){const slots=exoticSlots.get(h.species)||new Set();slots.add(h.id);exoticSlots.set(h.species,slots)}
  if(encounters.has(h.profileKey))assert.deepEqual(encounters.get(h.profileKey),h.profile)
  encounters.set(h.profileKey,h.profile)
 }
}
assert.equal(gates.size,8);assert(Array.from(exoticSlots.values()).every(s=>s.size===2))
assert.equal(JSON.stringify(session.profiles),initialProfiles)
let stored=null,writes=0
const storage={getItem:()=>stored,setItem:(key,v)=>{stored=v;writes++}}
saveSession(storage,session);assert.deepEqual(readSession(storage),session);assert.equal(writes,1)
stored=JSON.stringify({raceNumber:12,players:[{name:'Ben',balance:4378},{name:'Guest',balance:19111}]})
const migrated=readSession(storage);assert.equal(migrated.raceNumber,12);assert.deepEqual(migrated.players,[{name:'Ben',balance:4378},{name:'Guest',balance:19111}]);assert(validProfiles(migrated.profiles))
assert.deepEqual(readSession(storage),migrated);assert.equal(writes,2)
// Verify tactics follow the style even when racer numbers disagree.
for(const style of styles)assert.equal(stylePace({style,id:0,x:100,form:.2},120),stylePace({style,id:7,x:100,form:.2},120))
assert(stylePace({style:'Front runner',x:100},100)>stylePace({style:'Closer',x:100},100))
assert(stylePace({style:'Front runner',x:1000},1000)<stylePace({style:'Closer',x:1000},1000))
const f=createField(random,'none',session.profiles),g=f.map(h=>({...h,profile:{...h.profile}}))
const a=simulate(f,chaosRng(122),true,'none'),b=simulate(g,chaosRng(122),false,'none')
assert.deepEqual(a.rank,b.rank);assert.deepEqual(a.events,b.events);assert.equal(JSON.stringify(session.profiles),initialProfiles)
assert(a.rank.every(h=>[h.accelerationStat,h.staminaStat,h.composure,h.agility,h.aggression,h.consistency].every(Number.isFinite)))
// Prove each animal can win with the same competitive profile, gate and seed.
// In a non-special race the species mesh itself is not a performance penalty.
const winning=a.rank[0].id
for(const species of ['horse',...Object.keys(exoticNames)]){
 const variant=f.map(h=>h.id===winning?{...h,species}:h)
 const outcome=simulate(variant,chaosRng(122),false,'none')
 assert.equal(outcome.rank[0].id,winning);assert.equal(outcome.rank[0].species,species)
 assert.deepEqual(outcome.rank.map(h=>[h.id,h.time]),a.rank.map(h=>[h.id,h.time]))
}

console.log('Persistent identity profiles, randomized session styles, rotated species/slots/gates, migration, profile-driven tactics and pricing/playback parity passed.')
`)
