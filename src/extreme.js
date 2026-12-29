// Each tuple specifies the lab grid speed, cycle distance and framing.
const extremeLab=Object.freeze({
 helium:['Helium Horse',3.04,1.79,.26,2.48,5.91,.23],
 piano:['Piano Recital',3.18,2.07,.55,1.78,4.38,.43],
 juggle:['Human Juggling Act',2.95,2.27,.12,2.51,6.12,1.12],
 vault:['Pole Vaulter',4.26,10.74,.43,2.62,6.26,.13],
 centaur:['Centaur Reversal',3.86,2.05,0,1.41,3.46,.47],
 zorb:['Zorb',5.74,3.46,0,2.12,5.05,.31],
 lift:['Olympic Weightlifter',2.08,2.21,.18,2.12,5.18,.98],
 puppet:['Puppeteer',2.7,2.15,0,2.15,5.12,.39],
 sumo:['Sumo Wrestler',1.52,1.65,0,1.84,4.49,.95],
 jack:['Jack-in-the-Box',5.18,11.76,0,2.73,6.65,.38]
})
const extremePaired=['helium','piano','juggle','centaur','lift','puppet']
function extremePose(T,sample,legs){
 const {sin,cos,PI}=Math,V=(...v)=>new T.Vector3(...v)
 const {key:k,t,phase:p,length,age}=sample,a=2*PI*p
 const ease=motionEase,window=(x,b,c,d,e)=>ease(b,c,x)*(1-ease(d,e,x))
 const q={x:-.39,y:1.29+.045*cos(2*a),z:.042*sin(a),roll:.042*sin(a),pitch:1.18}
 if(k==='helium'){
  q.inflate=ease(1.06,2.44,age)
  q.y=3.13+.218*sin(2.54*t);q.x=-.82+.23*sin(1.72*t);q.z=.22*cos(1.68*t)
  q.pitch=.264+.074*cos(2.54*t);q.roll=.061*sin(1.68*t)
  q.ball=V(q.x+.43,q.y+.023,q.z)
 }else if(k==='piano'){
  q.x=-1.16;q.pitch=1.035+.033*cos(2*a)
  q.page=window(t%3.26,.11,.58,.87,1.29)
  q.play=s=>V(.068,1.314+.183*(.5+.5*s*cos(2*a)),.34*s+.233*sin(a+.57*s))
 }else if(k==='juggle'){
  q.x=-.25;q.pitch=1.41+.031*cos(a)
  // One throw per beat. Each object spends the final third of its flight in a hand.
  const beats=sample.beats??Math.max(0,t-2.45)*1.91
  q.hand=b=>{
   const u=b-2*Math.floor(b/2),s=u<1?1:-1,f=u%1
   return V(.767+.065*sin(PI*f),2.311-.204*sin(PI*f),s*(1.04-.6*ease(0,1,f)))
  }
  q.object=i=>{
   const b=beats-i,n=Math.floor(b/3),f=b-3*n,s=(n+i)%2===0?1:-1
   // Catch after two beats on the opposite side, scoop inwards, then rethrow.
   const u=Math.min(1,f/2),point=V(.767,2.311+2.24*4*u*(1-u),s*(.44-1.48*u))
   if(f>=2)point.copy(q.hand((s>0?1:0)+f-2))
   return {point,spin:2*PI*ease(0,1,u),tuck:sin(PI*u)}
  }
  q.catchAt=s=>{
   const b=beats+(s>0?1:0),f=b-2*Math.floor(b/2)
   return f<1?q.hand(f+(s>0?0:1)):V(.767,2.311+.147*sin(PI*(f-1)),s*(.44+.6*ease(1,2,f)))
  }
 }else if(k==='vault'){
  const u=ease(.251,.765,p),fly=sin(PI*u)
  q.flight=fly;q.y+=1.97*fly;q.pitch-=.88*fly;q.x=-.91+.31*fly
  // Solve a constant-length circular arc from grip to planted tip. The
  // tangent continues through the grip so there is no hinge at the hooves.
  const L=3.48,plant=.24,release=.526,carry=-.094
  q.grip=V(.28+.45*fly,1.82+1.32*fly+.34*window(p,.425,release,.66,.85),.16)
  const approach=Math.asin(1.77/L),toe=.28+L*cos(approach)-(p-plant)*length
  const reach=Math.hypot(toe-q.grip.x,q.grip.y-.05)
  q.release=window(p,release,.648,.65,.839)
  let angle=motionMix(carry,-approach,ease(.07,plant,p)),half=0
  const curvature=chord=>{
   // sin(half)/half is the ratio of chord to arc length.
   let lo=0,hi=PI/2
   for(let j=0;j<17;j++){
    const m=(lo+hi)/2
    if(sin(m)*L>chord*m)lo=m
    else hi=m
   }
   return lo
  }
  if(p>=plant&&p<=release){
   angle=Math.atan2(.05-q.grip.y,toe-q.grip.x)
   half=curvature(reach)
  }else if(p>release){
   const reset=ease(release,.808,p)
   const atTop=sin(PI*ease(.251,.765,release))
   const dx=L*cos(approach)-(release-plant)*length-.45*atTop
   const dy=1.77+1.32*atTop+.34
   angle=motionMix(Math.atan2(-dy,dx),carry,reset)
   half=curvature(Math.hypot(dx,dy))*(1-ease(release,.637,p))
   q.grip.x+=.38*q.release
   q.grip.y+=.714*q.release+.14*window(p,release,.56,.596,.687)
  }
  q.poleAngle=t=>angle+half*(1-2*t)
  q.pole=t=>{
   const d=half*t,r=L*t*(Math.abs(d)<1e-6?1:sin(d)/d)
   return q.grip.clone().add(V(r*cos(angle+half-d),r*sin(angle+half-d)))
  }
 }else if(k==='centaur'){
  q.x=-.09;q.y=.805+.049*cos(2*a);q.pitch=1.28+.045*sin(a)
 }else if(k==='zorb'){
  q.climb=.09+.82*Math.max(0,sin(t*1.69))**4
  q.orbit=v=>v.add(V(0,-2.048,0)).applyAxisAngle(V(0,0,1),q.climb).add(V(0,2.048,0))
  q.pitch=.08+q.climb
  const h=q.orbit(V(-.749,1.46+.039*cos(2*a)))
  q.x=h.x;q.y=h.y
 }else if(k==='lift'){
  q.y=1.029+.18*cos(2*a);q.pitch=1.27
  q.barY=3.57+.077*cos(2*a)
  q.barAt=z=>V(1.092+.052*cos(2*a),q.barY+.056*z*sin(a)-.052*z*z*(1+.31*cos(4*a)),z+q.z)
 }else if(k==='puppet'){
  q.x=-.63;q.y=1.29+.041*cos(2*a);q.pitch=.017*cos(a)
  q.deck=V(-.49,q.y+1.022,q.z)
  q.control=V(.092,q.deck.y+1.066,q.z)
  q.cross=new T.Quaternion().setFromEuler(new T.Euler(.204*sin(a),.09*cos(a),.11*cos(2*a)))
  q.pin=(x,z)=>V(x,0,z).applyQuaternion(q.cross).add(q.control)
 }else if(k==='sumo'){
  q.x=-.37;q.pitch=1.234;q.z=.244*sin(a);q.roll=.136*sin(a)
  q.y=1.036-.145*cos(2*a);q.suit=V(-.034,q.y+.511+.057*sin(4*a),q.z)
 }else if(k==='jack'){
  const rise=window(p,.211,.443,.623,.874)
  q.open=window(p,.053,.24,.832,.985)
  q.pop=rise+.077*sin((p-.44)*33)*window(p,.41,.46,.585,.663)
  q.x=-.36;q.y=.62+2.529*q.pop;q.pitch=.31+.091*sin(a);q.roll=.07*cos(a)
  q.shrink=motionEase(.96,2.43,age)*(1-ease(.04,.54,rise))
 }
 for(const [i,l] of legs.entries()){
  const s=l.side,b=p+i*.5,f=labFoot(b,length,k==='lift'?.22:.354,.45)
  l.hind=V(q.x+.146+f.x,.14+f.y,.215*s)
  if(k==='helium'){
   l.hind=q.ball.clone().add(V(-.61+.067*cos(a),-1.175+.052*s*sin(a),.45*s))
   l.front=q.ball.clone().add(V(.61+.066*cos(a+.45),-1.15-.042*s*sin(a),.45*s))
  }
  if(k==='piano')l.front=q.play(s)
  if(k==='juggle')l.front=q.catchAt(s)
  if(k==='vault'){
   const step=labFoot(b*3,length/3,.32,.32)
   l.hind=V(q.x+step.x,.14+step.y,.21*s).lerp(V(q.x-.66+.23*s,q.y-.84,.26*s),q.flight)
   l.front=q.pole(.064*s).add(V(-.412*q.release,-.509*q.release,.029*s))
  }
  if(k==='centaur'){
   l.hind=V(q.x,q.y,.02*s)
   l.front=V(.55+.45*s*sin(a),q.y+.72+.23*s*sin(a),.43*s)
  }
  if(k==='zorb'){
   const step=front=>{
    const f=labFoot(b+(front?.5:0),length,.37,.312)
    const x=(front?.68:-.68)+f.x
    return q.orbit(V(x,2.048-Math.sqrt(1.66**2-x*x)+f.y,.213*s))
   }
   l.front=step(true);l.hind=step(false)
  }
  if(k==='lift'){
   l.hind.x+=.261*s*sin(a);l.front=q.barAt(s*1.104)
  }
  if(k==='puppet'){
   const step=front=>{
    const f=labFoot(b+(front?.5:0),length,.498,.48)
    return V((front?.804:-.67)+f.x,.14+f.y,.254*s)
   }
   l.front=step(true);l.hind=step(false)
  }
  if(k==='sumo'){
   l.hind=V(.07+f.x,.14+f.y*1.44,1.013*s)
   l.front=V(.576+.142*sin(a)*s,q.suit.y+.03+.164*cos(a)*s,1.071*s+q.z)
  }
  if(k==='jack'){
   l.hind=V(-1.04,q.y-.78+.1*s*sin(a),s*.24)
   l.front=V(1.062,q.y-.22+.12*s*sin(a),s*.26)
  }
 }
 return q
}

