// Original anatomical jockey rig. Pose targets live in horse/saddle coordinates, never alter the race simulation.
// Analytic two-link IK: fixed limb lengths, target clamp and a joint pole.
function jockeyIK(start,target,pole,a,b){
 const sub=(p,q)=>p.map((v,i)=>v-q[i]),add=(p,q)=>p.map((v,i)=>v+q[i]),mul=(p,k)=>p.map(v=>v*k),dot=(p,q)=>p.reduce((s,v,i)=>s+v*q[i],0),norm=p=>Math.hypot(...p)
 let d=sub(target,start),distance=norm(d)
 if(distance<1e-6){d=[1,0,0];distance=1e-6}else d=mul(d,1/distance)
 let reach=clamp(distance,Math.abs(a-b)+.0001,a+b-.0001)
 let p=sub(pole,start);p=sub(p,mul(d,dot(p,d)))
 if(norm(p)<1e-5){const axis=Math.abs(d[1])<.8?[0,1,0]:[0,0,1];p=sub(axis,mul(d,dot(axis,d)))}
 p=mul(p,1/norm(p))
 const along=(a*a-b*b+reach*reach)/(2*reach),height=Math.sqrt(Math.max(0,a*a-along*along))
 return {joint:add(start,add(mul(d,along),mul(p,height))),end:add(start,mul(d,reach)),clamped:Math.abs(distance-reach)>.001}
}
// Continuous on-foot gait: stance moves backwards relative to the root, swing lifts and travels forwards.
function jockeyGroundStep(cycle,run,side){
 const speed=clamp(run,0,1),p=((cycle*.55/(2*Math.PI)+(side>0?.5:0))%1+1)%1
 const length=.36+.45*speed,stance=.57-.13*speed
 if(p<stance)return {x:length*(.5-p/stance),lift:0,roll:-.10+.22*p/stance}
 const q=(p-stance)/(1-stance),e=q*q*(3-2*q)
 return {x:length*(e-.5),lift:(.09+.19*speed)*Math.sin(Math.PI*q),roll:.10*Math.sin(Math.PI*q)-.16*(1-q)}
}
// Boot clearance measured in saddle metres, using the animal body AND the
// outer edge of the fitted cloth. Broad mounts carry shorter stirrup leathers.
const jockeyBootFits={
 horse:{width:.48,y:-.37},akhal:{width:.44,y:-.37},cow:{width:.53,y:-.30},camel:{width:.47,y:-.36},
 donkey:{width:.50,y:-.33},reindeer:{width:.50,y:-.33},stag:{width:.47,y:-.36},
 rhino:{width:.62,y:-.18},buffalo:{width:.64,y:-.17},costume:{width:.62,y:-.19}
}
function jockeyMountedFoot(m,side){
 const stance=m.bootFit?.width||m.mountWidth||.365
 const height=m.bootFit?.y??(-.40+(stance-.365)*.48)
 return [.09-.10*(m.pull||0),height+.035*m.run,stance*side]
}
// IK normally clamps an unreachable foot along the hip-to-toe ray, pulling
// the boot back into the flank. Preserve lateral clearance and shorten the
// stirrup vertically before solving; only reduce width if physically impossible.
function jockeyClearMountedReach(start,foot,upper,lower){
 const end=foot.slice(),reach=upper+lower-.015
 const lateral=end[2]-start[2]
 const horizontal=Math.sqrt(Math.max(0,reach*reach-lateral*lateral))
 const dx=end[0]-start[0]
 if(Math.abs(dx)>horizontal*.88)end[0]=start[0]+Math.sign(dx)*horizontal*.88
 const maxDrop=Math.sqrt(Math.max(0,reach*reach-lateral*lateral-(end[0]-start[0])**2))
 end[1]=Math.max(end[1],start[1]-maxDrop)
 return end
}
function jockeyTargets(m,side,mouth){
 const f=clamp(m.free||0,0,1),run=m.freeRun||0,ground=m.freeGround||0,hang=m.hang||0
 const step=jockeyGroundStep(m.freeCycle||0,run,side)
 const mix=(a,b)=>a.map((v,i)=>motionMix(v,b[i],f))
 const released=hang>.35&&side===(m.hangSide||1)
 const stance=m.bootFit?.width||m.mountWidth||.365
 const footMounted=jockeyMountedFoot(m,side)
 if(released){footMounted[0]-=.13*hang;footMounted[1]+=.20*hang;footMounted[2]+=.20*side*hang}
 const footGround=[step.x*run+.16*ground,-.692+step.lift*run+.33*ground,.123*side+.10*ground*side]
 const handMounted=[Math.min(.63,Math.max(.30,m.grip+.10*(mouth.x-.85))),m.handY+.08*(mouth.y-.2),.164*side+.022*m.sway]
 if(released){handMounted[0]-=.17*hang;handMounted[1]+=.25*hang;handMounted[2]+=.30*side*hang}
 const celebration=side===1&&f<.05?clamp(m.celebrate||0,0,1):0
 if(celebration){const raised=[-.055,1.03,.36];for(let i=0;i<3;i++)handMounted[i]=motionMix(handMounted[i],raised[i],celebration)}
 const handGround=[-.36*step.x*run+.21*ground,.12+.04*run-.34*ground,.23*side+.09*ground*side]
 return {ankle:mix(footMounted,footGround),wrist:mix(handMounted,handGround),
  kneePole:[.45,.11,(.36+(stance-.365)*1.5)*side],elbowPole:[-.19,-.12,.35*side],roll:motionMix(.08,step.roll*run+.24*ground,f),
  rein:f<.35&&!released&&celebration<.32,stirrup:f<.25&&!released}
}
function createRiggedJockey(T,part,id,asset){
 const rider=new T.Group(),fitted=asset.fittedJockeys?createFittedRider(T,id,asset):null
 const model=fitted?.model||asset.clone(asset.jockey.scene);rider.add(model)
 const skin=[0xcb8660,0x915634,0xe2aa81,0xb57550][id%4],silk=new T.Color(colors[id])
 model.traverse(o=>{
  if(!o.isMesh)return;o.frustumCulled=false
  if(fitted)return // fitted templates already share lane-specific materials
  const mat=o.material=o.material.clone()
  if(mat.name==='Silk')mat.color.copy(silk)
  if(mat.name==='SilkAccent')mat.color.setHex([0xf9e6b8,0xe7eaf0,0x29292e,0xe7e9d8,0xf2aa5b,0xf7f2cc,0xeffbf3,0xe8bed8][id])
  if(mat.name==='Skin')mat.color.setHex(skin)
 })
 const V=(...a)=>new T.Vector3(...a),Q=()=>new T.Quaternion()
 const from=a=>V(...a),rad=(x,y,z)=>Q().setFromEuler(new T.Euler(x,y,z,'YXZ'))
 const bones={},rest={},skinMeshes=[]
 model.traverse(o=>{if(o.isSkinnedMesh)skinMeshes.push(o)})
 rider.updateMatrixWorld(true)
 const roomRot=()=>rider.getWorldQuaternion(Q())
 const point=name=>rider.worldToLocal(bones[name].getWorldPosition(V()))
 for(const name of ['Pelvis','Spine','Neck','Head',...(fitted?['SpineLow','SpineMid']:[]),...['L','R'].flatMap(s=>['Thigh_','Shin_','Foot_','UpperArm_','Forearm_','Hand_'].map(n=>n+s))]){
  const b=bones[name]=fitted?fitted.lookup(name):model.getObjectByName(name);if(!b?.isBone)throw new Error('Missing jockey bone: '+name)
  rest[name]={q:roomRot().invert().multiply(b.getWorldQuaternion(Q())),p:point(name)}
 }
 for(const s of ['L','R'])for(const [a,b] of [['Thigh_','Shin_'],['Shin_','Foot_'],['UpperArm_','Forearm_'],['Forearm_','Hand_']]){
  const r=rest[a+s],d=rest[b+s].p.clone().sub(r.p);r.len=d.length();r.dir=d.normalize()
 }
 // Precompute a local bend axis for each finger from the fitted hand's rest
 // palm orientation. Restore the rest quaternion each draw before curling.
 const fingers={}
 if(fitted)for(const [i,side] of ['L','R'].entries()){
  const suffix=i===0?'r':'l'
  const finger=(d,j)=>model.getObjectByName(d+'_0'+j+'_'+suffix)
  const pos=b=>rider.worldToLocal(b.getWorldPosition(V()))
  const middle=finger('middle',1),index=finger('index',1),pinky=finger('pinky',1)
  if(!middle||!index||!pinky)continue
  const palm=pos(middle).sub(rest['Hand_'+side].p).cross(pos(index).sub(pos(pinky))).normalize().multiplyScalar(suffix==='l'?1:-1)
  fingers[side]=[]
  for(const digit of ['index','middle','ring','pinky'])for(let j=1;j<=3;j++){
   const b=finger(digit,j),prev=finger(digit,Math.max(1,j-1)),next=finger(digit,Math.min(3,j+1))
   if(!b||!prev||!next)continue
   const axis=pos(next).sub(pos(prev)).normalize().cross(palm).normalize().applyQuaternion(roomRot().invert().multiply(b.getWorldQuaternion(Q())).invert())
   fingers[side].push({b,axis,q:b.quaternion.clone(),angle:[.75,1,.48][j-1]})
  }
 }
 function rotate(name,delta){
  const b=bones[name]
  b.quaternion.copy(b.parent.getWorldQuaternion(Q()).invert().multiply(roomRot()).multiply(delta).multiply(rest[name].q))
  b.updateWorldMatrix(false,true)
 }
 function aim(name,end){
  const d=from(end).sub(point(name)).normalize()
  rotate(name,Q().setFromUnitVectors(rest[name].dir,d))
 }
 function limb(a,b,c,target,pole){
  const start=point(a).toArray(),ik=jockeyIK(start,target,pole,rest[a].len,rest[b].len)
  aim(a,ik.joint);aim(b,ik.end)
  return point(c)
 }
 const up=V(0,1,0)
 function link(color,r){
  const mesh=part(rider,color,0,0,0,r,1,r,0,true)
  return {draw(a,b,visible){mesh.visible=visible;if(!visible)return;const d=b.clone().sub(a);mesh.position.lerpVectors(a,b,.5);mesh.scale.y=Math.max(.001,d.length());mesh.quaternion.setFromUnitVectors(up,d.normalize())}}
 }
 const contacts=[];let externalTack=false
 const accessories=['L','R'].map(()=>({rein:link(0x4a3024,.019),reinEnd:link(0x4a3024,.019),stirrup:link(0xb4a28c,.028),strap:link(0x4f382c,.035)}))
 function pose(m,mouth){
  const f=clamp(m.free||0,0,1),run=m.freeRun||0,ground=m.freeGround||0
  const hip=V(m.hipX,.145+.038*m.run+.64*m.bounce,m.sway*.5)
  hip.lerp(V(.01,.01-.095*run+.024*run*Math.sin((m.freeCycle||0)*1.1)-.025*ground,0),f)
  let lean=motionMix(m.lean,.09+.30*run+.72*ground,f),roll=motionMix(m.sway*.70,0,f),headPitch=m.headPitch,headYaw=m.headYaw*(1-f)
  const authored=m.mountPose||jockeyIncidentPose(m)
  const soft=fitted?.modern&&!authored?m.softReins||0:0
  if(soft){
   const tuck=soft*m.run*(m.bootFit===jockeyBootFits.akhal?.17:0)
   lean+=tuck
   headPitch+=.14*soft*m.run+.28*tuck
  }
  if(authored){const w=authored.weight;hip.lerp(from(authored.hip||[0,0,0]),w);lean=motionMix(lean,authored.lean,w);roll=motionMix(roll,authored.roll??0,w);headPitch=motionMix(headPitch,authored.headPitch??0,w);headYaw=motionMix(headYaw,0,w)}
  const pelvis=bones.Pelvis
  pelvis.position.copy(pelvis.parent.worldToLocal(rider.localToWorld(hip.clone())))
  pelvis.updateWorldMatrix(false,true)
  rotate('Pelvis',rad(roll*.55,0,-lean*.20))
  if(fitted){rotate('SpineLow',rad(roll*.35,0,-lean*.35));rotate('SpineMid',rad(roll*.70,0,-lean*.72))}
  rotate('Spine',rad(roll,0,-lean))
  rotate('Neck',rad(roll*.35,0,-lean*(fitted?.64:.44)))
  rotate('Head',rad(-roll*.5,headYaw,-(fitted?.32:.16)*lean+headPitch))
  contacts.length=0
  for(const [i,s] of ['L','R'].entries()){
   const side=i===0?1:-1,target=jockeyTargets(m,side,mouth)
   if(soft){
    // Leave some reach in reserve for the reins. Measure from each shoulder
    // so both body shapes have the same relaxed bend in their elbows.
    const shoulder=point('UpperArm_'+s)
    const reach=rest['UpperArm_'+s].len+rest['Forearm_'+s].len
    const x=shoulder.x+reach*(.488+.16*m.run+.29*(m.grip-.56))
    const y=shoulder.y-reach*(.61-.17*m.run)+.42*(m.handY-.19)
    target.wrist[0]=motionMix(target.wrist[0],x,soft)
    target.wrist[1]=motionMix(target.wrist[1],Math.max(.136,y),soft)
    target.wrist[2]=motionMix(target.wrist[2],side*.14,soft)
    target.elbowPole[0]=motionMix(target.elbowPole[0],shoulder.x-.23,soft)
    target.elbowPole[1]=motionMix(target.elbowPole[1],shoulder.y-.34,soft)
    target.elbowPole[2]=motionMix(target.elbowPole[2],side*.205,soft)
   }
   if(authored){const key=authored.target(side),w=authored.weight;for(const k of ['ankle','wrist','kneePole','elbowPole'])target[k]=target[k].map((v,i)=>motionMix(v,key[k][i],w));target.roll=motionMix(target.roll,key.roll,w);if(w>.35){target.rein=key.rein;target.stirrup=key.stirrup}}
   if(m.bootFit&&target.stirrup&&f<.05&&!authored){
    target.ankle=jockeyClearMountedReach(point('Thigh_'+s).toArray(),target.ankle,rest['Thigh_'+s].len,rest['Shin_'+s].len)
   }
   const ankle=limb('Thigh_'+s,'Shin_'+s,'Foot_'+s,target.ankle,target.kneePole)
   rotate('Foot_'+s,rad(0,side*.06,target.roll))
   const wrist=limb('UpperArm_'+s,'Forearm_'+s,'Hand_'+s,target.wrist,target.elbowPole)
   // Fists extend along the forearm, without changing arm length.
   const fore=point('Forearm_'+s),direction=wrist.clone().sub(fore).normalize()
   const ref=fitted?rest['Hand_'+s].p.clone().sub(rest['Forearm_'+s].p).normalize():V(.035,-.087,0).normalize()
   rotate('Hand_'+s,Q().setFromUnitVectors(ref,direction))
   if(fitted)for(const finger of fingers[s]||[]){
    finger.b.quaternion.copy(finger.q)
    const closed=target.rein?1:run*.5
    if(closed)finger.b.quaternion.multiply(Q().setFromAxisAngle(finger.axis,finger.angle*closed))
   }
   const grip=wrist.clone().addScaledVector(direction,fitted?.052:.038),bit=V(mouth.x,mouth.y,mouth.z+side*.115)
   const wide=(m.mountWidth||.365)>.40
   const guide=grip.clone().lerp(bit,.48)
   // Route rhino reins along the outside of the high shoulder instead of straight through it.
   if(wide){guide.z=side*(m.mountWidth+.035);guide.y=Math.max(guide.y,-.06)}
   accessories[i].rein.draw(grip,wide?guide:bit,target.rein&&!externalTack)
   accessories[i].reinEnd.draw(guide,bit,target.rein&&wide&&!externalTack)
   const footDelta=rad(0,side*.06,target.roll)
   const stirrup=ankle.clone().add(V(.075,-.055,0).applyQuaternion(footDelta))
   contacts.push({side,grip,foot:stirrup,footDelta,rein:target.rein,stirrup:target.stirrup})
   accessories[i].stirrup.draw(stirrup.clone().add(V(0,0,-.057)),stirrup.clone().add(V(0,0,.057)),target.stirrup&&!externalTack)
   accessories[i].strap.draw(V(.025,-.015,(.35+((m.mountWidth||.365)-.365)*.8)*side),stirrup,target.stirrup&&!externalTack)
  }
  rider.updateMatrixWorld(true)
 }
 // Skin-aware ground contact, only evaluated during a fall or getting up.
 function lowestPoint(){
  rider.updateMatrixWorld(true);let min=Infinity;const v=V();
  for(const mesh of skinMeshes){const count=mesh.geometry.attributes.position.count;for(let i=0,step=fitted?Math.max(1,Math.floor(count/400)):1;i<count;i+=step){mesh.getVertexPosition(i,v);v.applyMatrix4(mesh.matrixWorld);min=Math.min(min,v.y)}}
  return min
 }
 return {rider,pose,rigged:true,bones,rest,lowestPoint,contacts,setExternalTack:value=>{externalTack=value},fitted:!!fitted,modern:!!fitted?.modern,racingHelmet:fitted?.helmet}
}
