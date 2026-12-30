import * as T from 'three'
import {OrbitControls} from 'three/addons/controls/OrbitControls.js'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {KTX2Loader} from 'three/addons/loaders/KTX2Loader.js'
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js'
const $=id=>document.getElementById(id), stage=document.querySelector('article')
const scene=new T.Scene(), camera=new T.PerspectiveCamera(32,1,.025,150)
const renderer=new T.WebGLRenderer({antialias:true})
renderer.setPixelRatio(Math.min(devicePixelRatio,1.5))
stage.append(renderer.domElement)
const orbit=new OrbitControls(camera,renderer.domElement)
orbit.maxPolarAngle=1.555
scene.background=new T.Color(0xbdcbc6)
scene.fog=new T.Fog(0xbdcbc6,21,59)
const light=new T.DirectionalLight(0xfff4df,2.25)
light.position.set(4,7,5)
scene.add(light,new T.HemisphereLight(0xfff9ef,0xc4cdc9,1.95))
const floor=new T.Mesh(new T.PlaneGeometry(180,180),new T.MeshStandardMaterial({color:0x99aca2}))
floor.rotation.x=-Math.PI/2
scene.add(floor)
const canvas=document.createElement('canvas')
canvas.width=canvas.height=128
const ctx=canvas.getContext('2d'),grad=ctx.createRadialGradient(64,64,1,64,64,64)
grad.addColorStop(0,'#12271cee');grad.addColorStop(1,'#12271c00');ctx.fillStyle=grad;ctx.fillRect(0,0,128,128)
const shadowMat=new T.MeshBasicMaterial({map:new T.CanvasTexture(canvas),transparent:true,depthWrite:false})
function shadow(group,w,d){
 const m=new T.Mesh(new T.PlaneGeometry(w,d),shadowMat)
 m.rotation.x=-Math.PI/2;m.position.y=.006;group.add(m)
}
const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).setKTX2Loader(new KTX2Loader().setTranscoderPath('https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/libs/basis/').detectSupport(renderer))
const fleet=['V01-farm-tractor-lod1','V07-1980s-van','V04-off-road-4x4','V06-ambulance-lod1','V20-estate-car-lod1']
const vehicles=['Grounds tractor','Utility van','Maintenance 4×4','Ambulance · modern donor','Stewards’ estate']
async function vehicle(i){
 const model=(await loader.loadAsync('./review/'+fleet[i]+'.glb')).scene
 const box=new T.Box3().setFromObject(model), size=box.getSize(new T.Vector3())
 model.position.sub(box.getCenter(new T.Vector3()));model.position.y+=size.y/2
 const group=new T.Group(), wheels=[]
 group.add(model);shadow(group,size.x*1.6,size.z*1.36)
 model.traverse(n=>{
  if(/wheel_[fr][lr]$/i.test(n.name)){
   const bounds=new T.Box3().setFromObject(n)
   wheels.push([n,n.quaternion.clone(),bounds.getSize(new T.Vector3()).y/2])
  }
 })
 return {group,size,wheels,update(t){
  for(const [w,q,r] of wheels){
   w.quaternion.copy(q)
   if(/wheel_f/i.test(w.name))w.rotateY(.32*Math.sin(t*1.3))
   w.rotateX(t*1.3/r)
  }
 }}
}
const looks=[
 'Navy blazer','Rose dress','Country coat','Sage blouse','Claret jacket','Cornflower dress','Sunday shirt','Cinnamon coat','Olive jacket','Ivory blouse',
 'Stone coat','Plum dress','Sky shirt','Forest jacket','Tobacco blazer','Summer dress','Oxford blue','Wine coat','Charcoal jacket','Emerald dress']