function extremeRider(T,q,m,rider,root){
 const V=(...v)=>new T.Vector3(...v),{sin,cos,PI}=Math,{key:k,a}=q
 const r=motionEase(.55,2.35,q.age),arc=sin(PI*r),swing=.205*sin(1.8*q.t)-.081
 let goal,lean=.17,headPitch=-.08,spin=0,yaw=0,roll=0
 const person=k==='juggle'&&q.object(0)
 if(k==='helium'){
  goal=V(1.621,.699+.035*cos(2*a),0);lean=-.214;headPitch=.64
 }else if(k==='centaur'){
  goal=V(q.x+.146,q.y-.099,q.z)
 }else if(k==='piano'){
  goal=V(1.761,1.706,0);yaw=PI;lean=.19+.146*q.page
 }else if(k==='puppet'){
  goal=q.deck.clone().add(V(0,.696,0));lean=.432;headPitch=-.31
 }else if(k==='lift'){
  goal=q.liftCenter.clone().add(V(.905*sin(swing),-.905*cos(swing),0))
  spin=swing;roll=-.056*sin(a);headPitch=.36
 }else if(k==='juggle'){
  goal=person.point.clone().add(V(.11,.103,0));spin=person.spin;lean=.413+.354*person.tuck
 }else return
 rider.position.lerp(root.localToWorld(goal.clone()),r)
 const orient=root.getWorldQuaternion(new T.Quaternion())
 rider.position.add(V(0,arc*(k==='piano'?1.12:.535),arc*(k==='centaur'?0:.884)).applyQuaternion(orient))
 rider.quaternion.slerp(orient.multiply(new T.Quaternion().setFromEuler(new T.Euler(0,yaw,spin,'YXZ'))),r)
 rider.updateMatrixWorld(true)
 const rel=v=>rider.worldToLocal(root.localToWorld(v)).toArray()
 m.mountPose={weight:r,lean,headPitch,roll,target:s=>{
  let ankle,wrist,kneePole=[.43,.015,s*.147],elbowPole=[-.08,.24,s*.333]
  if(k==='helium'||k==='centaur'){
   const step=labFoot(q.phase+(s>0?.5:0),q.length,.28,.31)
   ankle=rel(V(goal.x+step.x,.108+step.y,.108*s))
   wrist=k==='helium'?[.169,.694,.168*s]:[0,.15,.068*s]
  }
  if(k==='lift'){
   ankle=[.154+.177*s*sin(a),-.592,.144*s]
   wrist=rel(q.liftCenter.clone().add(V(0,.012*sin(a)*s,.214*s)));elbowPole=[-.24,.61,.364*s]
  }
  if(k==='juggle'){
   ankle=[.212,-.286+.29*person.tuck,.146*s];wrist=[.293,.071,.162*s]
   kneePole=[.419,.327,s*.156]
  }
  if(k==='piano'){
   ankle=[.316,.026,s*.113];kneePole=[.284,.339,s*.22]
   wrist=s>0?[.293+.214*q.page,.156+.37*q.page,.14]:[.257,.131,-.168]
  }
  if(k==='puppet'){
   ankle=[.12*s,-.585,s*.147];wrist=rel(q.pin(-.116,s*.17))
  }
  return {ankle,wrist,kneePole,elbowPole,roll:0,rein:false,stirrup:false}
 }}
}
