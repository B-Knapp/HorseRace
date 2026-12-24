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
 const doors=[]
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
 for(const g of [root,...doors.map(d=>d.hinge)]){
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
 function pose(t,hidden=false){
  const m=gateState(t)
  root.visible=!hidden
  root.position.set(x,0,z-18*m.withdraw)
  for(const {hinge,side} of doors)hinge.rotation.y=-side*m.open*Math.PI*.52
 }
 pose(0)
 return {root,pose}
}
