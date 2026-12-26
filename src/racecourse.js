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
function addScannedCourseGround(T,s,renderer,assets){
 if(!assets.grass)return addVenueGround(T,s,renderer)
 const grass=courseRepeat(assets.grass,300,300)
 const ground=new T.Mesh(new T.PlaneGeometry(900,900),new T.MeshStandardMaterial({
  map:grass,normalMap:courseRepeat(assets.normal,300,300),normalScale:new T.Vector2(.27,.27),
  roughnessMap:courseRepeat(assets.roughness,300,300),roughness:.98,color:0xd8e0ca
 }))
 ground.rotation.x=-Math.PI/2;ground.position.y=-.006;s.add(ground)
 const turfMat={map:assets.grass,normalMap:assets.normal,normalScale:new T.Vector2(.42,.42),roughnessMap:assets.roughness,roughness:1}
 // Subtle stripes transversely across the racing surface. No hard artificial lanes.
 const lanes=[-8,-7.4,-6,-4.5,-3,-1.5,0,1.5,3,4.5,6,7.4,8]
 const tone=(d,u)=>{
  const wear=Math.exp(-((u+3.2)**2)/6),edge=Math.max(0,(Math.abs(u)-6.9)/1.1)
  const stripe=.89+.10*(.5+.5*Math.tanh(3*Math.sin(d*Math.PI/13)))
  const organic=.97+.03*Math.cos(d*.118+u*.46)+.025*Math.sin(d*.041-u*.8)
  return [stripe*organic*(.99+.05*wear-.10*edge),stripe*organic*(1-.18*wear-.20*edge),stripe*organic*(.9-.10*edge)]
 }
 const turf={positions:[],uv:[],colors:[]}
 for(let i=1;i<lanes.length;i++){const data=courseStripData(lanes[i-1],lanes[i],.012,2.8,2,tone);for(const key of Object.keys(turf))turf[key].push(...data[key])}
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
 const bars=[]
 for(const side of [-7,7])for(let m=0;m<LAP;m+=4){
  if(side===-7&&(m<8||m>=592))continue
  const [x,z]=track(m,side),[X,Z]=track(m+4,side)
  part(s,0xf1efe0,x,.52,z,.14,1.04,.14)
  part(s,0xb6b5a5,x,.07,z,.255,.14,.255)
  for(const y of [.52,1]){
   dir.set(X-x,0,Z-z)
   dummy.position.set((x+X)/2,y,(z+Z)/2)
   dummy.quaternion.setFromUnitVectors(up,dir.clone().normalize())
   dummy.scale.set(.11,dir.length()+.025,.11);dummy.updateMatrix();bars.push(dummy.matrix.clone())
  }
 }
 const mesh=new T.InstancedMesh(new T.CylinderGeometry(.5,.5,1,8),mat,bars.length)
 bars.forEach((m,i)=>mesh.setMatrixAt(i,m));s.add(mesh)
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
 makeSign(T,s,'BELLWEATHER PARK',0,12.89,R+35.61,49,.45,Math.PI,'#385951','#f4eedb')
 // Low sponsor boards outside the track and below every camera's optical axis.
 for(const [i,x] of courseStandSections.entries()){
  p(green,x,.65,R+18.9,20.2,1.15,.16)
  makeSign(T,s,['BELLWEATHER PARK','TURF CLUB','RACING ASSOCIATION','ITRF','PARKSIDE STABLES','BELLWEATHER PARK'][i],x,.65,R+18.81,19.9,1.02,Math.PI)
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
 for(const m of [100,200,300,400,500]){
  const number=String(LAP-m),[x,z,yaw]=track(m,-8.7)
  p(white,x,.96,z,.16,1.92,.16)
  p(green,x,1.84,z,1.30,.71,.18).rotation.y=yaw
  for(const dir of [-1,1]){
   makeSign(T,s,number,x+dir*.10*Math.sin(yaw),1.84,z+dir*.10*Math.cos(yaw),1.22,.65,yaw+(dir<0?Math.PI:0))
  }
 }
 // Ornamental planting behind the parade rail, not on the walking lane.
 for(const x of [-43,-34,-25,-16,-7,2,11,23,33]){
  const z=R-24.9
  p(0xaba492,x,.15,z,4.2,.30,1.35)
  p(0x594f3b,x,.29,z,3.96,.12,1.14)
  for(let j=0;j<15;j++){
   const xx=x+(venueHash(j,x,95)-.5)*3.8,zz=z+(venueHash(j,x,34)-.5)*.94
   p(0x4d7345,xx,.46,zz,.4,.54,.36,0,true)
   p([0xe4d5b7,0xb84854,0xe4bd53][j%3],xx,.73,zz,.18,.14,.18,0,true)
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
