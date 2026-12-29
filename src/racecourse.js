// Bellweather Park — custom racecourse architecture and browser-sized scanned surfaces.
// Geometry is presentation-only; no new collision, pricing or physics state.
const COURSE_VERSION='0.14.0'
const courseTextureFiles={grass:'grass-color.webp',normal:'grass-normal.webp',roughness:'grass-roughness.webp',gravel:'gravel-color.webp'}
const courseModern=(search=location.search)=>new URLSearchParams(search).get('venue')!=='classic'
async function loadCourseTextures(T,renderer){
 const loader=new T.TextureLoader(),out={}
 await Promise.all(Object.entries(courseTextureFiles).map(async ([key,file])=>{
  try{
   const tex=await loader.loadAsync('./assets/racecourse/'+file+'?v='+COURSE_VERSION)
   tex.wrapS=tex.wrapT=T.RepeatWrapping
   tex.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy())
   if(key==='grass'||key==='gravel')tex.colorSpace=T.SRGBColorSpace
   out[key]=tex
  }catch(error){console.warn('Racecourse texture fallback:',file,error)}
 }))
 return out
}
function courseRepeat(tex,u,v){
 if(!tex)return undefined
 const t=tex.clone();t.repeat.set(u,v);t.needsUpdate=true;return t
}
// A continuous oval strip. UVs run in track coordinates, not screen-space.
function courseStripData(inner,outer,height,period=2.8,step=2,tone=()=>[1,1,1]){
 const positions=[],uv=[],colors=[]
 // Integral number of texture repeats at the closing seam.
 const repeat=Math.max(1,Math.round(LAP/period))
 function vertex(m,lane){
  const [x,z]=track(m,lane)
  positions.push(x,height,z);uv.push(m/LAP*repeat,lane/period)
  colors.push(...tone(m,lane))
 }
 for(let m=0;m<LAP;m+=step){
  const next=Math.min(LAP,m+step)
  for(const [d,l] of [[m,inner],[m,outer],[next,outer],[m,inner],[next,outer],[next,inner]])vertex(d,l)
 }
 return {positions,uv,colors}
}
function courseStrip(T,scene,data,material){
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(data.positions,3))
 geo.setAttribute('uv',new T.Float32BufferAttribute(data.uv,2))
 geo.setAttribute('color',new T.Float32BufferAttribute(data.colors,3))
 geo.computeVertexNormals()
 const mesh=new T.Mesh(geo,new T.MeshStandardMaterial({...material,side:T.DoubleSide,vertexColors:true}))
 scene.add(mesh);return mesh
}
// Align the mowing passes and broad patches of wear at the lap seam.
function courseTurfTint(m,u){
 const a=2*Math.PI*(m%LAP)/LAP
 const edge=Math.max(0,(Math.abs(u)-6.9)/1.1)
 const wear=Math.exp(-((u+3.15+.38*Math.sin(7*a))**2)/5)
 const stripe=.91+.108*Math.tanh(8*Math.sin(39*a+.07*u))
 const patch=.055*Math.sin(17*a+.23*u)*Math.cos(39*a+.92*u)+.046*Math.sin(63*a-.3*u)
 const scuff=wear*(.68+.31*Math.sin(42*a+u)+.19*Math.cos(71*a-.5*u))
 const shade=stripe*(1+patch+.035*Math.sin(4*a-u*.8)-.23*edge)
 return [shade*(.785+.26*scuff),shade*(1.09-.19*scuff),shade*(.95-.18*scuff)]
}
function addScannedCourseGround(T,s,renderer,assets){
 if(!assets.grass)return addVenueGround(T,s,renderer)
 const grass=courseRepeat(assets.grass,300,300)
 const ground=new T.Mesh(new T.PlaneGeometry(900,900),new T.MeshStandardMaterial({
  map:grass,normalMap:courseRepeat(assets.normal,300,300),normalScale:new T.Vector2(.27,.27),
  roughnessMap:courseRepeat(assets.roughness,300,300),roughness:.98,color:0xb7dacc
 }))
 ground.rotation.x=-Math.PI/2;ground.position.y=-.006;s.add(ground)
 const turfMat={map:assets.grass,normalMap:assets.normal,normalScale:new T.Vector2(.54,.54),roughnessMap:assets.roughness,roughness:1}
 // Subtle stripes transversely across the racing surface. No hard artificial lanes.
 const lanes=[-8,-7.4,-6,-4.5,-3,-1.5,0,1.5,3,4.5,6,7.4,8]
 const tone=courseTurfTint
 const turf={positions:[],uv:[],colors:[]}
 for(let i=1;i<lanes.length;i++){const data=courseStripData(lanes[i-1],lanes[i],.012,3.28,1.25,tone);for(const key of Object.keys(turf))turf[key].push(...data[key])}
 courseStrip(T,s,turf,turfMat)
 return grass
}
// Real stone scan is used for walking paths rather than replacing the turf racing surface.
function addCoursePaths(T,s,assets){
 const mat={map:assets.gravel||null,color:assets.gravel?0xddd2ba:0xb6ae99,roughness:1}
 const shade=(m,u)=>{const t=.88+.12*venueHash(Math.floor(m/2),Math.round(u),312);return [t,t,t]}
 for(const [a,b] of [[-11.8,-9.8],[13.9,16.4]])courseStrip(T,s,courseStripData(a,b,.022,2.6,2,shade),mat)
}
function addRacecourseRails(T,s,part){
 const dummy=new T.Object3D(),up=new T.Vector3(0,1,0),dir=new T.Vector3(),mat=new T.MeshStandardMaterial({color:0xf2f1e5,roughness:.48})
 // Project rail and post shadows in the key light direction in one draw.
 const shade=[]
 function cast(x,z,X,Z,width){
  const k=.5*width/Math.hypot(X-x,Z-z),a=(Z-z)*k,b=(x-X)*k
  const A=[x+a,.017,z+b],B=[x-a,.017,z-b],C=[X-a,.017,Z-b],D=[X+a,.017,Z+b]
  shade.push(...A,...B,...C,...A,...C,...D)
 }
 const bars=[],sleeves=[]
 for(const side of [-7,7])for(let m=0;m<LAP;m+=4){
  if(side===-7&&(m<8||m>=LAP-8))continue
  const [x,z]=track(m,side),[X,Z]=track(Math.min(LAP,m+4),side)
  const tone=venueHash(m,side,85)
  const yaw=Math.atan2(z-Z,X-x)
  const post=(colour,y,w,h,d)=>{part(s,colour,x,y,z,w,h,d).rotation.y=yaw}
  post(tone<.3?0xe4e2d4:0xf4f2e6,.514,.134,1.005,.124)
  post(0x888c7b,.064,.25,.106,.22)
  post(0x304f43,.149,.158,.068,.152)
  post(0xb0afa1,.955,.15,.06,.14)
  post(0xf5f4e9,1.045,.162,.068,.158)
  cast(x,z,x+8/13,z-6/13,.15)
  for(const y of [.52,1]){
   const dx=8*y/13,dz=-6*y/13
   cast(x+dx,z+dz,X+dx,Z+dz,y===1?.14:.085)
   dir.set(X-x,0,Z-z)
   dummy.position.set((x+X)/2,y,(z+Z)/2)
   dummy.quaternion.setFromUnitVectors(up,dir.clone().normalize())
   dummy.scale.set(y===1?.135:.08,dir.length()+.025,y===1?.135:.08);dummy.updateMatrix();bars.push(dummy.matrix.clone())
   dummy.position.set(x,y,z);dummy.scale.setScalar(y===1?.16:.107)
   dummy.scale.y=.29;dummy.updateMatrix();sleeves.push(dummy.matrix.clone())
  }
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(shade,3))
 s.add(new T.Mesh(g,new T.MeshBasicMaterial({color:0x17293a,transparent:true,opacity:.29,side:T.DoubleSide,depthWrite:false,forceSinglePass:true})))
 const mesh=new T.InstancedMesh(new T.CylinderGeometry(.5,.5,1,8),mat,bars.length)
 bars.forEach((m,i)=>mesh.setMatrixAt(i,m));s.add(mesh)
 const couplings=new T.InstancedMesh(new T.CylinderGeometry(.5,.5,1,10),new T.MeshStandardMaterial({color:0xe6e2ce,roughness:.65}),sleeves.length)
 sleeves.forEach((m,i)=>couplings.setMatrixAt(i,m));s.add(couplings)
}
const courseStandSections=Object.freeze([-60,-36,-12,12,36,60])
function courseSeatLayout(){
 const seats=[]
 for(let section=0;section<courseStandSections.length;section++)for(let row=0;row<9;row++)for(let k=0;k<24;k++){
  const x=courseStandSections[section]+(k-11.5)*.86
  const y=.72+row*.72,z=R+36.5+row*1.78
  const seed=section*101+row*37
  seats.push({x,y,z,occupied:venueHash(seed,k,783)>.29,shade:venueHash(seed,k,184),coat:venueHash(seed,k,883),skin:venueHash(seed,k,191)})
 }
 return seats
}
function addRacecourseStructures(T,s,part,assets,detailedCrowd=false){
 const white=0xe4e2d6,cream=0xe4dac5,green=0x385951,steel=0x58706c,asphalt=0x969994,concrete=0xb8b5a8,glass=0x365b66
 const p=(color,x,y,z,a,b,d,rotation=0,round=false)=>part(s,color,x,y,z,a,b,d,rotation,round)
 addParkBorders(T,s)
 const z0=R+36.5,roofZ=R+46,back=R+55
 // Grandstand front remains behind the camera lane (34), roof is above the camera height.
 p(asphalt,0,.045,R+26,148,.09,16.8)
 const shadowRoot=new T.Group();shadowRoot.position.set(0,.11,R+45);s.add(shadowRoot);addContactShadow(T,shadowRoot,151,29)
 p(concrete,0,.14,R+35.1,147,.25,1.5)
 p(0x898d81,0,.28,R+35.1,147,.06,1.45)
 // Terraced concrete, green seating banks, stairs and front safety rail.
 for(const x of courseStandSections){
  for(let row=0;row<9;row++){
   const y=.72+row*.72,z=z0+row*1.78
   p(concrete,x,y/2,z,23.5,y,1.80)
   p(0xd2cfc1,x,y+.035,z-.72,23.4,.07,.20)
   p(row%3===0?0x50746b:0x61867a,x,y+.19,z+.32,20.7,.27,.57)
   p(0x355e55,x,y+.54,z+.62,20.7,.62,.12)
   // Stairs at each section boundary. Contrasting nosings.
   p(0xc7c3b6,x+11.15,y+.13,z,1.33,.24,1.4)
   p(cream,x+11.15,y+.26,z-.62,1.33,.035,.10)
  }
  for(const dx of [-11.75,11.75]){
   p(steel,x+dx,6.25,R+39,.36,12.5,.36)
   p(steel,x+dx,6.65,R+54,.36,13.3,.36)
   p(white,x+dx,12.32,roofZ,.30,.65,16.3)
   // Diagonal roof truss brace; not in front of the broadcast camera.
   p(steel,x+dx,11.4,R+42.3,.20,3.05,.20).rotation.x=-.91
  }
  p(white,x,1.50,R+35.73,23.5,.10,.10)
  for(let k=-10;k<=10;k+=2)p(white,x+k,.94,R+35.73,.095,1.12,.095)
 }
 const coats=[0x415a6b,0x9a584c,0xd3cbb4,0x56756b,0x7d7060,0xdad9d1,0x374753,0xa6a39c,0x474548]
 const skins=[0x9d6d4d,0xc38f68,0xe6bda0,0xb57c5a],hair=[0x524335,0x786551,0x302d2b,0xbbaa94]
 if(!detailedCrowd)for(const seat of courseSeatLayout()){
  if(!seat.occupied)continue
  const {x,y,z,shade,coat,skin}=seat
  const color=coats[Math.floor(coat*coats.length)],head=skins[Math.floor(skin*skins.length)]
  const h=.53+.11*shade,xx=x+(shade-.5)*.16
  p(color,xx,y+.29,z-.12,.42,.18,.54)
  p(color,xx,y+.45+h*.23,z+.1,.40,h,.30,0,true)
  p(head,xx,y+.57+h*.48,z+.07,.23,.27,.23,0,true)
  p(hair[Math.floor(shade*hair.length)],xx,y+.69+h*.48,z+.085,.22,.12,.22,0,true)
 }
 // Club colours above the canopy. Fold the cloth into one static mesh.
 const cloth=[],dyes=[]
 for(const [index,x] of [-69,-46,-23,0,23,46,69].entries()){
  const z=R+40
  p(white,x,15.78,z,.10,5.6,.10)
  p(0xe8bc63,x,18.64,z,.23,.23,.23,0,true)
  const fly=(u,v,band)=>{
   const t=u+.14*(1-Math.abs(2*v-1))*Math.sin(Math.PI*u)
   cloth.push(x+3.1*t,18.36-v*1.52-.22*t+.09*t*Math.cos(9*t+index),z+t*(.36*Math.sin(10*t+index+v*.55)-.38))
   const shade=.83+.17*Math.cos(t*10+index)
   const colour=band===1?0xe5bd64:index%2?0xf6f0de:0x1b594c
   const c=new T.Color(colour).multiplyScalar(shade)
   dyes.push(c.r,c.g,c.b)
  }
  for(const [band,start,end] of [[0,0,.26],[1,.26,.41],[2,.41,1]]){
   for(let k=0;k<7;k++)for(let j=0;j<4;j++){
    const a=start+(end-start)*k/7,b=start+(end-start)*(k+1)/7
    for(const [u,v] of [[a,j],[a,j+1],[b,j+1],[a,j],[b,j+1],[b,j]])fly(u,v/4,band)
   }
  }
 }
 const flags=new T.BufferGeometry()
 flags.setAttribute('position',new T.Float32BufferAttribute(cloth,3))
 flags.setAttribute('color',new T.Float32BufferAttribute(dyes,3))
 flags.computeVertexNormals()
 const clothMesh=new T.Mesh(flags,new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}))
 clothMesh.name='BellweatherFlagCloth';s.add(clothMesh)
 // Steel roof, ribbed sheeting, deep fascia and two-storey glazed hospitality building.
 p(cream,0,13.10,roofZ,147.5,.32,20.5).rotation.x=-.035
 p(0x34574f,0,12.87,R+35.75,147.5,.55,.24)
 p(cream,0,12.52,R+35.70,146.7,.11,.27)
 for(let x=-73;x<=73;x+=3.6)p(0x80918a,x,13.30,roofZ,.09,.10,20.2).rotation.x=-.035
 p(concrete,0,6.6,back,146.8,13.2,1.4)
 p(glass,0,8.63,back-.76,143,2.05,.16)
 p(glass,0,11.35,back-.77,143,1.80,.15)
 for(let x=-71;x<=71;x+=2.55){
  p(cream,x,8.63,back-.85,.12,2.14,.12)
  p(cream,x,11.35,back-.85,.12,1.91,.12)
 }
 for(const y of [7.56,9.72,10.38,12.29])p(white,0,y,back-.86,144,.12,.23)
 // Low sponsor boards outside the track and below every camera's optical axis.
 for(const [i,x] of courseStandSections.entries()){
  p(green,x,.65,R+18.9,20.2,1.15,.16)
 }
 // Two original clubhouse wings and a stable block behind the far straight.
 // Building fronts are more than 39m beyond the course centreline.
 function pavilion(x,z,w,d,sign,front){
  const wall=0xd5c3aa,brick=0xa69b88,roof=0x43534e
  p(brick,x,.28,z,w+.45,.56,d+.4)
  p(wall,x,2.4,z,w,3.7,d)
  const slope=.28
  for(const side of [-1,1]){
   p(roof,x,4.58,z+side*d*.265,w+.8,.23,d*.58).rotation.x=side*slope
   p(cream,x,4.18,z+side*(d*.5+.30),w+.8,.18,.17)
  }
  // A louvred lantern and pitched copper cap, visible over the far rail.
  p(cream,x,5.95,z,2.85,1.65,2.85)
  for(const side of [-1,1]){
   p(green,x,6.05,z+side*1.44,2.2,.94,.08)
   p(green,x+side*1.44,6.05,z,.08,.94,2.2)
   for(let k=-1;k<=1;k++)p(cream,x,6.05+k*.23,z+side*1.5,2.28,.06,.09)
   p(roof,x,7.12,z+side*.79,3.46,.19,1.95).rotation.x=side*.48
  }
  p(cream,x,8.15,z,.09,1.4,.09)
  p(0xd5ab59,x,8.9,z,.28,.28,.28,0,true)
  const fz=z+front*(d*.5+.04)
  for(let dx=-w/2+2;dx<w/2-1;dx+=3.2){
   p(white,x+dx,2.65,fz,2.03,1.81,.15)
   p(glass,x+dx,2.65,fz+front*.09,1.79,1.57,.09)
   p(white,x+dx,2.65,fz+front*.15,.08,1.57,.10)
   p(white,x+dx,2.65,fz+front*.16,1.79,.08,.10)
  }
  p(green,x,3.87,fz+front*.15,Math.min(12,w-.6),.65,.20)
  makeSign(T,s,sign,x,3.87,fz+front*.26,Math.min(11.7,w-.9),.56,front===1?0:Math.PI)
  p(cream,x-.12,4.96,z,w+.9,.18,.19)
  for(const dx of [-w*.32,w*.32]){
   p(0x807d72,x+dx,5.08,z-.6,.65,1.27,.71)
   p(0x4c564e,x+dx,5.70,z-.6,.83,.13,.80)
  }
 }
 pavilion(-90,R+45,20,10,'TURF CLUB',-1)
 pavilion(90,R+45,20,10,'RACE OFFICE',-1)
 pavilion(-52,-R-46,37,12,'PARKSIDE STABLES',1)
 pavilion(38,-R-48,29,11,'THE RACING CLUB',1)
 // Quarter-lap & final-straight marker posts, kept out of the rail and running lanes.
 for(let m=LAP-100;m>0;m-=100){
  const number=String(LAP-m),[x,z,yaw]=track(m,-8.7)
  const colour=m===LAP-100?0xaf2f30:green
  p(white,x,.96,z,.164,1.92,.164).rotation.y=yaw
  p(colour,x,.124,z,.304,.24,.304).rotation.y=yaw
  for(const y of [.46,.92,1.38])p(colour,x,y,z,.175,.228,.175).rotation.y=yaw
  p(white,x,2.23,z,1.38,.074,.19).rotation.y=yaw
  p(0xe8bd60,x,2.331,z,.158,.158,.158,0,true)
  p(colour,x,1.84,z,1.30,.71,.18).rotation.y=yaw
  for(const dir of [-1,1]){
   makeSign(T,s,number,x+dir*.10*Math.sin(yaw),1.84,z+dir*.10*Math.cos(yaw),1.22,.65,yaw+(dir<0?Math.PI:0),m===LAP-100?'#a9302f':'#204535')
  }
 }
 // Ornamental planting behind the parade rail, not on the walking lane.
 for(const x of [-43,-34,-25,-16,-7,2,11,23,33]){
  const z=R-24.9
  p(0xaba492,x,.15,z,4.2,.30,1.35)
  p(0x594f3b,x,.29,z,3.96,.12,1.14)
  for(let j=0;j<15;j++){
   const xx=x+(venueHash(j,x,95)-.5)*3.8,zz=z+(venueHash(j,x,34)-.5)*.94
   p(0x375231,xx,.49,zz,.52,.51,.49,0,true)
   p([0xe4d5b7,0xb84854,0xe4bd53][j%3],xx,.70,zz,.11,.10,.11,0,true)
  }
 }
 // Concourse lamps positioned beyond all low broadcast mounts.
 for(let x=-68;x<=68;x+=17){
  const z=R+35.3
  p(steel,x,2.2,z,.14,4.4,.14)
  p(steel,x,4.45,z,.72,.12,.14)
  p(cream,x-.30,4.47,z,.34,.21,.29)
  p(cream,x+.30,4.47,z,.34,.21,.29)
 }
}

