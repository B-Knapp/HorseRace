const fs=require("fs"),zlib=require('zlib')
const b=fs.readFileSync(process.argv[2]),n=b.readUInt32LE(12)
const g=JSON.parse(b.subarray(20,20+n)),data=b.subarray(28+n)
g.animations=g.animations.filter(a=>/\|(Idle|Gallop|Walk|Idle_HitReact_Left|Death)$/.test(a.name))
const accessors=[],views=[],chunks=[],ids=new Map(),vmap=new Map()
let size=0
function keep(i){
 if(ids.has(i))return ids.get(i)
 const a=g.accessors[i],j=a.bufferView
 if(!vmap.has(j)){
  const v=g.bufferViews[j],offset=v.byteOffset||0,buf=Buffer.alloc((v.byteLength+3)&~3)
  data.copy(buf,0,offset,offset+v.byteLength)
  vmap.set(j,views.length);views.push({...v,byteOffset:size});chunks.push(buf);size+=buf.length
 }
 ids.set(i,accessors.length);accessors.push({...a,bufferView:vmap.get(j)})
 return ids.get(i)
}
for(const a of g.animations)for(const s of a.samplers){s.input=keep(s.input);s.output=keep(s.output)}
for(const m of g.meshes)for(const p of m.primitives){
 p.indices=keep(p.indices)
 for(const k in p.attributes)p.attributes[k]=keep(p.attributes[k])
}
for(const s of g.skins)s.inverseBindMatrices=keep(s.inverseBindMatrices)
Object.assign(g,{accessors,bufferViews:views,buffers:[{byteLength:size}]})
let json=JSON.stringify(g)
json+=' '.repeat((4-Buffer.byteLength(json)%4)%4)
const ints=(...a)=>Buffer.from(new Uint32Array(a).buffer)
const l=Buffer.byteLength(json),out=Buffer.concat([ints(0x46546c67,2,28+l+size,l,0x4e4f534a),Buffer.from(json),ints(size,0x004e4942),...chunks])
fs.writeFileSync('work/trim.glb',out)
const content=zlib.gzipSync(out,{level:9}).toString('base64')
console.log(content.length)
fs.writeFileSync('src/runner-data.js',"// Quaternius, Ultimate Animated Animal Pack (CC0), five clips, gzip GLB\nconst runnerData='"+content+"'\n")
