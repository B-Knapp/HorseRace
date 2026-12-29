// Deterministic scene and board tests, no DOM, GL context or network required.
const fs=require('node:fs'),assert=require('node:assert/strict')
const source=['field','race','market','hotseat','venue','scenery','racecourse','runner-motion','park-light','park-buildings','park-staff']
const scripts=source.map(n=>fs.readFileSync('src/'+n+'.js','utf8')).join('\n')
new Function('assert',scripts+String.raw`
const rank=[{name:'One',gate:3,id:0,time:90.084},{name:'Two',gate:4,id:2,time:90.084},{name:'Three',gate:0,id:7,time:119.998}]
const snapshot=JSON.stringify(rank),session=createSession(['A'],()=>.38)
const storage={getItem(){return this.value},setItem(key,v){this.value=v}}
settleSession(session,[null],rank)
session.parkResult=parkResultCard(session.raceNumber,rank)
assert.equal(snapshot,JSON.stringify(rank))
assert.deepEqual(session.parkResult.rows.map(r=>[r.place,r.gate,r.time]),[[1,4,'1:30.08'],[1,5,'1:30.08'],[3,1,'2:00.00']])
assert(saveSession(storage,session))
assert.deepEqual(readSession(storage).parkResult,session.parkResult)
assert(!createSession(['B']).parkResult)
assert.deepEqual(parkResultCard(2,[]).rows,[])
for(const post of parkPosts){
 const [x,z]=track(post.m,post.lane)
 const clearance=Math.hypot(Math.max(0,Math.abs(x)-HALF_STRAIGHT),z)-R
 assert(Math.abs(clearance)>16)
 assert(Math.abs(clearance-post.lane)<1e-6)
}
for(let m=0;m<LAP;m+=.5)for(let l=-8;l<=8;l+=.5){
 assert(courseTurfTint(m,l).every(v=>v>.35&&v<1.3))
}
`)(assert)
console.log('Park results, ties, saved session, trackside clearances and turf colour range passed')
