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
 c.textAlign='center';c.font='italic bold 12px Arial';c.fillText('BELLWEATHER',0,0)
 c.font='bold 5px Arial';c.fillText('600 M   /   ONE LAP',0,10)
 xs.forEach((m,i)=>{
 let [x,z]=track(m,frame[i].y*1.8)
 c.beginPath();c.arc(x,z,1.35,0,7);c.fillStyle=colors[i];c.fill()
 c.lineWidth=i===choice?.75:.24;c.strokeStyle=i===choice?'#fff':'#132e26';c.stroke()
 })
}
function init3(){
 const T=THREE,s=new T.Scene(),cam=new T.PerspectiveCamera(38,1,.1,650),r=new T.WebGLRenderer({antialias:true})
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
 let horses=names.map((_,id)=>{
 let g=new T.Group(),body=new T.Group();s.add(g);g.add(body)
 let coat=[0x823e20,0x382727,0xb66435,0xded4bd,0x512d23,0x252127,0x904829,0x603520][id],dark=0x211a20,col=colors[id]
 function p(...args){return part(body,...args)}
 p(coat,0,1.22,0,1.95,.84,.74,0,true)
 p(coat,.72,1.62,0,.55,1.22,.49,-.5,true)
 p(dark,.53,1.8,0,.16,.93,.46,-.53)
 p(coat,1.17,2,0,.86,.43,.43,-.49,true)
 p(dark,1.49,1.84,0,.24,.28,.34,-.49,true)
 p(dark,-1.09,1,0,.22,1,.23,-.54,true)
 for(let z of [-.16,.16]){
 p(coat,.97,2.25,z,.1,.26,.09,-.18)
 p(dark,1.16,2.08,z*1.3,.08,.08,.05,0,true)
 p(col,-.12,1.36,z*2.2,.77,.49,.06)
 p(0xffffff,.04,1.51,z*2.6,.17,.65,.14,-.68)
 p(dark,.09,1.22,z*2.6,.14,.44,.15,.79)
 p(col,.56,1.89,z*1.15,.64,.13,.13,-.66)
 }
 p(col,.15,1.94,0,.84,.43,.46,.72,true)
 p(0xdd9e73,.57,2.22,0,.35,.38,.34,0,true)
 p(col,.56,2.36,0,.45,.26,.42,0,true)
 p(dark,.73,2.33,0,.34,.045,.35)
 let legs=[]
 for(let j=0;j<4;j++){
 let l=new T.Group();body.add(l);l.position.set(j<2?-.63:.63,1.2,j%2?.22:-.22)
 part(l,coat,0,-.29,0,.29,.8,.24,0,true)
 let shin=new T.Group();l.add(shin);shin.position.y=-.59
 part(shin,coat,0,-.25,0,.125,.54,.14)
 part(shin,dark,.025,-.53,0,.2,.13,.17);legs.push([l,shin])
 }
 part(g,0x476e32,0,.026,0,2.6,.024,.94,0,true)
 g.position.z=(id-3.5)*1.6
 return {g,body,legs}
 })
 let canvas=r.domElement;view.replaceWith(canvas)
 let wide=false
 $('angle').hidden=false
 $('angle').onclick=()=>{wide=!wide;$('angle').textContent=wide?'Broadcast':'Oval view'}
 draw3=(xs,lead,t,frame)=>{
 let w=canvas.clientWidth,h=canvas.clientHeight
 if(canvas.width!==Math.floor(w*r.getPixelRatio())||canvas.height!==Math.floor(h*r.getPixelRatio()))r.setSize(w,h,false)
 cam.aspect=w/h;cam.updateProjectionMatrix()
 horses.forEach(({g,body,legs},i)=>{
 let [x,z,yaw]=track(xs[i]-1.6,frame[i].y);g.position.set(x,0,z);g.rotation.y=yaw;let a=frame[i].cycle+i;body.rotation.z=frame[i].state==='Stumbling'?-.16:0
 body.position.y=t?.085*(1+Math.sin(a*2)):0
 legs.forEach(([l,k],j)=>{let b=a+(j<2?0:3)+j%2*.85;l.rotation.z=t?Math.min(.82,frame[i].speed/22)*Math.sin(b):0;k.rotation.z=t?-.8*Math.max(0,Math.cos(b)):0})
 })
 direct(cam,s,T,xs,lead,wide,phase===3||phase===2,phase===1&&t<cutUntil?frame[xs.indexOf(lead)].y:null)
r.render(s,cam)
 }
}
let lib=document.createElement('script');lib.src='https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.min.js'
lib.onload=init3;window.addEventListener("DOMContentLoaded",()=>document.head.append(lib))