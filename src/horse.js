// Distances are metres. Phase comes from the race recording, including replays.
function hoofPose(j,cycle,stride,run,lift){
 const front=j>=2, hip=front?.56:-.65
 const phase=(cycle/(2*Math.PI)+1-[0,.12,.36,.49][j])%1
 const stance=.205, swing=Math.max(0,(phase-stance)/(1-stance))
 const arc=Math.sin(Math.PI*swing)
 const reach=phase<stance?stride*(stance/2-phase):
  -stride*stance/2*Math.cos(Math.PI*swing)-.25*Math.sin(2*Math.PI*swing)
 const x=hip+reach*run+(1-run)*(j%2?.08:-.08)
 const y=.09+run*arc*arc*(front?.53:.46)
 const top=1.32+lift
 // Fixed length upper and lower segments meet at the knee or hock.
 const dx=x-hip,dy=y-top,d=Math.hypot(dx,dy)
 const bend=Math.sqrt(Math.max(0,.754**2-d*d/4))*(front?1:-1)
 return {hip,top,x,y,kx:(x+hip)/2-dy/d*bend,ky:(top+y)/2+dx/d*bend,arc}
}
function makeStable(T,scene,part){
 const geo={}
 for(const [key,data] of Object.entries(horseMesh)){
  const g=geo[key]=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(data.position,3))
  g.setIndex(data.index);g.computeVertexNormals()
 }
 return names.map((_,id)=>{
  const coat=[0x8d4827,0x39272a,0xbb6733,0xdad7ca,0x572c22,0x27232a,0x9c552f,0x663420][id]
  const ink=0x231c20,white=0xfff5dc,silk=colors[id]
  function group(parent,x=0,y=0,z=0){
   const a=new T.Group();parent.add(a);a.position.set(x,y,z);return a
  }
  const root=group(scene),body=group(root),rider=group(body,-.12,1.72)
  const hide=new T.MeshStandardMaterial({color:coat,roughness:.72})
  for(const g of Object.values(geo))body.add(new T.Mesh(g,hide))
  const ball=(parent,c,x,y,z,w,h,d,a=0)=>part(parent,c,x,y,z,w,h,d,a,true)
  const tail=group(body,-.89,1.49)
  ball(tail,ink,-.22,-.4,0,.18,1.07,.19,-.48)
  ball(tail,ink,-.46,-.77,0,.14,.49,.14,-.76)
  ball(body,ink,.78,2,0,.94,.115,.15,.49)
  ball(body,ink,1.533,1.69,0,.156,.117,.221,-.52)
  if(id%2===0)ball(body,white,1.421,1.988,0,.393,.042,.063,-.72)
  ball(body,ink,-.04,1.64,0,.69,.15,.53)
  ball(rider,silk,.25,.24,0,.72,.32,.34,.56)
  ball(rider,0xc68c69,.61,.45,0,.239,.285,.235)
  ball(rider,silk,.6,.56,0,.33,.22,.31)
  ball(rider,ink,.71,.517,0,.31,.03,.27)
  const badge=document.createElement('canvas');badge.width=badge.height=128
  const c=badge.getContext('2d');c.fillStyle=silk;c.fillRect(0,0,128,128)
  c.font='bold 104px Arial';c.textAlign='center';c.fillStyle='white';c.fillText(id+1,64,101)
  const tex=new T.CanvasTexture(badge);tex.colorSpace=T.SRGBColorSpace
  const cloth=new T.MeshBasicMaterial({map:tex})
  for(const side of [-1,1]){
   const panel=new T.Mesh(new T.PlaneGeometry(.42,.39),cloth)
   panel.position.set(-.255,1.36,side*.368);panel.rotation.y=side<0?Math.PI:0;body.add(panel)
   ball(body,coat,1.115,2.228,side*.092,.08,.214,.076,-.19)
   ball(body,ink,1.269,2.01,side*.143,.067,.06,.033)
   ball(body,ink,1.54,1.756,side*.106,.048,.032,.026)
   part(body,ink,1.453,1.787,side*.118,.026,.25,.019,.69)
   part(body,ink,1.09,1.781,side*.18,.67,.017,.019,-.24)
   ball(rider,silk,.53,.178,side*.17,.46,.105,.119,-.73)
   ball(body,white,.16,1.57,side*.37,.48,.16,.143,-.83)
   ball(body,ink,.21,1.286,side*.39,.125,.47,.124,-.52)
   ball(body,ink,.155,1.1,side*.39,.237,.094,.13)
  }
  ball(root,0x446930,0,.026,0,2.75,.024,.91)
  const legs=Array.from({length:4},(_,j)=>{
   const z=(j%2?1:-1)*.188
   const upper=ball(root,coat,0,0,z,j<2?.31:.236,1,.215)
   const lower=ball(root,(id+j)%4?coat:white,0,0,z,.115,1,.103)
   const foot=ball(root,ink,0,0,z,.183,.156,.132)
   const joint=ball(root,coat,0,0,z,.14,.15,.13)
   function bone(o,x,y,X,Y){
    o.position.set((x+X)/2,(y+Y)/2,z);o.scale.y=Math.hypot(Y-y,X-x)+.125
    o.rotation.z=Math.atan2(Y-y,X-x)-Math.PI/2
   }
   return (cycle,stride,run,lift)=>{
    const {hip,top,x,y,kx,ky,arc}=hoofPose(j,cycle,stride,run,lift)
    bone(upper,hip,top,kx,ky);bone(lower,kx,ky,x,y)
    joint.position.set(kx,ky,z);foot.position.set(x+.024,y,z)
    foot.rotation.z=-arc*run*.84
   }
  })
  return {root,pose(h,stride){
   const a=h.cycle+id,run=Math.min(1,h.speed/11)
   const lift=run*(.023-.066*Math.cos(a-2.1))-(h.state==='Stumbling'?.115:0)
   body.position.y=lift
   rider.position.y=1.72-lift*.62
   rider.rotation.z=.24*(1-run)+run*.075*Math.sin(a+.6)-(h.state==='Sprinting'?.07:0)
   tail.rotation.z=-run*(.64+.135*Math.sin(a))
   tail.rotation.x=.15*Math.sin(a*.5)
   legs.forEach(move=>move(a,stride,run,lift))
  }}
 })
}