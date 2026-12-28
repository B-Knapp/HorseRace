const fs=require('node:fs'),assert=require('node:assert/strict'),read=n=>fs.readFileSync('src/'+n+'.js','utf8')
// Minimal DOM contract for exercising the real keyed-row update function.
class Element{
 constructor(){this.children=[];this.parts=new Map;this.attrs={};this.hidden=false;this.textContent='';this.classes=new Set;this.style={setProperty:(k,v)=>this.attrs[k]=v};this.classList={toggle:(k,v)=>v?this.classes.add(k):this.classes.delete(k)}}
 set innerHTML(value){this.html=value;this.parts.clear()}
 get innerHTML(){return this.html||''}
 querySelector(s){if(!this.parts.has(s))this.parts.set(s,new Element);return this.parts.get(s)}
 setAttribute(k,v){this.attrs[k]=v}
 append(n){this.children.push(n)}
 replaceChildren(){this.children=[]}
}
const elements=new Map
const document={getElementById:id=>{if(!elements.has(id))elements.set(id,new Element);return elements.get(id)},createElement:()=>new Element}
eval(['field','race','chaos','jockey','market','hotseat','standings','leaderboard','broadcast'].map(read).join('\n')+`
const session=createSession(['Ben','Guest'],chaosRng(14))
assert(validCountries(session.countries))
assert.equal(new Set(Object.values(session.countries)).size,profileKeys().length)
assert.notDeepEqual(createSession(['Ben'],chaosRng(15)).countries,session.countries)
let stored=JSON.stringify({...session,raceNumber:8,players:[{name:'Ben',balance:4312},{name:'Guest',balance:10000}],countries:undefined}),writes=0
const storage={getItem:()=>stored,setItem:(key,value)=>{stored=value;writes++}}
const migrated=readSession(storage);assert.equal(migrated.players[0].balance,4312);assert.equal(migrated.raceNumber,8);assert.deepEqual(migrated.profiles,session.profiles);assert.deepEqual(migrated.countries,session.countries)
assert.deepEqual(readSession(storage),migrated);assert.equal(writes,1)
const field=assignCountries(createField(chaosRng(21),'none',session.profiles),session.countries)
for(let seed=15;seed<30;seed++){
 const f=assignCountries(createField(chaosRng(seed),'none',session.profiles),session.countries)
 for(const h of f)assert.equal(h.country,session.countries[h.profileKey])
}
const without=field.map(({country,...h})=>h),a=simulate(field,chaosRng(68),true,'none'),b=simulate(without,chaosRng(68),true,'none')
assert.deepEqual(a.rank.map(h=>[h.id,h.time]),b.rank.map(h=>[h.id,h.time]))
assert.deepEqual(a.frames,b.frames);assert.deepEqual(a.events,b.events)
const frame=field.map((h,i)=>({x:100-i*2.4,speed:12,energy:70,state:'Cruising'}))
const row=(f,t=1,rank=[])=>leaderboardOrder(raceStandings(field,f,rank,t),null)
let rows=row(frame)
assert.equal(rows[0].id,0);assert.equal(rows[1].displayGap,'1.0L')
let after=frame.map(h=>({...h}));after[1].x=100.1
assert.equal(leaderboardOrder(raceStandings(field,after,[],1),frame)[0].id,0)
after[1].x=101
let advanced=leaderboardOrder(raceStandings(field,after,[],2),frame)
assert.equal(advanced[0].id,1)
let motion=leaderboardMotion(null,rows,1,true)
motion=leaderboardMotion(motion,advanced,2);assert.equal(motion.moves[1].delta,1);assert.equal(motion.moves[0].delta,-1)
assert.deepEqual(leaderboardMotion(motion,advanced,5).moves,{})
assert.deepEqual(leaderboardMotion(motion,rows,1,true).moves,{})
after[2].state='Retired';after[2].sinkDepth=4.8
const rank=[{id:0,time:40}]
assert.equal(row(after,39,rank).at(-1).displayGap,'DNF')
assert.equal(row(after,39,rank)[0].id,1)
assert.equal(row(after,40,rank)[0].id,0);assert.equal(row(after,40,rank)[0].displayGap,'FIN')
assert.equal(row(after,40,rank).at(-1).id,2)
for(const code of Object.keys(racerCountries))assert(countryFlag(code).includes('aria-label="'+racerCountries[code]+'"'))
const race={rank,events:[],incidents:[],frames:[frame]}
const para=broadcastInfo({phase:0,t:0,field,frame,parade:{id:2,slot:0}})
assert.equal(para.profile.country,field[2].country);assert(para.detail.includes(racerCountries[field[2].country]))
const result=broadcastInfo({phase:2,t:40,field,frame:after,race})
assert.equal(result.rows[0].country,field[0].country)
const overlay=createLeaderboard(),recording={rank:[],frames:Array.from({length:100},()=>frame)}
overlay.update({phase:0,t:0,race:null,field,frame,remaining:0})
assert($('liveLeaderboard').hidden&&$('leaderboardToggle').hidden)
overlay.update({phase:1,t:0,race:recording,field,frame,remaining:1000})
assert($('liveLeaderboard').hidden)
overlay.update({phase:1,t:1,race:recording,field,frame,remaining:0})
const nodes=$('liveLeaderboardRows').children.slice()
assert.equal(nodes.length,8);assert(! $('liveLeaderboard').hidden)
assert(nodes[0].innerHTML.includes('country-flag'))
overlay.update({phase:1,t:2,race:recording,field,frame:after,remaining:0})
assert.deepEqual($('liveLeaderboardRows').children,nodes)
assert.equal(nodes[1].attrs['--row-index'],0)
assert.equal(nodes[1].querySelector('.lb-move').textContent,'▲1')
assert.equal(nodes[2].querySelector('.lb-gap').textContent,'DNF')
$('leaderboardToggle').onclick();assert($('liveLeaderboard').hidden)
$('leaderboardToggle').onclick();assert(!$('liveLeaderboard').hidden)
overlay.update({phase:3,t:1,race:recording,field,frame,remaining:0})
assert.equal($('liveLeaderboardRows').children.length,8)
assert.notEqual($('liveLeaderboardRows').children[0],nodes[0])
assert.equal($('liveLeaderboardRows').children[0].querySelector('.lb-move').textContent,'')
overlay.update({phase:2,t:99,race:recording,field,frame,remaining:0})
assert($('liveLeaderboard').hidden&&$('leaderboardToggle').hidden)
renderBroadcast(para);assert($('tvLower').innerHTML.includes('country-flag'))
renderBroadcast(result);assert($('tvLower').innerHTML.includes('country-flag'))
console.log('Keyed DOM rows, animated position properties, toggle, replay rebuild, parade and results graphics passed')
console.log('Country assignments, session migration, simulation parity, length gaps, stable ties, overtakes, movement expiry, replay reset, finish/DNF order, flags and broadcast identity passed')
`)
