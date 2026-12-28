const assert=require('node:assert/strict'),fs=require('node:fs')
const code=fs.readFileSync('src/costume.js','utf8')
eval(code+`
const idle=costumeGait(0,0,0),running=costumeGait(.4*Math.PI*2,1,0)
assert.equal(idle.length,4)
assert(running.some(p=>p.stance)&&running.some(p=>!p.stance))
let stanceCounts=Array(4).fill(0),min=Array(4).fill(Infinity),max=Array(4).fill(-Infinity)
for(let i=0;i<=200;i++){
 const phase=i/200*Math.PI*2
 const g=costumeGait(phase,1,0)
 assert.deepEqual(g,costumeGait(phase,1,0))
 g.forEach((p,j)=>{
  assert(p.hip.concat(p.knee,p.ankle).every(Number.isFinite))
  assert(p.knee[0]>(p.hip[0]+p.ankle[0])/2)
  assert(p.ankle[1]>=.105)
  assert(Math.abs(Math.hypot(p.knee[0]-p.hip[0],p.knee[1]-p.hip[1])-.485)<.04)
  if(p.stance){stanceCounts[j]++;assert.equal(p.ankle[1],.105)}
  min[j]=Math.min(min[j],p.ankle[0]);max[j]=Math.max(max[j],p.ankle[0])
 })
}
assert(stanceCounts.every(n=>n>=100&&n<=110))
assert(max.every((v,i)=>v-min[i]>.90))
assert.notEqual(running[0].ankle[1],running[2].ankle[1])
assert.equal(costumePhase(0,1),Math.PI*2*.65)
const pulled=costumeGait(1,1,0,0,{gap:1.2,drag:1,scramble:0,amount:1,beat:3})
assert(pulled.slice(2).every(p=>!p.stance&&p.ankle[1]>.45&&p.ankle[0]<p.hip[0]-.6))
assert(pulled[0].hip[0]-pulled[2].hip[0]>2.4)
console.log('Four human legs, independent performer timing, planted stance, knee bend and deterministic poses passed')
`)
