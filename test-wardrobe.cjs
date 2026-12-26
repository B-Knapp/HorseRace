const fs=require('node:fs'),assert=require('node:assert/strict'),read=n=>fs.readFileSync('src/'+n+'.js','utf8')
eval(['field','race','chaos','jockey','standings','camera','broadcast','runner-motion','presentation','runner'].map(read).join('\n')+`
assert.deepEqual(CHAOS_CATEGORIES,['Global','Singular','Cosmetic','Costumes'])
assert.equal(chaosDefinitions.hat.category,'Costumes')
assert(!isRaceIncident('hat'))
assert.equal(costumePreview('?costume=hat'),'hat')
assert.equal(costumePreview('?incident=hat'),'hat')
assert.equal(costumePreview('?incident=hat&costume=none'),'none')
assert.equal(costumePreview('?animal=costume'),null)
assert.equal(costumePreview('?incident=boot&costume=hat'),'hat')
assert.deepEqual(chaosSchedule(chaosRng(42),'hat'),chaosSchedule(chaosRng(42),null))
let hats=0,targets=new Set()
for(let seed=1;seed<=1000;seed++){
 const a=chaosRng(seed*98761),b=chaosRng(seed*98761),f=createField(a),plain=createField(b,'none')
 assert.equal(a(),b(),'Wardrobe must not consume any field random draws')
 assert.deepEqual(f.map(({costume,...h})=>h),plain.map(({costume,...h})=>h))
 const selected=f.filter(h=>h.costume)
 assert(selected.length<=1)
 assert.deepEqual(f,assignWardrobe(f,null),'Wardrobe stays fixed')
 hats+=selected.length;if(selected.length)targets.add(selected[0].id)
 const p=chaosSchedule(chaosRng(seed),null,f)
 assert(!p.items.some(e=>e.key==='hat'))
}
assert(hats>140&&hats<260&&targets.size===8)
const original=createField(chaosRng(25),'none'),dressed=assignWardrobe(original,'hat'),id=dressed.find(h=>h.costume==='hat').id
const bare=simulate(original,chaosRng(77),true,'boot'),race=simulate(dressed,chaosRng(77),true,'boot'),fast=simulate(dressed,chaosRng(77),false,'boot')
assert.deepEqual(bare.rank,race.rank);assert.deepEqual(bare.frames,race.frames);assert.deepEqual(bare.events,race.events);assert.deepEqual(bare.incidents,race.incidents)
assert.deepEqual(race.costumes,fast.costumes);assert.equal(race.costumes[id],'hat')
assert.deepEqual(broadcastPlan(bare),broadcastPlan(race))
const parade=paradeAt(dressed,(dressed[id].gate+.5)*PARADE_SLOT_MS)
assert.equal(parade.id,id);assert(parade.tallWardrobe)
const plain=dressed.find(h=>!h.costume);assert(!paradeAt(dressed,(plain.gate+.5)*PARADE_SLOT_MS).tallWardrobe,'Only the featured costume needs expanded framing')
const info=broadcastInfo({phase:0,t:0,race:null,field:dressed,frame:initial(dressed),number:1,parade})
assert(info.detail.includes('Enormous top hat'))
// Minimal scene graph: the accessory is actually parented to the head and
// therefore follows it in every stage and both the live scene and photo scene.
class Q{copy(){return this}invert(){return this}}
class V{set(...v){this.v=v;return this}applyQuaternion(){return this}}
class Group{constructor(){this.children=[];this.quaternion=new Q;this.position=new V;this.layers={mask:1,enable(n){this.mask|=1<<n}};this.visible=true}add(o){this.children.push(o);o.parent=this}traverse(fn){fn(this);this.children.forEach(o=>o.traverse(fn))}}
class Mesh extends Group{constructor(geometry,material){super();this.geometry=geometry;this.material=material}}
class Geo{constructor(...args){this.args=args}}
const T={Group,Mesh,CylinderGeometry:Geo,MeshStandardMaterial:Geo},head=new Group(),jockey={bones:{Head:head},rest:{Head:{q:new Q}}}
const wardrobe=makeJockeyWardrobe(T,jockey)
wardrobe.equip('hat');const hat=head.children[0];assert.equal(hat.parent,head);assert.equal(hat.children.length,4);assert(hat.visible)
hat.traverse(o=>assert(o.layers.mask&2))
wardrobe.equip('hat');assert.equal(head.children.length,1)
wardrobe.equip(null);assert(!hat.visible)
wardrobe.equip('hat');assert(hat.visible)
const backup=new Group();makeJockeyWardrobe(T,{helmet:backup}).equip('hat');assert.equal(backup.children.length,1)
const renderer=read('render')
assert(renderer.includes('active.setCostume(race?.costumes?race.costumes[i]:field[i].costume)'))
assert(!read('chaos-visuals').includes("key==='hat'"),'Timed renderer no longer controls the top hat')
console.log('Costumes: '+hats+'/1000 random fields, every runner eligible, both preview URLs, identical physics and cameras, recorded wardrobe and photo-layer head attachment passed')
`)
