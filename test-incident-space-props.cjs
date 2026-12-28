const fs=require('node:fs'), assert=require('node:assert/strict'), path=require('node:path')
const code=fs.readFileSync(path.join(__dirname,'src/incident-space-props.js'),'utf8')
const functions=eval(code+'\n({makeIncidentSaucer,makeIncidentToyRocket})')
class Group{
 constructor(){this.children=[];this.position={x:0,y:0,z:0};this.rotation={x:0,y:0,z:0};this.scale={x:1,y:1,z:1,set(x,y,z){Object.assign(this,{x,y,z})}}}
 add(child){this.children.push(child)}
 clone(){return new Group()}
}
function glb(name){
 const b=fs.readFileSync(path.join(__dirname,'assets/incident/space',name))
 assert.equal(b.toString('ascii',0,4),'glTF');assert.equal(b.readUInt32LE(4),2);assert.equal(b.readUInt32LE(8),b.length)
 const n=b.readUInt32LE(12),json=JSON.parse(b.subarray(20,20+n))
 for(const v of json.bufferViews)assert(v.byteOffset+v.byteLength<=json.buffers[v.buffer].byteLength)
 const count=json.meshes.flatMap(m=>m.primitives).reduce((n,p)=>n+json.accessors[p.indices].count/3,0)
 return {json,count}
}
const u=glb('retro-saucer.glb'),r=glb('tin-toy-rocket.glb')
assert.equal(u.count,10286);assert.equal(r.count,9871)
assert(!u.json.nodes.some(n=>n.name?.startsWith('ufo_leg')||n.name==='ufo_emitter_glow'))
const T={Group},pack={saucer:new Group(),toyRocket:new Group()}
const saucer=functions.makeIncidentSaucer(T,pack),left=functions.makeIncidentToyRocket(T,pack,-1),right=functions.makeIncidentToyRocket(T,pack,1)
assert.equal(saucer.children.length,1)
assert.equal(left.rotation.x,Math.PI);assert.equal(right.rotation.x,0)
assert.notEqual(left.children[0],right.children[0])
const body=u.json.meshes.find(m=>m.name==='ufo_body'),a=u.json.accessors[body.primitives[0].attributes.POSITION],f=saucer.children[0]
assert(Math.abs(a.max[0]*f.scale.x-3.6)<.0001&&Math.abs(a.min[1]*f.scale.y+f.position.y+.79)<.001)
const toy=r.json.accessors[r.json.meshes[0].primitives[0].attributes.POSITION],g=right.children[0]
assert(Math.abs(toy.max[1]*g.scale.y+g.position.x-1.07)<.001&&Math.abs(toy.min[1]*g.scale.y+g.position.x+.79)<.001)
assert.equal(g.rotation.z,-Math.PI/2)
assert.equal(functions.makeIncidentSaucer(T,null),null);assert.equal(functions.makeIncidentToyRocket(T,null),null)
console.log('Incident saucer and tin toy asset, transforms and fallback checks passed')
