const fs=require('node:fs'),assert=require('node:assert/strict')
const read=n=>fs.readFileSync('src/'+n+'.js','utf8')
// Optional real Three.js scene test: node test-ufo-visuals.cjs /path/to/three.cjs
const T=process.argv[2]?require(require('node:path').resolve(process.argv[2])):null
eval(['field','race','chaos','runner-motion','chaos-visuals'].map(read).join('\n')+`
const start=12.17,impact=start+1.6,end=start+9
for(const [outcome,hold] of [['Rejected specimen',2.9],['Alien turbo charge',4.2],['Abducted and returned',5.6]]){
 const e={key:'ufo',uid:0,target:0,start,impact,end,outcome},release=impact+hold
 const frames=Array.from({length:40*Hz},(_,k)=>Array.from({length:8},(_,id)=>{
  const t=k/Hz,age=t-impact,abducted=id===0&&age>=0&&age<hold
  return {x:14*(t-(id===0?clamp(age,0,hold):0))-id*2,y:id-3.5,state:abducted?'Abducted':'Cruising',air:abducted?8*Math.min(1,age/1.15,(hold-age)/1.3):0}
 }))
 const race={incidents:[e],frames},saved=JSON.stringify(race)
 const h=t=>{const p=houndRecordedPosition(race,0,t),age=t-impact;return {...p,air:age>=0&&age<hold?8*Math.min(1,age/1.15,(hold-age)/1.3):0,state:age>=0&&age<hold?'Abducted':'Cruising'}}
 const pose=t=>ufoVisualPose(race,e,t,h(t)),runner=t=>ufoRacerPose(race,t,0,h(t))
 assert.equal(ufoVisualTiming(e).hold,hold)
 assert.equal(pose(impact).beamColor,0x89dcff)
 assert(!pose(start+.5).runnerFx)
 assert.equal(ufoRacerPose(race,impact+1,1,h(impact+1)),null)
 assert(Math.abs(runner(release).height)<1e-10)
 assert.equal(runner(end+.1),null)
 assert(Math.abs(pose(release+.001).m-pose(release-.001).m)<.1)
 assert(pose(release+1).height>pose(release).height+10)
 if(outcome==='Rejected specimen'){
  assert(pose(release-.48).eject>.9)
  assert.equal(pose(release-.48).beamColor,0xff6633)
  assert(runner(release-.8).height>h(release-.8).air+2)
  assert(runner(release-.42).pitch<-.15)
 }else if(outcome==='Alien turbo charge'){
  assert.equal(pose(release-.35).beamColor,0x75ff42)
  assert(pose(release+.5).charge>.9)
  assert.equal(pose(release+.5).eject,0)
 }else{
  assert(runner(impact+3).height>7.5)
  assert.equal(pose(release-.35).beamColor,0x89dcff)
 }
 const at=release-.4,first=pose(at);pose(release+1);assert.deepEqual(pose(at),first)
 for(let t=start;t<end;t+=.03){
  assert(Object.values(pose(t)).filter(v=>typeof v==='number').every(Number.isFinite))
  const p=runner(t);if(p)assert(Object.values(p).every(Number.isFinite))
 }
 if(T){
  const scene=new T.Scene(),visuals=makeChaosVisuals(T,scene)
  const prepared=[],camera=new T.PerspectiveCamera()
  visuals.warmUfo({compileAsync(group,cam,target){
   assert.equal(cam,camera);assert.equal(target,scene);assert(!group.visible)
   prepared.push(group)
  }},camera)
  assert.equal(prepared.length,2)
  const meshes=[]
  scene.traverse(o=>{assert(!o.isLight);if(o.isMesh)meshes.push(o.uuid)})
  assert(meshes.length>0)
  const draw=t=>visuals.draw(race,t,[h(t)],[])
  draw(start+.8);assert.equal(scene.children.length,2)
  const [fx,ship]=scene.children;assert(!fx.visible&&ship.visible)
  draw(release-.25);assert.equal(fx.visible,outcome!=='Abducted and returned')
  draw(release+.5);assert.equal(fx.visible,outcome==='Alien turbo charge')
  scene.traverse(obj=>assert([...obj.position.toArray(),...obj.scale.toArray(),...obj.quaternion.toArray()].every(Number.isFinite)))
  draw(end+.1);assert(!fx.visible&&!ship.visible)
  visuals.draw({...race,incidents:[{...e,uid:4}]},start+.8,[h(start+.8)],[])
  const seen=[]
  scene.traverse(o=>{assert(!o.isLight);if(o.isMesh)seen.push(o.uuid)})
  assert.deepEqual(seen,meshes)
  assert(ship.visible&&!fx.visible)
  draw(start+.8);assert(!fx.visible&&ship.visible)
 }
 assert.equal(JSON.stringify(race),saved)
}
console.log('Three UFO outcome timelines, exact release, deterministic replay and unchanged recorded race'+(T?', real Three.js scene and effect cleanup':'')+' passed')
`)
