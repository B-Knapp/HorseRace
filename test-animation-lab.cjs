const assert=require('node:assert/strict'),fs=require('node:fs')
const source=fs.readFileSync('src/render.js','utf8')
const controls=source.slice(source.indexOf(' let inspect='),source.indexOf(' let canvas=r.domElement'))
const camera=source.slice(source.indexOf(' if(preview){\n  const incident'),source.indexOf(' chaosVisuals.draw'))
for(const search of ['', '?lab=rear']){
 const nodes={},$=id=>nodes[id]??={classList:{toggle(k,v){this[k]=v}},after(...items){this.items=items}}
 const document={createElement:()=>({setAttribute(k,v){this[k]=v},append(){}})}
 const location={search},motionPreviews=Array.from({length:19},(_,i)=>[String(i)])
 let phase=0
 eval(controls+`
 const [button,selector,speed]=$('angle').items
 assert.equal(selector.hidden,!search)
 if(!search)button.onclick()
 assert.equal(selector.hidden,false)
 assert.equal(speed.hidden,false)
 assert.equal($('broadcastScreen').classList.lab,true)
 assert.equal(selector.value,'12')
 const targets=[],cam={position:{set(){}},aspect:2,lookAt(...args){targets.push(args)},updateProjectionMatrix(){}}
 const field=[{}],choice=0,preview=inspect
 `+camera+`
 assert.deepEqual(targets,[[0,1.83,0]])
 button.onclick()
 assert.equal(selector.hidden,true)
 assert.equal($('angle').hidden,false)
 assert.equal($('broadcastScreen').classList.lab,false)
 phase=1
 button.onclick()
 assert.equal(inspect,false)
 `)
}
console.log('Lab button, direct link, rear framing, exit and race lock passed')
