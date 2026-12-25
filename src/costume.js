// Original pantomime horse. Two performers, each with a separate biped gait,
// under a continuously deforming cloth shell. +X forward, metres.
const COSTUME_PHASES=[0,.5,.19,.69]
function costumePhase(phase,time){return phase+time*2*Math.PI*.65}
function costumeGait(phase,run,walk,fall=0){
 const effort=Math.min(1,run+walk),stride=.24+.25*run
 const pairs=[.56,-.72]
 return COSTUME_PHASES.map((offset,i)=>{
  const p=((phase/(2*Math.PI)+offset)%1+1)%1
  // Half a cycle on the turf, half a cycle swinging forward.
  const stance=p<.53, u=stance?p/.53:(p-.53)/.47
  const s=stance?1-2*u:-Math.cos(Math.PI*u)
  const lift=stance?0:Math.sin(Math.PI*u)**1.4
  const bob=effort*(.018+.025*run)*Math.cos((phase+offset*2*Math.PI)*2)
  const x=pairs[i>>1],z=(i%2?1:-1)*.175
  const hip=[x,.90+bob-.19*fall,z]
  const ankle=[x+s*stride*effort+.16*fall,.105+lift*(.12+.22*run)*effort+.11*fall,z+.035*fall*(i%2?1:-1)]
  const dx=ankle[0]-hip[0],dy=ankle[1]-hip[1],distance=Math.hypot(dx,dy)
  // Equal thigh and shin lengths, with the knees pointing forwards.
  const bend=Math.sqrt(Math.max(.012,.485**2-(distance*.5)**2))
  const knee=[(hip[0]+ankle[0])/2-dy/Math.max(.01,distance)*bend,(hip[1]+ankle[1])/2+dx/Math.max(.01,distance)*bend,(hip[2]+ankle[2])/2]
  return {hip,knee,ankle,stance,footPitch:effort*(stance?0:-.28*Math.sin(Math.PI*u))}
 })
}
function makeCostumeModel(T){
 const model=new T.Group(),head=new T.Group(),tail=new T.Group(),back=new T.Group(),mouth=new T.Group()
 back.name='Torso2';mouth.name='Mouth';model.add(back,head,tail);head.add(mouth)
 const cloth=new T.MeshStandardMaterial({color:0xa36d39,roughness:.98,side:T.DoubleSide})
 const seam=new T.MeshStandardMaterial({color:0x78502d,roughness:1})
 const plush=new T.MeshStandardMaterial({color:0xb77e45,roughness:.96})
 const cream=new T.MeshStandardMaterial({color:0xe6c69a,roughness:.96})
 const hair=new T.MeshStandardMaterial({color:0x3d281c,roughness:.98})
 const denim=[new T.MeshStandardMaterial({color:0x414b5a,roughness:.96}),new T.MeshStandardMaterial({color:0x69564a,roughness:.96})]
 const shoe=[new T.MeshStandardMaterial({color:0xd4d1bb,roughness:.84}),new T.MeshStandardMaterial({color:0x314a64,roughness:.84})]
 const sole=new T.MeshStandardMaterial({color:0xe6e4d9,roughness:.94}),black=new T.MeshStandardMaterial({color:0x241d18,roughness:.85})
 const eye=new T.MeshStandardMaterial({color:0xfbf1da,roughness:.57}),iris=new T.MeshStandardMaterial({color:0x241c15,roughness:.28})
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
 const rings=28,segments=32,positions=[],uv=[],indices=[]
 const shape=(u,a)=>{
  const x=-1.21+2.27*u,ends=Math.sin(Math.PI*u)**.30
  const width=.12+.37*ends,top=1.17+.43*ends
  const y=top-(.28+.45*ends)*(1-Math.cos(a))*.5
  const z=width*Math.sin(a)*(1+.035*Math.sin(u*42+a*7))
  return [x,y+.025*Math.sin(u*36+a*5)*Math.sin(a)**2,z]
 }
 for(let i=0;i<=rings;i++)for(let j=0;j<=segments;j++){
  const u=i/rings,a=-2.36+4.72*j/segments
  positions.push(...shape(u,a));uv.push(u,j/segments)
  if(i<rings&&j<segments){const a=i*(segments+1)+j,b=a+segments+1;indices.push(a,b,a+1,b,b+1,a+1)}
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(positions,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(indices);g.computeVertexNormals()
 const shell=new T.Mesh(g,cloth);shell.frustumCulled=false;model.add(shell)
 oval(model,cloth,-1.08,1.17,0,.28,.36,.33)
 oval(model,cloth,.93,1.23,0,.27,.38,.35)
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
 // Fabric head worn by the front runner, with bulging mascot eyes and floppy ears.
 head.position.set(.79,1.15,0)
 oval(head,plush,.09,.29,0,.34,.57,.31,-.24)
 oval(head,plush,.37,.67,0,.43,.34,.33,-.18)
 oval(head,cream,.73,.46,0,.37,.235,.29,-.28)
 oval(head,black,.99,.445,0,.028,.071,.19,-.2)
 mouth.position.set(.91,.38,0)
 for(const s of [-1,1]){
  oval(head,eye,.43,.74,s*.282,.152,.14,.054,.1)
  oval(head,iris,.47,.74,s*.324,.066,.085,.024)
  oval(head,eye,.49,.78,s*.345,.019,.019,.008)
  oval(head,black,.88,.53,s*.225,.055,.029,.016,-.4)
  const ear=new T.Group();ear.position.set(.20,.91,s*.19);ear.rotation.x=s*.25;head.add(ear)
  oval(ear,plush,0,.15,0,.11,.235,.08,.20)
  oval(ear,cream,.045,.16,s*.045,.049,.162,.028,.20)
 }
 for(let i=0;i<8;i++)oval(head,hair,-.08+i*.035,.42+i*.073,0,.12,.15,.20,-.32)
 const tassel=oval(head,hair,.32,.96,0,.18,.08,.16,-.35)
 tail.position.set(-1.18,1.27,0)
 curve(tail,hair,[[0,0,0],[-.22,-.12,.02],[-.31,-.36,.04],[-.27,-.56,.08]],.075)
 for(let i=0;i<5;i++)oval(tail,hair,-.28-i*.012,-.46-i*.037,(i-2)*.028,.078,.18,.047,-.28)
 // Two pairs of HUMAN legs, complete with bent knees, trouser cuffs, trainers,
 // contrasting footwear, separate soles and laces.
 const legs=Array.from({length:4},(_,i)=>{
  const material=denim[i>>1],upper=rod(model,material,[0,1,0],[0,.5,0],.122,.111),lower=rod(model,material,[0,.5,0],[0,.15,0],.094,.089)
  const knee=oval(model,material,0,0,0,.117,.135,.111),cuff=oval(model,material,0,0,0,.10,.068,.102)
  const foot=new T.Group();model.add(foot)
  oval(foot,shoe[i>>1],.07,-.012,0,.184,.085,.112)
  oval(foot,sole,.075,-.067,0,.19,.029,.117)
  oval(foot,shoe[i>>1],-.052,.025,0,.10,.081,.098)
  for(let n=0;n<3;n++)oval(foot,sole,.028+n*.033,.058,0,.012,.008,.071)
  return {upper,lower,knee,cuff,foot}
 })
 function pose(m,time){
  const phase=costumePhase(m.phase,time),gait=costumeGait(phase,m.run,m.walk,m.fall),effort=m.run+m.walk
  gait.forEach((p,i)=>{const l=legs[i];l.upper(p.hip,p.knee);l.lower(p.knee,p.ankle);l.knee.position.fromArray(p.knee);l.cuff.position.fromArray(p.ankle);l.cuff.position.y+=.085;l.foot.position.fromArray(p.ankle);l.foot.rotation.z=p.footPitch})
  const front=.036*effort*Math.sin(phase*2),rear=.049*effort*Math.sin(phase*2+2.4),twist=.024*effort*Math.sin(phase+1.1)
  const a=g.attributes.position
  for(let i=0;i<a.count;i++){const x=positions[i*3],y=positions[i*3+1],z=positions[i*3+2],u=(x+1.21)/2.27;a.setXYZ(i,x,y+rear*(1-u)+front*u+twist*z,z)}
  a.needsUpdate=true;g.computeVertexNormals()
  trim.position.y=(front+rear)*.5
  head.position.y=1.15+front;head.rotation.z=.085*effort*Math.sin(phase+.4)+.035*m.idle*Math.sin(time*2)
  tail.rotation.x=.24*effort*Math.sin(phase+.8);tail.rotation.z=.12*effort*Math.cos(phase)
  back.position.set(-.17,1.53+(front+rear)*.5,0)
 }
 pose({phase:0,run:0,walk:0,fall:0,idle:1},0)
 return {model,pose,back,mouth}
}
