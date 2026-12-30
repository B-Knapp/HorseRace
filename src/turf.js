// Good ground. Choose sole vertices once in bind pose, before the jockey,
// saddle or stunt props are added. Sample the finished pose in world space.
const turfSoles=new WeakMap()
function turfProbe(T,model,feet){
 const v=new T.Vector3(),points=Array.from({length:4},()=>new T.Vector3())
 if(feet)return ()=>{
  for(let i=0;i<4;i++)points[i].set(.075,-.094,0).applyMatrix4(feet[i].matrixWorld)
  return points
 }
 const meshes=[]
 model.traverse(o=>{if(o.isSkinnedMesh)meshes.push(o)})
 if(!meshes.length)return null
 const key=meshes[0].geometry
 let soles=turfSoles.get(key)
 if(!soles){
  const pick=[[],[],[],[]]
  meshes.forEach((mesh,j)=>{
   const a=mesh.geometry.attributes.position
   for(let i=0;i<a.count;i++){
    mesh.getVertexPosition(i,v).applyMatrix4(mesh.matrixWorld)
    if(v.y>.36||Math.abs(v.z)<.035)continue
    pick[(v.x<0?2:0)+(v.z<0?1:0)].push({i,j,x:v.x,y:v.y,z:v.z})
   }
  })
  soles=pick.map(list=>{
   list.sort((a,b)=>a.y-b.y)
   if(!list.length)return []
   const low=list.filter(p=>p.y<list[0].y+.032)
   low.sort((a,b)=>a.x-b.x)
   return [.15,.5,.85].map(f=>low[Math.floor(f*low.length)])
  })
  turfSoles.set(key,soles)
 }
 if(soles.some(set=>!set.length))return null
 return ()=>{
  for(let k=0;k<4;k++){
   const p=points[k];p.set(0,Infinity,0)
   for(const {i,j} of soles[k]){
    const mesh=meshes[j]
    mesh.getVertexPosition(i,v).applyMatrix4(mesh.matrixWorld)
    p.x+=v.x/3;p.z+=v.z/3;p.y=Math.min(p.y,v.y)
   }
  }
  return points
 }
}

