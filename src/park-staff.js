// Course staff and works yards. All bearings follow the centreline of the oval.
// Every placement is a fixed course coordinate, outside the white rails.
const parkPosts=[
 {m:114,lane:-21,type:'tower'}, {m:242,lane:39,type:'tower'},
 {m:405,lane:39,type:'tower'}, {m:528,lane:-21,type:'tower'},
 {m:89,lane:-17,type:'tender'}, {m:198,lane:-18,type:'tractor'},
 {m:287,lane:-18,type:'van'}, {m:357,lane:-17,type:'tender'},
 {m:460,lane:-18,type:'tractor'}, {m:561,lane:-17,type:'van'}
]
function addParkStaff(T,s,assets,renderer){
 const load=parkFleet(T,renderer)
 const green=0x184637,cream=0xf1e5c9,gold=0xd9ad54,iron=0x35454a,ink=0x19222c,
  tyre=0x232527,hub=0xaea99a,glass=0x426575,red=0xa33329,white=0xf8f5e7
 const shapes=[new T.BoxGeometry(),new T.CylinderGeometry(.5,.5,1,16),new T.SphereGeometry(.5,10,7)]
 const material=new T.MeshStandardMaterial({roughness:.77})
 const dummy=new T.Object3D(),colour=new T.Color(),up=new T.Vector3(0,1,0)
 const V=(...a)=>new T.Vector3(...a),yards=[]
 // Instance by equipment yard so the camera can cull a complete installation.
 function station(m,lane){
  const [x,z,yaw]=track(m,lane),group=new T.Group()
  group.position.set(x,0,z);group.rotation.y=yaw+(lane>0?Math.PI:0)
  s.add(group)
  const lists=[[],[],[]]
  function bit(c,x,y,z,w,h,d,kind=0,rx=0,ry=0,rz=0){
   dummy.position.set(x,y,z);dummy.rotation.set(rx,ry,rz)
   dummy.scale.set(w,h,d);dummy.updateMatrix()
   lists[kind].push([dummy.matrix.clone(),c])
  }
  function beam(c,p,q,size){
   const dir=q.clone().sub(p)
   dummy.position.copy(p).lerp(q,.5);dummy.scale.set(size,dir.length(),size)
   dummy.quaternion.setFromUnitVectors(up,dir.normalize());dummy.updateMatrix()
   lists[1].push([dummy.matrix.clone(),c])
  }
  function finish(radius){
   lists.forEach((parts,k)=>{
    if(!parts.length)return
    const mesh=new T.InstancedMesh(shapes[k],material,parts.length)
    parts.forEach(([matrix,c],i)=>{mesh.setMatrixAt(i,matrix);mesh.setColorAt(i,colour.setHex(c))})
    group.add(mesh)
   })
   yards.push({group,radius,m,lane})
  }
  function shadow(x,z,w,d){
   const o=addContactShadow(T,group,w,d);o.position.set(x,.043,z)
  }
  function official(x,y,z,seed){
   const skin=[0xd7a17c,0xb57d55,0x895538,0xf2cc9f][seed%4]
   const coat=seed%3?0x23384b:0x404f40
   const b=(c,u,v,w,...size)=>bit(c,x+u,y+v,z+w,...size)
   const at=(u,v,w)=>V(x+u,y+v,z+w)
   b(coat,0,1.14,0,.43,.64,.28,2)
   b(coat,0,.99,0,.375,.32,.226)
   b(white,0,1.36,.103,.16,.17,.043)
   b(0x743339,0,1.31,.136,.047,.21,.024)
   b(skin,0,1.47,0,.14,.16,.15,1)
   b(skin,0,1.6,.014,.205,.274,.231,2)
   b(ink,0,1.708,0,.25,.092,.26,1);b(ink,0,1.669,.062,.26,.022,.265,1)
   b(gold,0,1.701,.13,.053,.037,.016)
   for(const i of [-1,1]){
    const leg=i*.107
    beam(iron,at(leg,.89,0),at(leg*1.4,.1,i*.065),.148)
    b(ink,leg*1.4,.065,.047+i*.065,.137,.1,.25,2)
    const elbow=at(i*.245,1.164,.174)
    beam(coat,at(i*.174,1.361,0),elbow,.123)
    beam(coat,elbow,at(i*.099,1.536,.218),.10)
    b(skin,i*.105,1.539,.22,.079,.105,.12,2)
    b(ink,i*.058,1.6,.207,.086,.176,.086,1,Math.PI/2)
    b(0x527589,i*.058,1.6,.303,.064,.014,.064,1,Math.PI/2)
   }
   b(ink,0,1.589,.186,.13,.051,.071)
   if(y<1)shadow(x,z,.98,.7)
  }
  return {bit,beam,group,finish,shadow,official}
 }
 function observation(post,id){
  const {bit:b,beam,group,finish,shadow,official}=station(post.m,post.lane)
  const floor=3.34
  for(const i of [-1,1]){
   for(const j of [-1,1]){
    b(0xaba794,i*1.22,.14,j*.98,.48,.28,.48)
    b(green,i*1.22,2.72,j*.98,.138,5.32,.138)
    beam(iron,V(i*1.22,.26,j*.98),V(-i*1.22,3.18,j*.98),.065)
    beam(iron,V(i*1.22,.26,j*.98),V(i*1.22,3.18,-j*.98),.065)
    beam(cream,V(i*1.22,4.93,j*.98),V(i*.77,5.36,j*.98),.07)
   }
   b(cream,1.24*i,3.82,0,.105,.99,2.15)
   b(green,1.24*i,4.345,0,.16,.102,2.27)
   b(cream,0,3.82,i*1.01,2.55,.99,.095)
   b(green,0,4.345,i*1.01,2.67,.099,.17)
   b(green,0,5.63,i*.678,3.16,.126,1.51,0,i*.3)
   b(white,0,5.377,i*1.384,3.15,.106,.086)
   beam(iron,V(-1.5,0,i*.31),V(-1.32,3.35,i*.31),.046)
  }
  for(let i=0;i<11;i++)b(iron,-1.475+i*.016,.24+.282*i,0,.056,.044,.69)
  b(iron,0,3.21,0,2.88,.26,2.37)
  b(gold,0,3.15,0,2.92,.054,2.4)
  b(cream,0,5.335,0,2.93,.083,2.49)
  b(green,0,5.857,0,3.21,.096,.156)
  b(iron,.91,6.26,0,.037,1.48,.037,1)
  b(cream,.91,7.012,0,.084,.094,.084,2)
  makeSign(T,group,'POST  '+id,0,3.85,1.071,1.73,.54,0,'#173c34','#f9e6ab')
  official(-.29,floor,.51,id)
  shadow(.85,-.55,6.2,4.76)
  finish(2.4)
 }
 const gravel=new T.MeshStandardMaterial({color:assets.gravel?0xb3a892:0x998e76,roughness:1,map:courseRepeat(assets.gravel,3.8,3.1)||null})
 function vehicle(post,id){
  const {bit:b,beam,group,finish,shadow,official}=station(post.m,post.lane)
  const tractor=post.type==='tractor',van=post.type==='van'
  const paint=tractor?0x35644b:van?cream:0x265143
  // Recessed pull-off connected to the inner service road.
  const pad=new T.Mesh(new T.PlaneGeometry(9,8),gravel)
  pad.rotation.x=-Math.PI/2;pad.position.set(0,.024,2.5);group.add(pad)
  // Preserve the original vehicle as a fallback until its replacement is ready.
  const fallbackStart=group.children.length
  const wheels=(x,r,z)=>{
   for(const side of [-1,1]){
    const disc=(c,offset,d,w)=>b(c,x,r+.024,side*(z+offset),d,w,d,1,Math.PI/2)
    disc(tyre,0,r*2,.32);disc(0x454948,.161,r*1.48,.03)
    disc(tractor?0xe6c07d:hub,.178,r*1.18,.045);disc(iron,.209,r*.56,.046)
    for(let j=0;j<6;j++)b(hub,x+r*.38*Math.cos(j*Math.PI/3),r+.024+r*.38*Math.sin(j*Math.PI/3),side*(z+.21),.041,.041,.037,2)
   }
  }
  b(iron,0,.472,0,3.67,.27,1.42)
  if(tractor){
   wheels(-1.06,.787,.883);wheels(1.22,.508,.782)
   b(paint,.95,1.137,0,1.91,.87,1.05);b(ink,1.92,1.15,0,.08,.64,.88)
   for(let i=0;i<8;i++)b(iron,1.97,.88+.077*i,0,.032,.031,.84)
   b(gold,.958,1.388,0,1.946,.075,1.068)
   b(iron,.52,2.03,-.36,.112,1.13,.112,1);b(ink,.52,2.55,-.36,.15,.44,.15,1)
   b(glass,-.696,1.961,0,1.336,1.21,1.14)
   b(cream,-.698,2.634,0,1.69,.13,1.556)
   for(const sign of [-1,1]){
    b(paint,-1.06,1.653,.891*sign,1.35,.1,.52)
    b(white,1.96,1.395,.335*sign,.093,.16,.16,2)
    for(const x of [-1.36,-.02])b(iron,x,1.97,.599*sign,.075,1.27,.09)
   }
   // Tow bar and gang mower rollers.
   beam(iron,V(-1.61,.6,0),V(-2.83,.3,0),.084)
   for(let j=-1;j<=1;j++){
    b(green,-2.9,.443,j*1.04,.776,.13,1.01)
    b(iron,-2.96,.205,j*1.04,.349,.953,.349,1,Math.PI/2)
   }
  }else{
   wheels(-1.45,.405,.787);wheels(1.39,.405,.787)
   b(paint,-.02,.89,0,4.45,.702,1.812)
   b(paint,.45,1.564,0,1.64,.657,1.805)
   b(glass,1.307,1.57,0,.069,.738,1.684,0,0,0,.29)
   b(cream,.43,1.954,0,1.967,.127,1.89)
   b(ink,2.228,.961,0,.05,.314,1.134)
   b(iron,2.26,.625,0,.18,.16,1.944)
   b(iron,-2.265,.59,0,.15,.152,1.938)
   for(let j=0;j<4;j++)b(hub,2.26,.87+j*.063,0,.026,.018,1.076)
   b(0xf4cb51,-2.259,.796,0,.031,.132,.58)
   if(van){b(paint,-1.31,1.605,0,1.87,.866,1.809);b(white,-1.311,2.035,0,1.904,.1,1.85)}
   else{
    b(iron,-1.315,1.237,0,1.736,.056,1.65)
    for(let j=0;j<3;j++)b(0x738a45,-.814-j*.48,1.458,0,.408,1.39,.408,1,Math.PI/2)
   }
   for(const sign of [-1,1]){
    b(red,-2.266,.966,sign*.783,.045,.32,.143)
    b(0xfff5bc,2.241,.972,sign*.723,.085,.246,.246,2)
    b(glass,.415,1.575,sign*.909,1.38,.603,.031)
    b(iron,.171,1.574,sign*.927,.077,.62,.023)
    b(ink,1.101,1.493,sign*1.013,.145,.184,.153)
    b(iron,.044,1.146,sign*.922,.195,.047,.041)
    b(van?green:gold,-.042,.99,sign*.92,4.32,.118,.029)
    if(!van)b(paint,-1.352,1.315,.87*sign,1.766,.23,.075)
    if(van)makeSign(T,group,'COURSE STAFF',-1.297,1.561,sign*.922,1.51,.371,sign<0?Math.PI:0)
   }
  }
  finish(tractor?8:5)
  const fallback=group.children.slice(fallbackStart)
  shadow(0,0,6.5,3.64)
  const key=tractor?'tractor':van?'van':post.m===89?'utility':'estate'
  load(key,obj=>{
   group.remove(...fallback)
   for(const item of fallback){
    if(item.isInstancedMesh)item.dispose()
    else {item.geometry.dispose();item.material.map?.dispose();item.material.dispose()}
   }
   obj.position.y=.027;group.add(obj)
  })
  // Keep the attendant independent of the replaceable vehicle batch.
  const attendant=station(post.m,post.lane)
  attendant.official(3.16,.025,1.16,id)
  attendant.finish(tractor?8:5)
  if(tractor){
   const tank=post.m===198
   pad.scale.x=1.45;pad.position.x=-1.9
   load(tank?'V36':'V37',obj=>{
    obj.position.set(tank?-4.39:-3.64,.026,0)
    group.add(obj);shadow(tank?-4:-3.45,0,4.2,tank?2.75:4)
   })

  }
 }
 function transport(m,television){
  load('truck',obj=>{
   const {group,bit,finish,shadow}=station(m,-20)
   const pad=new T.Mesh(new T.PlaneGeometry(12,8),gravel)
   pad.rotation.x=-Math.PI/2;pad.position.set(0,.024,2);group.add(pad)
   obj.position.y=.027;group.add(obj);shadow(0,0,9,4)
   for(const side of [-1,1]){
    const z=side*1.403
    bit(green,-.98,1.27,z,4.84,.21,.04)
    bit(gold,-.98,1.43,z,4.84,.045,.04)
    makeSign(T,group,television?'PARK TV   •   OB 1':'BELLWEATHER STUD',-1,1.98,z*1.024,3.44,.63,side<0?Math.PI:0)
    if(!television)for(let i=0;i<4;i++){
     const x=-2.8+i*1.17
     bit(iron,x,2.84,z,.91,.55,.049)
     bit(glass,x,2.84,z*1.022,.83,.46,.035)
     bit(cream,x,2.84,z*1.04,.05,.47,.03)
    }
   }
   if(television){
    bit(iron,-2.68,4.47,0,.095,2.12,.095,1)
    for(let j=0;j<4;j++)bit(iron,-2.68,5.47-j*.16,0,.055,.043,1.1-j*.13)
    bit(cream,.04,3.63,0,1.45,.25,.98)
    for(let i=0;i<2;i++){
     const x=-4.12-i*.73
     bit(ink,x,.35,0,.61,.38,.61,1,Math.PI/2)
     for(const z of [-.21,.21])bit(iron,x,.35,z,.66,.05,.66,1,Math.PI/2)
    }
   }else{
    bit(green,-3.46,1.65,0,.08,2.5,2.49)
    for(let j=0;j<8;j++)bit(iron,-3.52,.6+j*.29,0,.05,.045,2.37)
   }
   finish(8)
  })
 }
 transport(245,false);transport(396,true)
 const lot=station(321,-20)
 const surface=new T.Mesh(new T.PlaneGeometry(21,9),gravel)
 surface.rotation.x=-Math.PI/2;surface.position.set(0,.024,1.5);lot.group.add(surface)
 for(let i=0;i<=6;i++)lot.bit(cream,-9+i*3,.031,0,.075,.012,5.4)
 ;['estate','sedan','utility','sedan','estate'].forEach((key,i)=>load(key,obj=>{
  const x=-7.5+i*3+(i>2?3:0)
  obj.position.set(x,.027,0);obj.rotation.y=(i%2?1:-1)*Math.PI/2+.028*(i-2)
  lot.group.add(obj);lot.shadow(x,0,3.12,6)
 }))
 lot.finish(12)
 let n=0
 parkPosts.forEach((post,i)=>post.type==='tower'?observation(post,++n):vehicle(post,i))
 const eye=V(),dir=V(),offset=V()
 return (cam,seconds,shot)=>{
  cam.getWorldDirection(dir);eye.copy(cam.position)
  // Retain scenery behind the field, suppress any near foreground occluder.
  for(const {group,radius,m,lane} of yards){
   offset.copy(group.position).sub(eye)
   const depth=offset.dot(dir)
   // Two fixed long lenses look across the service bays. Cull the row
   // for the whole shot, never as a horse passes an individual vehicle.
   const nearBend=shot==='Rail'&&m>=FINAL_TURN&&m<=HOME_START
   const back=shot==='Infield'&&m>=TURN_IN&&m<FINAL_TURN
   group.visible=!(lane<0&&(nearBend||back))&&(depth>radius+3||depth < -radius)
  }
 }
}
