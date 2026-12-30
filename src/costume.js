// Original pantomime horse. Two performers, each with a separate biped gait,
// under a continuously deforming cloth shell. +X forward, metres.
const COSTUME_PHASES=[0,.5,.19,.69]
function costumePhase(phase,time){return phase+time*2*Math.PI*.65}
function costumeGait(phase,run,walk,fall=0,q=null){
 const effort=Math.min(1,run+walk),stride=.24+.25*run
 const gap=q?.gap||0,drag=q?.drag||0,flurry=q?.scramble||0
 const pairs=[.56+.40*gap,-.72-.60*gap]
 return COSTUME_PHASES.map((offset,i)=>{
  const back=i>=2,towed=back?drag:0
  const beat=phase+(q?q.amount*(back?.8*Math.sin(2*q.beat):-1.45*Math.sin(q.beat)):0)+(back?q?.extra||0:0)
  const p=((beat/(2*Math.PI)+offset)%1+1)%1
  // Half a cycle on the turf, half a cycle swinging forward.
  const stance=p<.53, u=stance?p/.53:(p-.53)/.47
  const s=stance?1-2*u:-Math.cos(Math.PI*u)
  const lift=stance?0:Math.sin(Math.PI*u)**1.4
  const bob=effort*(.018+.025*run)*Math.cos((beat+offset*2*Math.PI)*2)
  const x=pairs[i>>1],z=(i%2?1:-1)*.175
  const hip=[x,.90+bob-.19*fall+.14*towed,z]
  const ankle=[x+s*stride*effort+.16*fall,.105+lift*(.12+.22*run)*effort+.11*fall,z+.035*fall*(i%2?1:-1)]
  if(q){
   ankle[0]=x+(ankle[0]-x)*(back?1-.37*q.amount-.26*flurry:1+.09*q.amount)
   ankle[0]+=towed*(x-.74-ankle[0])
   ankle[1]+=towed*(.59+.11*Math.sin(beat)-ankle[1])
  }
  const dx=ankle[0]-hip[0],dy=ankle[1]-hip[1],distance=Math.hypot(dx,dy)
  // Equal thigh and shin lengths, with the knees pointing forwards.
  const bend=Math.sqrt(Math.max(.012,.485**2-(distance*.5)**2))
  const knee=[(hip[0]+ankle[0])/2-dy/Math.max(.01,distance)*bend,(hip[1]+ankle[1])/2+dx/Math.max(.01,distance)*bend,(hip[2]+ankle[2])/2]
  return {hip,knee,ankle,stance:stance&&towed<.01,footPitch:.68*towed+effort*(stance?0:-.28*Math.sin(Math.PI*u))}
 })
}
function makeCostumeModel(T){
 const model=new T.Group(),head=new T.Group(),tail=new T.Group(),back=new T.Group(),mouth=new T.Group()
 back.name='Torso2';mouth.name='Mouth';model.add(back,head,tail);head.add(mouth)
 const cloth=new T.MeshStandardMaterial({color:0xc46432,roughness:.98,side:T.DoubleSide})
 const seam=new T.MeshStandardMaterial({color:0x6c3025,roughness:1})
 const plush=new T.MeshStandardMaterial({color:0xd8783b,roughness:.96})
 const cream=new T.MeshStandardMaterial({color:0xffdda0,roughness:.96})
 const hair=new T.MeshStandardMaterial({color:0x522431,roughness:.98})
 const denim=[new T.MeshStandardMaterial({color:0x284973,roughness:.96}),new T.MeshStandardMaterial({color:0x592b4e,roughness:.96})]
 const shoe=[new T.MeshStandardMaterial({color:0xe53329,roughness:.84}),new T.MeshStandardMaterial({color:0x16a99b,roughness:.84})]
 const sole=new T.MeshStandardMaterial({color:0xe6e4d9,roughness:.94}),black=new T.MeshStandardMaterial({color:0x241d18,roughness:.85})
 const eye=new T.MeshStandardMaterial({color:0xfbf1da,roughness:.57}),iris=new T.MeshStandardMaterial({color:0x241c15,roughness:.28})
 const felt=color=>new T.MeshStandardMaterial({color,roughness:.93,side:T.DoubleSide})
 const cherry=felt(0xc72e35),pink=felt(0xff8c80),gold=felt(0xffbc31),mint=felt(0x1b958b)
 const ball=new T.SphereGeometry(1,24,16),cyl=new T.CylinderGeometry(1,1,1,14)
 function oval(parent,mat,x,y,z,a,b,c,roll=0){
  const o=new T.Mesh(ball,mat);o.position.set(x,y,z);o.scale.set(a,b,c);o.rotation.z=roll;parent.add(o);return o
 }
 function rod(parent,mat,a,b,r1,r2=r1){
  const mesh=new T.Mesh(cyl,mat),up=new T.Vector3(0,1,0),dir=new T.Vector3(),A=new T.Vector3(),B=new T.Vector3()
  parent.add(mesh)
  const move=(a,b)=>{A.fromArray(a);B.fromArray(b);dir.subVectors(B,A);mesh.position.copy(A).lerp(B,.5);mesh.scale.set(r1,dir.length()+.045,r2);mesh.quaternion.setFromUnitVectors(up,dir.normalize())}
  move(a,b);return move
 }
 // Subtle weave and irregular fabric colour. No external image downloads.
 const texSize=64,data=new Uint8Array(texSize*texSize*4)
 for(let y=0;y<texSize;y++)for(let x=0;x<texSize;x++){
  const k=(y*texSize+x)*4,h=((x*73+y*151+x*y*13)%17)-8,v=218+h+(x%2===0?12:0)+(y%2===0?8:0)
  data[k]=data[k+1]=data[k+2]=v;data[k+3]=255
 }
 const weave=new T.DataTexture(data,texSize,texSize);weave.wrapS=weave.wrapT=T.RepeatWrapping;weave.repeat.set(9,5);weave.magFilter=T.LinearFilter;weave.minFilter=T.LinearMipmapLinearFilter;weave.generateMipmaps=true;weave.needsUpdate=true
 cloth.map=weave;cloth.bumpMap=weave;cloth.bumpScale=.026;plush.map=weave;plush.bumpMap=weave;plush.bumpScale=.014
 // A draped shell, not a horse torso: rounded top, scalloped hanging hem, open below.
 const rings=44,segments=32,positions=[],uv=[],indices=[]
 const shape=(u,a)=>{
  const x=-1.21+2.27*u,ends=Math.sin(Math.PI*u)**.30
  const width=.12+.37*ends,top=1.17+.43*ends
  const y=top-(.40+.49*ends)*(1-Math.cos(a))*.5
  const z=width*Math.sin(a)*(1+.035*Math.sin(u*42+a*7))
  return [x,y+.026*Math.sin(u*42+a*5)*Math.sin(a)**2+.025*Math.cos(u*55)*(1-Math.cos(a)),z]
 }
 for(let i=0;i<=rings;i++)for(let j=0;j<=segments;j++){
  const u=i/rings,a=-2.36+4.72*j/segments
  positions.push(...shape(u,a));uv.push(u,j/segments)
  if(i<rings&&j<segments){const a=i*(segments+1)+j,b=a+segments+1;indices.push(a,b,a+1,b,b+1,a+1)}
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(positions,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(indices);g.computeVertexNormals()
 const shell=new T.Mesh(g,cloth);shell.frustumCulled=false;model.add(shell)
 const rump=oval(model,cloth,-1.08,1.17,0,.28,.36,.33)
 const chest=oval(model,cloth,.93,1.23,0,.27,.38,.35)
 // A visible middle seam, piping and zipper pull distinguish a costume from an animal.
 const trim=new T.Group();model.add(trim)
 function curve(parent,mat,points,r=.014){
  const path=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)))
  const mesh=new T.Mesh(new T.TubeGeometry(path,Math.max(12,points.length*2),r,6,false),mat);parent.add(mesh);return mesh
 }
 curve(trim,seam,Array.from({length:19},(_,i)=>shape(.52,-2.33+i*4.66/18)),.019)
 for(const side of [-1,1]){
  curve(trim,seam,Array.from({length:29},(_,i)=>shape(i/28,side*2.36)),.022)
  for(let j=0;j<10;j++){
   const p=shape(.52,side*(1.0+j*.12));oval(trim,cream,p[0],p[1],p[2]+side*.006,.025,.009,.012,-.25)
  }
 }
 // Sewn-on diamond patches and gold braid on both sides of the blanket.
 for(const side of [-1,1]){
  curve(trim,gold,Array.from({length:45},(_,i)=>shape(i/44,side*2.18)),.012)
  for(const [u,a,size,fabric] of [[.12,1.39,.085,mint],[.86,1.62,.062,cherry],[.26,1.91,.038,gold]]){
   const pts=[],idx=[]
   for(let i=0;i<=10;i++)for(let j=0;j<=10;j++){
    const x=(i-5)/5,y=(j-5)/5
    const v=shape(u+size*(x+.23*y),side*(a+size*4.8*(y-.24*x)))
    v[2]+=side*.026;pts.push(...v)
    if(i<10&&j<10){const k=i*11+j;idx.push(k,k+11,k+1,k+1,k+11,k+12)}
   }
   const patch=new T.BufferGeometry()
   patch.setAttribute('position',new T.Float32BufferAttribute(pts,3));patch.setIndex(idx);patch.computeVertexNormals()
   trim.add(new T.Mesh(patch,fabric))
  }
 }
 const fabrics=[],stitches=[]
 for(const mesh of [shell,...trim.children]){
  if(mesh.geometry===ball)stitches.push([mesh,mesh.position.clone()])
  else{
   mesh.frustumCulled=false
   fabrics.push([mesh.geometry,mesh.geometry.attributes.position.array.slice()])
  }
 }
 // Fabric head worn by the front runner, with bulging mascot eyes and floppy ears.
 head.position.set(.79,1.15,0)
 oval(head,plush,.09,.29,0,.34,.57,.31,-.24)
 oval(head,plush,.37,.67,0,.43,.34,.33,-.18)
 oval(head,cream,.73,.46,0,.37,.235,.29,-.28)
 // Rosettes pinned to the front of the suit.
 const ears=[],eyes=[]
 const jaw=new T.Group();head.add(jaw);jaw.position.set(.54,.38,0)
 oval(jaw,cream,.22,-.12,0,.29,.118,.238,-.2)
 oval(jaw,hair,.23,-.045,0,.29,.068,.245,-.2)
 oval(jaw,pink,.39,-.062,0,.18,.045,.15,-.22)
 for(const side of [-1,1]){
  const tooth=new T.Mesh(new T.BoxGeometry(.092,.118,.095),eye)
  tooth.position.set(1.007,.278,side*.055);tooth.rotation.z=.12;head.add(tooth)
 }
 oval(head,cream,.64,.79,0,.114,.24,.131,.73)
 oval(head,cream,.544,.88,0,.095,.104,.18)
 const collar=new T.Group();head.add(collar)
 collar.position.set(.061,.22,0);collar.rotation.z=-.24
 for(const [y,r,mat] of [[0,.07,cherry],[-.068,.018,gold],[.068,.018,gold]]){
  const band=new T.Mesh(new T.TorusGeometry(.328,r,8,36),mat)
  band.position.y=y;band.rotation.x=Math.PI/2;collar.add(band)
 }
 const bell=oval(collar,gold,.41,-.11,0,.092,.12,.10)
 oval(collar,hair,.445,-.168,0,.061,.018,.10)

 mouth.position.set(.91,.38,0)
 for(const s of [-1,1]){
  const socket=new T.Group();head.add(socket);eyes.push(socket)
  socket.position.set(.425,.747,s*.283)
  oval(socket,hair,0,0,0,.172,.166,.064)
  oval(socket,eye,0,0,s*.017,.159,.153,.078)
  for(let n=0;n<8;n++){
   const a=n*Math.PI/4
   oval(head,cherry,.01+.082*Math.cos(a),.255+.082*Math.sin(a),s*.35,.058,.048,.024,a)
  }
  oval(head,gold,.01,.255,s*.378,.078,.078,.024)
  oval(head,hair,.38,.929,s*.24,.128,.032,.049,s*.24)
  oval(head,pink,.546,.582,s*.299,.077,.038,.021,.18)
  oval(socket,iris,.033,.006,s*.092,.076,.094,.033)
  oval(socket,eye,.057,.048,s*.122,.023,.023,.009)
  oval(head,black,.88,.53,s*.225,.055,.029,.016,-.4)
  const ear=new T.Group();ear.position.set(.20,.91,s*.19);ear.rotation.x=s*.25;head.add(ear);ears.push(ear)
  oval(ear,plush,0,.15,0,.125,.26,.08,.20)
  oval(ear,pink,.045,.16,s*.045,.049,.162,.028,.20)
 }
 for(let i=0;i<8;i++)oval(head,hair,-.08+i*.035,.42+i*.073,0,.12,.15,.20,-.32)
 for(let j=0;j<5;j++)oval(head,hair,.29+j*.054,1.006+.025*Math.sin(j),.08*Math.sin(2*j),.093,.098,.124,-.35)
 const tassel=oval(head,hair,.32,.96,0,.18,.08,.16,-.35)
 tail.position.set(-1.18,1.27,0)
 curve(tail,hair,[[0,0,0],[-.22,-.12,.02],[-.31,-.36,.04],[-.27,-.56,.08]],.075)
 for(let i=0;i<5;i++)oval(tail,hair,-.28-i*.012,-.46-i*.037,(i-2)*.028,.078,.18,.047,-.28)
 // A big bow where the yarn tail joins the bustle.
 for(const side of [-1,1])oval(tail,cherry,-.126,.01,.139*side,.095,.129,.128,.38)
 oval(tail,gold,-.155,0,0,.079,.079,.079)
 // Two pairs of HUMAN legs, complete with bent knees, trouser cuffs, trainers,
 // contrasting footwear, separate soles and laces.
 const legs=Array.from({length:4},(_,i)=>{
  const material=denim[i>>1],upper=rod(model,material,[0,1,0],[0,.5,0],.122,.111),lower=rod(model,material,[0,.5,0],[0,.15,0],.094,.089)
  const knee=oval(model,material,0,0,0,.117,.135,.111),cuff=oval(model,material,0,0,0,.10,.068,.102)
  const sock=rod(model,sole,[0,0,0],[0,.19,0],.089)
  const foot=new T.Group();model.add(foot)
  oval(foot,sole,.196,-.016,0,.094,.067,.11)
  for(const side of [-1,1])oval(foot,sole,.038,-.009,side*.104,.084,.013,.009,.38)
  oval(foot,shoe[i>>1],.07,-.012,0,.184,.085,.112)
  oval(foot,sole,.075,-.067,0,.19,.029,.117)
  oval(foot,shoe[i>>1],-.052,.025,0,.10,.081,.098)
  for(let n=0;n<3;n++)oval(foot,sole,.028+n*.033,.058,0,.012,.008,.071)
  return {upper,lower,knee,cuff,foot,sock}
 })
 function pose(m,time,q){
  const phase=costumePhase(m.phase,time),gait=costumeGait(phase,m.run,m.walk,m.fall,q),effort=m.run+m.walk
  const drag=q?.drag||0,gap=q?.gap||0,look=q?.glance||0,hurry=q?.scramble||0
  const frontX=.4*gap,rearX=-.6*gap
  gait.forEach((p,i)=>{
   const l=legs[i],c=p.ankle.map((x,j)=>x+(i<2?.34:.54)*(p.knee[j]-x))
   l.upper(p.hip,p.knee);l.lower(p.knee,c);l.sock(c,p.ankle)
   l.knee.position.fromArray(p.knee);l.cuff.position.fromArray(c)
   l.foot.position.fromArray(p.ankle);l.foot.rotation.z=p.footPitch
  })
  const front=.036*effort*Math.sin(phase*2),rear=.049*effort*Math.sin(phase*2+2.4)+.14*drag+.04*hurry*Math.sin(phase*3)
  const twist=.024*effort*Math.sin(phase+1.1)
  // Warp the actual piping and patches with the cloth. The two ends stay
  // centred on their performers while the centre gathers in accordion folds.
  const drape=(x,y,z)=>{
   const u=Math.max(0,Math.min(1,(x+.89)/1.60)),w=u*u*(3-2*u)
   const middle=4*w*(1-w),fold=middle*Math.max(0,-gap)*.16*Math.sin(47*x)
   return [x+rearX+gap*w,y+rear*(1-w)+front*w+twist*z+fold-.045*gap*middle,z*(1-.09*gap*middle+fold)]
  }
  for(const [geo,rest] of fabrics){
   const a=geo.attributes.position
   for(let i=0;i<a.count;i++)a.setXYZ(i,...drape(rest[i*3],rest[i*3+1],rest[i*3+2]))
   a.needsUpdate=true;geo.computeVertexNormals()
  }
  for(const [mesh,v] of stitches)mesh.position.set(...drape(v.x,v.y,v.z))
  rump.position.set(-1.08+rearX,1.17+rear,0);chest.position.set(.93+frontX,1.23+front,0)
  head.position.set(.79+frontX,1.15+front+.11*look,0)
  head.rotation.set(.12*look,-1.92*look,.085*effort*Math.sin(phase+.4)+.035*m.idle*Math.sin(time*2)+.12*look)
  const blink=Math.max(0,Math.cos(time*2.4))**108
  for(let i=0;i<2;i++){
   ears[i].rotation.z=.12+.34*effort*Math.sin(phase-.55*i)+look*(i?.82:-.55)
   eyes[i].scale.y=(1-.91*blink)*(1+.13*drag)
  }
  jaw.rotation.z=-.18-.13*effort*Math.cos(phase*2)-.25*drag
  tassel.rotation.z=-.35+.22*Math.sin(phase);bell.rotation.z=.32*Math.sin(phase)
  tail.position.set(-1.18+rearX,1.27+rear,0)
  tail.rotation.x=.24*effort*Math.sin(phase+.8);tail.rotation.z=.12*effort*Math.cos(phase)-.66*drag
  back.position.set(-.17-.11*gap,1.53+(front+rear)*.5-.045*gap,0)
  back.rotation.z=(front-rear)*.44
 }
 pose({phase:0,run:0,walk:0,fall:0,idle:1},0)
 return {model,pose,back,mouth,feet:legs.map(l=>l.foot)}
}

