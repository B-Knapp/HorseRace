// CC0 Human Lab bodies, baked into two mesh detail levels and two articulated poses.
// Small instanced GPU attributes animate cheering and recolor clothing per person.
const SPECTATOR_VERSION='0.14.1'
const spectatorPalette={
 shirt:[0x42617d,0x99564c,0xe0d6bf,0x55745d,0x555065,0xc3a360,0x496b65,0x9aa5ac,0x7d626e,0x30434d,0xa67b59,0xcdd0c7,0x526c8d,0x8b3237,0x73817c,0x83739b],
 pants:[0x435066,0x586c7c,0x79817c,0x344b59,0x6c5949,0xa2977f,0x303c42,0xb7b2a5,0x526571],
 skin:[0xf0c4a0,0xe3b28f,0xb97a53,0x986548,0x77503a,0xd29a70,0xe8bda7,0xbe895e],
 hair:[0x2c211c,0x4b3427,0x6f503a,0x8d7651,0xb09b76,0x888581,0x46322a,0x493d33]
}
const spectatorEnabled=(search=location.search)=>new URLSearchParams(search).get('crowd')!=='classic'
function spectatorPlan(){
 const near=crowdLayout().map((p,i)=>{
  const zone=i<54?'rail':i<69?'parade':'winner',seed=p.seed
  const r=(key)=>venueHash(seed,key,1479)
  const sex=r(2)<.52?'male':'female'
  return {...p,x:p.x+(r(5)-.5)*.36,z:p.z+(zone==='parade'?-.92:0)+(r(6)-.5)*.20,y:.026,zone,seed,model:sex+(zone==='rail'?'-standing-low':'-standing'),
   facing:p.facing+(r(3)-.5)*.48,scale:.93+r(7)*.15,width:.89+r(8)*.24,depth:.95+r(9)*.12,hat:r(10)<.25}
 })
 const seats=courseSeatLayout().filter(p=>p.occupied).map((p,i)=>{
  const seed=3201+i,r=(key)=>venueHash(seed,key,1479),sex=r(2)<.52?'male':'female'
  const section=Math.round((p.x+60)/24)
  return {x:p.x+(r(5)-.5)*.115,y:p.y+.014,z:p.z+.32+(r(6)-.5)*.08,zone:'stand-'+section,seed,model:sex+'-seated',
   facing:Math.PI+(r(3)-.5)*.15,scale:.94+r(7)*.09,width:.89+r(8)*.19,depth:.96+r(9)*.05,hat:r(10)<.17}
 })
 return {near,seats}
}
async function loadSpectatorPack(T){
 if(!spectatorEnabled())return null
 const root='./assets/spectators/',query='?v='+SPECTATOR_VERSION
 const get=async url=>{const r=await fetch(url);if(!r.ok)throw new Error(url+' returned '+r.status);return r}
 try{
  const meta=await (await get(root+'manifest.json'+query)).json()
  if(meta.version!==1)throw Error('Unsupported crowd pack')
  const chunks=await Promise.all(meta.parts.map(async p=>(await get(root+p+query)).arrayBuffer()))
  const bytes=await new Response(new Blob(chunks).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
  if(bytes.byteLength!==meta.bytes)throw Error('Incomplete crowd download')
  const models={}
  for(const [name,m] of Object.entries(meta.models)){
   const geometry=new T.BufferGeometry(),n=m.vertices
   const xyz=offset=>Float32Array.from(new Int16Array(bytes,offset,n*3),v=>v/10000)
   const norm=offset=>Float32Array.from(new Int8Array(bytes,offset,n*3),v=>v/127)
   const rgb=Float32Array.from(new Uint8Array(bytes,m.color,n*3),v=>{const c=v/255;return c<=.04045?c/12.92:Math.pow((c+.055)/1.055,2.4)})
   geometry.setAttribute('position',new T.BufferAttribute(xyz(m.position),3))
   geometry.setAttribute('normal',new T.BufferAttribute(norm(m.normal),3))
   geometry.setAttribute('color',new T.BufferAttribute(rgb,3))
   geometry.setAttribute('crowdCheerPosition',new T.BufferAttribute(xyz(m.cheerPosition),3))
   geometry.setAttribute('crowdCheerNormal',new T.BufferAttribute(norm(m.cheerNormal),3))
   geometry.setAttribute('crowdRegion',new T.BufferAttribute(Float32Array.from(new Uint8Array(bytes,m.region,n)),1))
   geometry.setIndex(new T.BufferAttribute(new Uint16Array(bytes,m.index,m.indices),1))
   geometry.computeBoundingSphere()
   geometry.boundingSphere.radius+=.32
   models[name]={geometry,height:m.height,headZ:m.headZ,triangles:m.triangles}
  }
  for(const sex of ['male','female'])for(const pose of ['standing','standing-low','seated'])if(!models[sex+'-'+pose])throw Error('Missing crowd model')
  return models
 }catch(error){console.warn('Detailed spectators unavailable; retaining classic crowd:',error);return null}
}
function spectatorMaterial(T){
 const mat=new T.MeshStandardMaterial({color:0xffffff,vertexColors:true,roughness:.94,metalness:0,side:T.DoubleSide})
 mat.onBeforeCompile=shader=>{
  shader.vertexShader=shader.vertexShader.replace('#include <common>',`#include <common>
   attribute vec3 crowdCheerPosition;
   attribute vec3 crowdCheerNormal;
   attribute float crowdRegion;
   attribute float crowdMotion;
   attribute vec4 crowdStyle0;
   attribute vec4 crowdStyle1;
   attribute vec4 crowdStyle2;`)
   .replace('#include <beginnormal_vertex>',`#include <beginnormal_vertex>
   objectNormal=normalize(mix(objectNormal,crowdCheerNormal,crowdMotion));`)
   .replace('#include <begin_vertex>',`#include <begin_vertex>
   transformed=mix(transformed,crowdCheerPosition,crowdMotion);`)
   .replace('#include <color_vertex>',`#include <color_vertex>
   vec3 crowdTint=vec3(1.0);
   if(crowdRegion<0.5)crowdTint=crowdStyle0.xyz;
   else if(crowdRegion<1.5)crowdTint=vec3(crowdStyle0.w,crowdStyle1.xy);
   else if(crowdRegion<2.5)crowdTint=vec3(crowdStyle1.zw,crowdStyle2.x);
   else if(crowdRegion<3.5)crowdTint=vec3(0.19,0.17,0.14);
   else if(crowdRegion<4.5)crowdTint=crowdStyle2.yzw;
   vColor.rgb*=crowdTint;`)
 }
 mat.customProgramCacheKey=()=>SPECTATOR_VERSION+'-crowd'
 return mat
}
function spectatorStyle(T,seed){
 const select=(key,i)=>new T.Color(spectatorPalette[key][Math.floor(venueHash(seed,i,2143)*spectatorPalette[key].length)])
 const skin=select('skin',1),shirt=select('shirt',2),pants=select('pants',3),hair=select('hair',4)
 return [[skin.r,skin.g,skin.b,shirt.r],[shirt.g,shirt.b,pants.r,pants.g],[pants.b,hair.r,hair.g,hair.b]]
}
function spectatorMotion(p,time,excitement){
 const amplitude=.45+.55*venueHash(p.seed,80,29),frequency=.68+.73*venueHash(p.seed,81,29)
 const wave=.5+.5*Math.sin(time*frequency*2.6+p.seed*1.732)
 const pulse=wave*wave*(3-2*wave)
 return clamp(.015+.11*pulse+clamp(excitement,0,1)*amplitude*(.2+.8*pulse),0,1)
}
function makeDetailedSpectators(T,s,models,includeStands=true){
 const plan=spectatorPlan(),people=includeStands?[...plan.near,...plan.seats]:plan.near
 const bins=new Map(),dummy=new T.Object3D(),material=spectatorMaterial(T)
 for(const p of people){
  const key=p.zone+(p.zone==='rail'?'-'+Math.floor((p.x+75)/30):'')+'-'+p.model
  if(!bins.has(key))bins.set(key,[])
  bins.get(key).push(p)
 }
 const anim=[]
 for(const members of bins.values()){
  const model=models[members[0].model],geo=model.geometry.clone(),n=members.length
  const style=[new Float32Array(n*4),new Float32Array(n*4),new Float32Array(n*4)]
  const motion=new T.InstancedBufferAttribute(new Float32Array(n),1);motion.setUsage(T.DynamicDrawUsage)
  geo.setAttribute('crowdMotion',motion)
  for(let j=0;j<3;j++)geo.setAttribute('crowdStyle'+j,new T.InstancedBufferAttribute(style[j],4))
  const mesh=new T.InstancedMesh(geo,material,n)
  members.forEach((p,i)=>{
   dummy.position.set(p.x,p.y,p.z);dummy.rotation.set(0,p.facing,0);dummy.scale.set(p.scale*p.width,p.scale,p.scale*p.depth);dummy.updateMatrix()
   mesh.setMatrixAt(i,dummy.matrix);spectatorStyle(T,p.seed).forEach((values,j)=>style[j].set(values,i*4))
   motion.array[i]=spectatorMotion(p,0,.12)
  })
  mesh.computeBoundingSphere();mesh.boundingSphere.radius+=.4;s.add(mesh)
  anim.push({members,motion})
 }
 // Period-appropriate headwear: caps and wide-brimmed sun hats, all instanced.
 const hats=people.filter(p=>p.hat),hatMat=new T.MeshStandardMaterial({color:0xffffff,roughness:.92})
 const brims=new T.InstancedMesh(new T.CylinderGeometry(.5,.5,1,16),hatMat,hats.length)
 const crowns=new T.InstancedMesh(new T.CylinderGeometry(.39,.5,1,16),hatMat,hats.length)
 const hatColors=[0x233c4e,0xd3be96,0xb4a187,0x46453e,0x766347,0xa4a09a,0x415a57,0x867061]
 const color=new T.Color()
 hats.forEach((p,i)=>{
  const model=models[p.model],wide=venueHash(p.seed,27,716)<.46,brim=wide?.29:.22
  const axis=new T.Vector3(Math.sin(p.facing),0,Math.cos(p.facing)),z=model.headZ*p.scale*p.depth
  // Hair and crown top are anchored to the baked head, which is steady during arm motion.
  const x=p.x+axis.x*z,zz=p.z+axis.z*z,y=p.y+model.height*p.scale-.023*p.scale
  const set=(mesh,yy,offset,w,h,d)=>{
   dummy.position.set(x+axis.x*offset,yy,zz+axis.z*offset);dummy.rotation.set(0,p.facing,0)
   dummy.scale.set(w*p.scale,h*p.scale,d*p.scale);dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix);mesh.setColorAt(i,color)
  }
  color.setHex(hatColors[Math.floor(venueHash(p.seed,30,120)*hatColors.length)])
  set(brims,y,wide?0:.054*p.scale,brim,.014,wide?.28:.18)
  set(crowns,y+.035*p.scale,0,wide?.18:.17,.083,wide?.20:.18)
 })
 if(hats.length)s.add(brims,crowns)
 // Small grounding shadows prevent the close-up figures looking as though they float.
 const shadowMat=addContactShadow(T,new T.Group(),1,1).material
 const shadows=new T.InstancedMesh(new T.PlaneGeometry(1,1),shadowMat,plan.near.length)
 plan.near.forEach((p,i)=>{
  dummy.position.set(p.x,.032,p.z);dummy.rotation.set(-Math.PI/2,0,-p.facing);dummy.scale.set(.65,.38,1);dummy.updateMatrix();shadows.setMatrixAt(i,dummy.matrix)
 })
 s.add(shadows)
 let last=-Infinity
 return {draw(now,excitement){
  if(now-last<.075&&now>=last)return;last=now
  for(const {members,motion} of anim){
   for(let i=0;i<members.length;i++)motion.array[i]=spectatorMotion(members[i],now,excitement)
   motion.needsUpdate=true
  }
 }}
}
