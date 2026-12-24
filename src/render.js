function flat(xs,lead,t,frame){
 let c=ctx,w=view.width=view.clientWidth*2,h=view.height=view.clientHeight*2
 c.fillStyle='#27654c';c.fillRect(0,0,w,h)
 let scale=Math.min(w/278,h/174)
 c.translate(w/2,h/2);c.scale(scale,scale)
 for(let size of [25,23]){
 c.beginPath()
 for(let m=0;m<=600;m++){let [x,z]=track(m);c.lineTo(x,z)}
 c.strokeStyle=size===25?'white':'#91bd59';c.lineWidth=size;c.stroke()
 }
 c.fillStyle='white';c.fillRect(54,R-12,2,24)
 const gate=gateState(t),gateZ=R-18*gate.withdraw*1.8
 c.strokeStyle='#24453f';c.lineWidth=.75;c.strokeRect(50.7,gateZ-11.52,4.6,23.04)
 for(let i=1;i<8;i++){c.beginPath();c.moveTo(50.7,gateZ-11.52+i*2.88);c.lineTo(55.3,gateZ-11.52+i*2.88);c.stroke()}
 c.textAlign='center';c.font='italic bold 12px Arial';c.fillText('BELLWEATHER',0,0)
 c.font='bold 5px Arial';c.fillText('1200 M   /   TWO LAPS',0,10)
 xs.forEach((m,i)=>{

 let [x,z]=track(m,frame[i].y*1.8)
 c.beginPath();c.arc(x,z,1.35,0,7);c.fillStyle=colors[i];c.fill()
 c.lineWidth=i===choice?.75:.24;c.strokeStyle=i===choice?'#fff':'#132e26';c.stroke()
 if(frame[i].riderBlend>.5){const [rx,rz]=track(frame[i].riderX,frame[i].riderY*1.8);c.beginPath();c.arc(rx,rz,.78,0,7);c.fillStyle='#fff';c.fill();c.strokeStyle=colors[i];c.lineWidth=.38;c.stroke()}
 })
}
function init3(asset){
 const T=asset.T,s=new T.Scene(),cam=new T.PerspectiveCamera(38,1,.1,650),r=new T.WebGLRenderer({antialias:true})
 r.setPixelRatio(Math.min(devicePixelRatio,2));s.background=new T.Color(0xb6d6e6);s.fog=new T.Fog(0xc1d8de,100,410)
 s.add(new T.HemisphereLight(0xe6f1ff,0x85966e,1.45))
 let sun=new T.DirectionalLight(0xfff0d7,1.95);sun.position.set(-8,13,6);s.add(sun)
 const cube=new T.BoxGeometry(),oval=new T.SphereGeometry(.5,10,7),mats={}
 function part(g,color,x,y,z,a,b,d,rot=0,round=false){
 let o=new T.Mesh(round?oval:cube,mats[color]??=new T.MeshStandardMaterial({color,flatShading:true}))
 o.position.set(x,y,z);o.scale.set(a,b,d);o.rotation.z=rot;g.add(o);return o
 }

 const grass=addVenueGround(T,s,r)
 addScenery(T,s)
 for(let side of [-7,7]){
 for(let m=0;m<600;m+=4){
 // Leave a service opening on the inside rail so the towable gate can clear the oval.
 if(side===-7&&(m<8||m>=592))continue
 let [x,z]=track(m,side),[X,Z]=track(m+4,side)
 part(s,0xf5f3ea,x,.53,z,.15,1.06,.15)
 for(let y of [.53,1])part(s,0xf8f7ef,(x+X)/2,y,(z+Z)/2,Math.hypot(X-x,Z-z)+.05,.125,.11).rotation.y=Math.atan2(z-Z,X-x)
 }}
 // Painted checkerboard at the finish line.
 for(let i=0;i<14;i++)for(let j=0;j<2;j++){
  part(s,(i+j)%2?0x454945:0xf3eedb,54.88+j*.24,.023,R-6.5+i,.24,.013,.99)
 }
 for(let z of [R-7,R+7]){
 part(s,0xfffdf2,55,2,z,.24,4,.24)
 for(let y of [1.6,2.4,3.2,4])part(s,0xd02d36,55,y,z,.27,.4,.27)
 }
 addVenueDetails(T,s,part)
 addCourseLandscaping(T,s,part,grass)
 for(let shape of [cube,oval])for(let mat of Object.values(mats)){
 let batch=s.children.filter(o=>o.geometry===shape&&o.material===mat)
 if(batch.length<2)continue
 let inst=new T.InstancedMesh(shape,mat,batch.length)
 batch.forEach((o,i)=>{o.updateMatrix();inst.setMatrixAt(i,o.matrix);s.remove(o)})
 s.add(inst)
 }
 const gate=makeStartingGate(T,s,part)
 const horses=makeStable(T,s,part,asset)
 const dust=makeHoofDust(T,s)
 let inspect=false,previewStart=performance.now()
 const inspectButton=document.createElement('button')
 inspectButton.style.cssText='position:absolute;right:10px;top:104px;z-index:2;background:#071d20dc'
 inspectButton.textContent='Animation lab'
 const previewSelect=document.createElement('select')
 previewSelect.style.cssText='position:absolute;right:10px;top:150px;z-index:2;background:#071d20dc;color:inherit;padding:7px;border:1px solid #305053;border-radius:6px'
 previewSelect.setAttribute('aria-label','Animation preview')
 motionPreviews.forEach(([label],i)=>{const option=document.createElement('option');option.value=i;option.textContent=label;previewSelect.append(option)})
 previewSelect.value='2';previewSelect.hidden=true
 previewSelect.onchange=()=>{previewStart=performance.now()}
 const rateButton=document.createElement('button');let previewRate=1
 rateButton.style.cssText='position:absolute;right:10px;top:192px;z-index:2;background:#071d20dc;padding:7px 12px'
 rateButton.textContent='Speed: 1×';rateButton.hidden=true
 rateButton.onclick=()=>{previewRate=previewRate===1?.5:previewRate===.5?.25:1;previewStart=performance.now();rateButton.textContent='Speed: '+previewRate+'×'}
 $('angle').after(inspectButton,previewSelect,rateButton)
 inspectButton.onclick=()=>{inspect=!inspect;previewStart=performance.now();inspectButton.textContent=inspect?'Exit animation lab':'Animation lab'}
 let canvas=r.domElement;view.replaceWith(canvas)
 let wide=false
 $('angle').hidden=false
 $('angle').onclick=()=>{wide=!wide;$('angle').textContent=wide?'Broadcast':'Oval view'}
 draw3=(xs,lead,t,frame)=>{
 let w=canvas.clientWidth,h=canvas.clientHeight
 if(canvas.width!==Math.floor(w*r.getPixelRatio())||canvas.height!==Math.floor(h*r.getPixelRatio()))r.setSize(w,h,false)
 cam.aspect=w/h;cam.updateProjectionMatrix()
 const preview=inspect&&phase===0
 gate.pose(t,preview)
 inspectButton.hidden=phase!==0
 previewSelect.hidden=rateButton.hidden=!preview
 if(phase!==0)inspect=false
 if(!inspect)inspectButton.textContent='Animation lab'
 horses.forEach((variants,i)=>{
  const active=variants[field[i].species]||variants.horse
  for(const variant of Object.values(variants))if(variant!==active)variant.hide()
  const {root,pose}=active
  root.visible=preview?choice===i:true
  if(preview){
   root.position.set(0,0,0);root.rotation.y=0
   const demoTime=(performance.now()-previewStart)/1000*previewRate
   pose(motionPreview(+previewSelect.value,demoTime,field[i].stride),field[i].stride,demoTime)
  }else{
   const [x,z,yaw]=track(xs[i]-1.85,frame[i].y)
   root.position.set(x,0,z);root.rotation.y=yaw-clamp(Math.atan2(frame[i].lateralSpeed||0,Math.max(4,frame[i].v)), -.43,.43)
   pose(frame[i],field[i].stride,phase===0?performance.now()/1000:t)
  }
 })
 editorialCamera(cam,s,T,frame,lead,wide,phase===3||phase===2,currentShot)
 if(preview){
  const incident=+previewSelect.value>=16
  cam.fov=incident?33:32;cam.updateProjectionMatrix()
  cam.position.set(incident?-.1:.7,2.25,Math.max(incident?6.3:5.6,(incident?8.8:7.6)/cam.aspect));cam.lookAt(incident?-.48:0,incident?1.13:['camel','reindeer','stag'].includes(field[choice].species)?1.65:1.35,incident?.45:0)
 }
 dust.draw(race?.frames,t,cam,canvas.height,(phase===1||phase===3)&&!preview)
 r.render(s,cam)
 }
}
window.addEventListener('DOMContentLoaded',()=>{
 loadRunner().then(init3).catch(error=>{
  console.error(error)
  const note=document.createElement('small')
  note.textContent='Map mode • 3D unavailable • '+error.message
  $('view').parentNode.after(note)
 })
})