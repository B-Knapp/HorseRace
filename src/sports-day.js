// Rehearsal only. Never include these keys in the race sampler's labStunts.
const sportsDay=Object.freeze({
 threeleg:['Three-Legged Race',2.65,1.64,0,1.66,4.15,1.17],
 hopper:['Space Hopper',2.6,1.96,.05,2,4.85,.8],
 cossack:['Cossack Dance',1.8,1.58,.36,1.36,3.67,.44],
 sack:['Sack Race',2.5,1.79,.08,1.91,4.66,.61],
 leapfrog:['Leapfrog',5.2*3/7.1,5.2,0,1.66,4.62,.48],
 rowing:['Rowing Boat',4.6,6.3,0,1.47,3.95,-.37],
 disco:['Roller Disco',4.7,6.4,.12,1.84,4.48,.77]
})
function sportsRig(key,g,{T,V,Q,bar,mesh,ring,block,group,root,local,chains}){
 const {sin,cos,PI}=Math,tau=2*PI,ease=motionEase,mix=motionMix
 const red=0xd51c27,cream=0xffe6b4,brass=0xf4af36,wood=0xa25424,oak=0xd59551,black=0x322137
 const sphere=(p,c,x,y,z,w,h,d)=>{
  const o=mesh(p,new T.SphereGeometry(1,24,16),c,x,y,z);o.scale.set(w,h,d);return o
 }
 const up=V(0,1,0)
 function link(o,a,b){
  const d=b.clone().sub(a)
  o.position.lerpVectors(a,b,.5);o.scale.y=d.length()
  o.quaternion.setFromUnitVectors(up,d.normalize())
 }
 const hind=i=>local(chains[i][0][4]),fore=i=>local(chains[i][1][4])
 const sides=[-1,1]
 // Build props once per horse on first selection. All following poses
 // are absolute functions of the playhead, including the particle wake.
 let draw=()=>{},after=()=>{}
 if(key==='threeleg'){
  const band=group(g)
  for(const y of [-.046,0,.046])block(band,red,0,y,0,.157,.05,.32)
  for(const s of sides)bar(band,red,.081,V(0,-.071,.16*s),V(0,.071,.16*s))
  for(const y of [-.053,.053])block(band,cream,0,y,0,.16,.009,.322)
  for(const s of sides)block(band,red,.09,-.046,s*.046,.045,.18,.055).rotation.x=-s*.4
  after=(q,jockey)=>{
   const a=hind(1),b=local(jockey.bones.Foot_R)
   band.position.lerpVectors(a,b,.5);band.position.y+=.054
   band.quaternion.setFromUnitVectors(V(0,0,1),b.clone().sub(a).normalize())
   const f=ease(1.94,2.42,q.age)
   band.scale.set(f,f,f*a.distanceTo(b)/.32);band.visible=f>0
  }
 }
 if(key==='hopper'){
  const ball=group(g),skin=sphere(ball,0xff6509,0,0,0,1,1,1)
  skin.material=skin.material.clone();skin.material.roughness=.42
  ring(ball,0xff8b23,1,.012).rotation.x=PI/2
  for(const s of sides){
   const grip=group(ball);grip.position.set(.39,.84,s*.29);grip.rotation.z=-.34
   bar(grip,0xff7211,.074,V(),V(0,.37))
   sphere(grip,0xff8c1a,0,.37,0,.091,.087,.091)
   sphere(ball,black,.968,.12,s*.196,.028,.088,.049)
  }
  const grin=mesh(ball,new T.TorusGeometry(.26,.021,8,24,PI),black,.975,-.035,0)
  grin.rotation.set(0,PI/2,PI)
  draw=q=>{
   ball.position.copy(q.ball)
   ball.scale.set(q.rad,q.ry,q.rad).multiplyScalar(ease(.85,2.12,q.age))
  }
 }
 if(key==='sack'){
  // Corrugated cloth rings share vertices. A woven canvas texture follows
  // the changing silhouette and the rolled lip stays at both hoof targets.
  const canvas=document.createElement('canvas');canvas.width=canvas.height=128
  const ctx=canvas.getContext('2d')
  ctx.fillStyle='#c89e65';ctx.fillRect(0,0,128,128)
  for(let i=0;i<128;i+=4)for(let j=0;j<128;j+=4){
   ctx.fillStyle=(i+j)%8?'#ad824f':'#dbb986'
   ctx.fillRect(i,j,3,3)
  }
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace
  map.wrapS=map.wrapT=T.RepeatWrapping;map.repeat.set(6,3)
  const n=40,m=22,geo=new T.PlaneGeometry(1,1,n,m),cloth=mesh(g,geo,0xffffff)
  cloth.material=new T.MeshStandardMaterial({map,side:T.DoubleSide,roughness:1})
  cloth.frustumCulled=false
  const rim=ring(g,0xb28750,1,.065);rim.rotation.x=PI/2
  draw=q=>{
   const f=ease(.75,2.24,q.age),attr=geo.attributes.position
   const a=fore(0),b=fore(1),mid=a.clone().lerp(b,.5)
   const floor=q.floor,top=mix(floor,mid.y-.045,f)
   const width=.56*f
   rim.scale.set(.52*f,width,f);rim.position.set(mid.x-.27*f,top,mid.z)
   for(let j=0;j<=m;j++)for(let i=0;i<=n;i++){
    const u=j/m,v=tau*i/n,h=sin(PI*u)
    const ripple=.029*sin(11*v+6*u)+(.035+.021*q.squash)*sin(24*u+2*sin(v)+q.a)
    const r=(.54+h*(.085+.075*q.lift+ripple))*ease(0,.105,u)*f
    attr.setXYZ(j*(n+1)+i,rim.position.x-.06*(1-u)+r*cos(v),mix(floor,top,u)+.036*h*sin(4*v+q.a),mid.z+r*sin(v))
   }
   attr.needsUpdate=true;geo.computeVertexNormals()
  }
 }
 if(key==='disco'){
  const skates=sides.map(s=>{
   const p=group(g),wheels=[]
   block(p,black,0,-.13,0,.48,.05,.24)
   sphere(p,0x9b3cdb,.037,-.056,0,.248,.112,.127)
   bar(p,0x7334bb,.131,V(-.05,-.055),V(-.05,.127))
   for(const y of [.07,.12])bar(p,brass,.139,V(-.05,y),V(-.05,y+.025))
   for(let i=0;i<4;i++)bar(p,cream,.011,V(.01+i*.036,.073-i*.009,-.092),V(.018+i*.036,.073-i*.009,.092))
   for(const x of [-.16,.16])for(const z of [-.13,.13]){
    const w=group(p);w.position.set(x,-.201,z)
    bar(w,0xff3689,.088,V(0,0,-.044),V(0,0,.044))
    bar(w,brass,.044,V(0,0,-.05),V(0,0,.05))
    block(w,cream,.055,0,0,.044,.018,.094);wheels.push(w)
   }
   sphere(p,0x1acdd1,.245,-.162,0,.053,.057,.052)
   return {p,wheels}
  })
  draw=q=>skates.forEach(({p,wheels},i)=>{
   p.position.copy(hind(i));p.scale.setScalar(ease(.84,2.15,q.age))
   p.rotation.set(0,-sides[i]*.34*q.stroke[i],-.31*q.recover[i])
   for(const w of wheels)w.rotation.z=-q.travel/.088
  })
 }
 if(key==='rowing'){
  const hull=group(g)
  // Bow and stern taper through bevelled strakes.
  const section=(u,j)=>V(2.18*u,.108+.123*j+.19*u**4,(.44+.066*j)*(1-.86*u**4))
  for(const s of sides)for(let j=0;j<5;j++)for(let i=0;i<16;i++){
   const a=section(i/8-1,j),b=section((i+1)/8-1,j)
   a.z*=s;b.z*=s
   const o=block(hull,j===4?oak:j%2?0x81401e:wood,0,0,0,a.distanceTo(b)+.022,j===4?.075:.142,.077)
   o.position.lerpVectors(a,b,.5);o.quaternion.setFromUnitVectors(V(1,0,0),b.sub(a).normalize())
   if(i%2===0&&j===3)sphere(hull,brass,o.position.x,o.position.y,o.position.z+.045*s,.019,.019,.019)
  }
  for(let i=-10;i<=10;i++)block(hull,wood,i*.2,.133+.17*(i/10)**4,0,.21,.093,.91*(1-.87*(i/10)**4))
  for(const x of [-1.49,.54])block(hull,oak,x,.49,0,.35,.095,1.19)
  for(const s of sides)block(hull,wood,2.17*s,.51,0,.075,.58,.234)
  const oars=sides.map(s=>{
   const shaft=bar(hull,oak,.034,V(),up),blade=block(hull,wood,0,0,0,.177,1,.056)
   ring(hull,brass,.068,.016,-.18,.703,s*.72)
   const dust=Array.from({length:7},()=>{
    const d=sphere(hull,0xc1a071,0,0,0,.1,.08,.1)
    d.material=d.material.clone();d.material.transparent=true;d.material.depthWrite=false;return d
   })
   return {shaft,blade,dust}
  })
  const horn=group(g)
  bar(horn,black,.023,V(),V(0,.135))
  const cone=mesh(horn,new T.CylinderGeometry(.14,.04,.34,24),cream,.099,.14,0)
  cone.rotation.z=-PI/2
  ring(horn,red,.14,.022,.27,.14,0).rotation.y=PI/2
  draw=q=>{
   hull.scale.setScalar(ease(.63,1.98,q.age))
   for(const [i,{shaft,blade,dust}] of oars.entries()){
    const s=sides[i],pin=V(-.18,.703,s*.72),hand=q.hands[i]
    const tip=pin.clone().addScaledVector(pin.clone().sub(hand).normalize(),1.29)
    link(shaft,hand,tip);link(blade,pin.clone().lerp(tip,.68),tip)
    dust.forEach((d,j)=>{
     const u=(j/7+q.phase*4)%1
     d.position.copy(tip).add(V(-u*.79,.06+.1*u,s*.12*sin(j*6)))
     d.material.opacity=.36*(1-u)*(1-ease(.12,.39,tip.y))
    })
   }
  }
  after=(q,jockey,rider)=>{
   const grip=jockey.contacts.find(c=>c.side===1).grip.clone()
   horn.position.copy(root.worldToLocal(rider.localToWorld(grip)))
   horn.rotation.z=.15*sin(q.a);horn.scale.setScalar(ease(1.56,2.3,q.age))
  }
 }
 return {draw,after}
}

