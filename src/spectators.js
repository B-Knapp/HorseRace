// CC0 Human Lab bodies, baked into two mesh detail levels and two articulated poses.
// Small instanced GPU attributes animate cheering and recolor clothing per person.
const SPECTATOR_VERSION='0.14.1'
const spectatorPalette={
 shirt:[0x42617d,0x99564c,0xe0d6bf,0x55745d,0x555065,0xc3a360,0x496b65,0x9aa5ac,0x7d626e,0x30434d,0xa67b59,0xcdd0c7,0x526c8d,0x8b3237,0x73817c,0x83739b,0x19383a,0x342b4b,0x67313f,0x233249,0xc3a286,0x4d613e,0x86625c,0xb3c7dd],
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
  // Stagger couples at the rail. Leave a clear gap behind the paddock fence.
  const pair=zone==='winner'?0:(i%2?-1:1)*(zone==='rail'?.67:.58)
  const x=p.x+pair+(r(5)-.5)*.34,z=p.z+(zone==='parade'?-.92:0)+(r(6)-.5)*.20
  const reader=zone==='parade'&&((i-54)%3===1||r(13)<.35)
  return {...p,x,z,y:.026,zone,seed,reader,model:sex+(zone==='rail'?'-standing-low':'-standing'),
   facing:p.facing+(r(3)-.5)*.57+(zone==='parade'?.45*Math.atan2(PARADE_X-x,6):0),
   scale:.91+r(7)*.19,width:.85+r(8)*.32,depth:.94+r(9)*.14,hat:!reader&&r(10)<(zone==='parade'?.58:.34)}
 })
 const seats=courseSeatLayout().filter(p=>p.occupied).map((p,i)=>{
  const seed=3201+i,r=(key)=>venueHash(seed,key,1479),sex=r(2)<.52?'male':'female'
  const section=Math.round((p.x+60)/24)
  return {x:p.x+(r(5)-.5)*.115,y:p.y+.014,z:p.z+.32+(r(6)-.5)*.08,zone:'stand-'+section,seed,model:sex+'-seated',
   facing:Math.PI+(r(3)-.5)*.15,scale:.94+r(7)*.09,width:.89+r(8)*.19,depth:.96+r(9)*.05,hat:r(10)<.25}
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
function spectatorMaterial(T,party=false){
 const mat=new T.MeshStandardMaterial({color:0xffffff,vertexColors:true,roughness:.94,metalness:0,side:T.DoubleSide})
 mat.onBeforeCompile=shader=>{
  // Gate attendants use the original scalar motion. Racing crowds pack
  // left and right gestures, gaze and clothing into one vec4 instead.
  const motion=party?`attribute vec4 crowdMotion;
   varying vec4 guestCoat;`:'attribute float crowdMotion;'
  const gesture=party?`
   float activity=mix(crowdMotion.y,crowdMotion.x,smoothstep(-0.09,0.09,position.x));
   float tilt=crowdMotion.z*smoothstep(1.29,1.46,position.y);
   mat2 nod=mat2(cos(tilt),sin(tilt),-sin(tilt),cos(tilt));
   `:'float activity=crowdMotion;'
  const look=party?`
   vec2 hinge=vec2(1.40,0.04);
   transformed.yz=hinge+nod*(transformed.yz-hinge);
   guestCoat=vec4(position.xy,crowdRegion,crowdMotion.w>0.0&&position.z<0.0?0.0:crowdMotion.w);`:''
  shader.vertexShader=shader.vertexShader.replace('#include <common>',`#include <common>
   attribute vec3 crowdCheerPosition;
   attribute vec3 crowdCheerNormal;
   attribute float crowdRegion;
   ${motion}
   attribute vec4 crowdStyle0;
   attribute vec4 crowdStyle1;
   attribute vec4 crowdStyle2;`)
   .replace('#include <beginnormal_vertex>',`#include <beginnormal_vertex>
   ${gesture}
   objectNormal=normalize(mix(objectNormal,crowdCheerNormal,activity));
   ${party?'objectNormal.yz=nod*objectNormal.yz;':''}`)
   .replace('#include <begin_vertex>',`#include <begin_vertex>
   transformed=mix(transformed,crowdCheerPosition,activity);
   ${look}`)
   .replace('#include <color_vertex>',`#include <color_vertex>
   vec3 crowdTint=vec3(1.0);
   if(crowdRegion<0.5)crowdTint=crowdStyle0.xyz;
   else if(crowdRegion<1.5)crowdTint=vec3(crowdStyle0.w,crowdStyle1.xy);
   else if(crowdRegion<2.5)crowdTint=vec3(crowdStyle1.zw,crowdStyle2.x);
   else if(crowdRegion<3.5)crowdTint=vec3(0.19,0.17,0.14);
   else if(crowdRegion<4.5)crowdTint=crowdStyle2.yzw;
   vColor.rgb*=crowdTint;`)
  if(!party)return
  shader.fragmentShader=shader.fragmentShader
   .replace('#include <common>',`#include <common>
    varying vec4 guestCoat;`)
   .replace('#include <color_fragment>',`#include <color_fragment>
    if(guestCoat.z>0.5&&guestCoat.z<1.5){
     vec2 cloth=guestCoat.xy;
     float cut=guestCoat.w;
     // Shirt front, narrow club tie and notch lapels. Coordinates measured
     // down from the collar on each of the four differently sized bodies.
     float drop=abs(cut)-cloth.y;
     float edge=abs(cloth.x);
     if(cut>0.0&&drop>0.0&&drop<0.29){
      float opening=0.080-drop*0.27;
      if(edge<opening){
       vec3 silk=mod(cut*100.0,2.0)>1.0?vec3(.225,.036,.03):vec3(.018,.072,.120);
       diffuseColor.rgb=edge<.013+drop*.022?silk:vec3(.76,.75,.62);
      }else if(edge<opening+.035)diffuseColor.rgb*=.59;
     }else if(cut<0.0){
      float stripe=mod(drop+.30,.115);
      if(stripe<.034)diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.62,.51,.36),.35);
     }
    }`)
 }
 mat.customProgramCacheKey=()=>SPECTATOR_VERSION+(party?'-race-day':'-crowd')
 return mat
}
function spectatorStyle(T,seed){
 const select=(key,i)=>new T.Color(spectatorPalette[key][Math.floor(venueHash(seed,i,2143)*spectatorPalette[key].length)])
 const skin=select('skin',1),shirt=select('shirt',2),pants=select('pants',3),hair=select('hair',4)
 return [[skin.r,skin.g,skin.b,shirt.r],[shirt.g,shirt.b,pants.r,pants.g],[pants.b,hair.r,hair.g,hair.b]]
}
function spectatorMotion(p,time,excitement){
 // Groups along the straight react in succession. Some wave with one
 // hand while others lift both. A reader glances up between selections.
 const tempo=p.tempo??(.68+.73*venueHash(p.seed,81,29))
 const amplitude=p.amplitude??(.45+.55*venueHash(p.seed,80,29))
 const section=.78+.22*Math.sin(time*2.9-p.x*.125)
 const strength=clamp(excitement,0,1)*amplitude*section
 const phase=time*tempo*2.6+p.seed*1.732
 const wave=.5+.5*Math.sin(phase),other=.5+.5*Math.sin(phase*.83+p.seed)
 const read=p.reader?.5+.5*Math.sin(phase*.32):0
 const lift=p.reader?.18+.18*read:.025+.069*wave+strength*(.21+.68*wave)*(p.waveSide<.17?.27:1)
 if(p.motion){
  const attr=p.motion,j=p.offset
  attr[j]=lift
  attr[j+1]=.02+.066*other+strength*(.17+.72*other)*(p.waveSide>.64||p.reader?.25:1)
  attr[j+2]=p.reader?.035+.40*read*read:0
 }
 return lift
}
function makeDetailedSpectators(T,s,models,includeStands=true){
 const plan=spectatorPlan(),people=includeStands?[...plan.near,...plan.seats]:plan.near
 const bins=new Map(),dummy=new T.Object3D(),material=spectatorMaterial(T,true)
 for(const p of people){
  if(includeStands&&p.zone==='rail'&&p.z>=R+17.6)p.y=.094
  const key=p.zone+(p.zone==='rail'?'-'+Math.floor((p.x+75)/30):'')+'-'+p.model
  if(!bins.has(key))bins.set(key,[])
  bins.get(key).push(p)
 }
 const anim=[]
 for(const members of bins.values()){
  const model=models[members[0].model],geo=model.geometry.clone(),n=members.length
  const style=[new Float32Array(n*4),new Float32Array(n*4),new Float32Array(n*4)]
  const motion=new T.InstancedBufferAttribute(new Float32Array(n*4),4);motion.setUsage(T.DynamicDrawUsage)
  geo.setAttribute('crowdMotion',motion)
  for(let j=0;j<3;j++)geo.setAttribute('crowdStyle'+j,new T.InstancedBufferAttribute(style[j],4))
  const mesh=new T.InstancedMesh(geo,material,n)
  members.forEach((p,i)=>{
   dummy.position.set(p.x,p.y,p.z);dummy.rotation.set(0,p.facing,0);dummy.scale.set(p.scale*p.width,p.scale,p.scale*p.depth);dummy.updateMatrix()
   mesh.setMatrixAt(i,dummy.matrix);spectatorStyle(T,p.seed).forEach((values,j)=>style[j].set(values,i*4))
   const collar=model.height-(p.model.startsWith('male')?.278:.254)
   const tailoring=venueHash(p.seed,17,144)
   motion.array[4*i+3]=tailoring<.48?collar:tailoring<.72?-collar:0
   p.tempo=.68+.73*venueHash(p.seed,81,29)
   p.amplitude=.45+.55*venueHash(p.seed,80,29)
   p.waveSide=venueHash(p.seed,21,182)
   p.motion=motion.array;p.offset=i*4
  })
  mesh.computeBoundingSphere();mesh.boundingSphere.radius+=.4;s.add(mesh)
  anim.push({members,motion})
 }
 // Period-appropriate headwear: caps and wide-brimmed sun hats, all instanced.
 const hats=people.filter(p=>p.hat),hatMat=new T.MeshStandardMaterial({color:0xffffff,roughness:.92})
 const brims=new T.InstancedMesh(new T.CylinderGeometry(.5,.5,1,16),hatMat,hats.length)
 const ribbons=new T.InstancedMesh(new T.CylinderGeometry(.47,.50,1,12),hatMat,hats.length)
 const crowns=new T.InstancedMesh(new T.CylinderGeometry(.39,.5,1,16),hatMat,hats.length)
 const hatColors=[0x233c4e,0xd3be96,0xb4a187,0x46453e,0x766347,0xa4a09a,0x415a57,0x867061]
 const color=new T.Color()
 hats.forEach((p,i)=>{
  const model=models[p.model],wide=venueHash(p.seed,27,716)<.46,brim=wide?.34:.22
  const axis=new T.Vector3(Math.sin(p.facing),0,Math.cos(p.facing)),z=model.headZ*p.scale*p.depth
  // Hair and crown top are anchored to the baked head, which is steady during arm motion.
  const x=p.x+axis.x*z,zz=p.z+axis.z*z,y=p.y+model.height*p.scale-.023*p.scale
  const set=(mesh,yy,offset,w,h,d)=>{
   dummy.position.set(x+axis.x*offset,yy,zz+axis.z*offset);dummy.rotation.set(0,p.facing,0)
   dummy.scale.set(w*p.scale,h*p.scale,d*p.scale);dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix);mesh.setColorAt(i,color)
  }
  color.setHex(hatColors[Math.floor(venueHash(p.seed,30,120)*hatColors.length)])
  set(brims,y,wide?0:.054*p.scale,brim,.014,wide?.28:.18)
  set(crowns,y+.035*p.scale,0,wide?.19:.17,wide?.091:.073,wide?.21:.18)
  color.setHex([0x55203b,0xdaba76,0x273643,0x355a46,0x8e443b][p.seed%5])
  set(ribbons,y+.019*p.scale,0,wide?.194:.174,.022,wide?.214:.184)
 })
 if(hats.length)s.add(brims,crowns,ribbons)
 // Small grounding shadows prevent the close-up figures looking as though they float.
 const shadowMat=addContactShadow(T,new T.Group(),1,1).material
 const shadows=new T.InstancedMesh(new T.PlaneGeometry(1,1),shadowMat,plan.near.length)
 plan.near.forEach((p,i)=>{
  dummy.position.set(p.x,p.y+.006,p.z);dummy.rotation.set(-Math.PI/2,0,-p.facing);dummy.scale.set(.65,.38,1);dummy.updateMatrix();shadows.setMatrixAt(i,dummy.matrix)
 })
 s.add(shadows)
 const updateCards=makeRacecards(T,s,models,plan.near.filter(p=>p.reader))
 let last=-Infinity
 function draw(now,excitement){
  if(now-last<.075&&now>=last)return;last=now
  for(const {members,motion} of anim){
   for(const p of members)spectatorMotion(p,now,excitement)
   motion.needsUpdate=true
  }
  updateCards()
 }
 draw(0,.12)
 return {draw}
}

// Two cream leaves share one texture, material and draw call. The cover uses
// the course colours, abbreviated runner lines and small swatches of silks.
function makeRacecards(T,s,models,readers){
 if(!readers.length)return ()=>{}
 const canvas=document.createElement('canvas')
 canvas.width=384;canvas.height=256
 const c=canvas.getContext('2d')
 c.fillStyle='#f6edd3';c.fillRect(0,0,384,256)
 for(const x of [0,192]){
  c.fillStyle='#174436';c.fillRect(x+5,6,182,65)
  c.fillStyle='#e1be6c';c.fillRect(x+5,70,182,6)
  c.textAlign='center';c.font='bold 21px Georgia,serif'
  c.fillStyle='#fff3ca';c.fillText('Bellweather',x+96,33)
  c.font='bold 14px sans-serif';c.fillText('R A C E C A R D',x+96,56)
  for(let j=0;j<8;j++){
   c.fillStyle=['#a7373e','#346a95','#e2af32','#3f6647'][j%4]
   c.fillRect(x+15,88+j*20,14,14)
   c.fillStyle='#384340';c.fillRect(x+38,89+j*20,112-12*(j%4),5)
   c.fillRect(x+38,97+j*20,70+11*(j%3),2)
   c.fillRect(x+161,89+j*20,15,5)
  }
 }
 c.fillStyle='#b2a180';c.fillRect(190,0,4,256)
 const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace
 const g=new T.PlaneGeometry(.285,.206,2,1)
 const pos=g.getAttribute('position')
 for(let i=0;i<pos.count;i++)pos.setZ(i,.035-Math.abs(pos.getX(i))*.25)
 g.computeVertexNormals()
 const cards=new T.InstancedMesh(g,new T.MeshLambertMaterial({map,side:T.DoubleSide}),readers.length)
 cards.instanceMatrix.setUsage(T.DynamicDrawUsage)
 const dummy=new T.Object3D(),grips=new Map()
 for(const p of readers){
  const m=models[p.model]
  if(!grips.has(m)){
   // Locate the curled fingers from exposed hand vertices. Track those exact
   // vertices through the cheer blend, with no separate rig or skeleton.
   const geo=m.geometry,v=geo.getAttribute('position'),w=geo.getAttribute('crowdCheerPosition'),r=geo.getAttribute('crowdRegion')
   const hand=[]
   for(let i=0;i<v.count;i++){
    if(r.getX(i)===0&&v.getX(i)>.09&&v.getY(i)<m.height-.36&&v.getZ(i)>.115)hand.push(i)
   }
   hand.sort((a,b)=>v.getZ(b)-v.getZ(a))
   const tip=hand.slice(0,Math.max(4,Math.ceil(hand.length*.32)))
   const centre=attr=>{
    const result=new T.Vector3()
    for(const i of tip){result.x+=attr.getX(i);result.y+=attr.getY(i);result.z+=attr.getZ(i)}
    return result.multiplyScalar(1/tip.length)
   }
   grips.set(m,tip.length?[centre(v),centre(w)]:[new T.Vector3(.19,1.1,.26),new T.Vector3(.29,1.66,.35)])
  }
  p.grip=grips.get(m)
 }
 const hand=new T.Vector3()
 function sync(){
  readers.forEach((p,i)=>{
   const a=p.motion[p.offset]
   hand.lerpVectors(p.grip[0],p.grip[1],a)
   const x=(hand.x-.078)*p.width*p.scale,z=(hand.z+.032)*p.scale*p.depth
   const sn=Math.sin(p.facing),cs=Math.cos(p.facing)
   dummy.position.set(p.x+cs*x+sn*z,p.y+(hand.y+.044)*p.scale,p.z-sn*x+cs*z)
   dummy.rotation.set(.40+.54*a,p.facing-.18,.08*Math.sin(p.seed),'YXZ')
   dummy.scale.setScalar(p.scale);dummy.updateMatrix();cards.setMatrixAt(i,dummy.matrix)
  })
  cards.instanceMatrix.needsUpdate=true
 }
 sync();cards.computeBoundingSphere();cards.boundingSphere.radius+=.45
 s.add(cards)
 return sync
}
