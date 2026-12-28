// npm package three@0.160.0 or pass its build/three.cjs path.
const fs=require('node:fs'),assert=require('node:assert/strict')
const T=require(process.argv[2]||'three')
const {bindIncidentSinkholeGround,setIncidentSinkholeGround,makeIncidentSinkhole,incidentSinkEdge}=new Function(fs.readFileSync('./src/incident-sinkhole.js','utf8')+'\nreturn {bindIncidentSinkholeGround,setIncidentSinkholeGround,makeIncidentSinkhole,incidentSinkEdge}')()
const pack=Object.fromEntries(['roots','rock','grass'].flatMap(k=>['color','normal'].map(c=>[k+'_'+c,new T.Texture()])))
const result=makeIncidentSinkhole(T,pack)
assert(result.group.isGroup);assert.equal(result.debris.length,12)
assert.equal(makeIncidentSinkhole(T,null),null)
const [lip,upper,shaft,cracks]=result.group.children
function checkMesh(mesh){
 const p=mesh.geometry.getAttribute('position'),normal=mesh.geometry.getAttribute('normal'),uv=mesh.geometry.getAttribute('uv')
 assert(p.count>0&&normal.count===p.count&&uv.count===p.count)
 for(const item of [p,normal,uv])assert(Array.from(item.array).every(Number.isFinite))
 return p
}
result.group.traverse(o=>{if(o.isMesh)checkMesh(o)})
function compareSeam(a,b){
 const x=a.geometry.getAttribute('position'),y=b.geometry.getAttribute('position')
 for(let i=0;i<145;i++){
  const n=x.count-145+i
  assert(Math.abs(x.getX(n)-y.getX(i))<1e-6)
  assert(Math.abs(x.getY(n)-y.getY(i))<1e-6)
  assert(Math.abs(x.getZ(n)-y.getZ(i))<1e-6)
 }
}
compareSeam(lip,upper);compareSeam(upper,shaft)
for(const m of [lip,upper,shaft]){
 const g=m.geometry,p=g.getAttribute('position')
 for(let i=0;i<p.count;i+=145){
  assert(Math.abs(p.getX(i)-p.getX(i+144))<1e-6)
  assert(Math.abs(p.getY(i)-p.getY(i+144))<1e-6)
  assert(Math.abs(p.getZ(i)-p.getZ(i+144))<1e-6)
 }
}
const bounds=new T.Box3().setFromObject(result.group)
assert(bounds.min.y<-5.6&&bounds.max.y<.8)
const ground=new T.Mesh(new T.PlaneGeometry(900,900),new T.MeshStandardMaterial()),track=new T.Mesh(new T.PlaneGeometry(18,600),new T.MeshStandardMaterial())
const irrelevant=new T.Mesh(new T.BoxGeometry(),new T.MeshStandardMaterial()),original=irrelevant.material.customProgramCacheKey()
const state=bindIncidentSinkholeGround(T,[ground,track])
const shaderFor=mesh=>{
 const shader={uniforms:{},vertexShader:T.ShaderLib.standard.vertexShader,fragmentShader:T.ShaderLib.standard.fragmentShader}
 mesh.material.onBeforeCompile(shader,null);return shader
}
for(const m of [ground,track]){
 const shader=shaderFor(m)
 assert.equal(shader.uniforms.uIncidentSinkOpening,state.opening)
 assert.equal(shader.uniforms.uIncidentSinkTransform,state.transform)
 assert(shader.vertexShader.includes('modelMatrix * vec4( transformed, 1.0 )'))
 assert(shader.fragmentShader.includes('if(r2<edge*edge) discard;'))
 assert(m.material.customProgramCacheKey().includes('incidentSinkholeGround-v1'))
}
assert.equal(irrelevant.material.customProgramCacheKey(),original)
assert.equal(state.opening.value,0)
result.group.position.set(104,0,-53);result.group.rotation.y=.78
setIncidentSinkholeGround(state,result.group,.75)
assert.deepEqual(state.transform.value.toArray(),[104,-53,Math.cos(.78),Math.sin(.78)])
assert.equal(state.opening.value,.75)
const versions=[ground.material.version,track.material.version]
setIncidentSinkholeGround(state,result.group,.15);setIncidentSinkholeGround(state,null,0)
assert.equal(state.opening.value,0)
assert.deepEqual([ground.material.version,track.material.version],versions)
// Shader fast-path thresholds always remain safely inside/outside its edge.
for(let i=0;i<2000;i++){const r=incidentSinkEdge(i/2000*Math.PI*2);assert(r*r>.84&&r*r<1.22)}
console.log('Sinkhole tested: real Three.js geometry (16 meshes, exact layer joins), shader uniform binding, replay clearing, physical ellipse alignment and full-depth shaft.')