// Cut grass, exposed loam, torn root edges and a dark inner rim. The
// transparent perimeter lets the underlying mowing pattern show through.
function turfStamp(T,type){
 const c=document.createElement('canvas');c.width=c.height=128
 const g=c.getContext('2d'),rand=sceneryRandom(715+type)
 const oval=(x,y,w,h,color)=>{
  g.fillStyle=color;g.beginPath();g.ellipse(x,y,w,h,0,0,Math.PI*2);g.fill()
 }
 const boot=type===3,trail=type===2,tear=type===1
 if(type===4){
  oval(62,67,58,46,'#2a2c17a4')
  oval(61,60,48,36,'#50351c')
  oval(65,51,42,28,'#657832')
  for(let i=0;i<38;i++)oval(31+rand()*66,29+rand()*43,3,6,rand()>.5?'#8b9b49':'#4b6526')
 }else if(boot){
  g.fillStyle='#372c1cb5'
  for(const [x,w,h] of [[25,18,44],[66,28,30],[91,32,51]])oval(x,64,w,h,g.fillStyle)
  g.strokeStyle='#251f18dd';g.lineWidth=6
  for(let x=16;x<116;x+=10){
   const d=x<40?30:x<68?21:32
   g.beginPath();g.moveTo(x,64-d);g.lineTo(x+4,64);g.lineTo(x,64+d);g.stroke()
  }
 }else{
  const shade=g.createRadialGradient(65,64,6,65,64,61)
  shade.addColorStop(0,trail?'#39482066':tear?'#51371ee0':'#293b1da0')
  shade.addColorStop(.72,trail?'#636b2f43':'#362d1b88');shade.addColorStop(1,'#37281800')
  g.fillStyle=shade;g.fillRect(0,0,128,128)
  if(!trail){
   for(const [r,color] of [[43,'#9fa553ae'],[37,'#2c2919dc']]){
    g.strokeStyle=color;g.lineWidth=9;g.lineCap='round'
    g.beginPath();g.ellipse(70,64,r,r*1.08,0,-2.36,2.36);g.stroke()
   }
  }
  for(let i=0;i<115;i++){
   const x=9+rand()*109,y=64+(rand()-.5)*100
   if(!trail&&Math.hypot(x-64,y-64)>54)continue
   oval(x,y,1+rand()*(trail?10:tear?6:3),.6+rand()*2,
    rand()<.38?'#b2b65681':tear?'#482e1aac':'#36422483')
  }
 }
 const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace
 return tex
}
function turfCount(events,t){
 let lo=0,hi=events.length
 while(lo<hi){const mid=(lo+hi)>>1;if(events[mid]<=t)lo=mid+1;else hi=mid}
 return lo
}
function makeTurfDamage(T,scene){
 const root=new T.Group(),spray=new T.Group(),dummy=new T.Object3D()
 scene.add(root);root.add(spray)
 const plane=new T.PlaneGeometry(1,1).rotateX(-Math.PI/2)
 function pool(geo,material,n,parent){
  const mesh=new T.InstancedMesh(geo,material,n)
  mesh.count=0;mesh.frustumCulled=false;mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  parent.add(mesh);return mesh
 }
 const marks=[20000,8000,4200,32,4200].map((n,i)=>({
  times:[],mesh:pool(plane,new T.MeshBasicMaterial({map:turfStamp(T,i),transparent:true,
   depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1}),n,root)
 }))
 const dirt=new T.DodecahedronGeometry(1,0),a=dirt.attributes.position,colors=[],tint=new T.Color()
 for(let i=0;i<a.count;i++){
  const y=a.getY(i)
  tint.setHex(y>.25?0x79913a:y>0?0x605329:0x53351e)
  colors.push(tint.r,tint.g,tint.b)
 }
 dirt.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 const clods=pool(dirt,new T.MeshStandardMaterial({vertexColors:true,flatShading:true}),180,spray)
 const blades=pool(new T.BoxGeometry(),new T.MeshLambertMaterial(),900,spray)
 const events=[],times=[],runners=[],boots=new Set()
 let recording,last=-1,now=0,writing=false
 function begin(race,time,live){
  if(race!==recording){
   recording=race;last=-1;boots.clear();events.length=times.length=runners.length=0
   for(const p of marks){p.times.length=0;p.mesh.count=0}
  }
  now=time;root.visible=!!race
  writing=!!race&&live&&time>last
  if(!writing)return
  last=time
  for(const e of race.incidents||[]){
   if(e.key!=='boot'||time<e.impact||boots.has(e))continue
   boots.add(e)
   const [x,z,yaw]=track((e.impactX??e.x)-5.12,e.impactLane??e.lane)
   strike(x,z,yaw,3,3.65,1.36,2.8)
  }
 }
 function stamp(x,z,yaw,type,w,d,time){
  const p=marks[type],idx=p.times.length
  if(idx>=p.mesh.instanceMatrix.count)return
  dummy.position.set(x,.018,z);dummy.rotation.set(0,yaw,0);dummy.scale.set(w,1,d)
  dummy.updateMatrix();p.mesh.setMatrixAt(idx,dummy.matrix);p.times.push(time)
  p.mesh.instanceMatrix.addUpdateRange(idx*16,16);p.mesh.instanceMatrix.needsUpdate=true
 }
 function strike(x,z,yaw,type,w,d,power){
  if(events.length>=32000)return
  const seed=events.length+17,large=power>1.2||venueHash(events.length,7,72)<.18
  stamp(x,z,yaw,type,w,d,now)
  times.push(now);events.push({x,z,yaw,seed,power,large})
  if(large){
   // Same landing position as the ballistic clod below. A flat remnant
   // replaces it after the bounce so old debris costs one shared draw.
   const travel=2*1.65*Math.sqrt(power)/9.81*(1+.36*.26)
   const back=travel*(1.3+venueHash(seed,0,391)*2.65),side=travel*(venueHash(seed,0,782)-.5)*2.6
   const size=(.051+venueHash(seed,0,2346)**4*.075)*Math.sqrt(power)
   stamp(x-back*Math.cos(yaw)+side*Math.sin(yaw),z+back*Math.sin(yaw)+side*Math.cos(yaw),yaw,4,size*2.6,size*2,now+1.05)
  }
 }
 const lifted=new Set(['9.1','9.2','helicopter','helium','airboat','carpet','zorb','rowing','14.1','cart','tandem','unicycle','skate','stilts','disco','mower'])
 function sample(id,h,actor,abducted){
  if(!writing)return
  const r=runners[id]??={feet:[],fall:0,air:false,cycle:h.cycle}
  const {x,z}=actor.root.position,yaw=actor.root.rotation.y
  const key=h.stunt?.key,roll=h.tumbleweed?.amount>.5
  const airborne=abducted||h.air>.08||h.helicopter?.height>.04||
   (h.stunt?.amount>.15&&lifted.has(key))||h.kangaroo?.height>.075
  const landing=r.air&&!airborne;r.air=airborne
  if(!airborne&&h.fallPose>=.45&&r.fall<.45)strike(x,z,yaw,1,1.65,.72,2.3)
  r.fall=h.fallPose
  const accelerating=h.speed-(r.speed??h.speed)>.9*Math.max(0,now-(r.time??now))
  r.speed=h.speed;r.time=now
  const trail=roll||key==='moonwalk'||h.moonwalk
  if(airborne||h.sinkDepth>0||h.fallPose>.2||h.state==='Retired'||h.speed<.8){
   r.feet.length=0;r.prev=null;r.cycle=h.cycle;return
  }
  if(trail){
   if(r.prev){
    const dx=x-r.prev.x,dz=z-r.prev.z,len=Math.hypot(dx,dz)
    if(len<.42)return
    if(len<6){
     const dir=Math.atan2(-dz,dx)
     for(const off of roll?[0]:[-.19,.19])strike(x-dx/2+off*Math.sin(dir),z-dz/2+off*Math.cos(dir),dir,2,len*1.68,roll?1.02:.18,.24)
    }
   }
   r.prev={x,z};r.feet.length=0;r.cycle=h.cycle;return
  }
  r.prev=null
  const pts=actor.turfFeet?.(),heavy=landing||h.kangaroo?.dance>.4
  const side=h.shuffle?.dance>.3,slip=Math.abs(h.lateralSpeed||0)>1.3
  for(let j=0;j<4;j++){
   const foot=r.feet[j]??={down:false,last:-1}
   let px,pz
   if(pts){
    const p=pts[j]
    if(p.y>.145)foot.down=false
    if(foot.down||p.y>.103||!Number.isFinite(p.y))continue
    foot.down=true;px=p.x;pz=p.z
   }else{
    const [phase,f,l]=HOOF_CONTACTS[j],q=(h.cycle+id*.73)/(2*Math.PI)
    if(Math.floor(q-phase)===Math.floor((r.cycle+id*.73)/(2*Math.PI)-phase))continue
    px=x+f*Math.cos(yaw)+l*Math.sin(yaw);pz=z-f*Math.sin(yaw)+l*Math.cos(yaw)
   }
   if(now-foot.last<.16)continue
   foot.last=now
   const u=venueHash(id,j,events.length)
   const torn=side||heavy||slip||u<.14
   const strength=heavy?1.85:slip?1.38:accelerating?1.16:.58+.42*Math.min(1,h.speed/16)
   const dir=yaw+(u-.5)*.22
   const drag=torn?(side?.28:.12)*strength:0
   strike(px-drag*Math.cos(dir),pz+drag*Math.sin(dir),dir,torn?1:0,
    .235+drag*2.5,.19+(heavy?.16:.035*u),strength)
  }
  r.cycle=h.cycle
 }
 // Re-evaluate debris from contact age, including one damped bounce.
 // A replay seek simply changes the visible prefix and the active burst window.
 function draw(){
  if(!root.visible)return
  for(const p of marks)p.mesh.count=turfCount(p.times,now)
  blades.count=clods.count=0
  if(!times.length||now>times.at(-1)+1.5)return
  const end=turfCount(times,now)
  for(let i=turfCount(times,now-1.5);i<end;i++){
   const e=events[i],t=now-times[i],force=e.power
   const c=Math.cos(e.yaw),s=Math.sin(e.yaw)
   const large=e.large
   const n=force<.4?1:force>1.2?11:5
   for(let j=0;j<n;j++){
    const clod=large&&j===0,mesh=clod?clods:blades
    if(mesh.count>=mesh.instanceMatrix.count)continue
    const rand=k=>venueHash(e.seed,j,k*391)
    const v=(clod?1.65:1.05+rand(4)*1.45)*Math.sqrt(force)
    const flight=2*v/9.81,bounce=flight*.26
    if(!clod&&t>flight)continue
    const after=Math.max(0,t-flight),u=Math.min(t,flight)
    const travel=u+.36*Math.min(after,bounce)
    const height=after>0?Math.max(0,after*(.26*v-4.905*after)):u*(v-4.905*u)
    const back=travel*(1.3+rand(1)*2.65),side=travel*(rand(2)-.5)*2.6
    const size=clod?(.051+rand(6)**4*.075)*Math.sqrt(force):.04+.085*rand(3)
    const scale=clod?1-motionEase(1.05,1.5,t):1-.8*(t/flight)**3
    const spin=travel*(8+rand(5)*15)
    dummy.position.set(e.x-back*c+side*s,.018+height+(clod?size*.58*scale:.012),e.z+back*s+side*c)
    dummy.rotation.set(spin*.6,e.yaw+spin*.37,spin+rand(9)*2)
    if(clod)dummy.scale.set(1.24,.64,.85)
    else{
     dummy.scale.set(1,.12,.18)
     mesh.setColorAt(mesh.count,tint.setHex([0x819d36,0x526d27,0xb4ae58,0x634325][Math.floor(rand(8)*4)]))
    }
    dummy.scale.multiplyScalar(size*scale);dummy.updateMatrix()
    mesh.setMatrixAt(mesh.count++,dummy.matrix)
   }
  }
  for(const mesh of [blades,clods]){
   mesh.instanceMatrix.needsUpdate=true
   if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true
  }
 }
 return {begin,sample,draw,spray}
}
