// A local playhead keeps the lab independent of race and replay clocks.
function labPlayhead(){
 let cursor=0,previous=0,rate=1,playing=true,length=8,loop=true
 function tick(now){
  if(playing){
   cursor+=Math.max(0,now-previous)*rate/1000
   if(cursor>=length){
    if(loop)cursor%=length
    else {cursor=length;playing=false}
   }
  }
  previous=now
  return cursor
 }
 return {tick,get playing(){return playing},get duration(){return length},
  reset(now,duration){previous=now;cursor=0;length=duration;playing=true},
  seek(seconds){cursor=Math.max(0,Math.min(seconds,length));playing=false},
  step(dir){this.seek((Math.round(cursor*30)+dir)/30)},
  toggle(now){if(cursor>=length)cursor=0;previous=now;playing=!playing},
  speed(now,value){tick(now);rate=value},
  repeat(value){loop=value}}
}
function createAnimationLab(T,scene,canvas,akhal,autoOpen=true){
 const exclusive=typeof signatures==="undefined"?{}:signatures,catalogue={...labCatalogue,...exclusive}
 const clock=labPlayhead(),now=()=>performance.now()
 const button=document.createElement('button'),panel=document.createElement('div')
 button.type='button';panel.id='labPanel';button.setAttribute('aria-controls',panel.id)
 $('angle').after(button)
 $('broadcastScreen').after(panel)
 panel.innerHTML=`
 <div class="labRow">
  <b>ANIMATION LAB</b>
  <select aria-label="Animation preview" id="labMotion"></select>
  <select hidden id="labBody" aria-label="Costume rider"><option value="0">Male</option><option value="1">Female</option></select>
  <button id="labReset">Restart</button>
  <span id="labSilks" hidden>
   <select id="labLane" aria-label="Racing silks">${['Red','Blue','Gold','Green','Purple','Orange','Teal','Pink'].map((color,i)=>'<option value="'+i+'">'+(i+1)+' · '+color+'</option>').join('')}</select>
   <select id="labPace" aria-label="Rider pose"><option value="1">Parade</option><option value="2">Gallop</option><option value="3">Sprint</option><option value="0">Standing</option></select>
  </span>
  <button id="labPrev" aria-label="Previous frame">−1f</button>
  <button id="labPlay">Pause</button>
  <button id="labNext" aria-label="Next frame">+1f</button>
  <select id="labRate" aria-label="Playback speed">${[.1,.25,.5,.75,1,1.5,2].map(r=>'<option value="'+r+'" '+(r===1?'selected':'')+'>'+r+'×</option>').join('')}</select>
  <label><input type="checkbox" id="labLoop" checked> Loop</label>
  <span id="labStrideControl" hidden><label>Stride <input id="labStride" type="range" min="0" max=".999" step=".001" aria-label="Stride phase"></label></span>
  <span id="labPhase"></span>
 </div>
 <div class="labRow"><input id="labSeek" type="range" min="0" step="0.001" aria-label="Animation time"><span id="labTime"></span></div>
 <div class="labRow">
  <button id="labFront">Front</button><button id="labSide">Side</button><button id="labBack">Rear</button>
  <label>Zoom <input id="labZoom" type="range" min="0.6" max="2.6" step=".01" value="1"></label>
  <label><input id="labRider" type="checkbox" checked> Jockey</label>
  <label><input id="labBones" type="checkbox"> Skeleton</label>
  <label><input id="labGrid" type="checkbox" checked> Grid</label>
  <small>Drag to rotate · Scroll to zoom</small>
 </div>`
 const select=$('labMotion'),seek=$('labSeek'),zoom=$('labZoom')
 const portrait=()=>select.value==='jockey'
 select.add(new Option('Jockey • Racing silks','jockey'))
 if(akhal){
  for(const [id,[title]] of Object.entries(catalogue))select.add(new Option(title,id))
  select.add(new Option('Helicopter','helicopter'))
  select.add(new Option('Tumbleweed','tumbleweed'))
  select.add(new Option('Pantomime • Out of Sync','desync'))
  select.add(new Option('Elastic Horse','elastic'))
  select.add(new Option('Kangaroo','kangaroo'))
  select.add(new Option('Upright Sprint','sprint'))
  select.add(new Option('Sideways Shuffle','shuffle'))
 }
 const stunt=()=>akhal&&Object.hasOwn(catalogue,select.value)
 const upright=()=>Object.hasOwn(specialGaits,select.value)
 motionPreviews.forEach(([label],i)=>{if(i!==7&&i!==8)select.add(new Option(label,i))})
 const link=new URLSearchParams(location.search).get('lab')
 select.value=link==='jockey'?'jockey':link==='rear'||!akhal?'12':Object.hasOwn(catalogue,link)||Object.hasOwn(specialGaits,link)?link:'sprint'
 const grid=new T.GridHelper(16,32,0xdaf4ee,0xdaf4ee)
 grid.position.y=.042;grid.material.transparent=true;grid.material.opacity=.48;grid.material.depthWrite=false
 scene.add(grid)
 let extension=0,wasStunt=false,wasPortrait=false
 let active=false,helper=null,yaw=0,elev=.085,drag=null
 function reset(){
  $('labBody').hidden=!exclusive[select.value]
  $('labSilks').hidden=!portrait()
  if(portrait()){yaw=.67;$('labRider').checked=true}
  else if(stunt())yaw=catalogue[select.value][6]||({airboat:-.62,skipping:.58,stilts:.31,unicycle:.19})[select.value]||.13
  else if(wasStunt||wasPortrait)yaw=0
  if(wasPortrait!==portrait())zoom.value=1
  wasPortrait=portrait()
  wasStunt=stunt()
  $('labStrideControl').hidden=!wasStunt
  elev=select.value==='helicopter'?.36:select.value==='carpet'?.315:select.value==='skate'?.17:.085
  const duration=stunt()?12:upright()?gaitLabFinish[select.value]+gaitLanding:({12:4,13:7,15:4,16:.7+JOCKEY_FALL_TIME+1.1+JOCKEY_RISE_TIME+1.4,18:JOCKEY_MOUNT_TIME+2})[select.value]||6
  seek.max=duration;clock.reset(now(),duration)
 }
 function setOpen(open){
  active=open&&phase===0
  panel.hidden=!active;button.textContent=active?'Exit animation lab':'Animation lab'
  button.setAttribute('aria-expanded',String(active))
  $('broadcastScreen').classList.toggle('lab',active)
  $('angle').hidden=active
  $('cameraMode').disabled=active
  grid.visible=false;if(helper)helper.visible=false
  drag=null
  if(active)reset()
 }
 button.onclick=()=>setOpen(!active)
 $('labReset').onclick=reset
 $('labBody').onchange=reset
 select.onchange=()=>{reset();const url=new URL(location.href);url.searchParams.set('lab',select.value);history.replaceState(null,'',url)}
 $('labLoop').onchange=e=>clock.repeat(e.target.checked)
 $('labPlay').onclick=()=>clock.toggle(now())
 $('labPrev').onclick=()=>clock.step(-1)
 $('labNext').onclick=()=>clock.step(1)
 $('labRate').onchange=e=>clock.speed(now(),+e.target.value)
 $('labStride').oninput=e=>{if(stunt())clock.seek(labStrideTime(select.value,+e.target.value))}
 seek.oninput=()=>clock.seek(+seek.value)
 for(const [id,angle] of [['labFront',Math.PI/2],['labSide',0],['labBack',-Math.PI/2]]){
  $(id).onclick=()=>{yaw=angle;elev=.085;zoom.value=1}
 }
 canvas.addEventListener('pointerdown',e=>{
  if(!active)return
  canvas.setPointerCapture(e.pointerId);drag={id:e.pointerId,x:e.clientX,y:e.clientY,yaw,elev}
 })
 canvas.addEventListener('pointermove',e=>{
  if(drag?.id!==e.pointerId)return
  yaw=drag.yaw-(e.clientX-drag.x)*.009
  elev=motionClamp(drag.elev+(e.clientY-drag.y)*.007,-.08,1.28)
 })
 canvas.addEventListener('lostpointercapture',()=>{drag=null})
 canvas.addEventListener('wheel',e=>{
  if(!active)return
  e.preventDefault();zoom.value=+zoom.value*Math.exp(-e.deltaY*.001)
 },{passive:false})
 function draw(runner,stride){
  const time=clock.tick(now())
  const h=stunt()?labStuntPreview(select.value,time,stride):upright()?specialGaits[select.value](time,stride):motionPreview(portrait()?+$('labPace').value:+select.value,Math.min(time,clock.duration-1e-6),stride)
  const q=h.stunt||h[select.value],angle=q?.yaw||0
  extension=h.elastic?.stretch||0
  runner.root.rotation.set(0,angle,0)
  runner.root.position.set(.74*(Math.cos(angle)-1),0,-.74*Math.sin(angle))
  runner.pose(h,stride,time)
  if(!$('labRider').checked)runner.hideRider()
  grid.visible=$('labGrid').checked
  // Wider grid spacing keeps the surface readable at racing speed.
  grid.scale.x=q?4:1
  grid.position.x=-((q?.travel??(h.cycle*stride/(2*Math.PI)))%(.5*grid.scale.x))
  if($('labBones').checked&&helper?.root!==runner.root){
   if(helper){scene.remove(helper);helper.dispose()}
   helper=new T.SkeletonHelper(runner.root)
   helper.material.depthTest=false;helper.material.depthWrite=false;helper.material.transparent=true
   helper.renderOrder=999;helper.frustumCulled=false;scene.add(helper)
  }
  if(helper)helper.visible=$('labBones').checked
  if(h.stunt)$('labStride').value=q.phase
  seek.value=time
  $('labTime').textContent=time.toFixed(2)+' / '+clock.duration.toFixed(2)+' s'
  $('labPhase').textContent=h.stunt?q.stage+' · '+Math.floor(q.phase*100)+'% · '+q.speed.toFixed(1)+' m/s':q?q.stage+(h.elastic?' · '+q.length.toFixed(2)+'×':'')+' · '+(h.speed*3.6).toFixed(1)+' km/h · '+(q.travel>=200?'Finished':(200-q.travel).toFixed(1)+' m to go'):''
  const label=clock.playing?'Pause':'Play'
  if($('labPlay').textContent!==label)$('labPlay').textContent=label
 }
 function camera(cam,tall){
  if(portrait()){
   const gallop=+$('labPace').value>=2
   const tight=motionEase(1,2.6,+zoom.value)
   const x=gallop?.51+.09*tight:.365,y=gallop?1.94+.23*tight:2.05+.31*tight
   const d=Math.max(1.31,1.63/cam.aspect)/(.56*zoom.value)
   cam.fov=32;cam.updateProjectionMatrix()
   cam.position.set(x+d*Math.sin(yaw)*Math.cos(elev),y+d*Math.sin(elev),d*Math.cos(yaw)*Math.cos(elev))
   cam.lookAt(x,y,0)
   return
  }
  const shuffle=select.value==='shuffle',rear=(upright()&&!['tumbleweed','desync','elastic'].includes(select.value))||select.value==='12',incident=+select.value>=16
  const fit=stunt()&&catalogue[select.value]
  const x=fit?fit[3]:shuffle?-.38:incident?-.48:extension/2,y=fit?fit[4]:select.value==='kangaroo'?2.05:rear?1.84:incident?1.13:tall?1.85:1.48,z=incident?.45:0
  const d=fit?Math.max(fit[5],6.5/cam.aspect)/(.56*zoom.value):Math.max(select.value==='kangaroo'?8.35:rear?7.65:tall?7.35:6.35,(select.value==='elastic'?11+2*extension:select.value==='desync'?11:incident?10:9)/cam.aspect)/+zoom.value
  cam.fov=32;cam.updateProjectionMatrix()
  cam.position.set(x+d*Math.sin(yaw)*Math.cos(elev),y+d*Math.sin(elev),z+d*Math.cos(yaw)*Math.cos(elev))
  cam.lookAt(x,y,z)
 }
 setOpen(portrait()||stunt()||autoOpen&&(link==='rear'||Object.hasOwn(specialGaits,link)))
 function close(){
  if(!active)return false
  setOpen(false)
  return true
 }
 return {draw,camera,close,get costume(){return exclusive[select.value]?.[7]},get lane(){return exclusive[select.value]?+$('labBody').value:portrait()?+$('labLane').value:null},get horseOnly(){return portrait()||stunt()||upright()},get pantomime(){return select.value==='desync'},update(){
  if(active&&phase!==0)setOpen(false)
  button.hidden=phase!==0
  if(active)$('cameraMode').disabled=true
  return active
 }}
}
