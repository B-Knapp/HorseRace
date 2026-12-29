// Original procedural props. Construct once per assigned runner, then pose in place.
function extremeRig(k,g,{T,V,mesh,group,bar,ring,block,chains,local,root,bone,tex,coat}){
 const {sin,cos,PI}=Math,tau=2*PI,up=V(0,1,0),ease=motionEase
 const steel=0xa5b4b7,gold=0xf1b54a,red=0xcd1825,blue=0x1643aa,black=0x12121a,wood=0x854224,ivory=0xfff3cd
 const sides=[-1,1],grow=q=>ease(1.05,2.32,q.age)
 const oval=(parent,c,x,y,z,w,h,d)=>{
  const o=mesh(parent,new T.SphereGeometry(1,32,22),c,x,y,z)
  o.scale.set(w,h,d);return o
 }
 const tags=(p,w)=>{
  const mat=new T.MeshBasicMaterial({map:tex})
  return sides.map(s=>{
   const tag=mesh(p,new T.PlaneGeometry(w,w*.81),ivory)
   tag.material=mat;tag.rotation.y=s<0?PI:0;return tag
  })
 }
 const line=(p,c,r)=>{
  const link=bar(p,c,r,V(),V(0,1))
  return (a,b,w=1)=>{
   const d=b.clone().sub(a)
   link.position.lerpVectors(a,b,.5);link.scale.set(w,d.length(),w)
   link.quaternion.setFromUnitVectors(up,d.normalize())
  }
 }
 const path=(p,n,c,r)=>{
  const links=Array.from({length:n},(_,i)=>line(p,typeof c==='function'?c(i):c,r))
  return (at,w=1)=>{
   let a=at(0)
   links.forEach((link,i)=>{const b=at((i+1)/n);link(a,b,w);a=b})
  }
 }
 const hand=(j,r,s)=>root.worldToLocal(r.localToWorld(j.contacts.find(c=>c.side===s).grip.clone()))
 let draw=()=>{},after=()=>{}
 if(k==='helium'){
  const balloon=group(g),skin=oval(balloon,coat,0,0,0,1.28,1.144,1.145)
  skin.material=skin.material.clone();skin.material.roughness=.174
  for(const x of [-.333,.333]){
   const strap=ring(balloon,0x54241e,1.113,.034,x)
   strap.rotation.y=PI/2
  }
  const bib=tags(balloon,.72)
  const lines=sides.map(s=>line(g,0x382020,.017))
  draw=q=>{
   balloon.position.copy(q.ball);balloon.scale.setScalar(q.inflate)
   balloon.rotation.x=q.roll
   sides.forEach((s,i)=>bib[i].position.set(-.045,.143,s*1.176))
  }
  after=(q,j,r)=>sides.forEach((s,i)=>lines[i](hand(j,r,s),local(bone('DEF-muzzle')).add(V(0,.035,.097*s)),q.inflate))
 }
 if(k==='piano'){
  const piano=group(g),keybed=group(piano)
  const hull=new T.Shape()
  hull.moveTo(.34,-.858);hull.lineTo(1.15,-.858)
  hull.bezierCurveTo(1.62,-.858,1.59,-.388,2.21,-.33)
  hull.bezierCurveTo(2.91,-.211,2.91,.852,2.128,.858)
  hull.lineTo(.34,.858);hull.closePath()
  for(const [y,h,c] of [[1.027,.537,black],[1.553,.023,gold],[1.58,.071,black]]){
   const geo=new T.ExtrudeGeometry(hull,{depth:h,bevelThickness:.009,bevelSize:.012,bevelSegments:2})
   geo.rotateX(-PI/2);mesh(piano,geo,c,0,y)
  }
  block(piano,black,.182,1.131,0,.574,.171,1.72)
  block(piano,gold,.18,1.077,0,.584,.018,1.74)
  for(const s of sides)block(piano,black,.19,1.25,s*.832,.542,.18,.064)
  const keys=[]
  for(let i=0;i<52;i++){
   const z=(i-25.5)*.03
   keys.push(block(keybed,ivory,.127,1.222,z,.367,.045,.0285))
   if(i<51&&![1,4].includes(i%7))block(keybed,black,.2,1.261,z+.015,.212,.047,.017)
  }
  const wheels=[]
  for(const [x,z] of [[.44,.731],[.44,-.731],[2.237,.157]]){
   const hub=group(piano);hub.position.set(x,.221,z)
   ring(hub,black,.149,.032);ring(hub,gold,.123,.013)
   for(let j=0;j<8;j++)bar(hub,steel,.009,V(),V(.124*cos(j*PI/4),.124*sin(j*PI/4)))
   bar(hub,gold,.051,V(0,0,-.081),V(0,0,.081));wheels.push(hub)
   mesh(piano,new T.CylinderGeometry(.097,.053,.812,16),black,x,.668,z)
   for(const y of [.329,.919,1.003])mesh(piano,new T.CylinderGeometry(.097,.097,.039,20),gold,x,y,z)
   bar(piano,black,.033,V(x,.32,z),V(1,.32))
  }
  bar(piano,black,.037,V(1,.32),V(1,1.05))
  for(const s of [-1,0,1])block(piano,gold,.73,.294,s*.074,.176,.045,.055)
  const book=group(piano);book.position.set(1.197,1.657,0);book.rotation.z=-.19
  const page=group(book)
  for(const [s,p] of [[-1,book],[1,book],[1,page]]){
   block(p,ivory,0,.233,.178*s,.025,.465,.352)
   for(let j=0;j<4;j++){
    for(let n=0;n<5;n++)block(p,black,.016,.063+j*.101+n*.012,s*.178,.004,.004,.292)
    for(let n=0;n<6;n++)block(p,black,.019,.076+j*.101+.014*sin(j*9+n*3),s*(.056+n*.047),.005,.019,.014)
   }
  }
  draw=q=>{
   piano.scale.setScalar(grow(q))
   page.rotation.y=PI*q.page
   wheels.forEach(o=>o.rotation.z=-q.travel/.181)
   const hooves=sides.map(q.play)
   for(const key of keys)key.position.y=1.222-(hooves.some(h=>h.y<1.37&&Math.abs(h.z-key.position.z)<.077)?.028:0)
  }
 }
 if(k==='juggle'){
  const clubs=[red,blue].map(c=>{
   const club=group(g)
   bar(club,ivory,.032,V(0,-.112),V(0,.354))
   oval(club,c,0,.483,0,.111,.253,.111)
   for(const y of [-.102,.725])oval(club,gold,0,y,0,.059,.053,.059)
   ring(club,ivory,.11,.014,0,.501).rotation.x=PI/2
   return club
  })
  draw=q=>clubs.forEach((club,i)=>{
   const obj=q.object(i+1)
   club.position.copy(obj.point);club.scale.setScalar(grow(q))
   club.rotation.x=obj.spin+.216*(i?1:-1)
  })
 }
 if(k==='vault'){
  const shaft=path(g,32,i=>i<4?black:i%8<2?red:ivory,.032)
  const tip=oval(g,black,0,0,0,.053,.067,.053)
  draw=q=>{
   const w=grow(q)
   shaft(u=>{
    if(u<.125)return q.grip.clone().add(V((u*8-.5)*.56,0,0))
    const t=(u-.125)/.875
    return q.grip.clone().add(V(.28,0,0)).lerp(q.tip,t).add(V(.792*q.bow*sin(PI*t),q.bow*sin(PI*t),0))
   },w)
   tip.position.copy(q.tip);tip.scale.setScalar(.061*w)
  }
 }
 if(k==='centaur'){
  const belt=group(g),bib=tags(belt,.403)
  oval(belt,red,0,0,0,.389,.217,.346)
  for(const y of [-.078,.078]){
   const band=ring(belt,gold,.345,.021,0,y);band.scale.x=1.086;band.rotation.x=PI/2
  }
  sides.forEach((s,i)=>bib[i].position.set(.037,.087,s*.363))
  draw=q=>{belt.position.set(q.x+.148,q.y+.076,q.z);belt.scale.setScalar(grow(q))}
 }
 if(k==='zorb'){
  const ball=group(g)
  const seam=new T.MeshStandardMaterial({color:0xd4faff,transparent:true,opacity:.39,depthWrite:false})
  for(const radius of [1.817,2.008]){
   const skin=mesh(ball,new T.SphereGeometry(radius,48,32),ivory)
   skin.material=new T.MeshStandardMaterial({color:0xadebff,transparent:true,opacity:.083,depthWrite:false,roughness:.177})
   for(let j=0;j<5;j++){
    const hoop=ring(ball,ivory,radius,.01)
    hoop.rotation.y=j*PI/5;hoop.material=seam
   }
  }
  for(let i=0;i<84;i++){
   const d=V().setFromSphericalCoords(1,Math.acos(1-(i+.5)/42),i*2.39996)
   bar(ball,ivory,.008,d.clone().multiplyScalar(1.817),d.multiplyScalar(2.008)).material=seam
  }
  for(const s of sides)ring(ball,ivory,.519,.029,0,0,s*1.936).material=seam
  draw=q=>{
   const w=ease(.81,2.294,q.age)
   ball.position.set(0,.04+2.008*w,0);ball.scale.setScalar(w);ball.rotation.z=-q.travel/2.008
  }
 }
 if(k==='lift'){
  // Centre the two actual fists on the flexing bar after the IK solve.
  after=(q,j,r)=>{
   const grip=hand(j,r,1).lerp(hand(j,r,-1),.5)
   const delta=q.barAt(.61).sub(grip).multiplyScalar(ease(1.86,2.35,q.age))
   r.position.add(delta.applyQuaternion(root.getWorldQuaternion(new T.Quaternion())))
   r.updateMatrixWorld(true)
  }
  const shaft=path(g,18,steel,.039),weights=sides.map(s=>{
   const p=group(g)
   for(const [i,c] of [red,blue,blue,red].entries()){
    const x=(i-1.5)*.097
    bar(p,c,.421,V(x-.046,0),V(x+.046,0))
    ring(p,c,.395,.03,x).rotation.y=PI/2
   }
   bar(p,steel,.102,V(-.254,0),V(.254,0))
   ring(p,ivory,.296,.009,.194*s).rotation.y=PI/2
   return p
  })
  draw=q=>{
   shaft(u=>q.barAt(4.28*u-2.14),grow(q))
   sides.forEach((s,i)=>{
    const p=weights[i];p.position.copy(q.barAt(1.714*s))
    p.rotation.z=.056*sin(q.a)-.176*s+.062*sin(q.a*4+s)
    p.scale.setScalar(grow(q))
   })
  }
 }
 if(k==='puppet'){
  const deck=group(g),cross=group(g)
  block(deck,wood,0,0,0,.706,.075,.72)
  block(deck,gold,0,-.031,0,.72,.02,.735)
  block(cross,wood,0,0,0,1.988,.065,.084)
  block(cross,wood,-.116,0,0,.083,.064,1.213)
  const wires=[],poles=[]
  for(const s of sides)for(const d of sides){
   poles.push({s,d,link:line(g,steel,.021)})
   wires.push({x:.867*d,z:.46*s,link:line(g,ivory,.009),end:chains[s<0?0:1][d>0?1:0][3]})
   if(s>0)block(cross,wood,.867*d,0,0,.059,.057,1.082)
  }
  wires.push({x:.969,z:0,link:line(g,ivory,.009),end:bone('DEF-head')})
  after=(q,j,r)=>{
   const center=hand(j,r,1).lerp(hand(j,r,-1),.5)
   const correction=center.sub(q.pin(-.116,0)).multiplyScalar(ease(1.88,2.36,q.age))
   cross.position.add(correction)
   for(const {x,z,link,end} of wires)link(q.pin(x,z).add(correction),local(end),grow(q))
  }
  draw=q=>{
   deck.position.copy(q.deck);deck.scale.setScalar(grow(q))
   cross.position.copy(q.control);cross.quaternion.copy(q.cross);cross.scale.setScalar(grow(q))
   for(const {s,d,link} of poles)link(q.deck.clone().add(V(.269*d,0,.294*s)),local(bone('DEF-spine_02')).add(V(-.251+.271*d,.142,.278*s)),grow(q))

  }
 }
 if(k==='sumo'){
  const body=group(g),buff=0xe9ba79
  oval(body,buff,0,0,0,.876,.807,1.014)
  oval(body,buff,0,.369,0,.824,.499,1.04)
  oval(body,black,0,-.369,0,.837,.232,.96)
  oval(body,black,.525,-.596,0,.281,.311,.242)
  const bib=tags(body,.426)
  const frontNumber=tags(body,.402)[0]
  frontNumber.rotation.y=PI/2;frontNumber.position.set(.888,-.105,0)
  const limbs=sides.map((s,i)=>{
   bib[i].position.set(.111,-.269,s*1.083)
   return [false,true].map(front=>{
    const p=group(g)
    oval(p,buff,0,.45,0,1,.62,1)
    for(const y of [.67,.77,.863])ring(p,buff,Math.sqrt(1-((y-.45)/.62)**2),.042,0,y).rotation.x=PI/2
    return {p,front,s}
   })
  }).flat()
  draw=(q,legs)=>{
   const w=grow(q)
   body.position.copy(q.suit);body.rotation.x=q.roll
   body.scale.set(w,w*(1+.061*cos(2*q.a)),w*(1-.04*cos(2*q.a)))
   for(const {p,front,s} of limbs){
    const l=legs[s<0?0:1],end=front?l.front:l.hind
    p.position.copy(q.suit).add(V(0,front?.424:-.274,s*.638))
    const d=end.clone().sub(p.position),width=w*(front?.235:.351)
    p.scale.set(width,.831*d.length(),width)
    p.quaternion.setFromUnitVectors(up,d.normalize())
   }
  }
 }
 if(k==='jack'){
  const box=group(g),lid=group(box),handle=group(box)
  for(const s of sides){
   block(box,red,0,.678,s*.923,2.12,1.316,.067)
   block(box,red,s*1.03,.678,0,.072,1.316,1.85)
   block(box,blue,0,.678,s*.961,1.892,1.098,.021)
   block(box,blue,s*1.077,.678,0,.025,1.098,1.638)
   const star=new T.Shape()
   for(let i=0;i<10;i++){
    const r=i%2?.227:.492,a=i*PI/5
    star[i?'lineTo':'moveTo'](r*sin(a),r*cos(a))
   }
   star.closePath()
   mesh(box,new T.ShapeGeometry(star),gold,0,.674,s*.978).rotation.y=s<0?PI:0
   for(const d of sides)block(box,gold,1.036*d,.68,.926*s,.131,1.319,.127)
   for(const y of [.095,1.302]){
    block(box,gold,0,y,.929*s,2.15,.094,.104)
    block(box,gold,1.041*s,y,0,.111,.094,1.927)
   }
  }
  block(box,black,0,.058,0,2.063,.045,1.846)
  lid.position.set(-1.081,1.376,0)
  block(lid,gold,1.076,0,0,2.152,.099,1.948)
  block(lid,red,1.076,0,0,1.948,.114,1.76)
  handle.position.set(1.081,.644,0)
  bar(handle,steel,.033,V(),V(.231,0))
  bar(handle,steel,.033,V(.231,0),V(.231,.267))
  bar(handle,steel,.033,V(.231,.267),V(.448,.267))
  oval(handle,red,.479,.267,0,.153,.076,.076)
  const helix=new T.CatmullRomCurve3(Array.from({length:129},(_,i)=>V(.411*cos(i*PI/8),i/128,.411*sin(i*PI/8))))
  const spring=mesh(g,new T.TubeGeometry(helix,192,.047,8,false),steel)
  draw=q=>{
   const w=grow(q)
   box.scale.setScalar(w);lid.rotation.z=2.31*Math.max(q.open,1-w)
   handle.rotation.x=-2*q.a
   spring.scale.set(w,w*(q.y-.067),w)
  }
 }
 return {draw,after}
}
