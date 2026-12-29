// Shared seeded vinyl grain, mottled dye and welded vertical panel seams.
// The map is neutral so it can follow each runner's coat through roster changes.
let paradeVinyl
function balloonTexture(T){
 if(paradeVinyl)return paradeVinyl
 const width=512,height=256,data=new Uint8Array(width*height*4)
 let seed=378371
 const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 const noise=Array.from({length:64*32},random)
 const at=(x,y)=>noise[(x&63)+64*(y&31)]
 for(let y=0;y<height;y++)for(let x=0;x<width;x++){
  const i=(x+y*width)*4,u=x/8,v=y/8,a=Math.floor(u),b=Math.floor(v)
  const dye=motionMix(motionMix(at(a,b),at(a+1,b),u-a),motionMix(at(a,b+1),at(a+1,b+1),u-a),v-b)
  const phase=(x+16)%32
  const seam=phase===0?-54:phase===1?17:0
  const shade=186+38*dye+28*random()+seam+10*Math.sin(phase*Math.PI/32)
  data[i]=data[i+1]=data[i+2]=Math.min(255,shade)
  data[i+3]=255
 }
 paradeVinyl=new T.DataTexture(data,width,height)
 paradeVinyl.wrapS=T.RepeatWrapping;paradeVinyl.generateMipmaps=true
 paradeVinyl.minFilter=T.LinearMipmapLinearFilter;paradeVinyl.magFilter=T.LinearFilter
 paradeVinyl.needsUpdate=true
 return paradeVinyl
}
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
  const balloon=group(g),skin=mesh(balloon,new T.SphereGeometry(1,96,48),ivory)
  const vinyl=balloonTexture(T)
  skin.material=new T.MeshStandardMaterial({map:vinyl,bumpMap:vinyl,bumpScale:.013,roughness:.295,metalness:.035})
  skin.material.color=coat
  // The seams sit just below the inflated panels.
  const vertices=skin.geometry.attributes.position
  for(let i=0;i<vertices.count;i++){
   const u=skin.geometry.attributes.uv.getX(i)
   const f=1-.009*Math.cos(16*PI*u)**10
   vertices.setXYZ(i,vertices.getX(i)*f,vertices.getY(i),vertices.getZ(i)*f)
  }
  skin.geometry.computeVertexNormals()
  skin.scale.set(1.28,1.144,1.145)
  for(const x of [-.369,.369]){
   const strap=ring(balloon,0x482318,1.105,.031,x)
   strap.rotation.y=PI/2
   for(const s of sides)block(balloon,gold,x,-.385,1.034*s,.092,.106,.039).rotation.x=.35*s
  }
  // Wrap the silk and its cream piping over the curved balloon.
  const patch=(s,w,h,depth,number)=>{
   const geo=new T.PlaneGeometry(w,h,20,14),pos=geo.attributes.position
   for(let j=0;j<pos.count;j++){
    const x=s*pos.getX(j),y=.245+pos.getY(j)
    pos.setXYZ(j,x,y,s*(1.145*Math.sqrt(1-(x/1.28)**2-(y/1.144)**2)+depth))
   }
   geo.computeVertexNormals()
   const o=mesh(balloon,geo,ivory)
   if(number)o.material=new T.MeshBasicMaterial({map:tex})

  }
  for(const s of sides){patch(s,.819,.662,.043,false);patch(s,.781,.624,.052,true)}
  const lines=sides.map(s=>line(g,0x382020,.017))
  draw=q=>{
   balloon.position.copy(local(bone('DEF-spine_02'))).lerp(q.ball,q.inflate)
   balloon.scale.setScalar(q.inflate)
   balloon.rotation.x=q.roll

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
  // A single indexed tube, deformed in place. Reuse its original cross
  // sections and normals on every seek instead of bending the last frame.
  const geo=new T.CylinderGeometry(1,1,1,12,96,true)
  const pos=geo.attributes.position,normal=geo.attributes.normal
  const rest=pos.array.slice(),colors=new T.BufferAttribute(new Float32Array(pos.count*3),3)
  const rows=Array.from({length:97},(_,i)=>{
   const t=1-1.11*i/96
   const color=new T.Color(t<.087?black:(i%20<4?red:ivory))
   for(let j=0;j<13;j++)colors.setXYZ(i*13+j,color.r,color.g,color.b)
   return t
  })
  geo.setAttribute('color',colors)
  const shaft=mesh(g,geo,ivory)
  shaft.material=new T.MeshStandardMaterial({vertexColors:true,roughness:.36})
  shaft.frustumCulled=false
  const tip=oval(g,black,0,0,0,.061,.061,.061)
  const cap=oval(g,black,0,0,0,.042,.042,.042)
  draw=q=>{
   const w=grow(q)
   rows.forEach((t,i)=>{
    const centre=q.pole(t),a=q.poleAngle(t),r=w*(t<.087?.042:.032)
    for(let j=0;j<13;j++){
     const n=i*13+j,x=rest[3*n],z=rest[3*n+2]
     const nx=x*sin(a),ny=-x*cos(a)
     pos.setXYZ(n,centre.x+r*nx,centre.y+r*ny,centre.z+r*z)
     normal.setXYZ(n,nx,ny,z)
    }
   })
   pos.needsUpdate=normal.needsUpdate=true
   tip.position.copy(q.pole(1));tip.scale.setScalar(.061*w)
   cap.position.copy(q.pole(-.11));cap.scale.setScalar(.042*w)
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
   const delta=q.liftCenter.clone().sub(grip).multiplyScalar(ease(1.25,1.81,q.age))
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
   const w=ease(1.42,2.29,q.age)
   const [left,right]=chains.map(pair=>local(pair[1][4]))
   const at=z=>left.clone().lerp(right,.5+z/2.208).lerp(q.barAt(z),w)
   q.liftCenter=at(0)
   shaft(u=>at(4.28*u-2.14),w)
   sides.forEach((s,i)=>{
    const z=1.714*s,p=weights[i];p.position.copy(at(z))
    const tangent=at(z+.03).sub(at(z-.03)).normalize()
    p.quaternion.setFromUnitVectors(V(1,0,0),tangent)
    p.rotateZ(.021*sin(q.a*4+s))
    p.scale.setScalar(w)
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
  oval(body,buff,0,0,0,.914,.817,1.014)
  oval(body,buff,.055,.383,0,.882,.54,1.04)
  oval(body,black,0,-.369,0,.863,.242,.98)
  oval(body,black,.525,-.596,0,.281,.311,.242)
  const bib=tags(body,.404)
  sides.forEach((s,i)=>bib[i].position.set(.058,-.17,s*1.011))
  // Follow the solved joint chain, including the blend out of gallop. Each
  // cross section narrows into a gathered cuff just above the exposed hoof.
  const rows=18,cols=16
  const sleeves=chains.flatMap(pair=>pair.map((chain,front)=>{
   const geo=new T.PlaneGeometry(1,1,cols,rows)
   const sleeve=mesh(g,geo,buff)
   sleeve.frustumCulled=false
   const pos=geo.attributes.position
   const points=chain.map(()=>V()),centre=V(),tangent=V(),u=V(),v=V()
   const curve=new T.CatmullRomCurve3(points)
   return w=>{
    for(let j=0;j<points.length;j++)points[j].copy(local(chain[j]))
    const length=points[0].distanceTo(points[4])
    const end=1-Math.min(.28,.202/Math.max(.1,length))
    for(let i=0;i<=rows;i++){
     const t=i/rows
     curve.getPoint(end*t,centre)
     curve.getTangent(end*t,tangent)
     if(!i)u.set(1,0,0)
     if(Math.abs(u.dot(tangent))>.98)u.set(0,0,1)
     v.crossVectors(tangent,u).normalize()
     u.crossVectors(v,tangent).normalize()
     const gathers=t>.68?.017*cos(PI*i):0
     const radius=w*(i===rows?.065:(front?.297:.401)*(1-.62*t*t)+gathers)
     for(let j=0;j<=cols;j++){
      const a=j*tau/cols,c=radius*cos(a),d=-radius*sin(a)
      pos.setXYZ(i*(cols+1)+j,centre.x+c*u.x+d*v.x,centre.y+c*u.y+d*v.y,centre.z+c*u.z+d*v.z)
     }
    }
    pos.needsUpdate=true;geo.computeVertexNormals()
   }
  }))
  draw=q=>{
   const w=ease(.58,1.92,q.age)
   body.position.copy(local(bone('DEF-spine_02'))).lerp(q.suit,w)
   body.rotation.x=q.roll
   body.scale.set(w,w*(1+.061*cos(2*q.a)),w*(1-.04*cos(2*q.a)))
   for(const update of sleeves)update(w)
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
