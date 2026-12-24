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
 })
}
function init3(asset){
 const T=asset.T,s=new T.Scene(),cam=new T.PerspectiveCamera(38,1,.1,650),r=new T.WebGLRenderer({antialias:true})
 r.setPixelRatio(Math.min(devicePixelRatio,2));s.background=new T.Color(0x9ed6ee);s.fog=new T.Fog(0xcce5e3,90,390)
 s.add(new T.HemisphereLight(0xfff7e0,0x899570,1.8))
 let sun=new T.DirectionalLight(0xffefce,2);sun.position.set(6,9,4);s.add(sun)
 const cube=new T.BoxGeometry(),oval=new T.SphereGeometry(.5,10,7),mats={}
 function part(g,color,x,y,z,a,b,d,rot=0,round=false){
 let o=new T.Mesh(round?oval:cube,mats[color]??=new T.MeshStandardMaterial({color,flatShading:true}))
 o.position.set(x,y,z);o.scale.set(a,b,d);o.rotation.z=rot;g.add(o);return o
 }

 part(s,0x548b4d,0,-.2,0,900,.4,900)
 let vertices=[]
 for(let m=0;m<600;m+=2){
 for(let [d,u] of [[m,-8],[m,8],[m+2,8],[m,-8],[m+2,8],[m+2,-8]]){
 let [x,z]=track(d,u);vertices.push(x,.01,z)
 }}
 let geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
 geo.computeVertexNormals()
 s.add(new T.Mesh(geo,new T.MeshStandardMaterial({color:0x86b44d,side:T.DoubleSide})))
 for(let side of [-7,7]){
 for(let m=0;m<600;m+=4){
 // Leave a service opening on the inside rail so the towable gate can clear the oval.
 if(side===-7&&(m<8||m>=592))continue
 let [x,z]=track(m,side),[X,Z]=track(m+4,side)
 part(s,0xf9f6df,x,.51,z,.095,1.02,.095)
 for(let y of [.53,1])part(s,0xfff9ec,(x+X)/2,y,(z+Z)/2,Math.hypot(X-x,Z-z)+.03,.1,.1).rotation.y=Math.atan2(z-Z,X-x)
 }}
 part(s,0xffffff,55,.025,R,.22,.02,14)
 for(let z of [R-7,R+7]){
 part(s,0xfffdf2,55,2,z,.24,4,.24)
 for(let y of [1.6,2.4,3.2,4])part(s,0xd02d36,55,y,z,.27,.4,.27)
 }
 for(let i=0;i<16;i++){
 let x=i*10-75
 part(s,0x213e49,x,3,R+42,10,6,11)
 part(s,0xf3eedb,x,9,R+42,10,.35,14)
 part(s,0xeae6cc,x,7,R+39,.25,4,.25)
 for(let j=0;j<5;j++)part(s,colors[(i+j)%8],x+j*2-4,6.3,R+37,1.7,.65,.8)
 part(s,colors[i%8],x,1,R+23,9.65,1.8,.28)
 }
 for(let i=0;i<90;i++){
 let [x,z]=track(i*600/90,55+10*Math.sin(i*7))
 part(s,0x654932,x,2,z,.8,4,.8)
 part(s,i%2?0x286645:0x387c49,x,6,z,6,9+3*Math.sin(i),6,0,true)
 }
 for(let shape of [cube,oval])for(let mat of Object.values(mats)){
 let batch=s.children.filter(o=>o.geometry===shape&&o.material===mat)
 if(batch.length<2)continue
 let inst=new T.InstancedMesh(shape,mat,batch.length)
 batch.forEach((o,i)=>{o.updateMatrix();inst.setMatrixAt(i,o.matrix);s.remove(o)})
 s.add(inst)
 }
 const gate=makeStartingGate(T,s,part)
 const horses=makeStable(T,s,part,asset)
 let inspect=false,previewStart=performance.now()
 const inspectButton=document.createElement('button')
 inspectButton.style.cssText='position:absolute;right:10px;top:104px;z-index:2;background:#071d20dc'
 inspectButton.textContent='Stride view'
 const previewSelect=document.createElement('select')
 previewSelect.style.cssText='position:absolute;right:10px;top:150px;z-index:2;background:#071d20dc;color:inherit;padding:7px;border:1px solid #305053;border-radius:6px'
 previewSelect.setAttribute('aria-label','Animation preview')
 motionPreviews.forEach(([label],i)=>{const option=document.createElement('option');option.value=i;option.textContent=label;previewSelect.append(option)})
 previewSelect.value='2';previewSelect.hidden=true
 previewSelect.onchange=()=>{previewStart=performance.now()}
 $('angle').after(inspectButton,previewSelect)
 inspectButton.onclick=()=>{inspect=!inspect;previewStart=performance.now();inspectButton.textContent=inspect?'Exit stride view':'Stride view'}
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
 previewSelect.hidden=!preview
 if(phase!==0)inspect=false
 if(!inspect)inspectButton.textContent='Stride view'
 horses.forEach(({root,pose},i)=>{
  root.visible=preview?choice===i:true
  if(preview){
   root.position.set(0,0,0);root.rotation.y=0
   const demoTime=(performance.now()-previewStart)/1000
   pose(motionPreview(+previewSelect.value,demoTime,field[i].stride),field[i].stride,demoTime)
  }else{
   const [x,z,yaw]=track(xs[i]-1.85,frame[i].y)
   root.position.set(x,0,z);root.rotation.y=yaw-clamp(Math.atan2(frame[i].lateralSpeed||0,Math.max(4,frame[i].v)), -.43,.43)
   pose(frame[i],field[i].stride,phase===0?performance.now()/1000:t)
  }
 })
 editorialCamera(cam,s,T,frame,lead,wide,phase===3||phase===2,currentShot)
 if(preview){
  cam.position.set(.7,2.25,Math.max(6,8/cam.aspect));cam.lookAt(0,1.35,0)
 }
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