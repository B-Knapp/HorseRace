// Run with real Three.js r160 package path (headless image canvas recorder).
const fs=require('node:fs'),assert=require('node:assert/strict')
const path=require('node:path'),T=require(path.resolve(process.argv[2]||'node_modules/three/build/three.cjs'))
const logs=[]
const document={createElement:()=>({width:0,height:0,getContext:()=>({
 fillStyle:'',paths:[],fillRect(...a){logs.push(['rect',this.fillStyle,...a])},beginPath(){this.parts=[]},
 moveTo(...a){this.parts.push(a)},lineTo(...a){this.parts.push(a)},closePath(){},fill(){logs.push(['path',this.fillStyle,this.parts])},
 createRadialGradient(){return {addColorStop(){}}}
})})}
const js=n=>fs.readFileSync('src/'+n+'.js','utf8')
const api=new Function('T','document',js('incident-wall')+';return {makeIncidentPaintedWall,poseIncidentWallDebris,wallHolePoints,wallPixel,wallContactLanes,wallInside};')(T,document)
const pack=Object.fromEntries(['front','rear','brick','brick-normal','brick-rough'].map(n=>[n,new T.Texture({width:n==='front'||n==='rear'?2048:512,height:n==='front'||n==='rear'?704:512})]))
const w=api.makeIncidentPaintedWall(T,pack)
assert(w&&w.faces.length===2&&w.sprays.length===8)
const a=w.faces[0],b=w.faces[1]
assert.equal(a.material.side,T.FrontSide);assert.equal(b.material.side,T.FrontSide)
assert.equal(a.rotation.y,-Math.PI/2);assert.equal(b.rotation.y,Math.PI/2)
assert.equal(a.material.alphaMap.source,b.material.alphaMap.source);assert.equal(a.material.alphaMap.repeat.x,-1)
assert.equal(a.material.alphaMap.image.width,1024)
assert(a.position.x<0&&b.position.x>0)
assert.equal(w.edgeGeometry.drawRange.count,0)
const contacts={0:{start:5,lane:-1.2},1:{start:5.4,lane:.3},2:{start:7.2,lane:4}}
const initialVersion=w.maskTexture.version
w.punch(contacts,4.99);assert.equal(w.maskTexture.version,initialVersion)
w.punch(contacts,5.1);assert(w.edgeGeometry.drawRange.count>0)
assert.equal(w.maskTexture.version,initialVersion+1)
const first=w.edgeGeometry.drawRange.count
const pos=w.edgeGeometry.attributes.position.array.slice(0,first*3)
assert(pos.every(Number.isFinite))
w.punch(contacts,5.3);assert.equal(w.maskTexture.version,initialVersion+1)
w.punch(contacts,5.5);assert(w.edgeGeometry.drawRange.count>first)
assert.equal(w.maskTexture.version,initialVersion+2)
w.punch(contacts,8);assert.equal(w.maskTexture.version,initialVersion+3)
w.punch(contacts,5.1);assert.deepEqual(w.edgeGeometry.attributes.position.array.slice(0,first*3),pos)
w.punch(contacts,0);assert.equal(w.edgeGeometry.drawRange.count,0)
assert.deepEqual(api.wallPixel(-7,0),[2048,704]);assert.deepEqual(api.wallPixel(7,4.8),[0,0])
assert(api.wallInside([-1.2,2.1],api.wallHolePoints(-1.2)))
assert(!api.wallInside([5,2.1],api.wallHolePoints(-1.2)))
const snapshot=()=>{
 const vals=[];w.group.traverseVisible(o=>{vals.push(...o.position.toArray(),...o.rotation.toArray().slice(0,3),...o.scale.toArray())});return vals
}
api.poseIncidentWallDebris(w,contacts,5.2)
assert(w.sprays[0].actor.visible&&!w.sprays[1].actor.visible)
const snap=snapshot()
api.poseIncidentWallDebris(w,contacts,8);api.poseIncidentWallDebris(w,contacts,5.2)
assert.deepEqual(snapshot(),snap)
assert(snap.every(Number.isFinite))
api.poseIncidentWallDebris(w,contacts,9);assert(w.sprays.every(s=>!s.actor.visible))
assert.equal(api.makeIncidentPaintedWall(T,null),null)
// Full renderer integration: real Three scene, recorded wall timing & same
// pack. Mock canvas only; ensure the cached wall appears, punches, and seeks.
const full=new Function('T','document', ['field','race','chaos','runner-motion','incident-wall','chaos-visuals'].map(js).join('\n')+';return {makeChaosVisuals};')(T,document)
const scene=new T.Scene(),visuals=full.makeChaosVisuals(T,scene,null,null,{wall:pack})
const group=scene.getObjectByName('Incident: wall')
assert(group&&!group.visible)
const e={key:'wall',uid:0,target:null,start:1,end:12,x:300,contacts};const race={incidents:[e]},before=JSON.stringify(race)
visuals.draw(race,5.5,[],[]);assert(group.visible)
const actual=group.getObjectByName('Exposed brick depth');assert(actual.geometry.drawRange.count>0)
visuals.draw(race,2,[],[]);assert.equal(actual.geometry.drawRange.count,0)
visuals.draw(race,12.1,[],[]);assert(!group.visible);assert.equal(JSON.stringify(race),before)
let warm=0,tex=0;visuals.warmIncidents({initTexture(){tex++},compileAsync(){warm++;return Promise.resolve()}},new T.PerspectiveCamera())
assert(warm===1&&tex>=5)
console.log('Painted wall front/rear, shared alpha mask, 3D edge depth, overlapping holes, deterministic debris/replay, reset and prewarm passed')
