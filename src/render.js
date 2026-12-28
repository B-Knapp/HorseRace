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
 if(phase!==0){
 const gate=gateState(t),gateZ=R-18*gate.withdraw*1.8
 c.strokeStyle='#24453f';c.lineWidth=.75;c.strokeRect(50.7,gateZ-11.52,4.6,23.04)
 for(let i=1;i<8;i++){c.beginPath();c.moveTo(50.7,gateZ-11.52+i*2.88);c.lineTo(55.3,gateZ-11.52+i*2.88);c.stroke()}
 }
 if((phase===1||phase===3)&&t>0)for(const e of activeChaos(race,t)){
  if(e.category==='Global'){const [x,z]=track(e.x);c.fillStyle=e.key==='wall'?'#a56040':'#dc9b46';c.fillRect(x-2,z-7,5,14)}
 }
 c.textAlign='center';c.font='italic bold 12px Arial';c.fillText('BELLWEATHER',0,0)
 c.font='bold 5px Arial';c.fillText('1200 M   /   TWO LAPS',0,10)
 xs.forEach((m,i)=>{
 if((phase===1||phase===3)&&frame[i].sinkDepth>=4.8)return

 let [x,z]=broadcastPresentation?.positions?[broadcastPresentation.positions[i].x,broadcastPresentation.positions[i].z]:track(m,frame[i].y*1.8)
 c.beginPath();c.arc(x,z,1.35,0,7);c.fillStyle=colors[i];c.fill()
 c.lineWidth=i===choice?.75:.24;c.strokeStyle=i===choice?'#fff':'#132e26';c.stroke()
 if((phase===1||phase===3)&&activeChaos(race,t).some(e=>e.target===i)){c.beginPath();c.arc(x,z,2.4,0,7);c.strokeStyle='#ffdb5d';c.lineWidth=.55;c.stroke()}
 if(frame[i].riderBlend>.5){const [rx,rz]=track(frame[i].riderX,frame[i].riderY*1.8);c.beginPath();c.arc(rx,rz,.78,0,7);c.fillStyle='#fff';c.fill();c.strokeStyle=colors[i];c.lineWidth=.38;c.stroke()}
 })
}
async function init3(asset){
 const T=asset.T,s=new T.Scene(),cam=new T.PerspectiveCamera(38,1,.1,650),upperCam=new T.PerspectiveCamera(30,1,.1,650),r=new T.WebGLRenderer({antialias:true})
 r.setPixelRatio(Math.min(devicePixelRatio,asset.fittedJockeys?1.5:2));s.background=new T.Color(0xb6d6e6);s.fog=new T.Fog(0xc1d8de,100,410)
 const hemi=new T.HemisphereLight(0xe6f1ff,0x85966e,1.45);hemi.layers.enable(1);s.add(hemi)
 let sun=new T.DirectionalLight(0xfff0d7,1.95);sun.position.set(-8,13,6);sun.layers.enable(1);s.add(sun)
 const cube=new T.BoxGeometry(),oval=new T.SphereGeometry(.5,10,7),mats={}
 function part(g,color,x,y,z,a,b,d,rot=0,round=false){
 let o=new T.Mesh(round?oval:cube,mats[color]??=new T.MeshStandardMaterial({color,flatShading:true}))
 o.position.set(x,y,z);o.scale.set(a,b,d);o.rotation.z=rot;g.add(o);return o
 }

 const modern=courseModern(),[courseAssets,spectatorModels,houndPack]=await Promise.all([modern?loadCourseTextures(T,r):{},loadSpectatorPack(T),loadHoundPack()])
 const groundStart=s.children.length,grass=modern?addScannedCourseGround(T,s,r,courseAssets):addVenueGround(T,s,r)
 // The slit camera sees actual turf, lights and animated racers, not obstructing rails.
 const photoScene=new T.Scene();photoScene.background=s.background.clone()
 for(const obj of [hemi,sun,...s.children.slice(groundStart)]){obj.layers.enable(1);photoScene.add(obj.clone())}
 addScenery(T,s,modern)
 if(modern)addRacecourseRails(T,s,part)
 else for(let side of [-7,7]){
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
 if(modern)addRacecourseStructures(T,s,part,courseAssets,!!spectatorModels)
 else addVenueDetails(T,s,part)
 addCourseLandscaping(T,s,part,grass)
 if(modern)addCoursePaths(T,s,courseAssets)
 addPresentationVenue(T,s,part)
 for(let shape of [cube,oval])for(let mat of Object.values(mats)){
 let batch=s.children.filter(o=>o.geometry===shape&&o.material===mat)
 if(batch.length<2)continue
 let inst=new T.InstancedMesh(shape,mat,batch.length)
 batch.forEach((o,i)=>{o.updateMatrix();inst.setMatrixAt(i,o.matrix);s.remove(o)})
 s.add(inst)
 }
 const crowdLabel=document.getElementById("crowdBuild");if(crowdLabel)crowdLabel.textContent=spectatorModels?"Detailed spectators":"Classic spectators"
 const gate=makeStartingGate(T,s,part),attendants=makeGateAttendants(T,s,part,spectatorModels)
 const horses=makeStable(T,s,part,asset)
 const dust=makeHoofDust(T,s),crowd=spectatorModels?makeDetailedSpectators(T,s,spectatorModels,modern):makeTracksideCrowd(T,s),chaosVisuals=makeChaosVisuals(T,s,houndPack)
 for(const variants of horses)for(const variant of Object.values(variants))variant.enablePhotoLayer()
 function placeRecorded(active,h,i,time,wardrobeTime=time){
  active.setMarkings?.(field[i].markings)
  active.setCostume(race?.costumes?race.costumes[i]:field[i].costume)
  const [x,z,yaw]=track(h.x-1.85,h.y)
  const loop=loopPose(race,i,time),depth=h.sinkDepth||0,ufo=!loop?ufoRacerPose(race,time,i,h):null
  if(depth>=4.8){active.hide();return}
  const plunge=clamp(depth/4.8,0,1),offset=loop?.offset||plunge*.95
  active.root.position.set(x+offset*Math.cos(yaw),(loop?.height??ufo?.height??h.air??0)-depth,z-offset*Math.sin(yaw))
  active.root.rotation.set(ufo?.roll??0,yaw-clamp(Math.atan2(h.lateralSpeed||0,Math.max(4,h.v)), -.43,.43)+(ufo?.yaw??0),loop?.angle||((ufo?.pitch??0)-1.1*Math.sin(plunge*Math.PI*.5)),'YXZ')
  active.pose(loop?{...h,loopVisual:true,air:loop.height}:h,field[i].stride,time,wardrobeTime)
 }
 const photoMoved=new Set()
 photoController=makePhotoFinish(T,r,photoScene,(recording,time)=>{
  const frame=recordedFrame(recording,time)
  horses.forEach((variants,i)=>{
   for(const variant of Object.values(variants))variant.hide()
   const h=frame[i];if(Math.abs(h.x-DISTANCE)>7.5)return
   const active=variants[field[i].species]||variants.horse;active.root.visible=true
   for(const obj of active.photoObjects){if(obj.parent!==photoScene){photoScene.add(obj);photoMoved.add(obj)}}
   placeRecorded(active,h,i,time)
  })
 },()=>{for(const obj of photoMoved)s.add(obj);photoMoved.clear()})
 let inspect=false,previewStart=performance.now()
 const inspectButton=document.createElement('button')

 inspectButton.textContent='Animation lab'
 const previewSelect=document.createElement('select')

 previewSelect.setAttribute('aria-label','Animation preview')
 motionPreviews.forEach(([label],i)=>{const option=document.createElement('option');option.value=i;option.textContent=label;previewSelect.append(option)})
 previewSelect.value='12';previewSelect.hidden=true
 previewSelect.onchange=()=>{previewStart=performance.now()}
 const rateButton=document.createElement('button');let previewRate=1

 rateButton.textContent='Speed: 1×';rateButton.hidden=true
 rateButton.onclick=()=>{previewRate=previewRate===1?.5:previewRate===.5?.25:1;previewStart=performance.now();rateButton.textContent='Speed: '+previewRate+'×'}
 $('angle').after(inspectButton,previewSelect,rateButton)
 function setLab(open){
  inspect=open&&phase===0
  previewStart=performance.now()
  inspectButton.textContent=inspect?'Exit animation lab':'Animation lab'
  inspectButton.setAttribute('aria-expanded',String(inspect))
  previewSelect.hidden=rateButton.hidden=!inspect
  $('broadcastScreen').classList.toggle('lab',inspect)
  $('angle').hidden=inspect
  $('cameraMode').disabled=inspect
 }
 inspectButton.onclick=()=>setLab(!inspect)
 setLab(new URLSearchParams(location.search).get('lab')==='rear')
 let canvas=r.domElement;canvas.id='view';view.replaceWith(canvas)
 // Start the introductions from runner one when the 3D broadcast first becomes ready.
 if(phase===0)paradeStart=performance.now()
 $('angle').onclick=()=>{overview=!overview;$('angle').textContent=overview?'Broadcast':'Oval view'}
 draw3=(xs,lead,t,frame,remaining)=>{
 let w=canvas.clientWidth,h=canvas.clientHeight
 if(canvas.width!==Math.floor(w*r.getPixelRatio())||canvas.height!==Math.floor(h*r.getPixelRatio()))r.setSize(w,h,false)
 const comparison=phase===3&&replayClip?.kind==='Comparison'
 const racing=(phase===1&&!remaining)||comparison
 const split=racing&&!overview&&cameraMode==='split'&&w>0&&h>0
 const panes=broadcastViewports(w,h,split)
 cam.aspect=w/Math.max(1,panes.main.h);cam.updateProjectionMatrix()
 const screen=$('broadcastScreen');screen.classList.toggle('split-view',split)

 if(inspect&&phase!==0)setLab(false)
 const preview=inspect,presentation=preview?null:broadcastPresentation
 if(preview)$('cameraMode').disabled=true
 gate.pose(t,phase===0,presentation?.kind==='gate'?presentation:null)
 attendants.draw(presentation?.kind==='gate'?presentation:null)
 inspectButton.hidden=phase!==0
 horses.forEach((variants,i)=>{
  const active=variants[field[i].species]||variants.horse
  for(const variant of Object.values(variants))if(variant!==active)variant.hide()
  const {root,pose}=active
  active.setMarkings?.(field[i].markings)
  active.setCostume(race?.costumes?race.costumes[i]:field[i].costume)
  root.visible=preview?choice===i:presentation?.kind==='enclosure'?presentation.id===i:true
  if(!root.visible){active.hide();return}
  if(preview){
   root.position.set(0,0,0);root.rotation.y=0
   const demoTime=(performance.now()-previewStart)/1000*previewRate
   pose(motionPreview(+previewSelect.value,demoTime,field[i].stride),field[i].stride,demoTime)
  }else if(presentation?.kind==='parade'||presentation?.kind==='gate'){
   const p=presentation.positions[i];root.position.set(p.x,0,p.z);root.rotation.y=p.yaw
   pose({...motionPreview(p.speed>.04?1:0,presentation.seconds,field[i].stride),speed:p.speed,cycle:p.cycle,parade:presentation.kind==='parade',gateWalk:presentation.kind==='gate'},field[i].stride,presentation.seconds)
  }else if(presentation?.kind==='enclosure'){
   root.position.set(presentation.x,0,presentation.z);root.rotation.y=presentation.yaw
   pose({...motionPreview(0,presentation.seconds,field[i].stride),celebrate:presentation.celebrate},field[i].stride,presentation.seconds)
   if(!presentation.mounted)active.hideRider()
  }else placeRecorded(active,frame[i],i,t,remaining>0?(GATE_PRESENTATION_MS-remaining)/1000:t)
 })
 $('angle').disabled=phase===3||presentation?.kind==='enclosure'||presentation?.kind==='gate'
 $('angle').textContent=overview?'Broadcast':'Oval view'
 if(preview){
  const incident=+previewSelect.value>=16, rearPreview=+previewSelect.value===12
  cam.fov=incident?33:32;cam.updateProjectionMatrix()
  const tall=!!field[choice].costume
  if(rearPreview){cam.position.set(.6,2.3,Math.max(7.5,8.6/cam.aspect));cam.lookAt(0,1.83,0)}
  else {cam.position.set(incident?-.1:.7,tall?2.65:2.25,Math.max(tall?7.3:incident?6.3:5.6,(tall?9.4:incident?8.8:7.6)/cam.aspect));cam.lookAt(incident?-.48:0,incident?1.13:tall?1.90:['camel','reindeer','stag'].includes(field[choice].species)?1.65:1.35,incident?.45:0)}
 }
 else if(presentation&&(!overview||presentation.kind!=='parade'))presentationCamera(cam,s,T,presentation)
 else if(racing&&!overview&&cameraMode!=='stationary'&&movingShot(currentShot)&&cameraPath.length)
  applyCameraSpec(cam,s,T,cameraCarSpec(carSample(cameraPath,t),cam.aspect))
 else editorialCamera(cam,s,T,frame,lead,overview&&phase!==3,false,currentShot)
 chaosVisuals.draw((phase===1||phase===3)&&!remaining&&!preview?race:null,t,frame,horses.map((variants,i)=>variants[field[i].species]||variants.horse))
 const excitement=phase===2?.95:phase===1&&!remaining&&DISTANCE-lead<100?.88:phase===1?.32:.12
 crowd.draw(performance.now()/1000,excitement)
 dust.draw(race?.frames,t,cam,panes.main.h*r.getPixelRatio(),(phase===1||phase===3)&&!remaining&&!preview)
 // Scissored passes use the same already-posed scene. Restore full viewport
 // before anything else renders (including incremental slit-scan photography).
 if(panes.upper){
  const {main,upper}=panes
  upperCam.aspect=upper.w/upper.h
  applyCameraSpec(upperCam,s,T,fieldOverviewSpec(frame,upperCam.aspect,cameraPath.length?carSample(cameraPath,t):null))
  try{
   r.setScissorTest(true)
   r.setViewport(main.x,main.y,main.w,main.h);r.setScissor(main.x,main.y,main.w,main.h)
   r.render(s,cam)
   // Dust and animation are computed once; omit tiny particles in the wide strip.
   const dustVisible=dust.points.visible;dust.points.visible=false
   try{
    r.setViewport(upper.x,upper.y,upper.w,upper.h);r.setScissor(upper.x,upper.y,upper.w,upper.h)
    r.render(s,upperCam)
   }finally{dust.points.visible=dustVisible}
  }finally{r.setScissorTest(false);r.setViewport(0,0,w,h);r.setScissor(0,0,w,h)}
 }else{r.setScissorTest(false);r.setViewport(0,0,w,h);r.render(s,cam)}
 raceAudio?.tick({phase,t,remaining,race,presentation,cam,betting:!!session})
 if(phase===2&&race?.rank.length)photoController.step(race)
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
