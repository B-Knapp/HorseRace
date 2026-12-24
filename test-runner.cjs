const fs=require('node:fs'),assert=require('node:assert/strict')
const src=fs.readFileSync('src/runner-data.js','utf8')
const data=require('node:zlib').gunzipSync(Buffer.from(src.split("'")[1],'base64'))
assert.equal(data.toString('ascii',0,4),'glTF')
assert.equal(data.length,data.readUInt32LE(8))
const g=JSON.parse(data.subarray(20,20+data.readUInt32LE(12)))
for(const name of ['Head','Torso2'])assert(g.nodes.some(n=>n.name===name))
for(const view of g.bufferViews)assert(view.byteOffset+view.byteLength<=g.buffers[0].byteLength)
for(const name of ['Idle','Gallop','Walk','Idle_HitReact_Left']){
 const clip=g.animations.find(c=>c.name.endsWith('|'+name))
 for(const s of clip.samplers){
  const input=g.accessors[s.input],output=g.accessors[s.output]
  assert.equal(input.count,output.count)
  assert(input.max[0]>0)
 }
}
assert.equal(g.meshes[0].primitives.length,8)
new Function(fs.readFileSync('src/runner.js','utf8'))
console.log('Runner mesh, attachment bones and four clip references passed')