// Author in the horse's local track frame. Both actors read the same phase.
function sportsPose(T,sample,legs){
 const V=(...v)=>new T.Vector3(...v),{sin,cos,PI}=Math
 const {key:k,t,phase:p,length,age}=sample,a=2*PI*p
 const q={x:-.27,y:1.3,z:0,pitch:1.2,roll:0,yaw:0},ease=motionEase
 const lift=ease(-.56,1,-cos(a)),squash=ease(.53,1,cos(a))

 if(k==='threeleg'){
  q.z=-.44+.045*sin(a);q.y+=.052*cos(2*a);q.roll=.08*sin(a)
  q.x=-.21
  for(const l of legs){
   const s=l.side,f=labFoot(p+(s<0?.5:0),length,.232,.41)
   l.hind=V(f.x,.14+f.y,s>0?-.134:-.64)
   l.front=V(.44+.47*s*cos(a),1.91+.18*s*cos(a),q.z+.405*s)
  }
 }else if(k==='hopper'){
  q.ry=.689-.207*squash;q.rad=.694+.116*squash
  q.ball=V(.01,.041+q.ry+.52*lift,0)
  q.y=q.ball.y+q.ry+.173-.054*squash;q.x=-.095;q.pitch=1.32+.064*sin(a)
  for(const l of legs){
   l.hind=V(.38+.19*sin(a),q.ball.y-.028+.16*lift,l.side*(q.rad+.032))
   l.front=q.ball.clone().add(V(.512*q.rad,1.21*q.ry,.29*l.side*q.rad))
  }
 }else if(k==='cossack'){
  const transfer=cos(a)**8
  q.y=.716+.176*transfer;q.x=-.22;q.roll=.094*sin(a);q.pitch=1.41
  for(const l of legs){
   const s=l.side,kick=ease(-.09,.68,s*sin(a))
   l.kick=kick
   l.hind=V(-.16+1.34*kick+.12*s*cos(a),.135+.142*transfer+.55*kick+.13*kick*sin(2*a),s*.237)
   l.front=V(.555,1.85+s*.079,-s*.212)
  }
 }else if(k==='sack'){
  q.lift=lift;q.squash=squash;q.floor=.044+.533*lift
  q.y=q.floor+1.21-.187*squash-.118*lift;q.pitch=1.21+.088*sin(a)
  for(const l of legs){
   l.hind=V(-.066+.11*sin(a),q.floor+.149,l.side*.166)
   l.front=V(.25,q.y+.143+.058*sin(a),l.side*.49)
  }
 }else if(k==='disco'){
  const accent=sin(a+.38),point=cos(sample.t*1.74)
  q.stroke=[];q.recover=[]
  q.roll=-.15*accent;q.z=-.21*accent;q.y=1.454+.073*cos(2*a)
  for(const [i,l] of legs.entries()){
   const s=l.side,u=(p+i*.5)%1,stroke=sin(PI*u)**2,recover=ease(.54,.78,u)*(1-ease(.78,1,u))
   q.stroke.push(stroke);q.recover.push(recover)
   l.hind=V(-.14+.398*cos(2*PI*u),.33+.31*recover,s*(.227+.57*stroke)+q.z)
   const high=ease(-.42,.42,s*point)
   l.front=V(.74+.35*high,1.98+1.65*high,q.z+s*(-.19+.83*high))
   l.point=high
  }
 }else if(k==='rowing'){
  q.yaw=PI;q.x=.575;q.y=.825+.039*sin(a);q.pitch=1.31+.22*cos(a)
  q.hands=[]
  for(const l of legs){
   const s=-l.side
   l.hind=V(-.39,.286,s*.25)
   const d=V(.66*cos(a),-.35-.218*sin(a),s).normalize()
   l.front=V(-.18,.703,s*.72).addScaledVector(d,-.59)
   q.hands.push(l.front)
  }
 }else if(k==='leapfrog'){
  // During each half-cycle the grounded partner moves back by half a
  // stride. The other clears the shoulders before exchanging roles.
  const u=p*2%1,first=p<.5
  const arc=ease(0,.35,u)*(1-ease(.65,1,u))
  q.plant=ease(.32,.46,u)*(1-ease(.54,.68,u))
  const over=first?arc:0,under=first?0:arc
  const dx=(first?-1:1)*length/4*(1-2*u)
  q.cx=dx;q.rx=-dx;q.over=over;q.under=under
  q.x=dx-.52;q.y=1.25+.95*over-.47*under
  q.pitch=.026-.17*over+.032*sin(2*a)
  q.bow=first?0:ease(.04,.34,u)*(1-ease(.87,1,u))
  for(const l of legs){
   const s=l.side,split=ease(.05,.65,over)
   l.hind=V(q.x-.14-.47*over,.14+1.37*over,s*(.185+1.13*split))
   l.front=V(dx+.92-.56*over,.14+1.34*over,s*.204)
  }
 }
 return q
}
function sportsRider(T,q,m,rider,root){
 const V=(...v)=>new T.Vector3(...v),{sin,cos,PI}=Math
 const {key:k,a,phase,length}=q,ease=motionEase
 let goal,lean,head=0,targets
 if(k==='threeleg'){
  goal=V(-.038,.67+.04*cos(2*a),.315+.032*sin(a));lean=.29
  targets=s=>{
   const f=labFoot(phase+(s>0?.5:0),length,.232,.41)
   return [V(f.x,.14+f.y,s<0?.138:.51),V(.16+.282*s*cos(a),.896+.126*s*cos(a),goal.z+s*.218)]
  }
 }else if(k==='rowing'){
  goal=V(-1.49,.622,0);lean=.136+.082*sin(a);head=.12
  targets=s=>[V(-1.107,.303,s*.16),s>0?V(-1.23,.996,.131):V(-.977,1.076+.151*sin(a),-.203)]
 }else{
  const {rx,over,under,seat}=q
  const vault=phase<.5?0:ease(.506,.652,phase)*(1-ease(.927,.996,phase))
  goal=V(rx,.656-.169*over+1.004*vault+.30*vault*(1-q.plant)-.213*q.plant*under,0)
  lean=.26+1.15*over+.81*under;head=.23*over
  targets=s=>[V(rx-.128-.16*vault,.113+1.256*vault,s*(.17+.64*vault)),
   V(rx+.132+.16*under,.412+1.29*vault,.158*s).lerp(seat.clone().add(V(-.096,.398,s*.164)),q.plant*under)]
 }
 const r=motionEase(.61,2.19,q.age)
 const target=goal.clone().add(V(0,.61*sin(PI*r),.84*sin(PI*r)))
 rider.position.lerp(root.localToWorld(target),r)
 rider.quaternion.slerp(root.getWorldQuaternion(new T.Quaternion()),r)
 rider.updateMatrixWorld(true)
 const rel=p=>rider.worldToLocal(root.localToWorld(p)).toArray()
 m.mountPose={weight:r,lean,roll:.045*sin(a),headPitch:head,target:s=>{
  const [ankle,wrist]=targets(s)
  return {ankle:rel(ankle),wrist:rel(wrist),roll:0,rein:false,stirrup:false,
   kneePole:rel(goal.clone().add(V(.56,-.16,s*.254))),
   elbowPole:rel(goal.clone().add(V(-.255,.034,s*.28)))}
 }}
}
