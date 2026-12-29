// The lab pace controls preview cadence. Live rolling contacts use recorded travel.
const festivalLab=Object.freeze({
 egg:['Egg and Spoon',2.39,1.96,.38,1.86,4.54,.35],
 skate:['Skateboarder',4.8,11.7,0,1.99,4.99,.54],
 hula:['Hula Hooper',2.48,2.01,0,1.86,4.46,.94],
 cart:['Shopping Cart',3.28,2.13,.49,1.74,4.19,.38],
 cartwheel:['Cartwheel',5.04,8.946,0,1.98,4.92,.52],
 carpet:['Magic Carpet',7,19,-.03,1.89,4.39,.42]
})
function festivalPose(T,sample,legs){
 const {sin,cos,PI}=Math,{phase:p,t,key:k,length}=sample
 const V=(...a)=>new T.Vector3(...a),a=2*PI*p,Z=V(0,0,1)
 const q={x:-.26,y:1.26+.043*cos(2*a),z:.041*sin(a),pitch:1.19,roll:.037*sin(a)}
 const pulse=(x,d)=>Math.max(0,cos((x-.5)*2*PI))**d
 if(k==='egg'){
  const scare=pulse(t*.31,6),catchUp=sin(10*t)*scare
  q.pitch=1.28+.078*catchUp
  q.spoon=V(.82+.105*catchUp,1.91+.034*cos(2*a)+.067*scare,q.z)
  q.tilt=.025*sin(a)+.108*catchUp
  q.tip=.15*sin(a-.7)+.61*scare*sin(10*t-.73)
 }else if(k==='hula'){
  q.save=pulse(t*.38,9)
  q.x+=.176*cos(a);q.z=.19*sin(a)
  q.pitch=1.26+.15*cos(a);q.roll=-.19*sin(a)+.16*q.save
  q.y+=.095*q.save
 }else if(k==='cart'){
  q.x=-.59;q.pitch=.97+.026*sin(2*a)
  q.steer=(sample.bank||0)*.6+.075*sin(2.7*t)+.038*sin(a)
  q.cartPoint=(x,y,z)=>V(x,y,z).applyAxisAngle(V(0,1,0),q.steer).add(V(.49,0,0))
 }else if(k==='carpet'){
  q.float=.78+.134*sin(a);q.bank=(sample.bank||0)+.074*sin(a+.5)
  q.rug=(x,y,z)=>V(x,y,z).applyAxisAngle(V(1,0,0),q.bank).add(V(0,q.float,0))
  Object.assign(q,{x:-.05,y:q.float+.339,z:0,pitch:1.22+.023*sin(a),roll:q.bank})
 }else if(k==='skate'){
  const pop=Math.max(0,Math.sin(PI*(p-.58)/.29))*(p>.58&&p<.87?1:0)
  const crouch=pulse(p-.066,28)+.65*pulse(p-.385,29)
  const shift=.11*sin(a),bank=(sample.bank||0)+.091*sin(a+.4)
  q.pop=.39*pop;q.angle=.255*pop*cos(PI*(p-.58)/.29)
  q.board=V(0,.269+q.pop+.255*Math.abs(sin(bank)),0)
  q.deck=new T.Quaternion().setFromEuler(new T.Euler(bank,0,q.angle))
  q.x=shift;q.y=1.4+q.pop-.21*crouch-.12*pop
  q.pitch=1.23-.1*crouch;q.z=.12
  q.orientation=q.deck.clone().multiply(new T.Quaternion().setFromEuler(new T.Euler(.14*sin(a),-PI/2,q.pitch,'YXZ')))
 }else if(k==='cartwheel'){
  // Roll in the image plane only after the horse has turned to face the stands.
  q.spin=-a;q.pitch=1.43
  q.orientation=new T.Quaternion().setFromAxisAngle(Z,-a).multiply(
   new T.Quaternion().setFromEuler(new T.Euler(0,-PI/2,q.pitch,'YXZ')))
  q.x=-.46*sin(a);q.y=1.94-.86*cos(a)+.08*sin(2*a)**2;q.z=0
 }
 for(const [i,l] of legs.entries()){
  const s=l.side,f=labFoot(p+.5*i,length,k==='egg'?.54:.33,.43)
  l.hind=V(q.x+.139+f.x,.14+f.y,s*.208)
  if(k==='egg')l.front=V(s*.276,0,s*.059).applyAxisAngle(Z,q.tilt).add(q.spoon)
  if(k==='hula'){
   l.hind.x-=.176*cos(a)
   l.front=V(.35+.12*s*sin(a),2.75+.23*s*cos(a)+.13*q.save,1.02*s)
  }
  if(k==='cart')l.front=q.cartPoint(0,1.55,s*.344)
  if(k==='carpet'){
   l.hind=q.rug(.45,.238+.085*s,-.22*s)
   l.front=q.rug(.655,1.077+.108*s,-.176*s)
  }
  if(k==='skate'){
   const push=motionEase(.01,.115,p)*(1-motionEase(.203,.351,p))
   l.hind=V(-.62*s,.152,0).applyQuaternion(q.deck).add(q.board)
   if(s>0)l.hind.lerp(V(.43-(p-.113)*length,.14+.28*(1-push),-.52),push)
   l.front=V(-s*1.31+q.x,q.y+.67+.19*s*sin(a)+.85*q.pop,.03)
  }
  if(k==='cartwheel'){
   // Four planted intervals, with double support at the handstand.
   const contact=front=>{
    const center=front?.5+.11*s:-.115*s
    const d=p-center-Math.round(p-center)
    const point=V(-s*(front?.81:1.02),front?1.7:-1.26,.03).applyAxisAngle(Z,-a)
    point.y+=1.76-.22*cos(a)
    const hold=1-motionEase(.141,.239,Math.abs(d))
    point.lerp(V(-length*d,.14,.03),hold)
    point.y=Math.max(.14,point.y)
    return point
   }
   l.front=contact(true);l.hind=contact(false)
  }
 }
 return q
}