const tops='jacket dress trenchcoat shirt jacket dress shirt trenchcoat jacket shirt trenchcoat dress shirt jacket jacket dress shirt trenchcoat jacket dress'.split(' ')
const tones='34476b b97079 6b7051 93ac98 864456 789cca b4c7de ab775a 586244 f4e9cb c3b79b 805076 8caccb 316359 956343 ebb476 6483af 703343 444954 287969'.split(' ')
const motions=['Watching','Turning to follow','Reading the racecard','Applause','Cheering','Hands at hips','Binoculars','Leaning in','Indicating the field','Waving','Watching with hands raised','Saluting the winner']
const hair='short02 bob01 short04 bob02 afro01 braid01 short04 ponytail01 short02 long01 short04 bob02 afro01 bob01 short02 ponytail01 short04 braid01 short02 long01'.split(' ')
const packs={}
async function unpack(sex){
 const response=await fetch('./review/'+sex+'.gzbin?v=592')
 if(!response.ok)throw Error('Wardrobe download failed')
 const buffer=await new Response(response.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
 let offset=new Uint8Array(buffer).indexOf(10)+1
 const [parts,anchors]=JSON.parse(new TextDecoder().decode(new Uint8Array(buffer,0,offset)))
 const geometry={}
 function take(type,n){const a=new type(buffer,offset,n);offset+=a.byteLength;return a}
 for(const [key,n,count] of parts){
  const geo=geometry[key]=new T.BufferGeometry()
  function attr(name,array,width,normalized=false){geo.setAttribute(name,new T.BufferAttribute(array,width,normalized))}
  attr('position',Float32Array.from(take(Int16Array,3*n),v=>v/10000),3)
  attr('normal',take(Int8Array,3*n),3,true)
  attr('color',take(Uint8Array,3*n),3,true)
  attr('uv',take(Uint16Array,2*n),2,true)
  attr('skinIndex',take(Uint8Array,4*n),4)
  attr('skinWeight',take(Uint8Array,4*n),4,true)
  geo.setIndex(new T.BufferAttribute(take(Uint16Array,count),1))
 }
 return {geometry,anchors,frames:new Int16Array(buffer,offset)}
}
const skins={}
async function person(i,k){
 const sex=i%2?'female':'male',j=i>>1
 const {geometry,anchors,frames}=await (packs[sex]??=unpack(sex))
 const skin=['middleage','young','old'][(j+i%2)%3]+'_'+['caucasian','african','asian'][Math.floor(j/3)%3]+'_'+sex
 const map=await (skins[skin]??=new T.TextureLoader().loadAsync('./review/'+skin+'.jpg'))
 map.flipY=false;map.colorSpace=T.SRGBColorSpace
 const group=new T.Group(),bones=Array.from({length:53},()=>new T.Bone()),skeleton=new T.Skeleton(bones)
 const top=tops[i],skirt=i===3||i===9
 function wear(key,color=0xffffff,skin=false){
  const mat=new T.MeshStandardMaterial({color,vertexColors:!skin,map:skin?map:null,side:T.DoubleSide,roughness:.84})
  const mesh=new T.SkinnedMesh(geometry[key],mat)
  mesh.bindMode='detached';mesh.bind(skeleton,new T.Matrix4());mesh.frustumCulled=false;group.add(mesh)
 }
 wear('skin',0xffffff,true);wear('eye');wear('iris',0x433328);wear('eyebrow')
 wear('hair_'+hair[i],[0x49392e,0x784c30,0xb9b4a9][(j+i%2)%3])
 wear('cloth_'+top,'#'+tones[i])
 if(top==='dress'||skirt)wear('legs',0xffffff,true)
 if(top==='dress'){wear('arms',0xffffff,true);wear('collar',0xffffff,true)}
 else wear(skirt?'cloth_skirt':'cloth_jeans',[0x444659,0x48443d,0x827866][j%3])
 wear('cloth_'+(top==='trenchcoat'?'boots':'shoes'),0x47372d)
 group.scale.set([1.03,.94,1.12,.98,1.06][i%5],[1.02,.98,1.06,1,.96,1.04,1.01][i%7],1)
 shadow(group,.97,.63)
 const hat=new T.Group(),prop=new T.Group()
 group.add(hat,prop)
 function piece(parent,g,color,x,y,z){
  const m=new T.Mesh(g,new T.MeshStandardMaterial({color}));m.position.set(x,y,z);parent.add(m);return m
 }
 if([0,2,5,10,14,15,18].includes(i)){
  const col=i%2?0xe7ce96:0x483c32
  piece(hat,new T.CylinderGeometry(.099,.112,.087,32),col,0,.156,0)
  piece(hat,new T.CylinderGeometry(.113,.114,.022,32),0x36282b,0,.125,0)
  const brim=piece(hat,new T.CylinderGeometry(1,1,.009,44),col,0,.11,0)
  brim.scale.set(i%2?.202:.148,1,i%2?.209:.165)
 }
 if(k===2){
  piece(prop,new T.BoxGeometry(.243,.143,.006),0xf7edcd,0,0,0)
  for(let y=0;y<5;y++)piece(prop,new T.BoxGeometry(.16,y?.003:.018,.008),0x244f40,0,.047-y*.021,0)
  prop.rotation.x=-.39
 }
 if(k===6){
  for(const x of [-.033,.033])piece(prop,new T.CylinderGeometry(.033,.024,.127,16),0x242827,x,0,0).rotation.x=Math.PI/2
  piece(prop,new T.BoxGeometry(.08,.025,.05),0x312f2a,0,0,0)
 }
 const [head,left,right]=anchors.map(a=>new T.Vector3(...a)),temp=new T.Vector3()
 return {group,update(t){
  const frame=(t*24/[6,5,5,.65,1.35,5,5,4,3,1.1,5,2][k])%24
  let a=(24*k+Math.floor(frame))*636,b=(24*k+(Math.floor(frame)+1)%24)*636
  for(const bone of bones){
   const e=bone.matrixWorld.elements
   for(let h=0;h<12;h++)e[(h%4)*4+(h>>2)]=T.MathUtils.lerp(frames[a++],frames[b++],frame%1)/9000
  }
  const hm=bones[anchors[0][3]].matrixWorld
  hat.position.copy(head).applyMatrix4(hm);hat.quaternion.setFromRotationMatrix(hm)
  prop.position.copy(left).applyMatrix4(bones[anchors[1][3]].matrixWorld).lerp(temp.copy(right).applyMatrix4(bones[anchors[2][3]].matrixWorld),.5)
  if(k===2){prop.position.z=.346;prop.position.y+=.061}
  if(k===6){prop.position.copy(head).add(new T.Vector3(0,.041,.164)).applyMatrix4(hm);prop.quaternion.copy(hat.quaternion)}
 }}
}
const collections=[looks,motions,vehicles],prefix='SMV',cache=new Map()
let tab=0,index=0,active=[],request=0,time=0,paused=false,angle=0
function button(id,label,fn,on=false){
 const el=document.createElement('button');el.textContent=label;el.onclick=fn
 el.classList.toggle('on',on);$(id).append(el);return el
}
function fit(a=angle){
 angle=a
 const all=index<0,car=tab===2,sz=active[0]?.size
 const width=all?(tab===0?10:6.2):car?(sz?.z||6):1.2
 const height=all?4.5:car?(sz?.y||3):2.1
 const dist=Math.max(width/camera.aspect,height)*1.9+(all?1.7:car?width*.51:.1)
 orbit.target.set(0,all?1.86:car?height/2:.94,0)
 camera.position.set(dist*Math.sin(a),orbit.target.y+dist*(car?.22:all?.13:.055),dist*Math.cos(a))
 orbit.update()
}
new ResizeObserver(()=>{
 const w=stage.clientWidth,h=stage.clientHeight
 renderer.setSize(w,h);camera.aspect=w/h;camera.updateProjectionMatrix();fit()
}).observe(stage)
function code(i){return prefix[tab]+String(i+1).padStart(2,'0')}
async function show(t,i){
 const token=++request
 tab=t;index=i
 const list=collections[t],all=i<0
 history.replaceState(null,'','#'+(all?prefix[t]+'00':code(i)))
 for(const id of ['tabs','grid','views'])$(id).replaceChildren()
 ;['Spectators','Motion','Vehicles'].forEach((label,j)=>button('tabs',label,()=>show(j,j===2?0:-1),t===j))
 if(t!==2)button('grid','Lineup',()=>show(t,-1),all)
 list.forEach((name,j)=>button('grid',code(j),()=>show(t,j),i===j).title=name)
 ;['Front','¾ view','Side','Rear'].forEach((label,j)=>button('views',label,()=>fit([0,.75,Math.PI/2,Math.PI][j])))
 const play=button('views',paused?'Play':'Pause',()=>{paused=!paused;play.textContent=paused?'Play':'Pause'})
 for(const item of active)scene.remove(item.group)
 active=[];$('status').textContent='Preparing models…'
 try{
  const items=await Promise.all((all?list.map((_,j)=>j):[i]).map(j=>{
   const key=code(j)
   if(!cache.has(key))cache.set(key,t===2?vehicle(j):person(j,t===1?j:0))
   return cache.get(key)
  }))
  if(token!==request)return
  active=items
  items.forEach(({group},j)=>{
   const cols=list.length/2,back=all&&j>=cols
   group.position.set(all?(j%cols-(cols-1)/2)*.97:0,back?2.02:0,back?-.68:0)
   scene.add(group)
  })
  step.visible=all;step.scale.x=list.length/2
  $('status').textContent=all?list.length+' studies · Lower row first, left to right':code(i)+'　'+list[i]+(t===2?'　·　'+items[0].wheels.length+' wheels':'')
  fit(t===2?.82:0)
 }catch(e){console.error(e);if(token===request)$('status').textContent='Unable to load this study. Reload to retry.'}
}
const step=new T.Mesh(new T.BoxGeometry(1,.08,1),new T.MeshStandardMaterial({color:0x5d736a}))
step.position.set(0,1.98,-.76);step.visible=false;scene.add(step)
onkeydown=e=>{
 if(e.key===' '){e.preventDefault();$('views').lastChild.click()}
 if(['ArrowRight','ArrowLeft'].includes(e.key)){
  const n=collections[tab].length
  show(tab,(Math.max(-1,index)+(e.key==='ArrowRight'?1:index<0?0:-1)+n)%n)
 }
}
const match=location.hash.match(/^#([SMV])(\d\d)$/)
if(match){tab=prefix.indexOf(match[1]);index=Math.min(collections[tab].length,+match[2])-1}
else index=-1
show(tab,tab===2?Math.max(index,0):index)
const clock=new T.Clock()
renderer.setAnimationLoop(()=>{
 const dt=clock.getDelta()
 if(!paused)time+=Math.min(dt,.1)
 active.forEach((item,i)=>item.update(time+i*1.39))
 renderer.render(scene,camera)
})