// Continuous clipped hedges behind the service paths, with low flower drifts
// in front. Leave the home gate opening clear for the tow vehicle.
function parkBorders(){
 const beds=[]
 for(const lane of [-13.4,20.8])for(let m=0;m<LAP;m+=2){
  if(m<14||m>LAP-16||m%50>=46)continue
  if(lane>0&&(m>=HOME_START-2||m<TURN_IN))continue
  const [x,z]=track(m,lane),[X,Z]=track(m+2,lane)
  beds.push({x:(x+X)/2,z:(z+Z)/2,yaw:Math.atan2(z-Z,X-x),length:Math.hypot(X-x,Z-z),m,lane})
 }
 return beds
}
function addParkBorders(T,s){
 const beds=parkBorders(),obj=new T.Object3D(),tint=new T.Color()
 const canvas=document.createElement('canvas');canvas.width=512;canvas.height=192
 const c=canvas.getContext('2d'),rand=sceneryRandom(3472)
 c.fillStyle='#24442b';c.fillRect(0,0,512,192)
 for(let j=0;j<13500;j++){
  const x=rand()*512,y=rand()*192,v=rand()*(1-y/350),size=1+rand()*4
  c.fillStyle='rgb('+Math.floor(23+75*v)+','+Math.floor(46+92*v)+','+Math.floor(24+36*v)+')'
  c.fillRect(x,y,size,size*.73)
 }
 const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
 const hedge=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshLambertMaterial({map}),beds.length)
 const clumps=new T.InstancedMesh(new T.SphereGeometry(.5,5,3),new T.MeshLambertMaterial(),beds.length*12)
 const colours=[0xd74859,0xffdf91,0xfff3dc,0xc64058,0xf6b751]
 for(const [i,bed] of beds.entries()){
  const {x,z,yaw,length,m,lane}=bed,h=lane<0?.59:1.04
  obj.position.set(x,h*.5,z);obj.rotation.set(0,yaw,0);obj.scale.set(length+.035,h+.006*(i%2),1.03);obj.updateMatrix()
  hedge.setMatrixAt(i,obj.matrix)
  const bloom=colours[Math.floor(m/10)%colours.length]
  for(let k=0;k<6;k++){
   const u=((k+rand()*.45)/6-.46)*length,v=-Math.sign(lane)*(.63+rand()*.16)
   const px=x+Math.cos(yaw)*u+Math.sin(yaw)*v,pz=z-Math.sin(yaw)*u+Math.cos(yaw)*v
   const size=.31+rand()*.19,j=i*12+2*k
   obj.position.set(px,.14,pz);obj.scale.set(.53,size,.58);obj.updateMatrix()
   clumps.setMatrixAt(j,obj.matrix);clumps.setColorAt(j,tint.setHex(0x47632c).multiplyScalar(.64+rand()*.52))
   obj.position.y+=size*.43;obj.scale.set(.18+rand()*.15,.09+rand()*.08,.24);obj.updateMatrix()
   clumps.setMatrixAt(j+1,obj.matrix);clumps.setColorAt(j+1,tint.setHex(bloom).multiplyScalar(.66+rand()*.55))
  }
 }
 s.add(hedge,clumps)
}
