// Towable 8-stall gate positioned at the start/finish line, +X is race direction.
function makeStartingGate(T,scene,part){
 const root=new T.Group(),steel=0x42665d,dark=0x293e38,cream=0xe7e9d9
 const [x,z]=track(0);scene.add(root)
 const shadow=addContactShadow(T,root,5.7,13.5);shadow.position.x=-1.8;shadow.material=shadow.material.clone();shadow.material.opacity=.39
 const box=(group,c,x,y,z,a,b,d)=>part(group,c,x,y,z,a,b,d)
 const width=8*STALL_WIDTH,half=width/2,front=.31,back=-4.25
 // The static structure is deliberately open-sided so the racers remain visible.
 for(let i=0;i<=8;i++){
  const lane=(i-4)*STALL_WIDTH
  for(const end of [front,back]){
   box(root,steel,end,1.58,lane,.115,3.16,.115)
   box(root,dark,end,.16,lane,.22,.32,.21)
  }
  for(const y of [.55,1.18,2.13,3.07])box(root,y>2?steel:dark,(front+back)/2,y,lane,front-back,.09,.085)
  // Low padded panels visually separate loaded horses without obscuring their heads.
  box(root,steel,-2.02,.74,lane,3.68,.52,.065)
 }
 for(const x of [front,back]){
  box(root,steel,x,3.19,0,.18,.26,width+.2)
  box(root,cream,x,3.34,0,.22,.07,width+.25)
 }
 box(root,dark,(front+back)/2,3.08,-half,front-back,.12,.14)
 box(root,dark,(front+back)/2,3.08,half,front-back,.12,.14)
 const sign=(label,x,y,z,w,h,bg='#28463c',fg='#f0f2df')=>{
  const canvas=document.createElement('canvas');canvas.width=label.length>3?1024:128;canvas.height=128
  const c=canvas.getContext('2d');c.fillStyle=bg;c.fillRect(0,0,canvas.width,128)
  c.fillStyle=fg;c.font='bold '+(label.length>3?78:100)+'px Arial';c.textBaseline='middle';c.textAlign='center';c.fillText(label,canvas.width/2,66)
  const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace
  const mesh=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:tex}))
  mesh.rotation.y=Math.PI/2;mesh.position.set(x,y,z);root.add(mesh)
 }
 box(root,cream,front,3.47,0,.23,.3,5.0)
 sign('BELLWEATHER PARK',front+.12,3.47,0,4.91,.29,'#e7e9d9','#28463c')
 // Each front gate has a pair of independently hinged tubular doors.
 const doors=[],rearDoors=[]
 for(let i=0;i<8;i++){
  const center=(i-3.5)*STALL_WIDTH
  sign(String(i+1),front+.14,2.96,center,.53,.37)
  for(const side of [-1,1]){
   const hinge=new T.Group();hinge.position.set(front,0,center+side*.755);root.add(hinge)
   const span=.73,c=-side*span/2
   for(const y of [.38,1.07,1.82,2.43])box(hinge,steel,0,y,c,.075,.07,span)
   for(const z of [-side*.05,-side*.36,-side*.71])box(hinge,steel,0,1.41,z,.075,2.12,.07)
   box(hinge,dark,0,.7,c,.08,.53,span-.035)
   doors.push({hinge,side})
   const rear=new T.Group();rear.position.set(back,0,center+side*.755);root.add(rear)
   for(const y of [.40,1.02,1.72])box(rear,steel,0,y,c,.075,.075,span)
   for(const z of [-side*.045,-side*.69])box(rear,steel,0,1.05,z,.075,1.38,.075)
   box(rear,dark,0,.65,c,.08,.48,span-.04)
   rearDoors.push({hinge:rear,side,gate:i})
  }
 }
 // Wheels on the end supports; motorized tug sits on the infield side.
 const tireMaterial=new T.MeshStandardMaterial({color:0x242928,roughness:.94}),rimMaterial=new T.MeshStandardMaterial({color:0xb9b8a8,roughness:.6})
 function wheel(x,y,z,r,w){
  const tyre=new T.Mesh(new T.CylinderGeometry(r,r,w,16),tireMaterial)
  tyre.rotation.z=Math.PI/2;tyre.position.set(x,y,z);root.add(tyre)
  const hub=new T.Mesh(new T.CylinderGeometry(r*.55,r*.55,w+.024,12),rimMaterial);hub.rotation.z=Math.PI/2;hub.position.copy(tyre.position);root.add(hub)
 }
 for(const lane of [-half,half])for(const x of [-3.83,-.16]){
  wheel(x,.43,lane,.43,.24)
  box(root,dark,x-.16,.64,lane,.20,.35,.36)
 }
 box(root,steel,-2.03,.55,-7.24,.18,.17,1.62)
 box(root,0xc8a04b,-2.03,.65,-8.48,1.35,.75,1.8)
 box(root,0xddd9b7,-2.03,1.1,-8.35,1.05,.38,1.05)
 box(root,dark,-2.03,1.48,-8.23,.82,.49,.64)
 box(root,cream,-2.03,1.76,-8.23,1.08,.09,.88)
 for(const x of [-2.72,-1.34])for(const z of [-7.93,-9.13])wheel(x,.36,z,.36,.24)
 // Batch box geometry with shared material within the static frame and each leaf.
 for(const g of [root,...doors.map(d=>d.hinge),...rearDoors.map(d=>d.hinge)]){
  const groups=new Map()
  for(const o of g.children)if(o.isMesh&&o.geometry.type==='BoxGeometry'){
   const key=o.material.uuid;const a=groups.get(key)||[];a.push(o);groups.set(key,a)
  }
  for(const a of groups.values()){
   if(a.length<2)continue
   const inst=new T.InstancedMesh(a[0].geometry,a[0].material,a.length)
   a.forEach((o,i)=>{o.updateMatrix();inst.setMatrixAt(i,o.matrix);g.remove(o)})
   g.add(inst)
  }
 }
 function pose(t,hidden=false,loading=null){
  const m=gateState(t)
  root.visible=!hidden
  root.position.set(x,0,z-18*m.withdraw)
  for(const {hinge,side} of doors)hinge.rotation.y=-side*m.open*Math.PI*.52
  for(const {hinge,side,gate} of rearDoors)hinge.rotation.y=side*(loading?.stalls[gate]?.rearOpen??0)*Math.PI*.5
 }
 pose(0)
 return {root,pose}
}

