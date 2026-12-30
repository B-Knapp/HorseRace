const assert=require('node:assert/strict'),fs=require('node:fs')
const src=name=>fs.readFileSync('src/'+name+'.js','utf8')
for(const n of ['fleet','park-light','park-staff','render'])new Function(src(n))
eval(src('race')+'\n'+src('camera')+`
let count=0
for(const speed of [12,14,15,16,17,18,19,20]){
 const path=Array.from({length:2200},(_,i)=>({aim:i*speed/Hz,position:i*speed/Hz,width:25,lane:0}))
 const end=1500/speed-5
 const plans=[[{kind:'Tracking',start:0,end}],[{kind:'Tracking',start:0,end:17},{kind:'Gait',start:17,end:23},{kind:'Tracking',start:23,end}]]
 for(const plan of plans){
  const shots=courseCoverage(plan,path)
  assert.equal(shots.at(-1).end,end)
  for(const [i,s] of shots.entries()){
   assert.equal(s.start,i?shots[i-1].end:0)
   if(s.kind!=='Infield')continue
   count++
   assert(s.end-s.start>=6&&s.end-s.start<=6.501)
   for(let t=s.start;t<s.end;t+=1/Hz){
    const view=courseCameraSpec(s,path[Math.round(t*Hz)],1.78)
    assert(view.cz < -5 && view.tz < view.cz && Number.isFinite(view.fov))
   }
  }
 }
}
assert(count>0)
console.log(count,'infield shots passed timing and stable clearance checks')
`)
for(const name of ['V36','V37']){
 const data=fs.readFileSync('assets/fleet/'+name+'.bin')
 const n=data.readUInt32LE(),offset=4+12*n
 assert(n>0&&offset<data.length&&(data.length-offset)%6===0)
 for(let i=offset;i<data.length;i+=2)assert(data.readUInt16LE(i)<n)
}
