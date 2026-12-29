const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict')
const html=fs.readFileSync('costume-lab.html','utf8')
for(const [,path] of html.matchAll(/(?:href|src)="((?:assets|src)\/[^"?]+)/g))assert(fs.existsSync(path),path)
const scripts=Array.from(html.matchAll(/<script src="(src\/[\w-]+\.js)/g),m=>m[1])
assert.equal(scripts.at(-1),'src/costume-lab.js')
assert(!scripts.includes('src/game.js'))
const read=path=>fs.readFileSync(path,'utf8')
const source=scripts.slice(0,-1).map(read).join('\n')
const controls=[...read(scripts.at(-1)).matchAll(/\$\('([\w-]+)'\)/g)].map(m=>m[1])
for(const id of controls)assert(html.includes('id="'+id+'"'),id)
const storage=new Map([['race','unchanged']])
vm.runInNewContext(source+`
 const store={setItem:(k,v)=>storage.set(k,v),getItem:k=>storage.get(k)}
 const outfits=new Map(wardrobeExamples)
 writeWardrobe(store,outfits)
 const restored=readWardrobe(store)
 assert.deepEqual(restored,outfits)
 for(const [title,outfit] of outfits){
  const url=new URL(wardrobeLink('https://example.org/costume-lab.html?v=0.45.0',outfit))
  assert.deepEqual(normalizeWardrobe(Object.fromEntries(new URLSearchParams(url.hash.slice(1)))),outfit)
  for(const [slot,choices] of Object.entries(wardrobeChoices)){
   assert(Object.hasOwn(choices,outfit[slot]),title+' '+slot)
   for(const value of Object.keys(choices))assert.equal(normalizeWardrobe({[slot]:value})[slot],value)
  }
 }
 assert.deepEqual(normalizeWardrobe({primary:'#bad',coat:8,shape:'constructor',torso:'__proto__',extra:'no'}),{...wardrobeBase})
 assert.equal(storage.get('race'),'unchanged')
 assert.equal(storage.size,2)
 storage.set(wardrobeStorageKey,'_garbage_')
 assert.equal(readWardrobe(store).size,0)
 console.log('Costume Lab script compatibility, UI references, slots, presets and links passed.')
`,{URL,URLSearchParams,assert,storage,console})
