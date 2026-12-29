// Shared visual gaits. The lab pace sets cadence, never race speed.
const varietyLab=Object.freeze({
 hobby:['Hobby Horse',2.94,2.18,.24,1.88,4.6,.34],
 mower:['Lawn Mower',3.12,1.84,.29,1.79,4.35,.49],
 tandem:['Tandem Bicycle',5.8,5.15,0,1.94,4.86,.22],
 waiter:['Waiter',2.46,1.82,.26,1.85,4.54,.39],
 piggyback:['Piggyback Reversal',3.25,1.28,-.12,1.51,3.86,.46]
})
function varietyPose(T,sample,legs){
 const V=(...v)=>new T.Vector3(...v),{sin,cos,PI}=Math
 const {key:k,phase,length,t,age}=sample,a=phase*2*PI
 const q={x:-.32,y:1.28-.055*sin(2*a),pitch:1.18,z:.042*sin(a),roll:.038*sin(a)}
 const hop=.27*Math.max(0,-sin(2*a))**2*(1+.31*cos(a))
 if(k==='hobby'){
  q.y+=hop;q.pitch+=.075*cos(2*a)
  q.stick=V(.923+.065*cos(2*a),1.74+hop-.09*sin(2*a),q.z)
  q.angle=-.748+.055*sin(2*a)
 }else if(k==='mower'){
  q.pitch=1.04+.032*cos(2*a)
 }else if(k==='waiter'){
  q.pitch=1.27+.024*cos(a);q.y+=.04
  q.tray=V(1.28+.033*cos(a),2.464-.023*sin(2*a),-.34)
 }else if(k==='tandem'){
  const lean=(sample.bank||0)+.053*sin(t*2.1)+.028*cos(a),axis=V(1,0,0)
  q.bike=v=>v.applyAxisAngle(axis,lean)
  q.pedal=(front,s)=>V((front?.57:-.96)+s*(front?.19:.147)*cos(a),.535-s*(front?.19:.147)*sin(a),s*(front?.245:.155))
  q.steer=.055*cos(2.1*t)+.018*sin(a)
  q.bar=s=>V(1.16,1.895,s*.31).add(V(s*.31*sin(q.steer),0,s*.31*(cos(q.steer)-1)))
  const hip=q.bike(V(.227,1.64,0))
  Object.assign(q,{x:hip.x,y:hip.y,z:hip.z,roll:lean,pitch:1.12+.021*sin(2*a)})
 }else if(k==='piggyback'){
  // Leave room for the running jockey to duck under before lowering the horse.
  q.x=-.367;q.y=.886-.035*sin(2*a)+.43*sin(PI*motionEase(.81,2.34,age))
  q.pitch=1.076+.02*cos(t*2);q.roll*=.56
 }
 for(const [i,l] of legs.entries()){
  const s=l.side,f=labFoot(phase+i*.5,length,k==='waiter'?.51:.32,k==='hobby'?.25:.43)
  l.hind=V(q.x+.134+f.x,.14+f.y+(k==='hobby'?hop:0),s*.196)
  if(k==='hobby')l.front=q.stick.clone().add(V(0,.098*s,.086*s).applyAxisAngle(V(0,0,1),q.angle))
  if(k==='mower')l.front=V(.93,1.59,s*.395)
  if(k==='waiter')l.front=s<0?q.tray.clone().add(V(0,-.102,0)):V(-.49,1.99,.36)
  if(k==='tandem'){
   l.hind=q.bike(q.pedal(true,s).add(V(-.035,.135,0)))
   l.front=q.bike(q.bar(s).add(V(0,.082,0)))
  }
  if(k==='piggyback'){
   l.front=V(.684,1.46,s*.37);l.hind=V(-.19,.61,s*.384)
  }
 }
 return q
}
function varietyRider(T,q,m,rider,root){
 const V=(...v)=>new T.Vector3(...v),{sin,PI}=Math
 const bike=q.key==='tandem',r=motionEase(.56,bike?2.078:1.94,q.age),arc=sin(PI*r)
 const goal=bike?q.bike(V(-1.087,1.055,0)):V(.105,.642-.035*sin(q.a*2),q.z)
 // Swing out past the saddlecloth, then settle on the seat or under the chest.
 rider.position.lerp(root.localToWorld(goal.clone()),r)
 rider.position.add(V(bike?-.21*arc:.66*arc,(bike?.39:.51)*arc,(bike?.69:1.02)*arc).applyQuaternion(root.getWorldQuaternion(new T.Quaternion())))
 const orientation=root.getWorldQuaternion(new T.Quaternion())
 if(bike)orientation.multiply(new T.Quaternion().setFromAxisAngle(V(1,0,0),q.roll))
 rider.quaternion.slerp(orientation,r)
 rider.updateMatrixWorld(true)
 const rel=p=>rider.worldToLocal(root.localToWorld(p)).toArray()
 m.mountPose={weight:r,lean:bike?.55:.84+.054*sin(2*q.a),headPitch:bike?-.22:-.5,roll:.041*sin(q.a),target:s=>{
  const f=labFoot(q.phase+(s>0?.5:0),q.length,.235,.35)
  const foot=bike?q.bike(q.pedal(false,s).add(V(-.075,.077,0))):V(.136+f.x,.133+f.y,q.z+.112*s)
  const hand=bike?q.bike(V(-.536,1.266,s*.19)):goal.clone().add(V(.018,-.051,.298*s))
  return {ankle:rel(foot),wrist:rel(hand),roll:0,rein:false,stirrup:false,
   kneePole:rel(goal.clone().add(V(.56,-.12,s*.16))),
   elbowPole:rel(goal.clone().add(V(-.36,.13,s*.36)))}
 }}
}
function varietyRig(k,g,kit){
 const {T,V,bar,mesh,ring,block,group,local,chains}=kit
 const {sin,cos,PI}=Math,tau=2*PI,steel=0xa5b4b7,gold=0xf1b54a,rubber=0x191b21,red=0xad1c22,wood=0xe5ac64
 const ball=(p,c,x,y,z,w,h,d)=>{
  const b=mesh(p,new T.SphereGeometry(1,20,14),c,x,y,z);b.scale.set(w,h,d);return b
 }
 const tube=(p,c,r,...points)=>mesh(p,new T.TubeGeometry(new T.CatmullRomCurve3(points),32,r,8,false),c)
 const axle=(p,c,r,x,y,z,d)=>bar(p,c,r,V(x,y,z-d/2),V(x,y,z+d/2))
 const grow=(q,start,end)=>motionEase(start,end,q.age)
 const chest=()=>local(chains[0][1][0]).lerp(local(chains[1][1][0]),.5)
 let draw=()=>{},after=()=>{}
 if(k==='hobby'){
  const pole=group(g)
  bar(pole,wood,.041,V(0,-1.958),V(0,.86))
  ball(pole,0x794328,0,-1.958,0,.05,.067,.05)
  axle(pole,0x71402a,.037,0,0,0,.385)
  const head=group(pole);head.position.y=.84;head.rotation.z=.38
  ball(head,wood,0,0,0,.279,.273,.179)
  ball(head,wood,.232,-.124,0,.343,.152,.147).rotation.z=-.55
  ball(head,0xfad292,.437,-.242,0,.148,.145,.151)
  for(let i=0;i<14;i++){
   const y=.28-i*.041
   tube(head,i%2?0xffdfa0:0xcd7834,.034,V(-.095,y,0),V(-.295,y+.069,0),V(-.38-.043*sin(i),y-.149,.04*sin(i)))
  }
  for(const s of [-1,1]){
   mesh(head,new T.ConeGeometry(.075,.247,12),wood,-.066,.287,s*.098).rotation.z=-.27
   ball(head,rubber,.135,.061,s*.157,.041,.045,.019)
   ball(head,0xffffff,.148,.075,s*.173,.011,.011,.008)
   ball(head,0x582e22,.516,-.22,s*.123,.022,.015,.01)
   bar(head,red,.024,V(-.063,.239,.14*s),V(.357,-.233,.15*s))
   axle(head,gold,.041,.35,-.236,.161*s,.024)
   tube(pole,0x693124,.013,V(.403,.757,.174*s),V(.36,.284,.192*s),V(0,0,.18*s))
  }
  ring(head,red,.155,.022,.349,-.193).rotation.y=PI/2
  draw=q=>{
   pole.position.copy(local(chains[0][1][4])).lerp(local(chains[1][1][4]),.5)
   pole.rotation.z=q.angle;pole.scale.setScalar(grow(q,1.6,2.4))
  }
 }
 if(k==='waiter'){
  const tie=group(g),tray=group(g)
  for(const s of [-1,1])ball(tie,rubber,0,0,.117*s,.059,.093,.129).rotation.x=s*.18
  ball(tie,0x303039,.03,0,0,.062,.064,.062)
  mesh(tray,new T.CylinderGeometry(.471,.437,.033,64),steel)
  ring(tray,0xe0e7f1,.461,.018,0,.024).rotation.x=PI/2
  const glasses=Array.from({length:5},(_,i)=>{
   const p=group(tray);p.position.set(.174*(i-2),.019,.04-.024*(i-2)**2)
   mesh(p,new T.CylinderGeometry(.059,.063,.013,20),steel)
   bar(p,0xe3f1fa,.009,V(),V(0,.17))
   const glass=mesh(p,new T.CylinderGeometry(.067,.036,.237,24),0xe1fbff,0,.267)
   glass.material=glass.material.clone();Object.assign(glass.material,{transparent:true,opacity:.34,depthWrite:false})
   mesh(p,new T.CylinderGeometry(.056,.031,.17,24),0xf5bb42,0,.242)
   for(const j of [.172,.385])ring(p,0xf3fcff,j>.3?.067:.037,.005,0,j).rotation.x=PI/2
   for(let j=0;j<6;j++)ball(p,0xfff7ca,.034*sin(j),.19+j*.021,.027,.005,.005,.005)
   return p
  })
  draw=q=>{
   tie.position.copy(chest()).add(V(.156,.07,0));tie.scale.setScalar(grow(q,1.22,1.87))
   tray.position.copy(local(chains[0][1][4])).y+=.102
   tray.scale.setScalar(grow(q,1.76,2.42));tray.rotation.z=.014*sin(q.a*2)
   glasses.forEach((p,i)=>p.rotation.z=.032*sin(2*q.a+i*.43))
  }
 }
 if(k==='mower'){
  const body=group(g),reel=group(body),handle=group(g),green=0x125544
  const wheels=[-1,1].map(s=>{
   const wheel=group(body);wheel.position.z=s*.487
   ring(wheel,rubber,.239,.054)
   axle(wheel,green,.214,0,0,0,.091)
   ring(wheel,wood,.181,.011,0,0,.047*s)
   axle(wheel,gold,.061,0,0,0,.142)
   for(let i=0;i<18;i++){
    const a=i*tau/18
    block(wheel,0x353631,.283*cos(a),.283*sin(a),0,.021,.04,.075).rotation.z=a
   }
   bar(handle,steel,.026,V(0,0,.415*s),V(0,1,.395*s))
   bar(handle,green,.034,V(0,.38,.407*s),V(0,.88,.397*s))
   return wheel
  })
  axle(handle,rubber,.045,0,1,0,1.036);axle(handle,green,.026,0,.28,0,.828)
  axle(body,green,.046,0,0,0,1);axle(body,rubber,.058,-.261,-.221,0,.81)
  block(body,steel,-.09,-.268,0,.142,.022,.803)
  for(const z of [-.39,0,.39]){
   ring(reel,red,.212,.024,0,0,z)
   for(let j=0;j<5;j++){
    const a=tau*j/5+z
    bar(reel,red,.016,V(0,0,z),V(.217*cos(a),.217*sin(a),z))
   }
  }
  for(let j=0;j<5;j++){
   const points=Array.from({length:11},(_,i)=>{
    const z=.08*i-.4,a=tau*j/5+z
    return V(.226*cos(a),.226*sin(a),z)
   })
   tube(reel,red,.027,...points)
   tube(reel,steel,.009,...points.map(p=>V(p.x*1.11,p.y*1.11,p.z)))
  }
  const grass=Array.from({length:44},(_,i)=>block(g,[0x70ac31,0xc3d948,0x609133][i%3],0,0,0,.079,.015,.021))
  const stripe=block(g,0xaacc53,0,.042,0,1,.003,.8)
  stripe.material=stripe.material.clone();Object.assign(stripe.material,{transparent:true,depthWrite:false,opacity:.32})
  draw=q=>{
   const w=grow(q,1.14,2.13),x=1.813
   body.position.set(x,.04+.293*w,0);body.scale.setScalar(w)
   reel.rotation.z=-q.travel*3/.293
   for(const wheel of wheels)wheel.rotation.z=-q.travel/.293
   const grip=local(chains[0][1][4]).lerp(local(chains[1][1][4]),.5).sub(body.position)
   handle.position.copy(body.position);handle.rotation.z=Math.atan2(-grip.x,grip.y)
   handle.scale.set(w,Math.hypot(grip.x,grip.y),w)
   const d=4.46*motionEase(2.03,3.48,q.t)*w
   stripe.scale.x=d;stripe.position.x=x-d/2
   grass.forEach((b,i)=>{
    const u=(q.travel/1.61+i*.618034)%1
    b.position.set(x-.13-1.95*u,.089+u*(1-u)*(1.13+.76*sin(31*i)),.39*sin(4*i)+.11*u*cos(7*i))
    b.rotation.set(i,u*10,i+9*u);b.scale.setScalar(grow(q,2,2.4)*sin(PI*u))
   })
  }
 }
 if(k==='tandem'){
  const frame=group(g),steering=group(frame),steelBlue=0x537484
  steering.position.set(1.541,.497,0)
  const wheel=p=>{
   const w=group(p)
   ring(w,rubber,.426,.031);ring(w,steel,.391,.014);ring(w,0xf8e1af,.407,.007)
   axle(w,steelBlue,.057,0,0,0,.184)
   for(let i=0;i<24;i++){
    const a=i*tau/24
    bar(w,steel,.005,V(0,0,i%2?.054:-.054),V(.391*cos(a),.391*sin(a),0))
   }
   return w
  }
  const front=wheel(steering),rear=wheel(frame);rear.position.set(-1.61,.497,0)
  const tubeFrame=(a,b,r=.032)=>bar(frame,red,r,V(...a),V(...b))
  for(const s of [-1,1]){
   tubeFrame([-1.61,.497,.084*s],[-1.08,.92,0],.02)
   tubeFrame([-1.61,.497,.084*s],[-.96,.535,0],.02)
   bar(steering,red,.024,V(0,0,.091*s),V(-.161,.665,0))
  }
  for(const [a,b] of [[[-1.1,1.01],[-.96,.535]],[[-.96,.535],[.57,.535]],
    [[-.96,.535],[.266,1.19]],[[.57,.535],[.212,1.42]],[[.57,.535],[1.315,1.223]],
    [[.32,1.131],[1.303,1.325]],[[-1.069,.92],[.36,.94]],[[1.38,1.132],[1.287,1.51]]])tubeFrame(a,b)
  bar(frame,steel,.026,V(1.287,1.51),V(1.16,1.895))
  bar(frame,steel,.024,V(-.643,.927),V(-.49,1.249))
  axle(frame,rubber,.027,-.49,1.249,0,.484)
  const grips=group(frame);grips.position.set(1.16,1.895,0)
  axle(grips,steel,.032,0,0,0,.82)
  for(const s of [-1,1])axle(grips,rubber,.043,0,0,s*.317,.201)
  ball(frame,0x492518,.198,1.408,0,.308,.09,.24)
  ball(frame,0x492518,-1.087,.954,0,.153,.049,.113)
  const cranks=[true,false].map(big=>{
   const c=group(frame);c.position.set(big?.57:-.96,.535,0)
   for(const z of big?[.108]:[.108,-.108]){
    ring(c,steelBlue,.11,.014,0,0,z)
    for(let i=0;i<5;i++)bar(c,steel,.011,V(0,0,z),V(.11*cos(tau*i/5),.11*sin(tau*i/5),z))
   }
   axle(c,steel,.033,0,0,0,big?.42:.27)
   const pedals=[-1,1].map(s=>{
    const z=(big?.194:.127)*s,x=s*(big?.19:.147)
    bar(c,steel,.021,V(0,0,z),V(x,0,z))
    return block(c,rubber,x,0,s*(big?.245:.155),big?.208:.131,.041,big?.168:.101)
   })
   return {c,pedals}
  })
  // Moving pins along two closed chain paths. Match the pitch line to the cranks.
  const chainsDrive=[[.57,.535,-.96,.535,.108],[-.96,.535,-1.61,.497,-.108]].map(([x,y,X,Y,z])=>{
   const path=group(frame);path.position.set(x,y,z);path.rotation.z=Math.atan2(y-Y,x-X)
   const length=Math.hypot(x-X,y-Y),r=.116,arc=PI*r,total=2*(length+arc)
   for(const s of [-1,1])bar(path,rubber,.012,V(0,s*r),V(-length,s*r))
   ring(path,rubber,r,.012,-length)
   const pins=Array.from({length:Math.round(total/.067)},()=>axle(path,steel,.012,0,0,0,.032))
   return angle=>pins.forEach((p,i)=>{
    const u=(i/pins.length*total+total-angle*r%total)%total
    const b=u-length,c=b-arc,d=c-length
    if(b<0)p.position.set(-u,r,0)
    else if(c<0)p.position.set(-length-r*sin(b/r),r*cos(b/r),0)
    else if(d<0)p.position.set(c-length,-r,0)
    else p.position.set(r*sin(d/r),-r*cos(d/r),0)
   })
  })
  draw=q=>{
   const w=grow(q,1.02,1.939)
   frame.scale.setScalar(w);frame.position.y=.04*(1-w);frame.rotation.x=q.roll
   front.rotation.z=rear.rotation.z=-q.travel/.457
   grips.rotation.y=steering.rotation.y=q.steer
   for(const {c,pedals} of cranks){
    c.rotation.z=-q.a
    for(const p of pedals)p.rotation.z=q.a
   }
   // Keep chain pins coupled to the cranks through each phase wrap.
   const angle=(q.cyclesTravelled??q.travel/q.length)*tau
   chainsDrive.forEach(move=>move(angle))
  }
 }
 return {draw,after}
}
