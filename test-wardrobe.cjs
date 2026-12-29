const fs=require('node:fs'),assert=require('node:assert/strict'),read=n=>fs.readFileSync('src/'+n+'.js','utf8')
eval(['field','market','race','chaos','jockey','standings','camera','broadcast','runner-motion','presentation','wardrobe','runner'].map(read).join('\n')+`
assert.deepEqual(CHAOS_CATEGORIES,['Global','Singular','Cosmetic','Costumes'])
for(const key of Object.keys(costumeDefinitions)){assert.equal(chaosDefinitions[key].category,'Costumes');assert(!isRaceIncident(key));assert.equal(costumePreview('?costume='+key),key);assert.deepEqual(chaosSchedule(chaosRng(42),key),chaosSchedule(chaosRng(42),null))}
assert.equal(costumePreview('?costume=hat'),'hat')
assert.equal(costumePreview('?incident=hat'),'hat')
assert.equal(costumePreview('?incident=hat&costume=none'),'none')
assert.equal(costumePreview('?animal=costume'),null)
assert.equal(costumePreview('?incident=boot&costume=hat'),'hat')
assert.deepEqual(chaosSchedule(chaosRng(42),'hat'),chaosSchedule(chaosRng(42),null))
let hats=0,extraSlots=0,extras=0,targets=new Set(),distribution=Object.fromEntries(Object.keys(costumeDefinitions).map(key=>[key,0]))
assert.equal(Object.keys(distribution).length,14)
for(let seed=1;seed<=1000;seed++){
 const a=chaosRng(seed*98761),b=chaosRng(seed*98761),f=createField(a),plain=createField(b,'none')
 assert.equal(a(),b(),'Wardrobe must not consume any field random draws')
 assert.deepEqual(f.map(({costume,...h})=>h),plain.map(({costume,...h})=>h))
 const selected=f.filter(h=>h.costume)
 const eligible=f.filter(h=>h.species==='horse').length
 assert(selected.length>=Math.min(2,eligible))
 assert.equal(new Set(selected.map(h=>h.costume)).size,selected.length)
 assert(plain.every(h=>!h.costume))
 extraSlots+=Math.max(0,eligible-2);extras+=Math.max(0,selected.length-2)
 price(f);price(plain);assert.deepEqual(f.map(h=>h.odds),plain.map(h=>h.odds))
 assert.deepEqual(f,assignWardrobe(f,null),'Wardrobe stays fixed')
 hats+=selected.length;for(const h of selected){targets.add(h.id);distribution[h.costume]++;assert.equal(h.species,'horse')}
 const p=chaosSchedule(chaosRng(seed),null,f)
 assert(p.items.every(e=>isRaceIncident(e.key)))
}
assert(Math.abs(extras/extraSlots-.20)<.025&&targets.size===8)
assert(Object.values(distribution).every(n=>n>0))
for(const count of [0,1,2]){
 const tiny=createField(chaosRng(42),'none').slice(0,count).map(h=>({...h,species:'horse'}))
 assert.equal(assignWardrobe(tiny).filter(h=>h.costume).length,count)
}
console.log('Extra costume rate',extras/extraSlots)
const original=createField(chaosRng(25),'none'),dressed=assignWardrobe(original,'hat'),id=dressed.find(h=>h.costume==='hat').id
const bare=simulate(original,chaosRng(77),true,'boot'),race=simulate(dressed,chaosRng(77),true,'boot'),fast=simulate(dressed,chaosRng(77),false,'boot')
assert.deepEqual(bare.rank,race.rank);assert.deepEqual(bare.frames,race.frames);assert.deepEqual(bare.events,race.events);assert.deepEqual(bare.incidents,race.incidents)
assert.deepEqual(race.costumes,fast.costumes);assert.equal(race.costumes[id],'hat')
assert.deepEqual(broadcastPlan(bare),broadcastPlan(race))
for(const key of Object.keys(costumeDefinitions)){
 const field=original.map((h,i)=>i>=6?{...h,species:'cow'}:h),dressed=assignWardrobe(field,key),chosen=dressed.find(h=>h.costume===key)
 assert(chosen&&chosen.species==='horse');assert(dressed.filter(h=>h.costume).length>=2)
 const baseline=simulate(field,chaosRng(77),true,'boot'),costumed=simulate(dressed,chaosRng(77),true,'boot')
 assert.deepEqual(baseline.frames,costumed.frames);assert.deepEqual(baseline.rank,costumed.rank);assert.deepEqual(baseline.events,costumed.events)
 assert.equal(costumed.costumes[chosen.id],key)
 const intro=paradeAt(dressed,chosen.gate*PARADE_SLOT_MS+10)
 assert(broadcastInfo({phase:0,t:0,race:null,field:dressed,frame:initial(dressed),number:1,parade:intro}).detail.includes(costumeLabel(key)))
}
for(let t=0;t<30;t+=.01){const values=policeLightLevels(t);assert(values.every(v=>v>=.149&&v<=1.801));assert(Math.abs(values[0]+values[1]-1.95)<1e-9);assert.deepEqual(values,policeLightLevels(t))}
assert.notDeepEqual(policeLightLevels(0),policeLightLevels(.25))
const parade=paradeAt(dressed,(dressed[id].gate+.5)*PARADE_SLOT_MS)
assert.equal(parade.id,id);assert(parade.tallWardrobe)
const plain=dressed.find(h=>!h.costume);assert(!paradeAt(dressed,(plain.gate+.5)*PARADE_SLOT_MS).tallWardrobe,'Only the featured costume needs expanded framing')
const info=broadcastInfo({phase:0,t:0,race:null,field:dressed,frame:initial(dressed),number:1,parade})
assert(info.detail.includes('Black Tie'))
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
console.log('Costumes: '+hats+'/1000 fields '+JSON.stringify(distribution)+', all fourteen preview URLs, horse-only paired outfits, unchanged physics, replay persistence, photo-layer attachments and deterministic police flashes passed')
`)
