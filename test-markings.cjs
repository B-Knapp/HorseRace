const fs=require('node:fs'),assert=require('node:assert/strict')
eval(['field','race','chaos','jockey','hotseat','markings'].map(n=>fs.readFileSync('src/'+n+'.js','utf8')).join('\n')+`
const coats=new Set(),faces=new Set(),legs=new Set()
for(let i=1;i<=80;i++){
 const bank=createProfiles(chaosRng(i)),looks=horseIdentities(bank)
 assert.deepEqual(looks,horseIdentities(JSON.parse(JSON.stringify(bank))))
 assert.equal(new Set(looks.map(m=>m.coat)).size,8)
 for(const m of looks){
  assert.equal(m.legs.length,4);assert(!markingDescription(m).includes('undefined'))
  coats.add(m.coat);faces.add(m.face);m.legs.forEach(v=>legs.add(v))
 }
}
assert.equal(coats.size,12);assert.equal(faces.size,7);assert.equal(legs.size,5)
const session=createSession(['Ben'],chaosRng(2)),field=createField(chaosRng(91),'none',session.profiles)
const dressed=dressHorses(field,session.profiles)
const alt=dressHorses([{...field[7],species:'cow'}],session.profiles)
assert.equal(alt[0].markings,undefined)
const a=simulate(field,chaosRng(123),true,'none'),b=simulate(dressed,chaosRng(123),true,'none')
assert.deepEqual(a.frames,b.frames);assert.deepEqual(a.rank.map(h=>h.time),b.rank.map(h=>h.time))
assert.deepEqual(a.events,b.events)
assert.deepEqual(dressHorses(createField(chaosRng(99),'none',session.profiles),session.profiles)[0].markings,dressed[0].markings)
assert.notDeepEqual(horseIdentities(session.profiles),horseIdentities(createSession(['Ben'],chaosRng(3)).profiles))
console.log('All coats, faces and leg markings covered. Reloads, new sessions, species isolation, frames and finish times passed.')
`)