// Reuse the licensed detailed human meshes; uniform colours and modest hand
// signals distinguish staff from spectators. Stand outside the approach lanes.
function makeGateAttendants(T,scene,part,models){
 const root=new T.Group(),[x,z]=track(0),staff=[]
 scene.add(root)
 for(const [i,dx,dz] of [[0,-5.7,-6.6],[1,-5.7,6.6],[2,-11.9,-6.6],[3,-11.9,6.6]]){
  const person=new T.Group();root.add(person);person.position.set(x+dx,0,z+dz)
  const model=models?.[(i%2?'female':'male')+'-standing']
  let motion=null
  if(model){
   // A one-person instance uses the same articulated standing/cheering mesh
   // and colour shader as the existing crowd, without loading new assets.
   const geo=model.geometry.clone()
   motion=new T.InstancedBufferAttribute(new Float32Array(1),1)
   geo.setAttribute('crowdMotion',motion)
   const skin=new T.Color(spectatorPalette.skin[(i*3)%spectatorPalette.skin.length]),shirt=new T.Color(0x5c795b),pants=new T.Color(0xe4e3d7),hair=new T.Color(0x43352c)
   const styles=[[skin.r,skin.g,skin.b,shirt.r],[shirt.g,shirt.b,pants.r,pants.g],[pants.b,hair.r,hair.g,hair.b]]
   styles.forEach((v,j)=>geo.setAttribute('crowdStyle'+j,new T.InstancedBufferAttribute(new Float32Array(v),4)))
   const mesh=new T.InstancedMesh(geo,spectatorMaterial(T),1);mesh.setMatrixAt(0,new T.Matrix4());person.add(mesh)
   const hat=new T.Mesh(new T.CylinderGeometry(.12,.15,.095,16),new T.MeshStandardMaterial({color:0xd9b440,roughness:.8}))
   hat.position.set(0,model.height+.024,model.headZ);person.add(hat)
   const brim=new T.Mesh(new T.CylinderGeometry(.19,.19,.022,16),hat.material)
   brim.position.set(0,model.height-.016,model.headZ);person.add(brim)
  }else{
   part(person,0x5c795b,0,1.15,0,.39,.55,.26,0,true)
   part(person,0xc7a180,0,1.63,0,.23,.27,.23,0,true)
   part(person,0xd9b440,0,1.76,0,.31,.09,.30,0,true)
   for(const side of [-1,1]){
    part(person,0xe4e3d7,side*.105,.48,0,.17,.86,.18)
    part(person,0x343a32,side*.105,.09,.045,.17,.13,.27)
    part(person,0x5c795b,side*.23,1.14,0,.12,.44,.13,side*.16)
   }
  }
  addContactShadow(T,person,.68,.45)
  staff.push({person,motion,dz,i})
 }
 root.visible=false
 return {draw(p){root.visible=!!p;if(!p)return
  for(const {person,motion,dz,i} of staff){
   person.rotation.y=(dz>0?Math.PI:0)+.12*Math.sin(p.seconds*.65+i)
   if(motion){motion.array[0]=p.secured?.015:.035+.16*Math.pow(Math.max(0,Math.sin(p.seconds*1.7+i*1.6)),3);motion.needsUpdate=true}
  }
 }}
}
