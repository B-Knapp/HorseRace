const fs=require('node:fs'),assert=require('node:assert/strict')
const read=n=>fs.readFileSync('src/'+n+'.js','utf8')
const T=process.argv[2]?require(require('node:path').resolve(process.argv[2])):null
const glb=fs.readFileSync('assets/props/cowboy-boot.glb')
assert.equal(glb.toString('utf8',0,4),'glTF')
const jsonLength=glb.readUInt32LE(12),doc=JSON.parse(glb.toString('utf8',20,20+jsonLength))
const binary=20+jsonLength+8,primitive=doc.meshes[0].primitives[0]
assert.equal(doc.accessors[primitive.indices].count/3,19166)
const a=doc.accessors[primitive.attributes.POSITION],v=doc.bufferViews[a.bufferView],node=doc.nodes[0]
assert.equal(a.componentType,5126)
const positions=[]
for(let i=0;i<a.count;i++){
 const offset=binary+(v.byteOffset||0)+(a.byteOffset||0)+i*(v.byteStride||12)
 const [x,y,z]=[0,4,8].map(j=>glb.readFloatLE(offset+j))
 // Node rotates +Z into +X and applies the fit before scene placement.
 positions.push([z*node.scale[2]+node.translation[0],y*node.scale[1]+node.translation[1],-x*node.scale[0]+node.translation[2]])
}
const toe=positions.reduce((a,b)=>a[0]>b[0]?a:b)
assert(Math.abs(toe[0]-2.82)<1e-5&&Math.abs(toe[1]+3.28)<1e-5)
const hull=doc.scenes[doc.scene??0].extras.swingHull
assert(hull.length>10)
eval(['field','race','chaos','runner-motion','chaos-visuals'].map(read).join('\n')+`
const e={key:'boot',uid:0,target:0,start:6,impact:7.55,end:10.8,impactX:126,impactLane:0}
const h={x:126,y:0,state:'Cruising'},race={incidents:[e]}
for(let t=e.start;t<=e.end;t+=.015){
 const p=bootKickPose(e,t,h),y=cowboyBootHeight(p,hull)
 const s=Math.sin(p.angle),c=Math.cos(p.angle)
 const min=positions.reduce((m,[x,y])=>Math.min(m,x*s+y*c),Infinity)
 assert(y+p.scale*min>=.014,'Cowboy boot clips turf')
}
const p=bootKickPose(e,e.impact,h),y=cowboyBootHeight(p,hull)
assert(Math.abs(y+p.scale*(toe[0]*Math.sin(p.angle)+toe[1]*Math.cos(p.angle))-1.05)<.05)
assert(Math.abs(p.m+p.scale*(toe[0]*Math.cos(p.angle)-toe[1]*Math.sin(p.angle))-(e.impactX-3.05))<1e-5)
assert.equal(cowboyBootHeight(p,null),p.height)
if(T){
 const boot=new T.Group();boot.name='Cowboy';boot.userData.swingHull=hull
 const tex=new T.Texture()
 boot.add(new T.Mesh(new T.BoxGeometry(),new T.MeshStandardMaterial({map:tex,normalMap:tex,roughnessMap:tex,metalnessMap:tex})))
 const scene=new T.Scene(),visuals=makeChaosVisuals(T,scene,null,boot),loaded=scene.children.at(-1)
 let uploads=0,compiles=0
 visuals.warmBoot({initTexture(t){assert.equal(t,tex);uploads++},compileAsync(g){assert.equal(g,loaded);assert(!g.visible);compiles++}},new T.PerspectiveCamera())
 assert.equal(uploads,1);assert.equal(compiles,1)
 assert(!loaded.visible);visuals.draw(race,e.impact,[h],[])
 assert(loaded.visible);assert.equal(loaded.children[0].name,'Cowboy')
 assert.equal(loaded.position.y,y)
 const before=loaded.uuid
 visuals.draw(race,e.end+.1,[h],[]);assert(!loaded.visible)
 visuals.draw(race,e.impact,[h],[]);assert(loaded.visible);assert.equal(loaded.uuid,before)
 assert.equal(scene.children.length,3)
 const fallbackScene=new T.Scene(),fallback=makeChaosVisuals(T,fallbackScene)
 fallback.draw(race,e.impact,[h],[]);assert.equal(fallbackScene.children.length,3)
 assert(fallbackScene.children.at(-1).children.length>1)
}
console.log('Cowboy boot mesh, exact toe contact, turf clearance, texture warmup, replay reuse and procedural fallback passed.')
`)
