const fs=require('fs')
let html=fs.readFileSync('outputs/ITRF.html','utf8')
function swap(a,b,x){let i=html.indexOf(a),j=html.indexOf(b,i);if(i<0||j<0)throw Error(a);html=html.slice(0,i)+x+html.slice(j)}
swap('function flat','function tick',`
const R=150/Math.PI
function track(m,lane=0){
 const d=((m-20)%600+600)%600,r=R+lane
 if(d<150){let a=d/R;return [75+r*Math.sin(a),r*Math.cos(a),a]}
 if(d<300)return [225-d,-r,Math.PI]
 if(d<450){let a=(d-150)/R;return [-75+r*Math.sin(a),r*Math.cos(a),a]}
 return [d-525,r,0]
}
function flat(xs,lead,t){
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
 let [x,z]=track(m,(i-3.5)*2.8)
 c.beginPath();c.arc(x,z,1.35,0,7);c.fillStyle=colors[i];c.fill()
 c.lineWidth=i===choice?.75:.24;c.strokeStyle=i===choice?'#fff':'#132e26';c.stroke()
 })
}
`)
html=html.replace('leader=xs.indexOf(lead)','leader=lead>=600?race.rank[0].id:xs.indexOf(lead)').replace('PARADE','ONE LAP').replace('38,1,.1,250','38,1,.1,650').replace('45,160','90,390')
swap(' part(s,0x649841',' let horses=',`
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
`)
html=html.replace('g.position.x=xs[i];','let [x,z,yaw]=track(xs[i],(i-3.5)*1.6);g.position.set(x,0,z);g.rotation.y=yaw;')
swap(' let span=Math.min','r.render(s,cam)',`
 let front=Math.min(lead,604),span=Math.min(24,Math.max(0,front-Math.min(...xs)))
 let focus=front-span*.30, distance=Math.max(19,(span+17)/(.61*cam.aspect))
 let [x,z,a]=track(focus),ahead=0,height=.48
 if(front<33){ahead=.62-front*.02;height=.42}
 else if(front<170){ahead=.45-(front-33)*.006;height=.87;distance*=1.17}
 else if(front<315){ahead=-.22+(front-170)*.003;height=.34}
 else if(front<458){ahead=.66-(front-315)*.006;height=.77;distance*=1.2}
 else if(front<570){ahead=.46-(front-458)*.005;height=.36}
 else{
 x=Math.min(55,front-545);z=R;a=0;distance=Math.max(24,32/cam.aspect)
 ahead=(55-x)/distance;height=.51
 }
 cam.position.set(x+distance*(ahead*Math.cos(a)+Math.sin(a)),distance*height,z+distance*(Math.cos(a)-ahead*Math.sin(a)))
 cam.lookAt(x,1.15,z);
`)
fs.writeFileSync('outputs/ITRF-Oval.html',html)

