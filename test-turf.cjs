// No WebGL required. Run with Three r160 installed or THREE_PATH set to its CommonJS build.
const fs=require('node:fs'),assert=require('node:assert/strict')
const T=require(process.env.THREE_PATH||'three')
const document={createElement:()=>({getContext:()=>new Proxy({createRadialGradient:()=>({addColorStop(){}})},{get:(o,k)=>o[k]||(()=>{})})})}
const code=['race','runner-motion','scenery','venue','dust','turf'].map(n=>fs.readFileSync('src/'+n+'.js','utf8')).join('\n')
const scene=new T.Scene()
const turf=eval(code+'\nmakeTurfDamage(T,scene)')
const [spray,...marks]=scene.children[0].children
const counts=()=>marks.map(p=>p.count)
const race={incidents:[{key:'boot',x:5,lane:0,impact:1}]}
const feet=[0,1,2,3].map(i=>new T.Vector3(i,.03,2))
const actor={root:new T.Group(),turfFeet:()=>feet}
function tick(time,extra={},live=true){
 actor.root.position.x=time*15
 turf.begin(race,time,live)
 turf.sample(0,{speed:15,cycle:time*10,fallPose:0,...extra},actor,false)
 turf.draw()
}
tick(.1)
assert.equal(marks[0].count+marks[1].count,4)
const first=counts()
tick(.2);assert.deepEqual(counts(),first)
tick(.4,{stunt:{key:'9.1',amount:1}})
tick(.7,{helicopter:{height:1}})
assert.deepEqual(counts(),first)
tick(1,{kangaroo:{dance:1}})
assert.equal(marks[1].count,first[1]+4)
assert.equal(marks[3].count,1)
assert(spray.children.every(m=>m.count>0))
const debris=spray.children.map(m=>m.instanceMatrix.array.slice(0,m.count*16))
tick(1.1,{tumbleweed:{amount:1}})
tick(1.2,{tumbleweed:{amount:1}})
assert.equal(marks[2].count,1)
tick(1.3,{fallPose:.6})
assert.equal(marks[1].count,first[1]+5)
tick(3,{},false)
const final=counts();assert(final[4]>0)
tick(.2,{},false);assert.deepEqual(counts(),first)
tick(1,{},false)
spray.children.forEach((m,i)=>assert.deepEqual(m.instanceMatrix.array.slice(0,m.count*16),debris[i]))
tick(3,{},false);assert.deepEqual(counts(),final)
turf.begin({},0,true);turf.draw();assert.deepEqual(counts(),[0,0,0,0,0])
console.log('Contact, flight, landing, boot, roll, fall, debris, replay and race reset passed')
