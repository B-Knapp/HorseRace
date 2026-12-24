const fs=require('node:fs'),assert=require('node:assert/strict')
const b=fs.readFileSync('assets/camel.glb'),g=JSON.parse(b.subarray(20,20+b.readUInt32LE(12)))
assert.equal(b.toString('ascii',0,4),'glTF');assert.equal(b.readUInt32LE(8),b.length)
assert.equal(g.skins[0].joints.length,66)
for(const n of ['spine2','jaw','frontUpr.L','frontUpr.R','frontLwr.L','frontLwr.R'])assert(g.nodes.some(x=>x.name===n),n)
for(const n of ['Idle','Walk','Gallop'])assert(g.animations.some(a=>a.name===n&&a.channels.length>0),n)
assert(g.meshes.reduce((t,m)=>t+m.primitives.reduce((n,p)=>n+g.accessors[p.indices].count/3,0),0)<=20000)
console.log('Optimized browser camel: skin, attachment bones and gait clips verified')
eval("const cowAssetPath='cow.glb',camelAssetPath='camel.glb';\n"+['field','race','jockey','market'].map(n=>fs.readFileSync('src/'+n+'.js','utf8')).join('\n')+`
let seed=86493,random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
const entries={horse:0,cow:0,camel:0},wins={horse:0,cow:0,camel:0},mixes=new Set()
for(let i=0;i<80;i++){
 const f=createField(random)
 assert.equal(f.length,8);assert.equal(new Set(f.map(h=>h.gate)).size,8);assert.equal(new Set(f.map(h=>h.name)).size,8)
 assert(f.filter(h=>h.species!=='horse').length>=1&&f.filter(h=>h.species!=='horse').length<=2)
 for(const h of f){entries[h.species]++;if(h.species!=='horse')assert(h.id>=6)}
 mixes.add(f.slice(6).map(h=>h.species).join('/'))
 const r=simulate(f,random,false)
 assert(r.rank.length>=3);assert(!r.events.some(e=>e.time===TIME_LIMIT))
 wins[f[r.rank[0].id].species]++
}
assert(mixes.size>=5)
assert(wins.camel>0&&wins.cow>0&&wins.horse>0)
console.log('80 mixed-field simulations', {entries,wins,rosters:[...mixes]})
`)
