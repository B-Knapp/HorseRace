// Rehearsal only. Never include these keys in the race sampler's labStunts.
const sportsDay=Object.freeze({
 threeleg:['Three-Legged Race',2.65,1.64,0,1.66,4.15,1.17],
 hopper:['Space Hopper',2.6,1.96,.05,2,4.85,1.09],
 cossack:['Cossack Dance',1.8,1.58,.36,1.36,3.67,.44],
 sack:['Sack Race',2.5,1.79,.08,1.91,4.66,.61],
 leapfrog:['Leapfrog',5.2*3/7.1,5.2,0,1.66,4.62,.48],
 rowing:['Rowing Boat',4.6,6.3,0,1.47,3.95,-.49],
 disco:['Roller Disco',4.7,6.4,.12,1.84,4.48,.77]
})
function sportsRig(key,g,{T,V,Q,bar,mesh,ring,block,group,root,local,chains}){
 const {sin,cos,PI}=Math,tau=2*PI,ease=motionEase,mix=motionMix
 const red=0xd51c27,cream=0xffe6b4,brass=0xf4af36,wood=0xa25424,oak=0xd59551,black=0x322137
 const sphere=(p,c,x,y,z,w,h,d)=>{
  const o=mesh(p,new T.SphereGeometry(1,24,16),c,x,y,z);o.scale.set(w,h,d);return o
 }
 const up=V(0,1,0)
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
  for(const s of sides){
   const loop=ring(band,red,.072,.017,.101,.036,s*.078)
   loop.scale.set(1,.54,1);loop.rotation.set(-s*.46,PI/2,0)
   block(band,red,.09,-.046,s*.046,.045,.18,.055).rotation.x=-s*.4
  }
  sphere(band,0xac111d,.098,0,0,.044,.048,.047)
  after=(q,jockey)=>{
   const a=hind(1),b=local(jockey.bones.Foot_R)
   band.position.lerpVectors(a,b,.5);band.position.y+=.054
   band.quaternion.setFromUnitVectors(V(0,0,1),b.clone().sub(a).normalize())
   const f=ease(1.94,2.42,q.age)
   band.scale.set(f,f,f*a.distanceTo(b)/.32);band.visible=f>0
  }
 }
 if(key==='hopper'){
  const ball=group(g),skin=mesh(ball,new T.SphereGeometry(1,56,36),0xff710d)
  skin.material=skin.material.clone();skin.material.roughness=.31
  // Wrap the ink around the vinyl so the whole expression squashes with it.
  const face=group(ball)
  face.rotation.y=-.18
  const ink=0x2b1830
  const surface=(z,y)=>V(Math.sqrt(1-y*y-z*z),y,z)
  const spot=(c,z,y,w,h,lift=0)=>{
   const normal=surface(z,y),p=normal.clone().multiplyScalar(1.008+lift)
   const o=sphere(face,c,p.x,p.y,p.z,.021,h,w)
   o.quaternion.setFromUnitVectors(V(1,0,0),normal)
  }
  const stroke=(color,r,points)=>mesh(face,new T.TubeGeometry(new T.CatmullRomCurve3(points),32,r,8),color)
  for(const s of sides){
   const grip=group(ball);grip.position.set(.39,.84,s*.29);grip.rotation.z=-.34
   bar(grip,0xff7410,.078,V(),V(0,.37))
   sphere(grip,0xff871c,0,.37,0,.105,.114,.105)
   sphere(grip,0xfc6407,0,.03,0,.149,.074,.135)
   for(let j=1;j<=4;j++)ring(grip,0xff9128,.079,.007,0,.09+j*.04).rotation.x=PI/2
   spot(ink,s*.233,.137,.077,.153)
   spot(0xfff4ce,s*.233+.018,.193,.026,.04,.021)
   spot(0xf64920,s*.445,-.095,.095,.055)
   stroke(ink,.029,[surface(s*.452,-.099),surface(s*.41,-.06),surface(s*.344,-.045)])
  }
  stroke(ink,.043,Array.from({length:21},(_,i)=>{
   const u=i/10-1
   return surface(.405*u,-.384+.313*u*u)
  }))
  draw=q=>{
   ball.position.copy(q.ball)
   ball.scale.set(q.rad,q.ry,q.rad).multiplyScalar(ease(.85,2.12,q.age))
  }
 }
 if(key==='sack'){
  // The weave, seams and grain merchant's stamp share the moving cloth UVs.
  const canvas=document.createElement('canvas');canvas.width=1024;canvas.height=512
  const ctx=canvas.getContext('2d')
  let seed=428
  const noise=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  ctx.fillStyle='#c19864';ctx.fillRect(0,0,1024,512)
  for(let i=0;i<1024;i+=4){
   ctx.fillStyle='rgba(255,226,173,'+(.1+.23*noise())+')'
   ctx.fillRect(i,0,2,512)
   ctx.fillStyle='rgba(70,36,14,'+(.07+.12*noise())+')'
   ctx.fillRect(i+2,0,1,512)
  }
  for(let j=0;j<512;j+=5){
   ctx.fillStyle='rgba(83,49,17,'+(.1+.15*noise())+')';ctx.fillRect(0,j,1024,1)
   for(let i=(j%2)*4;i<1024;i+=8){
    ctx.fillStyle=noise()>.35?'#f2d69e80':'#61391145';ctx.fillRect(i,j+1,4,2)
   }
  }
  for(const x of [0,512,1024]){
   ctx.fillStyle='#5c301c99';ctx.fillRect(x-5,0,10,512)
   for(let j=0;j<512;j+=11){
    ctx.fillStyle='#fae4ab';ctx.fillRect(x-7,j,14,3)
   }
  }
  for(const y of [72,417]){
   ctx.fillStyle='#91251db3';ctx.fillRect(0,y,1024,12);ctx.fillRect(0,y+17,1024,4)
  }
  for(const x of [256,768]){
   ctx.save();ctx.translate(x,247);ctx.scale(.71,1)
   ctx.lineWidth=7;ctx.strokeStyle=ctx.fillStyle='#57321aba'
   ctx.beginPath();ctx.arc(0,0,99,0,tau);ctx.stroke()
   ctx.fillRect(-4,-59,8,135)
   for(const s of sides)for(let i=0;i<4;i++){
    ctx.beginPath();ctx.ellipse(23*s,39-i*29,26,10,-s*.63,0,tau);ctx.fill()
   }
   ctx.restore()
  }
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.flipY=false
  const n=64,m=42,geo=new T.PlaneGeometry(1,1,n,m),cloth=mesh(g,geo,0xffffff)
  cloth.material=new T.MeshStandardMaterial({map,side:T.DoubleSide,roughness:1,bumpMap:map,bumpScale:.002})
  cloth.frustumCulled=false
  const rim=mesh(g,new T.PlaneGeometry(1,1,n,10),0xb78a54)
  rim.material.side=T.DoubleSide;rim.frustumCulled=false
  // Precompute the angular folds. Pull the lip up at each hand and let
  // the unsupported portions sag. The bottom lags the upper rim in flight.
  const angles=Array.from({length:n+1},(_,i)=>{
   const v=tau*i/n,c=cos(v),s=sin(v)
   return {v,c,s,pinch:Math.exp(-14*(c-.45)**2),fold:.028*sin(9*v)+.021*cos(13*v)}
  })
  draw=q=>{
   const f=ease(.75,2.24,q.age),attr=geo.attributes.position,edge=rim.geometry.attributes.position
   const a=fore(0),b=fore(1),mid=a.clone().lerp(b,.5)
   const floor=q.floor,cx=mid.x-.249*f
   for(const [i,{v,c,s,pinch,fold}] of angles.entries()){
    const top=mix(floor,mid.y-.115+.102*pinch+.021*sin(5*v),f)
    const cuff=.53+fold-.012*pinch
    for(let j=0;j<=m;j++){
     const u=j/m,h=sin(PI*u),low=1-u
     const creases=(.05+.042*q.squash)*sin(15*u+2.3*s+1.6*cos(3*v)+.58*sin(q.a))+
      .025*sin(28*u-3*c+q.a)+.023*sin(7*v+4*u)
     const r=(cuff+.089*low+.057*q.lift*h+h*creases+.029*low*cos(4*v))*f
     const base=Math.min(1,u/.174),round=Math.sqrt(base*(2-base))
     const x=cx-low*(.093+.072*sin(q.a))*f+r*round*c
     const z=mid.z+r*round*s*(1+.043*h*cos(4*v))
     attr.setXYZ(j*(n+1)+i,x,mix(floor,top,u)+.028*h*sin(4*v+q.a),z)
    }
    for(let j=0;j<=10;j++){
     const w=tau*j/10,r=(cuff+.038*cos(w))*f
     edge.setXYZ(j*(n+1)+i,cx+r*c,top+.048*sin(w)*f,mid.z+r*s)
    }
   }
   for(const o of [cloth,rim]){
    o.geometry.attributes.position.needsUpdate=true
    o.geometry.computeVertexNormals()
   }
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
   for(const x of [-.16,.16])bar(p,0xbbc6cc,.031,V(x,-.201,-.139),V(x,-.201,.139))
   const star=new T.Shape()
   for(let j=0;j<10;j++){
    const r=j%2?.036:.078,a=j*PI/5
    star[j?'lineTo':'moveTo'](r*sin(a),r*cos(a))
   }
   star.closePath()
   for(const z of [-.134,.134]){
    const patch=mesh(p,new T.ShapeGeometry(star),brass,-.045,-.012,z)
    if(z<0)patch.rotation.y=PI
   }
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
  const mahogany=0x703415,honey=0xd6924e,paint=0x15494b
  // One continuous planked skin from the broad transom to the raked stem.
  // Beam varies with height to form the rounded bilges and flared gunwale.
  const section=(u,h,s)=>{
   const beam=(1-.43*u*u-.29*u**4-.252*u**5)*(.15+.61*Math.sqrt(h))
   const rise=(.152+.069*u)*u**4
   return V(u*(1.95+.275*h),.048+.57*h+rise,s*beam)
  }
  const curve=(points,r,c)=>mesh(hull,new T.TubeGeometry(new T.CatmullRomCurve3(points),Math.max(10,points.length),r,8),c)
  const grain=document.createElement('canvas');grain.width=1024;grain.height=256
  const ctx=grain.getContext('2d')
  ctx.fillStyle='#ffebd9';ctx.fillRect(0,0,1024,256)
  for(let i=0;i<236;i++){
   ctx.strokeStyle=i%3?'#692e0c29':'#fffce976'
   ctx.lineWidth=.45+.65*(1+sin(i*38));ctx.beginPath()
   for(let j=0;j<=64;j++)ctx.lineTo(16*j,i*1.12+2.7*sin(j*.19+i*.06)+.86*cos(i*3+j*.38))
   ctx.stroke()
  }
  const map=new T.CanvasTexture(grain);map.colorSpace=T.SRGBColorSpace
  const varnish=new Map()
  function timber(o){
   const key=o.material.color.getHex()
   if(!varnish.has(key))varnish.set(key,new T.MeshStandardMaterial({color:key,map,roughness:.43,side:T.DoubleSide}))
   o.material=varnish.get(key)
   return o
  }
  function surface(cols,rows,point,color){
   const geo=new T.PlaneGeometry(1,1,cols,rows),attr=geo.attributes.position
   for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
    const p=point(i/cols,j/rows)
    attr.setXYZ(j*(cols+1)+i,p.x,p.y,p.z)
   }
   geo.computeVertexNormals()
   return timber(mesh(hull,geo,color))
  }
  const heights=[0,.23,.42,.60,.775,.95,1],tones=[paint,0x874120,0xa25125,0xc17538,0x974419,cream]
  for(const s of sides){
   const rail=(h,r,c)=>curve(Array.from({length:45},(_,i)=>section(i/22-1,h,s)),r,c)
   for(let j=0;j<tones.length;j++){
    const h=heights[j]
    surface(44,4,(u,v)=>section(2*u-1,mix(h,heights[j+1],v),s),tones[j])
    if(j)rail(h,j===1?.016:.009,j===1?cream:mahogany)
   }
   rail(1,.043,honey)
   for(let i=-4;i<=4;i++){
    const u=i/5
    const p=section(u,.855,s)
    sphere(hull,brass,p.x,p.y,p.z,.021,.021,.021)
    curve(Array.from({length:9},(_,j)=>section(u,.16+.82*j/8,s*.951)),.023,mahogany)
   }
  }
  for(const u of [-1,1]){
   surface(8,14,(a,h)=>section(u,h,2*a-1),mahogany)
   bar(hull,honey,.039,section(u,1,-1),section(u,1,1))
  }
  curve(Array.from({length:15},(_,i)=>section(1,i/14,0)),.042,wood)
  surface(44,1,(u,v)=>section(u*2-1,0,2*v-1),paint)
  for(let j=0;j<7;j++)surface(32,1,(u,v)=>{
   const p=section((u*2-1)*.965,.166,(j+.035+.93*v)*2/7-1)
   p.y+=.023;return p
  },j%2?oak:honey)
  for(const x of [-1.49,.54]){
   const w=2*section(x/2.18,.8,1).z
   timber(block(hull,honey,x,.49,0,.36,.095,w))
   for(const s of sides)block(hull,mahogany,x,.306,s*w*.33,.16,.32,.052)
  }
  surface(12,1,(u,v)=>section(.707+.29*u,.975,v*2-1),honey)
  const cleat=section(.817,1,0)
  bar(hull,brass,.035,cleat,cleat.clone().add(V(0,.094)))
  bar(hull,brass,.024,cleat.clone().add(V(-.106,.09)),cleat.clone().add(V(.106,.09)))
  for(let i=0;i<3;i++)ring(hull,cream,.117+i*.017,.014,cleat.x-.13,cleat.y-.01+i*.024,0).rotation.x=PI/2
  const oars=sides.map(s=>{
   const oar=group(hull)
   timber(bar(oar,honey,.033,V(0,-.65),V(0,1.045)))
   bar(oar,mahogany,.046,V(0,-.68),V(0,-.45))
   bar(oar,black,.041,V(0,-.117),V(0,.107))
   for(const y of [-.123,.11])bar(oar,brass,.047,V(0,y-.014),V(0,y+.014))
   // Blade outline tapers into the loom and has a painted tip.
   const outline=new T.Shape()
   outline.moveTo(-.024,.76);outline.quadraticCurveTo(-.133,.93,-.13,1.205)
   outline.quadraticCurveTo(-.13,1.29,0,1.29)
   outline.quadraticCurveTo(.13,1.29,.13,1.205)
   outline.quadraticCurveTo(.133,.93,.024,.76);outline.closePath()
   mesh(oar,new T.ExtrudeGeometry(outline,{depth:.022,bevelThickness:.007,bevelSize:.007,bevelSegments:2}),oak,0,0,-.011)
   for(const y of [1.129,1.185])block(oar,y>1.15?paint:cream,0,y,0,.266,y>1.15?.069:.024,.039)
   oar.position.set(-.18,.703,s*.72)
   bar(hull,brass,.027,V(-.18,.59,s*.72),oar.position)
   ring(hull,brass,.067,.016,-.18,.703,s*.72)
   const dust=Array.from({length:7},()=>{
    const d=sphere(hull,0xc1a071,0,0,0,.1,.08,.1)
    d.material=d.material.clone();d.material.transparent=true;d.material.depthWrite=false;return d
   })
   return {oar,dust}
  })
  const horn=group(g)
  bar(horn,black,.023,V(),V(0,.135))
  const cone=mesh(horn,new T.CylinderGeometry(.14,.04,.34,24,1,true),cream,.099,.14,0)
  cone.rotation.z=-PI/2
  cone.material=cone.material.clone();cone.material.side=T.DoubleSide
  bar(horn,red,.046,V(-.112,.14),V(-.061,.14))
  ring(horn,red,.14,.022,.27,.14,0).rotation.y=PI/2
  draw=q=>{
   hull.scale.setScalar(ease(.63,1.98,q.age))
   for(const [i,{oar,dust}] of oars.entries()){
    const s=sides[i],pin=V(-.18,.703,s*.72),hand=q.hands[i]
    const tip=pin.clone().addScaledVector(pin.clone().sub(hand).normalize(),1.29)
    const axis=tip.clone().sub(pin).normalize()
    oar.quaternion.setFromUnitVectors(up,axis)
    oar.rotateY(s*.93*ease(.12,.42,tip.y))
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