function festivalRider(T,q,m,rider,root){
 const {sin,PI}=Math,V=(...a)=>new T.Vector3(...a),cart=q.key==='cart'
 const r=motionEase(.56,2.16,q.age),arc=sin(PI*r)
 const bounce=cart?.106*Math.max(0,sin(2*q.a)):0
 const goal=cart?q.cartPoint(.464,1.042+bounce,0):q.rug(-.975,.134,0)
 const world=root.getWorldQuaternion(new T.Quaternion())
 rider.position.lerp(root.localToWorld(goal.clone()),r)
 rider.position.add(V(0,arc*(cart?1.09:.55),.74*arc).applyQuaternion(world))
 rider.quaternion.slerp(world.multiply(new T.Quaternion().setFromEuler(
  new T.Euler(cart?0:q.bank,cart?q.steer:0,0))),r)
 rider.updateMatrixWorld(true)
 const rel=v=>rider.worldToLocal(root.localToWorld(v)).toArray()
 m.mountPose={weight:r,lean:cart?.16+.1*sin(2*q.a):.09,roll:cart?-q.steer:0,headPitch:-.07,target:s=>{
  const wave=cart?motionEase(.45,.94,sin(q.t*2.5)):0
  const hand=cart?q.cartPoint(.79-.19*wave,1.406+.418*wave,s*.425):q.rug(-.604,.395,.221*s)
  return {wrist:rel(hand),ankle:rel(cart?q.cartPoint(.822,.975,.126*s):q.rug(-.651,.117,.321*s)),
   kneePole:[.4,.41,s*.19],elbowPole:[-.16,.24,.47*s],roll:0,rein:false,stirrup:false}
 }}
}
function festivalRig(k,g,kit){
 const {T,V,mesh,bar,block,group,ring}=kit,{sin,cos,PI}=Math
 const gold=0xffbc38,steel=0xa5b4b7,red=0xde202c,ink=0x182336,cream=0xffebbd
 const grow=q=>motionEase(1.13,2.32,q.age)
 const axle=(p,c,r,x,y,z,width)=>bar(p,c,r,V(x,y,z-width/2),V(x,y,z+width/2))
 const wheel=(p,x,z,r,c)=>{
  const caster=group(p),hub=group(caster)
  caster.position.set(x,.04+r,z)
  axle(hub,c,r,0,0,0,.089)
  for(const s of [-1,1]){
   axle(hub,steel,r*.53,0,0,s*.047,.013)
   axle(hub,ink,.016,0,0,s*.058,.014)
   axle(hub,gold,.009,r*.71,0,s*.045,.006)
  }
  return {caster,hub,r}
 }
 let draw=()=>{}
 if(k==='egg'){
  const spoon=group(g),egg=group(spoon),oak=0xbc6b23
  bar(spoon,oak,.058,V(-.54,0),V(.91,0))
  bar(spoon,0xe79d40,.023,V(-.54,.04),V(.81,.04))
  for(const x of [-.51,-.44,.48,.525])bar(spoon,0x763815,.062,V(x,0),V(x+.019,0))
  const bowl=mesh(spoon,new T.SphereGeometry(1,44,16,0,2*PI,PI/2,PI/2),oak,1.14,.097)
  bowl.scale.set(.475,.176,.368)
  const rim=ring(spoon,0xefab56,.453,.027,1.14,.096)
  rim.rotation.x=PI/2;rim.scale.y=.81
  const shell=new T.SphereGeometry(1,48,32),pos=shell.attributes.position
  for(let i=0;i<pos.count;i++){
   const y=pos.getY(i),r=.318*(1-.162*y)
   pos.setXYZ(i,pos.getX(i)*r,.45*y,pos.getZ(i)*r)
  }
  shell.computeVertexNormals()
  mesh(egg,shell,0xffebcf)
  const spots=new T.InstancedMesh(new T.SphereGeometry(1,6,4),new T.MeshStandardMaterial(),410)
  for(let i=0;i<spots.count;i++){
   const y=i/205-1,r=.318*(1-.162*y)*Math.sqrt(1-y*y),a=i*2.39996
   const d=.004+.011*(.5+.5*sin(i*51))**4
   spots.setMatrixAt(i,new T.Matrix4().makeScale(d,d,d).setPosition(r*cos(a),.45*y,r*sin(a)))
   spots.setColorAt(i,new T.Color([0xb58855,0x845736,0xce9e65][i%3]))
  }
  egg.add(spots)
  draw=q=>{
   spoon.position.copy(q.spoon);spoon.rotation.z=q.tilt
   spoon.scale.setScalar(motionEase(1.48,2.32,q.age))
   egg.position.set(1.14+.309*q.tip,.415+.098*q.tip**2,0)
   egg.rotation.z=-q.tip
  }
 }
 if(k==='hula'){
  const hoops=[0x1476fb,0xffdc10,0xff1878].map((color,i)=>{
   const hoop=group(g)
   ring(hoop,color,1.056,.039)
   for(let j=0;j<3;j++)mesh(hoop,new T.TorusGeometry(1.056,.04,10,6,.166),cream).rotation.z=j*2*PI/3
   return hoop
  })
  draw=q=>hoops.forEach((h,i)=>{
   const a=q.t*(6.35+.53*i)+2.1*i
   h.position.set(q.x+.211+.084*cos(a),q.y+.058+i*.294+.041*sin(a)-.136*q.save,q.z+.083*sin(a))
   h.rotation.set(PI/2+.072*sin(a),.084*cos(a)+.178*q.save,a,'XYZ')
   h.visible=q.age>1.44
   const u=motionEase(1.44,2.35,q.age)
   h.scale.set(1+.49*(1-u),1+.49*(1-u),1);h.position.y=h.position.y*u+.09*(1-u)
  })
 }
 if(k==='skate'){
  const board=group(g),wheels=[]
  // Laminated deck with kicked, rounded ends and contrasting grip tape.
  for(const [dy,c] of [[-.048,0x11859b],[-.024,0xffbd56],[0,ink]]){
   const outline=new T.Shape()
   outline.moveTo(-.88,-.317);outline.lineTo(.88,-.317)
   outline.absarc(.88,0,.317,-PI/2,PI/2,false)
   outline.lineTo(-.88,.317);outline.absarc(-.88,0,.317,PI/2,3*PI/2,false)
   const geo=new T.ExtrudeGeometry(outline,{depth:.024,bevelEnabled:false,curveSegments:24})
   geo.rotateX(-PI/2)
   const pos=geo.attributes.position
   for(let i=0;i<pos.count;i++)pos.setY(i,pos.getY(i)+dy+1.17*Math.max(0,Math.abs(pos.getX(i))-.821)**2)
   geo.computeVertexNormals();mesh(board,geo,c)
  }
  for(const s of [-1,1]){
   const x=s*.711
   block(board,steel,x,-.068,0,.204,.059,.27)
   axle(board,steel,.039,x,-.139,0,.542)
   for(const z of [-.255,.255]){
    const wheelSet=wheel(board,x,z,.09,0xff6526)
    wheelSet.caster.position.y=-.139;wheels.push(wheelSet)
    for(const d of [-.064,.064])block(board,steel,x+d,.025,z*.47,.022,.008,.022)
   }
  }
  draw=q=>{
   const w=grow(q)
   board.quaternion.copy(q.deck);board.position.copy(q.board)
   board.scale.setScalar(w);board.position.y-=(1-w)*.229
   for(const {hub,r} of wheels)hub.rotation.z=-q.travel/r
  }
 }
 if(k==='cart'){
  const cart=group(g),wheels=[]
  const wire=(a,b,r=.011,c=steel)=>bar(cart,c,r,V(...a),V(...b))
  const edge=(u,v,s)=>[.12+u*1.095+v*(.192*u-.059),.846+.05*u+v*(.56-.05*u),s*(.344+.08*v)]
  for(const s of [-1,1]){
   for(let i=0;i<=18;i++)wire(edge(i/18,0,s),edge(i/18,1,s))
   for(let j=0;j<=7;j++)wire(edge(0,j/7,s),edge(1,j/7,s),j%7?.009:.023)
   wire([.1,.29,s*.306],[1.28,.29,s*.306],.036)
   wire([.1,.29,s*.306],[1.1,.891,s*.339],.034)
   wire([1.28,.29,s*.306],[.12,.846,s*.344],.034)
   wire([.244,.292,s*.301],[0,1.55,s*.399],.032)
   for(const x of [.111,1.25]){
    const set=wheel(cart,x,s*.308,.108,ink)
    for(const side of [-1,1])bar(set.caster,steel,.017,V(0,0,side*.06),V(.052,.138,side*.06))
    wheels.push(set)
   }
   for(const u of [0,1]){
    const p=edge(u,1,s)
    block(cart,red,...p,.069,.129,.072)
   }
  }
  for(const u of [0,1]){
   for(let j=0;j<=7;j++)wire(edge(u,j/7,-1),edge(u,j/7,1),j%7?.009:.021)
   for(let i=-6;i<=6;i++)wire(edge(u,0,i/6),edge(u,1,i/6))
  }
  for(let i=0;i<=16;i++)wire(edge(i/16,0,-1),edge(i/16,0,1))
  axle(cart,red,.055,0,1.55,0,.922)
  axle(cart,steel,.033,1.28,.29,0,.616)
  draw=q=>{
   const w=motionEase(.88,1.82,q.age)
   cart.scale.setScalar(w);cart.position.x=.49;cart.rotation.y=q.steer
   for(const {caster,hub,r} of wheels){
    caster.rotation.y=caster.position.x>1?.148*cos(q.t*2.7):0
    hub.rotation.z=-q.travel/r
   }
  }
 }
 if(k==='carpet'){
  // A woven field with stepped medallions, two guards and a floral border.
  const canvas=document.createElement('canvas')
  canvas.width=1024;canvas.height=512
  const ctx=canvas.getContext('2d')
  const navy='#14264a',ivory='#ffdfa0',ochre='#ec9c33',ruby='#ad1027',jade='#339c9c'
  const rect=(x,y,w,h,c)=>{ctx.fillStyle=c;ctx.fillRect(x,y,w,h)}
  for(const [d,c] of [[0,ochre],[7,navy],[14,ruby],[24,ivory],[28,navy],[77,ochre],[83,ruby],[94,ivory],[98,navy],[105,ruby]])rect(d,d,1024-2*d,512-2*d,c)
  function flower(x,y,r){
   ctx.save();ctx.translate(x,y)
   for(let j=0;j<8;j++){
    ctx.rotate(PI/4)
    rect(.25*r,-.132*r,.71*r,.264*r,j%2?ochre:ivory)
    rect(.65*r,-.076*r,.24*r,.152*r,ruby)
   }
   rect(-r*.222,-r*.222,.444*r,.444*r,jade)
   ctx.restore()
  }
  for(let i=0;i<19;i++)for(const y of [52,460])flower(52+51*i,y,22)
  for(let i=1;i<=7;i++)for(const x of [52,972])flower(x,52+51*i,22)
  for(let i=0;i<12;i++)for(let j=0;j<4;j++)flower(151+66*i,148+72*j,17)
  for(const x of [255,512,769]){
   ctx.save();ctx.translate(x,256);ctx.rotate(PI/4)
   for(const [r,c] of [[98,ochre],[92,navy],[77,ivory],[72,jade],[64,navy]])rect(-r,-r,r*2,r*2,c)
   flower(0,0,62);ctx.restore()
  }
  for(let i=1;i<512;i+=3)rect(0,i,1024,1,'#42031836')
  const fabric=new T.CanvasTexture(canvas);fabric.colorSpace=T.SRGBColorSpace;fabric.anisotropy=4
  const rug=group(g),geo=new T.PlaneGeometry(3.55,1.775,48,24)
  geo.rotateX(-PI/2)
  const cloth=mesh(rug,geo,0xffffff)
  cloth.material=new T.MeshStandardMaterial({map:fabric,side:T.DoubleSide,roughness:.87})
  const pos=geo.attributes.position
  const fringe=[]
  for(const s of [-1,1])for(let j=-12;j<=12;j++){
   const tassel=group(rug),z=.071*j,c=j%2?gold:cream
   bar(tassel,c,.013,V(),V(.102*s,0))
   mesh(tassel,new T.ConeGeometry(.029,.157,9),c,.157*s).rotation.z=s*PI/2
   mesh(tassel,new T.SphereGeometry(.023,8,6),0xcd4724,.076*s)
   fringe.push({s,z,tassel})
  }
  const shade=mesh(g,new T.CircleGeometry(1,48),0x281226)
  shade.material=new T.MeshBasicMaterial({color:0x24112c,transparent:true,opacity:.21,depthWrite:false})
  shade.rotation.x=-PI/2;shade.position.y=.049
  draw=q=>{
   const w=grow(q)
   rug.position.y=q.float*w;rug.scale.setScalar(w);rug.rotation.x=q.bank
   shade.scale.set(1.81*w,.844*w,1)
   const wave=(x,z)=>.105*Math.sin(q.a*2+x*3.52+z)*Math.pow(x/1.775,4)+
    .24*Math.pow(x/1.775,8)*(.37+z*z)+.043*Math.sin(q.a+2*x)*z*z
   for(let i=0;i<pos.count;i++)pos.setY(i,wave(pos.getX(i),pos.getZ(i)))
   pos.needsUpdate=true;geo.computeVertexNormals()
   for(const {s,z,tassel} of fringe){
    tassel.position.set(1.775*s,wave(1.775*s,z),z)
    tassel.rotation.z=-s*(.59+.32*sin(q.a*3+z*3+s))
   }
  }
 }
 return {draw,after(){}}
}
