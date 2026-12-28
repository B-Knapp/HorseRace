// Original cosmetic accessories in normalized race metres (+X forward).
// Attach to the existing animated bones and saddle, without changing race physics.
function costumeFrame(T,parent,inverseRest){
 const g=new T.Group(),s=parent.getWorldScale(new T.Vector3())
 g.name='Costume attachment';g.quaternion.copy(inverseRest);g.scale.set(1/s.x,1/s.y,1/s.z)
 parent.add(g);return g
}
function wardrobeMesh(T,parent,geo,mat,x=0,y=0,z=0){
 const mesh=new T.Mesh(geo,mat);mesh.position.set(x,y,z);mesh.castShadow=true;mesh.receiveShadow=true;parent.add(mesh);return mesh
}
function wardrobeMat(T,color,roughness=.84,extra={}){
 return new T.MeshStandardMaterial({color,roughness,...extra})
}
function wardrobeCylinder(T,g,mat,x,y,z,r1,r2,h){
 return wardrobeMesh(T,g,new T.CylinderGeometry(r1,r2,h,32),mat,x,y,z)
}
function wardrobeBox(T,g,mat,x,y,z,a,b,c){
 return wardrobeMesh(T,g,new T.BoxGeometry(a,b,c),mat,x,y,z)
}
function wardrobeTube(T,g,mat,points,r=.009){
 return wardrobeMesh(T,g,new T.TubeGeometry(new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p))),16,r,6,false),mat)
}
function wardrobeSurface(T,g,mat,rows,cols,fn,hem=false){
 const pos=new Float32Array((rows+1)*(cols+1)*3),uv=[],idx=[],edges=[]
 for(let r=0;r<=rows;r++)for(let c=0;c<=cols;c++)uv.push(c/cols,r/rows)
 for(let r=0;r<rows;r++)for(let c=0;c<cols;c++){
  const a=r*(cols+1)+c,b=a+cols+1
  ;(hem&&(r===rows-1||c===0||c===cols-1)?edges:idx).push(a,b,a+1,a+1,b,b+1)
 }
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.BufferAttribute(pos,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(idx.concat(edges))
 if(hem){geo.addGroup(0,idx.length,0);geo.addGroup(idx.length,edges.length,1)}
 const mesh=wardrobeMesh(T,g,geo,mat);mesh.frustumCulled=false
 const update=point=>{let i=0;for(let r=0;r<=rows;r++)for(let c=0;c<=cols;c++){const v=point(r/rows,c/cols);pos[i++]=v[0];pos[i++]=v[1];pos[i++]=v[2]}geo.attributes.position.needsUpdate=true;geo.computeVertexNormals()}
 update(fn);return {mesh,update}
}
function zorroHat(T,g,center,size){
 const [x,y,z]=center,black=wardrobeMat(T,0x17151c,.88),band=wardrobeMat(T,0x90242e,.73)
 const hat=new T.Group();hat.position.set(x,y,z);g.add(hat);hat.name='Black Spanish hat'
 wardrobeCylinder(T,hat,black,0,0,0,size,size,.012)
 wardrobeCylinder(T,hat,black,0,size*.29,0,size*.49,size*.54,size*.55)
 wardrobeCylinder(T,hat,band,0,size*.14,0,size*.545,size*.545,size*.13)
 return hat
}
// Open eye holes, rather than opaque goggles. Separate rings wrap into a bridge and strap.
function eyeMaskRing(T,g,mat,point){
 const verts=[],idx=[],n=32
 for(let i=0;i<n;i++)for(const outer of [false,true])verts.push(...point(i*2*Math.PI/n,outer))
 for(let i=0;i<n;i++){const a=2*i,b=2*((i+1)%n);idx.push(a,b,a+1,a+1,b,b+1)}
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(verts,3));geo.setIndex(idx);geo.computeVertexNormals()
 return wardrobeMesh(T,g,geo,mat)
}
function jockeyZorroMask(T,g,fitted){
 const mat=wardrobeMat(T,0x141318,.93,{side:T.DoubleSide})
 const y=fitted?.034:.035,zc=fitted?.026:.042
 for(const side of [-1,1])eyeMaskRing(T,g,mat,(a,outer)=>{
  const z=side*zc+(outer?.036:.016)*Math.cos(a),yy=y+(outer?.023:.010)*Math.sin(a)
  return [.095-.030*Math.pow(Math.min(1,Math.abs(z)/.075),2),yy,z]
 })
 wardrobeBox(T,g,mat,.099,y,0,.008,.022,.025)
 for(const side of [-1,1])wardrobeTube(T,g,mat,[[.071,y,.062*side],[.02,y,.076*side],[-.070,y,.042*side],[-.083,y,0]],.0085)
}
function badgeShield(T,g,x,y,z,w,h,mat){
 const sh=new T.Shape();sh.moveTo(-w/2,h*.40);sh.lineTo(0,h/2);sh.lineTo(w/2,h*.4);sh.lineTo(w*.38,-h*.23);sh.lineTo(0,-h/2);sh.lineTo(-w*.38,-h*.23);sh.closePath()
 const o=wardrobeMesh(T,g,new T.ShapeGeometry(sh),mat,x,y,z);o.rotation.y=Math.PI/2;return o
}
function policeCap(T,g){
 const navy=wardrobeMat(T,0x1b2c45),black=wardrobeMat(T,0x13161c,.4,{side:T.DoubleSide}),gold=wardrobeMat(T,0xe5be68,.38,{metalness:.55,side:T.DoubleSide})
 wardrobeCylinder(T,g,navy,0,.124,0,.116,.087,.058)
 wardrobeCylinder(T,g,black,0,.094,0,.088,.088,.021)
 wardrobeCylinder(T,g,navy,0,.158,0,.119,.116,.014)
 wardrobeSurface(T,g,black,3,18,(u,v)=>{const a=(v-.5)*Math.PI*.90,r=.084+.075*u;return [r*Math.cos(a),.086-.015*u,.085*Math.sin(a)]})
 badgeShield(T,g,.117,.135,0,.043,.044,gold)
}
const costumeUniforms={
 zorro:{JockeySilk:0x17151c,Silk:0x17151c,JockeyTrim:0x922a35,SilkAccent:0x922a35,Collar:0x18161c,JockeyBreeches:0x252329,Breeches:0x252329},
 police:{JockeySilk:0x263c5b,Silk:0x263c5b,JockeyTrim:0x20314c,SilkAccent:0x20314c,Collar:0x20314c,JockeyBreeches:0x182944,Breeches:0x182944}
}
function createJockeyCostume(T,jockey,key){
 const head=jockey.bones?.Head||jockey.helmet
 if(!head||!jockey.rider||!costumeUniforms[key])return null
 const frames=[],changes=[],originals=new Map()
 jockey.rider.traverse(o=>{
  if(!o.isMesh||Array.isArray(o.material)||!Object.hasOwn(costumeUniforms[key],o.material.name))return
  const original=o.material
  let replacement=originals.get(original)
  if(!replacement){replacement=original.clone();replacement.color.setHex(costumeUniforms[key][original.name]);replacement.map=null;replacement.needsUpdate=true;originals.set(original,replacement)}
  changes.push({o,original,replacement})
 })
 const headFrame=costumeFrame(T,head,jockey.rest?.Head?.q?.clone().invert()||new T.Quaternion())
 frames.push(headFrame)
 const spine=jockey.bones?.Spine
 let chest=null,cape=null
 if(spine&&jockey.rest?.Spine){chest=costumeFrame(T,spine,jockey.rest.Spine.q.clone().invert());frames.push(chest)}
 if(key==='zorro'){
  zorroHat(T,headFrame,[0,.121,0],.183);jockeyZorroMask(T,headFrame,jockey.fitted)
  if(chest){
   const fabric=wardrobeMat(T,0x101016,.96,{side:T.DoubleSide}),red=wardrobeMat(T,0x762532,.88,{side:T.DoubleSide})
   cape=wardrobeSurface(T,chest,[fabric,red],12,14,(u,v)=>[-.107-.23*u,.22-.35*u,(2*v-1)*(.13+.10*u)],true);cape.mesh.name='Jockey Zorro cape'
   wardrobeTube(T,chest,red,[[-.095,.22,-.12],[-.12,.235,0],[-.095,.22,.12]],.012)
  }
 }else{
  policeCap(T,headFrame)
  if(chest){
   const gold=wardrobeMat(T,0xe5be68,.45,{metalness:.45,side:T.DoubleSide}),black=wardrobeMat(T,0x142339)
   badgeShield(T,chest,.133,.18,.080,.048,.055,gold)
   for(const z of [-.117,.117]){wardrobeBox(T,chest,black,0,.229,z,.104,.018,.042);wardrobeBox(T,chest,gold,.027,.241,z,.012,.006,.025)}
  }
 }
 for(const frame of frames){frame.traverse(o=>o.layers.enable(1));frame.visible=false}
 return {show(visible){
  for(const frame of frames)frame.visible=visible
  for(const {o,original,replacement} of changes)o.material=visible?replacement:original
 },update(m,time){
  if(!cape)return
  const wind=clamp(Math.max(m.run||0,m.freeRun||0),0,1),free=clamp(m.free||0,0,1)
  cape.update((u,v)=>{const s=2*v-1,flutter=(.012+.022*wind)*u*Math.sin(time*9-u*6+s*2.4);return [-.111-(.22+.28*wind)*u-.035*Math.cos(s*2)*u,.22-(.35-.20*wind+.04*free)*u+flutter,s*(.13+.085*u)+.012*u*Math.sin(time*5-u*4)]})
 }}
}
// Akhal croup clearance measured in saddle space across sixty mounted poses.
// The cape starts behind the numbered cloth; its hem covers the rump, not the number.
const zorroCroup=[
 [.575,.585,.465,.395,.339,.283],[.627,.653,.546,.363,.322,.257],
 [.670,.694,.576,.412,.332,.316],[.686,.702,.599,.429,.379,.342],
 [.698,.704,.607,.427,.376,.344],[.711,.697,.593,.432,.367,.343],
 [.731,.677,.569,.418,.364,.333],[.748,.613,.522,.370,.314,.284]
]
function croupRadius(x,a){
 const i=clamp((-x-.5)*10,0,6.9999),j=clamp(Math.abs(a)*12/Math.PI,0,4.9999),r=Math.floor(i),c=Math.floor(j),u=i-r,v=j-c
 return (zorroCroup[r][c]*(1-v)+zorroCroup[r][c+1]*v)*(1-u)+(zorroCroup[r+1][c]*(1-v)+zorroCroup[r+1][c+1]*v)*u
}
function horseZorroMask(T,g,eyes,akhal){
 const black=wardrobeMat(T,0x111219,.9,{side:T.DoubleSide}),centerZ=(eyes[0].z+eyes[1].z)*.5
 for(const eye of eyes){
  const side=Math.sign(eye.z-centerZ)||1
  eyeMaskRing(T,g,black,(a,outer)=>{
   const x=eye.x+(outer?.11:.038)*Math.cos(a),y=eye.y+(outer?.071:.033)*Math.sin(a)
   return [x,y,eye.z+side*((akhal?.053:.045)-(outer?.007:0))]
  })
  wardrobeTube(T,g,black,[[eye.x-.09,eye.y+.025,eye.z+side*.046],[eye.x-.18,eye.y+.055,eye.z+side*.035],[eye.x-.22,eye.y+.10,centerZ]],.013)
 }
}
// Two low-rate, smoothly alternating lenses. No lights illuminate the scene or
// strobe the entire screen; playback/photo sampling use the same deterministic time.
function policeLightLevels(time){
 const pulse=.5+.5*Math.sin((Number.isFinite(time)?time:0)*2*Math.PI*.9)
 return [.15+1.65*pulse,.15+1.65*(1-pulse)]
}
function policeLightbar(T,g,akhal){
 const mount=new T.Group();mount.position.set(akhal?-.84:-.66,akhal?.295:.17,0);mount.name='Police lightbar';g.add(mount)
 const base=wardrobeMat(T,0x151a25,.6),metal=wardrobeMat(T,0xb9c1c3,.32,{metalness:.55})
 wardrobeBox(T,mount,base,0,.018,0,.36,.065,.58)
 wardrobeBox(T,mount,metal,0,.058,0,.36,.025,.58)
 const label=document.createElement('canvas');label.width=256;label.height=64
 const c=label.getContext('2d');c.fillStyle='#182b46';c.fillRect(0,0,256,64);c.fillStyle='#f1f4f7';c.font='bold 48px Arial';c.textAlign='center';c.textBaseline='middle';c.fillText('POLICE',128,34)
 const texture=new T.CanvasTexture(label);texture.colorSpace=T.SRGBColorSpace
 const plate=new T.MeshStandardMaterial({map:texture,roughness:.7})
 for(const side of [-1,1]){const panel=wardrobeMesh(T,mount,new T.PlaneGeometry(.30,.048),plate,0,.018,side*.292);panel.rotation.y=side<0?Math.PI:0}
 // Fore and aft red/blue lenses: both colours are readable from a trackside camera.
 const lenses=[0xe92039,0x176cff].map((color,i)=>{
  const mat=wardrobeMat(T,color,.24,{emissive:color,emissiveIntensity:.8})
  wardrobeBox(T,mount,mat,i?-.09:.09,.125,0,.158,.113,.55);return mat
 })
 for(const side of [-1,1])wardrobeTube(T,mount,base,[[0,.016,side*.22],[0,-.09,side*.32],[0,-.30,side*.37]],.016)
 return time=>policeLightLevels(time).forEach((v,i)=>{lenses[i].emissiveIntensity=v})
}
function makeHorseWardrobe(T,{root,saddle,skull,restSkull,eyes,akhal}){
 const props=new Map();let selected=null
 function build(key){
  if(key!=='zorro'&&key!=='police')return null
  const set=new T.Group();set.name='Horse '+key;saddle.add(set)
  let head=null,animate=()=>{}
  if(key==='zorro'){
   head=costumeFrame(T,skull,restSkull);head.name='Horse Zorro headwear'
   const centerZ=(eyes[0].z+eyes[1].z)*.5
   zorroHat(T,head,[akhal?.17:.10,akhal?.177:.19,centerZ],akhal?.255:.28)
   horseZorroMask(T,head,eyes,akhal)
   const black=wardrobeMat(T,0x111218,.96,{side:T.DoubleSide}),trim=wardrobeMat(T,0x802633,.88,{side:T.DoubleSide})
   const capePoint=(u,v,raise=0)=>{
    const side=2*v-1,x=akhal?-.50-.67*u:-.40-.63*u,a=side*(.45+.77*Math.sin(u*Math.PI*.5))
    const r=(akhal?croupRadius(x,a)+.038:.46+.05*Math.cos(a))+raise
    return [x,(akhal?-.45:-.34)+r*Math.cos(a),r*Math.sin(a)]
   }
   const cape=wardrobeSurface(T,set,[black,trim],18,20,capePoint,true);cape.mesh.name='Horse Zorro cape'
   // Small embroidered Zs on both quarters, kept behind the race number.
   const thread=wardrobeMat(T,0xe1cead,.95)
   for(const side of [-1,1]){
    const points=side>0?[[.80,.72],[.36,.72],[.80,.91],[.36,.91]]:[[.36,.28],[.80,.28],[.36,.09],[.80,.09]]
    for(let i=0;i<3;i++){const a=points[i],b=points[i+1],samples=Array.from({length:9},(_,k)=>capePoint(a[0]+(b[0]-a[0])*k/8,a[1]+(b[1]-a[1])*k/8,.010));wardrobeTube(T,set,thread,samples,.008)}
   }
  }else animate=policeLightbar(T,set,akhal)
  for(const g of [set,head].filter(Boolean)){g.traverse(o=>o.layers.enable(1));g.visible=false}
  const prop={show:v=>{set.visible=v;if(head)head.visible=v},update:animate}
  props.set(key,prop);return prop
 }
 return {equip(key){const next=key?(props.get(key)||build(key)):null;if(next===selected)return;selected?.show(false);selected=next;selected?.show(true)},update(time){selected?.update(time)}}
}

