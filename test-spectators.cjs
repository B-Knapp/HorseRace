const fs=require('node:fs'),assert=require('node:assert/strict'),zlib=require('node:zlib')
const read=n=>fs.readFileSync('src/'+n+'.js','utf8')
for(const n of ['spectators','render','racecourse'])new Function(read(n))
const folder='assets/spectators/',meta=JSON.parse(fs.readFileSync(folder+'manifest.json'))
const raw=zlib.gunzipSync(Buffer.concat(meta.parts.map(p=>fs.readFileSync(folder+p))))
assert.equal(raw.length,meta.bytes);assert(meta.compressedBytes<200*1024)
assert.equal(Object.keys(meta.models).length,6)
for(const [name,m] of Object.entries(meta.models)){
 assert(m.vertices>250&&m.vertices<4000)
 assert(m.indices===3*m.triangles)
 assert(m.triangles<(name.endsWith('-standing')?6000:1100))
 const p=new Int16Array(raw.buffer,raw.byteOffset+m.position,m.vertices*3),q=new Int16Array(raw.buffer,raw.byteOffset+m.cheerPosition,m.vertices*3)
 let ymin=Infinity,ymax=-Infinity,move=0
 for(let i=0;i<m.vertices;i++){
  ymin=Math.min(ymin,p[i*3+1]);ymax=Math.max(ymax,p[i*3+1])
  move=Math.max(move,Math.hypot(p[i*3]-q[i*3],p[i*3+1]-q[i*3+1],p[i*3+2]-q[i*3+2]))
 }
 assert(ymin>=-1&&ymin<=10);assert(ymax/10000>1.05&&ymax/10000<1.9)
 assert(move>1000&&move<10000,'cheering motion bounded and meaningful')
 const indices=new Uint16Array(raw.buffer,raw.byteOffset+m.index,m.indices)
 assert(indices.every(x=>x<m.vertices))
 assert(new Uint8Array(raw.buffer,raw.byteOffset+m.region,m.vertices).every(x=>x<=5))
}
eval(['field','race','venue','racecourse','presentation','spectators'].map(read).join('\n')+`
assert(spectatorEnabled(''));assert(!spectatorEnabled('?crowd=classic'))
const plan=spectatorPlan();assert.equal(plan.near.length,78);assert(plan.seats.length>850)
assert.deepEqual(plan,spectatorPlan())
assert(plan.near.every(p=>p.zone==='rail'?p.z>R+12:p.z<R-12))
assert(plan.near.filter(p=>p.zone==='parade').every(p=>p.z<R-25.05))
assert(plan.seats.every(p=>p.z>R+34))
assert([...plan.near,...plan.seats].every(p=>meta.models[p.model]))
assert(plan.near.filter(p=>p.zone==='rail').every(p=>p.model.endsWith('-low')))
assert(plan.near.filter(p=>p.zone!=='rail').every(p=>p.model.endsWith('-standing')))
let low=0,high=0
for(let t=1;t<20;t+=.1)for(const p of plan.near){
 const a=spectatorMotion(p,t,.1),b=spectatorMotion(p,t,.95);assert(a>=0&&a<=1&&b>=0&&b<=1);low+=a;high+=b
}
assert(high>low*2)
console.log('Spectators: six valid mesh variants, seated/standing placement, LOD, deterministic appearance, animated cheering, pack budget OK')
`)
assert(/ITRF [0-9]+[.][0-9]+[.][0-9]+-dev/.test(fs.readFileSync('index.html','utf8')))
