const fs=require('node:fs'),assert=require('node:assert/strict')
const read=n=>fs.readFileSync('src/'+n+'.js','utf8')
for(const n of ['venue','scenery','dust','render','runner','gate'])new Function(read(n))
// Exercise venue geometry, texture generation and the particle buffer without requiring a GPU.
class Vec{constructor(){this.set(0,0,0)}set(x,y,z){this.x=x;this.y=y;this.z=z;return this}}
class Obj{constructor(){this.children=[];this.position=new Vec;this.rotation=new Vec;this.visible=true}add(o){this.children.push(o)}}
class Geo{constructor(...size){this.size=size;this.attributes={}}setAttribute(k,a){this.attributes[k]=a}computeVertexNormals(){}setDrawRange(start,count){this.drawRange={start,count}}}
class Attr{constructor(array,size){this.array=array;this.itemSize=size}setUsage(){}}
class Mesh extends Obj{constructor(geometry,material){super();this.geometry=geometry;this.material=material}}
class Material{constructor(options){Object.assign(this,options)}}
class Texture{constructor(canvas){this.canvas=canvas;this.repeat={set:(x,y)=>{this.x=x;this.y=y}}}}
const T={Mesh,Points:Mesh,PlaneGeometry:Geo,BufferGeometry:Geo,BufferAttribute:Attr,Float32BufferAttribute:Attr,MeshStandardMaterial:Material,MeshBasicMaterial:Material,ShaderMaterial:Material,CanvasTexture:Texture,RepeatWrapping:'repeat',SRGBColorSpace:'srgb',DoubleSide:2,DynamicDrawUsage:35048}
const document={createElement:()=>({getContext:()=>({createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),putImageData(){},beginPath(){},moveTo(){},lineTo(){},stroke(){},strokeRect(){},fillRect(){},fillText(){},save(){},restore(){},translate(){},rotate(){},quadraticCurveTo(){},fill(){},createRadialGradient:(...args)=>{assert.equal(args.length,6);return {addColorStop(){}}}})})}
eval(['field','race','chaos','jockey','venue','scenery','costume','dust'].map(read).join('\n')+`
assert.equal(venueHash(1,2,3),venueHash(1,2,3))
const trees=woodlandLayout();assert.deepEqual(trees,woodlandLayout());assert(trees.length>150&&trees.length<=226)
assert(trees.every(o=>Number.isFinite(o.x+o.z+o.scale)&&o.scale>0))
assert(trees.every(o=>Math.abs(o.x)>85||o.z<=R+26||o.z>=R+53))
assert(Math.abs(tileNoise(.13,.78,17,3)-tileNoise(1.13,.78,17,3))<1e-8)
const s=new Obj(),renderer={capabilities:{getMaxAnisotropy:()=>4}}
const grass=addVenueGround(T,s,renderer)
assert.equal(s.children.length,2)
assert.equal(makeSky(T).canvas.width,1024)
assert.equal(makeFoliageTexture(T).canvas.width,384)
const trackMesh=s.children[1],attrs=trackMesh.geometry.attributes
assert.equal(attrs.position.array.length/3,attrs.uv.array.length/2)
assert.equal(attrs.position.array.length,attrs.color.array.length)
assert(attrs.position.array.every(Number.isFinite))
assert(attrs.color.array.every(x=>x>0&&x<=1.1))
assert.equal(trackMesh.material.map.wrapS,'repeat')
assert.equal(trackMesh.material.map.anisotropy,4)
const fakePart=(g,color,x,y,z,a,b,d)=>{const m=new Mesh(new Geo(a,b,d),new Material({color}));m.position.set(x,y,z);g.add(m);return m}
addVenueDetails(T,s,fakePart)
assert(s.children.length>500)
const before=s.children.length;addCourseLandscaping(T,s,fakePart,grass)
assert(s.children.length>before+100);assert(s.children[before].geometry.attributes.position.array.every(Number.isFinite));assert(s.children[before+1].geometry.attributes.position.array.every(Number.isFinite))
const root=new Obj();assert(addContactShadow(T,root).material.transparent)
let seed=42;const rng=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
const f=createField(rng),race=simulate(f,rng),events=[]
hoofDustEvents(race.frames,10,e=>events.push(e))
assert(events.length>0)
assert(events.every(e=>e.age>=0&&e.age<=DUST_AGE&&Number.isFinite(e.x+e.z+e.yaw)))
const replay=[];hoofDustEvents(race.frames,10,e=>replay.push(e))
assert.deepEqual(replay,events)
const noStart=[];hoofDustEvents(race.frames,0,e=>noStart.push(e));assert.equal(noStart.length,0)
const dust=makeHoofDust(T,s),cam={fov:38}
dust.draw(race.frames,10,cam,880,true)
const g=dust.points.geometry,a=g.attributes,n=g.drawRange.count
assert(n>0&&n<=DUST_CAPACITY)
assert(a.position.array.slice(0,n*3).every(Number.isFinite))
assert(a.dustSize.array.slice(0,n).every(v=>v>0))
assert(a.dustAlpha.array.slice(0,n).every(v=>v>=0&&v<=1))
const pose=a.position.array.slice(0,n*3)
dust.draw(race.frames,25,cam,880,true);dust.draw(race.frames,10,cam,880,true)
assert.deepEqual(a.position.array.slice(0,n*3),pose)
dust.draw(race.frames,10,cam,880,false);assert.equal(g.drawRange.count,0);assert.equal(dust.points.visible,false)
const impact=[];const frames=[[{...race.frames[0][0],fallPose:.4}],[{...race.frames[0][0],fallPose:.6,speed:5}]]
hoofDustEvents(frames,1/15,e=>impact.push(e));assert(impact.some(e=>e.impact))
console.log('Textured track geometry, venue props, contact shadows, '+events.length+' hoof events, '+n+' particles, deterministic replay and impact checks passed')
`)