// Original lightweight hat and single sequined hoof mitt. Both attach in rest
// metres, so neither inherited bone scale nor replay/photo poses stretch them.
function makeMoonwalkProps(T,skull,restSkull,eyes,hoof,root){
 if(!skull||!hoof)return null
 const head=costumeFrame(T,skull,restSkull);head.name='Moonwalk fedora'
 const hat=new T.Group()
 hat.position.set(.13,.131,(eyes[0].z+eyes[1].z)*.5);hat.rotation.z=-.12;head.add(hat)
 const felt=wardrobeMat(T,0x15151a,.89,{side:T.DoubleSide})
 const ribbon=wardrobeMat(T,0x34343c,.52,{side:T.DoubleSide})
 // Elongated dipped brim, pinched crown, central crease and satin ribbon.
 wardrobeSurface(T,hat,felt,4,40,(u,v)=>{
  const a=2*Math.PI*v,r=.57+.43*u
  return [.28*r*Math.cos(a),-.038*u*Math.cos(a)+.021*u*Math.sin(a)**2,.23*r*Math.sin(a)]
 })
 wardrobeSurface(T,hat,felt,12,40,(u,v)=>{
  const a=2*Math.PI*v,front=Math.max(0,Math.cos(a)),pinch=1-.24*Math.sin(a)**2*front*Math.sin(Math.PI*u*.5)
  const r=1-.11*u
  return [.158*r*Math.cos(a),.185*u-.027*Math.cos(a)**2*u**4,.142*r*pinch*Math.sin(a)]
 })
 wardrobeSurface(T,hat,felt,7,40,(u,v)=>{
  const a=2*Math.PI*v
  return [.158*.89*u*Math.cos(a),.185-.027*Math.cos(a)**2*u-.025*(1-u),.142*.89*u*(1-.24*Math.sin(a)**2*Math.max(0,Math.cos(a)))*Math.sin(a)]
 })
 wardrobeSurface(T,hat,ribbon,3,40,(u,v)=>{
  const a=2*Math.PI*v;return [.160*Math.cos(a),.017+.043*u,.144*Math.sin(a)]
 })
 wardrobeBox(T,hat,ribbon,-.012,.039,.148,.10,.042,.015)
 const inverse=root.getWorldQuaternion(new T.Quaternion()).invert().multiply(hoof.getWorldQuaternion(new T.Quaternion())).invert()
 const glove=costumeFrame(T,hoof,inverse);glove.name='Moonwalk single right hoof glove'
 const cloth=wardrobeMat(T,0xf1f1f4,.43,{metalness:.20}),sequin=wardrobeMat(T,0xe8f2ff,.22,{metalness:.65})
 const sparkle=wardrobeMat(T,0xffffff,.20,{emissive:0x9baac8,emissiveIntensity:.30,metalness:.40})
 const mitt=wardrobeMesh(T,glove,new T.SphereGeometry(1,20,12),cloth,.015,.040,0);mitt.scale.set(.119,.145,.104)
 const cuff=wardrobeCylinder(T,glove,cloth,-.012,.161,0,.083,.095,.065);cuff.rotation.z=-.12
 // Sequins are local geometry and material glints, never scene lights or strobes.
 const gem=new T.OctahedronGeometry(.011,0),instance=new T.InstancedMesh(gem,sequin,54),matrix=new T.Matrix4(),v=new T.Vector3(),q=new T.Quaternion(),scale=new T.Vector3(1,1,1)
 let i=0
 for(let row=0;row<6;row++)for(let c=0;c<9;c++){
  const a=(c+(row%2)*.5)*2*Math.PI/9,b=(row+1)*Math.PI/7
  v.set(.015+.124*Math.sin(b)*Math.cos(a),.040+.149*Math.cos(b),.109*Math.sin(b)*Math.sin(a))
  q.setFromEuler(new T.Euler(b,a,c*.7))
  matrix.compose(v,q,scale);instance.setMatrixAt(i++,matrix)
 }
 instance.instanceMatrix.needsUpdate=true;glove.add(instance)
 for(const [x,y,z] of [[.10,.08,.07],[-.06,.13,.07],[.03,.04,-.108],[.015,-.075,.067]]){
  const o=wardrobeMesh(T,glove,new T.OctahedronGeometry(.018),sparkle,x,y,z);o.scale.y=1.4
 }
 for(const group of [head,glove]){group.traverse(o=>o.layers.enable(1));group.visible=false}
 return {show(active){head.visible=glove.visible=active}}
}
