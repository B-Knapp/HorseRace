// Shared poses. Cruise speeds apply only to the lab grid.
// [title, cruise speed, stride, camera centre X/Y, vertical frame size]
const labStunts=Object.freeze({
 ...sportsDay,
 stilts:['Circus Stilts • Classic hand-held',2.05,2.32,.05,2.25,5.45],
 pushhorse:['Wheelbarrow • Jockey pushes',3.55,1.88,-.15,1.21,3.5],
 pushjockey:['Wheelbarrow • Horse pushes',1.65,1.14,.26,1.66,4.04],
 airboat:['Airboat Hovercraft',17,8,.05,1.32,3.52],
 unicycle:['Unicycle',6.25,2*Math.PI*.72,.1,2.05,4.95],
 skipping:['Skipping Rope',2.55,1.68,.06,2.06,5.1],
 ...varietyLab,
 ...festivalLab,
 ...extremeLab
})
// Only produce pose parameters. Never substitute lab speed, cycle or travel
// for a recorded runner's state. The wheel and fan follow actual distance.
// Compress the leg cadence at racing pace to keep the steps readable.
function raceStunt(key,t,remaining,distance,speed){
 const matched=typeof signatures!=='undefined'&&signatures[key]
 const [,pace,length]=labStunts[key]||matched
 const age=Math.min(t,2.45+Math.min(0,remaining))
 const amount=motionEase(.55,2.45,age)
 const travel=Math.max(0,distance)
 const scale=key==='unicycle'||key==='airboat'?1:pace/13
 const cyclesTravelled=travel*scale/length
 let phase=matched?((t-2.45)*pace/length+5)%1:cyclesTravelled%1
 if(['leapfrog','cartwheel','vault','jack'].includes(key)){
  // Enter and leave on planted feet, never midway through a vault or inversion.
  // Fit whole exchanges between entry and the recorded crossing.
  const span=t+remaining-2.45
  const cycles=Number.isFinite(span)&&span>0?Math.max(1,Math.round(span*pace/length)):0
  phase=remaining<=0||t<=2.45?0:cycles?(t-2.45)/span*cycles%1:(t-2.45)*pace/length%1
 }
 if(key==='jack')phase=(phase+.52)%1
 const beats=key==='juggle'?cascadeBeats(t,remaining):undefined
 return {key,t,age,amount,travel,speed,length,phase,cyclesTravelled,beats}
}
function cascadeBeats(t,remaining){
 const span=t+remaining-2.45
 if(!Number.isFinite(span))return Math.max(0,t-2.45)*1.91
 if(span<=0)return 0
 return Math.max(1,Math.round(span*1.91/6))*6*Math.min(1,Math.max(0,(t-2.45)/span))
}
const labCatalogue=Object.freeze({...extremeLab,...festivalLab,...varietyLab,...labStunts})
function labStuntPreview(key,t,stride){
 const [,tempo,length]=labCatalogue[key]??signatures[key],tau=2*Math.PI
 const pace=key==='4.4'?16:tempo
 const age=Math.min(t,12-t),amount=motionEase(.55,2.45,age)
 // Integrate the entry/exit speed ramp analytically so scrubbing has no history.
 const u=Math.min(1,Math.max(0,(age-.3)/2))
 const excess=(16-pace)*(age-2*(u**3-.5*u**4)-Math.max(0,age-2.3))
 const travel=pace*t+(t<=6?excess:2.6*(16-pace)-excess)
 const speed=motionMix(16,pace,u*u*(3-2*u))
 const phase=typeof signatures!=="undefined"&&signatures[key]?((t-2.45)*tempo/length+5)%1:key==='jack'?(Math.max(0,Math.min(3,(t-2.45)*3/7.1))+.52)%1:key==='cartwheel'?Math.max(0,Math.min(4,(t-2.45)*4/7.1))%1:(key==='leapfrog'||key==='vault')?Math.max(0,Math.min(3,(t-2.45)*3/7.1))%1:travel/length%1
 const free=extremePaired.includes(key)||['cart','carpet'].includes(key)||key.startsWith('push')||['threeleg','rowing','leapfrog','tandem','piggyback'].includes(key)
 const stage=age<.55?'Gallop':age>=2.45?'Stride':t<6?free?'Dismount':'Entry':free?'Remount':'Exit'
 const h=motionPreview(2,t,stride)
 // Match gallop on the loop seam. Apply the phase offset only while
 // the underlying gallop clip has zero weight.
 const total=12*pace+2.6*(16-pace)
 h.speed=speed;h.cycle=tau*(travel/stride-motionEase(3,9,t)*(total/stride%1))
 h.stunt={key,t,age,amount,travel,phase,speed,length,stage}
 if(key==='juggle')h.stunt.beats=cascadeBeats(t,9.55-t)
 return h
}
// Pick one full stride in the steady-speed portion for the lab scrubber.
function labStrideTime(key,phase){
 if(key==='jack')return 2.45+(1+phase-.52)*7.1/3
 if(key==='cartwheel')return 2.45+(1+phase)*7.1/4
 if(key==='leapfrog'||key==='vault')return 2.45+(1+phase)*7.1/3
 const [,speed,length]=labCatalogue[key]??signatures[key]
 if(!labCatalogue[key])return 2.45+(1+phase)*length/speed
 const offset=1.3*(16-speed)
 return ((Math.floor((6*speed+offset)/length)+phase)*length-offset)/speed
}
// Linear ground stroke, eased return with continuous velocity at both contacts.
function labFoot(phase,length,lift,duty=.5){
 const p=phase%1,u=Math.max(0,(p-duty)/(1-duty))
 return {x:length*(duty/2-p+u*u*(3-2*u)),y:lift*Math.sin(Math.PI*u)**2}
}
function createLabStuntRig(T,root,rig,bone,local,rotations,translations,tex,coat){
 const V=(...p)=>new T.Vector3(...p),Q=()=>new T.Quaternion(),tau=2*Math.PI
 const {sin,cos,PI}=Math,up=V(0,1,0),axis=V(0,0,1)
 const props=new T.Group(),kits=new Map()
 root.add(props)
 const group=parent=>{const g=new T.Group();parent.add(g);return g}
 const wood=0xc9823f,brass=0xf1b54a,leather=0x512b1e,black=0x20222b,steel=0xa5b4b7,red=0xd33523
 const materials=new Map()
 function mesh(parent,geo,color,x=0,y=0,z=0){
  if(!materials.has(color))materials.set(color,new T.MeshStandardMaterial({color,roughness:.52,metalness:color===steel||color===brass?.62:.08}))
  const o=new T.Mesh(geo,materials.get(color));parent.add(o);o.position.set(x,y,z);return o
 }
 const bar=(p,c,r,a,b)=>{
  const o=mesh(p,new T.CylinderGeometry(r,r,1,12),c)
  o.position.lerpVectors(a,b,.5);const d=b.clone().sub(a)
  o.scale.y=d.length();o.quaternion.setFromUnitVectors(up,d.normalize());return o
 }
 const ring=(p,c,r,w,x=0,y=0,z=0)=>mesh(p,new T.TorusGeometry(r,w,10,56),c,x,y,z)
 const block=(p,c,x,y,z,w,h,d)=>mesh(p,new T.BoxGeometry(w,h,d),c,x,y,z)
 function stiltKit(g){
  const poles=[-1,1].map(s=>{
   const p=group(g)
   bar(p,wood,.037,V(),V(0,2.84))
   for(const y of [.055,1.075,2.48,2.78])bar(p,y<.1?black:brass,.046,V(0,y-.045),V(0,y+.045))
   bar(p,leather,.042,V(0,2.5),V(0,2.76))
   block(p,wood,-.085,1.1,-s*.055,.25,.065,.18)
   bar(p,steel,.021,V(0,.84),V(-.16,1.08,-s*.09))
   const loop=ring(p,leather,.115,.021,-.055,2.62,-s*.075);loop.rotation.y=PI/2
   return p
  })
  return (q,legs)=>poles.forEach((p,i)=>{
   const {foot,side:s}=legs[i]
   const tip=V(foot.x+.20,foot.y+.035,s*.43)
   p.position.copy(tip)
   p.rotation.z=-.082+.055*foot.x+.028*q.save
   // The poles telescope up from the feet. First catch the peg, then
   // close each grip as the horse finishes rising.
   const reach=motionEase(1.14,2.4,q.age)
   p.scale.set(Math.min(1,reach*5),reach,Math.min(1,reach*5))
   const at=(x,y,z)=>V(x,y*reach,z).applyQuaternion(p.quaternion).add(tip)
   legs[i].hind=at(-.11,1.225,-s*.09)
   legs[i].front=at(-.064,2.66,-s*.081)
   legs[i].peg=motionEase(.78,1.46,q.age)
   legs[i].grip=motionEase(1.6,2.3,q.age)
  })
 }
 function cycleKit(g){
  const wheel=group(g)
  ring(wheel,black,.666,.054);ring(wheel,steel,.614,.023);ring(wheel,brass,.644,.008)
  for(let i=0;i<24;i++){
   const a=tau*i/24
   bar(wheel,steel,.006,V(0,0,i%2?.048:-.048),V(.61*cos(a),.61*sin(a)))
  }
  bar(wheel,brass,.076,V(0,0,-.24),V(0,0,.24))
  const fork=group(g)
  for(const s of [-1,1]){
   bar(fork,red,.031,V(0,0,s*.112),V(0,.84,s*.09))
   bar(wheel,steel,.023,V(0,0,s*.20),V(.19*s,0,s*.20))
   bar(wheel,brass,.019,V(.19*s,0,s*.20),V(.19*s,0,s*.36))
  }
  bar(fork,steel,.04,V(0,.82),V(0,1.16))
  block(fork,leather,0,1.15,0,.38,.08,.26)
  const pedals=[-1,1].map(()=>block(g,black,0,0,0,.22,.045,.16))
  return (q,legs)=>{
   wheel.position.set(0,.755,0);fork.position.copy(wheel.position)
   wheel.rotation.z=-q.travel/.72;fork.rotation.z=-q.balance
   legs.forEach((l,i)=>{
    const s=l.side
    pedals[i].position.copy(V(.19*s,0,s*.284).applyQuaternion(wheel.quaternion)).add(wheel.position)
    l.hind=pedals[i].position.clone().multiplyScalar(q.amount).add(V(-.025,.115,0))
    l.peg=motionEase(.64,1.48,q.age)
    l.front=V(1.37+.19*s*q.save,2.96+s*(.13*sin(q.t*4)+.32*q.save),s*(.44+.4*Math.abs(q.save)))
   })
  }
 }
 function boatKit(g){
  const hull=group(g)
  const skirt=ring(hull,black,.52,.145);skirt.rotation.x=PI/2;skirt.scale.x=1.92
  const trim=ring(hull,red,.648,.015);trim.rotation.x=PI/2;trim.scale.x=1.74
  const deck=mesh(hull,new T.SphereGeometry(1,32,12),leather);deck.scale.set(1.08,.11,.54)
  const cage=group(hull);cage.position.set(-1.08,1.07,0);cage.rotation.y=PI/2
  for(const z of [-.15,.15]){
   for(const r of [.27,.51,.74])ring(cage,steel,r,r===.74?.021:.009,0,0,z)
   for(let i=0;i<12;i++){
    const a=i*tau/12,x=.74*cos(a),y=.74*sin(a)
    bar(cage,black,.011,V(0,0,z),V(x,y,z))
    if(z>0)bar(cage,black,.014,V(x,y,z),V(x,y,-z))
   }
  }
  const fan=group(cage)
  bar(fan,red,.13,V(0,0,-.19),V(0,0,.19))
  for(let i=0;i<5;i++){
   const blade=group(fan);blade.rotation.z=tau*i/5
   const b=mesh(blade,new T.SphereGeometry(1,12,8),black,.39,0,0)
   b.scale.set(.3,.094,.035);b.rotation.x=.48
   block(blade,brass,.61,0,0,.06,.115,.04)
  }
  for(const s of [-1,1])bar(hull,steel,.034,V(-.78,0,s*.23),V(-1.08,1.07,s*.39))
  const dust=Array.from({length:24},()=>{
   const d=mesh(g,new T.SphereGeometry(1,7,5),0xd8bc8d)
   d.material=d.material.clone();d.material.transparent=true;d.material.depthWrite=false;return d
  })
  return (q,legs)=>{
   hull.position.set(0,.31+.045*sin(q.t*4),q.sway);hull.rotation.set(q.roll,0,q.pitch)
   fan.rotation.z=-q.travel*2.3
   dust.forEach((d,i)=>{
    const u=(i/24+q.travel/6)%1
    d.position.set(-.86-u*2,.09+.23*u,q.sway+sin(i*17)*(.3+u*.52))
    d.scale.set(.12+.31*u,.055+.11*u,.12+.22*u);d.material.opacity=.26*(1-u)
   })
   for(const l of legs){
    const at=x=>V(x,.21,l.side*.24).applyQuaternion(hull.quaternion).add(hull.position)
    l.hind=at(-.16);l.front=at(.12)
   }
  }
 }
 // A tapered dark tail braid from the dock to one grip and around both hands.
 function ropeKit(g){
  const strands=Array.from({length:62},(_,i)=>bar(g,i===9||i===61?brass:0x271c18,i<10?.061-.002*i:.036,V(),up))
  return (q,legs)=>{
   const a=q.a,base=1.98+.07*sin(a),radius=base-.22+.21*(1-cos(a))
   const path=[],dock=local(bone('DEF-tail_01'))
   for(const l of legs)l.front=V(.39+.135*sin(a),base-.135*cos(a),.87*l.side)
   // Curl the original tail along the lead-in to the braid.
   const tail=['01','02','03','04','05','06','07','hair_01','hair_02','hair_03','hair_04'].map(n=>bone('DEF-tail_'+n))
   const rest=tail.map(local)
   for(let i=0;i<=10;i++){
    const u=i/10,p=dock.clone().lerp(legs[0].front,u)
    p.x-=.39*sin(PI*u);p.y-=.27*sin(PI*u);p.z-=.32*sin(PI*u)
    if(i<10)path.push(p)
    if(i){
     const b=tail[i]
     translations.set(b,b.position.clone())
     b.position.copy(b.parent.worldToLocal(root.localToWorld(rest[i].lerp(p,q.amount))))
     b.updateWorldMatrix(false,true)
    }
   }
   for(let i=0;i<=52;i++){
    const f=PI*i/52,r=radius*sin(f)
    path.push(V(legs[0].front.x+r*sin(a),legs[0].front.y-r*cos(a),-cos(f)*(.86+.65*sin(f))))
   }
   strands.forEach((o,i)=>{
    const d=path[i+1].clone().sub(path[i])
    o.position.lerpVectors(path[i],path[i+1],.5);o.scale.y=d.length()+.014
    o.quaternion.setFromUnitVectors(up,d.normalize())
   })
  }
 }
 const factories={stilts:stiltKit,airboat:boatKit,unicycle:cycleKit,skipping:ropeKit}
 function turn(b,q){
  rotations.set(b,b.quaternion.clone())
  const frame=root.getWorldQuaternion(Q()).invert().multiply(b.parent.getWorldQuaternion(Q()))
  b.quaternion.premultiply(frame.clone().invert().multiply(q).multiply(frame))
  b.updateWorldMatrix(false,true)
 }

 const chains=[-1,1].map(s=>['femur tibia metatarsus hind_pastern hind_hoof','humerus radius metacarpus fore_pastern fore_hoof'].map(names=>names.split(' ').map(n=>bone('DEF-'+n+(s<0?'.L':'.R')))))
 // Direct the knee, hock and fetlock independently. Cache the mixer pose
 // before moving a parent so the next seek always starts from clean bones.
 function limb(q,l,i,front){
  const chain=chains[i][+front],src=chain.map(local),start=src[0],end=front?l.front:l.hind
  const delta=end.clone().sub(start),s=l.side,k=q.key
  const along=(u,x,y,z=0)=>start.clone().addScaledVector(delta,u).add(V(x,y,z*s))
  let knee,hock,ankle,tilt=0
  if(front&&s<0&&(k==='1.2'||k==='1.4')){
   knee=q.point(-.19,.29,-.57);hock=q.point(-.59,.07,-.43)
   ankle=end.clone().add(V(-.04,-.05,-.14));tilt=1.18
  }else if(!front&&k==='6.1'){
   const lift=l.march
   knee=q.point(.36+.35*lift,-.41+.48*lift,s*(.31+.36*lift))
   hock=q.point(-.08+.2*lift,-.78+.34*lift,s*(.26+.17*lift))
   ankle=hock.clone().lerp(end,.78);tilt=-1.35*l.kick
  }else if(front&&k==='6.1'){
   knee=q.point(.35,.82,s*.74);hock=q.point(.35,.82+s*.39+.055*cos(2*q.a),s*.74)
   ankle=hock.clone().lerp(end,.61);tilt=s*1.48
  }else if(front&&k==='7.1'&&i){
   knee=q.point(.61,.59,.49);hock=q.point(.64,1.14,.62+.12*sin(2*q.a))
   ankle=end.clone().add(V(.04,-.14,0));tilt=2.85
  }else if(front&&k==='3.1'){
   knee=along(.34,.06,-.16,.15);hock=along(.7,.03,-.06,.09)
   ankle=along(.89,0,0);tilt=.4+2.45*motionEase(2,2.7,end.y)
  }else if(k==='9.1'||k==='9.2'||k==='10.1'){
   const fold=k==='10.1'?Math.min(1,q.lift/.58):1
   knee=along(.34,front?-.16:.21,-.09,.05).lerp(q.point(front?.85:.48,-.24,s*.26),fold)
   hock=along(.7,front?.1:-.16,.06).lerp(q.point(front?1.32:-.08,-.59,s*.24),fold)
   ankle=along(.92,0,.02).lerp(q.point(front?.94:.23,-.56,s*.22),fold)
   tilt=fold*(front?-1.29:1.29)
  }else if(k==='helium'||k==='lift'&&front||k==='sumo'){
   knee=along(.36,.043,.03,.049);hock=along(.72,-.025,.02);ankle=along(.92,0,0)
  }else if(k==='centaur'&&front){
   knee=along(.37,-.23,-.17,.155);hock=along(.68,.07,-.057,.1);ankle=along(.92,0,.014)
  }else if(k==='cartwheel'){
   knee=along(.34,.015,.02,.04);hock=along(.69,0,0);ankle=along(.92,0,0)
  }else if(k==='skate'){
   knee=along(.35,0,front?-.14:.075,-.26*s)
   hock=along(.72,0,front?.055:.02,.14*s);ankle=along(.92,0,.02)
  }else if(k==='carpet'||k==='hula'&&front){
   knee=along(.35,front?.19:.36,front?-.19:.075,.36)
   hock=along(.7,front?.14:.1,front?-.055:-.111,.19);ankle=along(.91,.035,.018)
  }else if(k==='piggyback'){
   knee=along(.35,front?-.14:.22,front?-.1:.13,.13)
   hock=along(.72,front?.074:-.1,front?.06:-.14,.082)
   ankle=along(.91,-.02,.01)
  }else if(k==='waiter'&&front){
   knee=along(.35,-.065,-.32,.15);hock=along(.76,.045,-.18,.075);ankle=along(.94,-.02,-.06)
   tilt=s<0?.82:0
  }else if(k==='cossack'&&!front){
   const bend=1-l.kick
   knee=along(.34,.44*bend,.026,.045);hock=along(.71,-.22*bend,.061)
   ankle=along(.92,-.05*bend,.019);tilt=l.kick*1.12
  }else if(k==='rowing'){
   knee=along(.32,front?.21:-.32,front?-.21:.051,.14)
   hock=along(.69,front?-.13:-.18,front?.11:-.14,.09)
   ankle=along(.92,.038,.01);tilt=front?.35:.08
  }else if(k==='sack'&&!front){
   knee=along(.34,.216,-.038,.024);hock=along(.69,-.108,.03);ankle=along(.92,-.047,.013)
  }else if(k==='cossack'&&front){
   knee=along(.34,.139,-.175,.238);hock=along(.76,.155,-.056,.132);ankle=along(.94,.031,.01)
  }else if(k==='hopper'&&!front){
   knee=along(.31,.34,.13,.22);hock=along(.72,-.1,.09,.17);ankle=along(.93,-.052,.015,.04)
  }else if(k==='leapfrog'){
   knee=along(.33,front?-.23:.21,-.03,.05)
   hock=along(.69,front?.15:-.19,.02,.09);ankle=along(.91,-.022,.02)
  }else if(k==='disco'&&front){
   knee=along(.33,-.02,-.25*(1-l.point),.19);hock=along(.69,.107,.05,.04);ankle=along(.9,.04,.006)
  }else if(k==='airboat'){
   knee=along(.42,front?.16:.32,-.19,.065)
   hock=along(.79,front?.36:-.30,-.095,.08)
   ankle=along(.93,front?.12:-.12,0);tilt=front?-1.1:1.1
  }else if(!front&&k==='pushhorse'){
   knee=along(.3,.09,-.21);hock=along(.68,-.045,.1);ankle=along(.91,0,.025);tilt=-1.1
  }else if(front){
   const walking=k==='pushhorse',reach=k==='unicycle'
   knee=along(.33,walking?-.17:-.21,walking?0:-.18,.09)
   hock=along(.72,walking?.08:reach?.04:.15,walking?.01:.16,.07)
   ankle=along(.92,-.034,.06);tilt=walking||q.signature?0:-.38
  }else{
   const flex=Math.max(0,1.26-delta.length())
   knee=along(.34,.21+.44*flex,-.04,.03)
   hock=along(.68,-.13-.32*flex,.04)
   ankle=along(.92,-.058,.024)
  }
  const dst=[start,knee,hock,ankle,end]
  const w=(front?l.grip:l.peg)??q.amount
  for(let j=0;j<5;j++){
   const b=chain[j]
   if(j){
    translations.set(b,b.position.clone())
    b.position.copy(b.parent.worldToLocal(root.localToWorld(src[j].clone().lerp(dst[j],w))))
    b.updateWorldMatrix(false,true)
   }
   const rotation=j===4&&(k==='9.1'||k==='9.2')?Q().setFromAxisAngle(axis,tilt-q.pitch):j===4&&q.orientation?
    Q().setFromAxisAngle(axis,(q.spin||0)+(q.signature?tilt:0)+(front&&k==='cartwheel'?PI:0)).multiply(q.orientation.clone().invert()):j===4?Q().setFromAxisAngle(axis,tilt-q.pitch):
    Q().setFromUnitVectors(src[j+1].clone().sub(src[j]).normalize(),dst[j+1].clone().sub(dst[j]).normalize())
   const inherited=b.getWorldQuaternion(Q())
   const desired=root.getWorldQuaternion(Q()).multiply(Q().slerp(rotation,w)).multiply(root.getWorldQuaternion(Q()).invert()).multiply(l.initial[+front][j])
   rotations.set(b,b.quaternion.clone())
   b.quaternion.multiply(inherited.invert().multiply(desired));b.updateWorldMatrix(false,true)
  }
 }
 let current
 function prepare(k){
  if(!Object.hasOwn(extremeLab,k)||kits.has(k))return
  const g=group(props)
  kits.set(k,{g,...extremeRig(k,g,{T,V,bar,mesh,ring,block,group,root,local,chains,bone,tex,coat})})
  g.traverse(o=>o.layers.enable(1));g.visible=false
  return g
 }
 function hide(){if(current?.q.signature)kits.get(current.q.key).reset();props.visible=false;current=null}
 function pose(sample){
  hide()
  const {key:k,amount:w,t,phase,length}=sample
  if(!w)return
  const a=tau*phase,save=sin(6*t)*Math.max(0,cos(t*1.85))**8
  const balance=.048*sin(t*3.3)+.18*save
  const jump=.45*motionEase(.22,1,cos(a*.5)**2)
  const bob=.045*cos(2*a),sway=.084*sin(a)+.055*save
  let x=-.27,y=1.3+bob,pitch=1.19,roll=.055*sin(a)+.12*save,z=sway
  switch(k){
   case 'stilts':y=2.41+.05*sin(2*a);pitch+=.26*balance;break
   case 'unicycle':x=-.13-balance;y=1.97+.045*cos(2*a);pitch+=balance;break
   case 'skipping':y=1.31+jump-.078*Math.exp(-((cos(a)+.53)**2)/.04);roll*=.45;break
   case 'airboat':x=-.53;y=1.02+.045*sin(t*4);z=.19*sin(t*1.85);pitch=.034+.035*sin(3*t);roll=.073*cos(t*1.85);break
   case 'pushhorse':x=-.43;y=1.54+.036*cos(2*a);pitch=-.15+.023*sin(a);roll*=.48;z*=.48;break
   case 'pushjockey':x=-.96;pitch=1.02+.03*sin(2*a);roll*=.45;z*=.4;break
  }
  const q={...sample,a,save,balance,pitch,roll,sway:z}
  const legs=[-1,1].map((side,i)=>({side,foot:labFoot(phase+i*.5,length,k==='stilts'?.29:.22,k==='pushhorse'?.34:.5)}))
  const variety=Object.hasOwn(varietyLab,k)
  const festival=Object.hasOwn(festivalLab,k)
  const extreme=Object.hasOwn(extremeLab,k)
  const signature=typeof signatures!=="undefined"&&!!signatures[k]
  q.signature=signature
  const sport=signature||extreme||festival||variety||Object.hasOwn(sportsDay,k)
  if(sport){
   Object.assign(q,(signature?signaturePose:extreme?extremePose:festival?festivalPose:variety?varietyPose:sportsPose)(T,sample,legs))
   x=q.x;y=q.y;z=q.z;roll=q.roll;pitch=q.pitch
   if(extreme)prepare(k)
   if(!kits.has(k)){
    const g=group(props)
    kits.set(k,{g,...(signature?signatureRig:festival?festivalRig:variety?varietyRig:sportsRig)(k,g,{T,V,Q,bar,mesh,ring,block,group,root,local,chains,bone})})
    // Props are built after the stable has enabled the photo-finish layer.
    if(signature||variety||festival)g.traverse(o=>o.layers.enable(1))
   }
  }
  current={q,legs,sport}
  if(k==='4.4'){
   for(const kit of kits.values())kit.g.visible=false
   props.visible=kits.get(k).g.visible=true
   return
  }
  const hip=()=>local(chains[0][0][0]).lerp(local(chains[1][0][0]),.5)
  const goal=hip().lerp(V(x,y,z),w)
  if(q.orientation){
   rig.quaternion.slerp(q.orientation,w)
  }else if(k==='rowing'){
   // Pick one direction through the half turn even when gallop roll changes sign.
   rig.quaternion.setFromEuler(new T.Euler(rig.rotation.x*(1-w),PI*w,motionMix(rig.rotation.z,pitch,w),'YXZ'))
  }else rig.quaternion.slerp(Q().setFromEuler(new T.Euler(roll,0,pitch)),w)
  rig.updateWorldMatrix(true,true)
  rig.position.add(goal.sub(hip()));rig.updateWorldMatrix(true,true)
  const upright=pitch>.8&&k!=='zorb'
  // Neck and tail flex in the horse's own sagittal plane, even upside down.
  const flexAxis=q.orientation?axis.clone().applyQuaternion(rig.quaternion):axis
  const bend=(name,a)=>turn(bone('DEF-'+name),Q().setFromAxisAngle(flexAxis,a))
  if(k==='skate')turn(bone('DEF-neck_02'),Q().setFromAxisAngle(up,w*.63))
  const neckWeight=w*(k==='rowing'?Math.cos(Math.PI*w):1)
  bend('neck_01',neckWeight*(upright?-.32:.11-.55*(q.bow||0)))
  bend('neck_03',neckWeight*((upright?-.42:.09)+.04*sin(2*a)))
  bend('head',neckWeight*(upright?-.3:.04))
  if(k==='5.2'){
   // Aim the head down at the shared window line without moving the feet.
   const joint=bone('DEF-neck_02'),pivot=local(joint),head=local(bone('DEF-head'))
   const dx=head.x-pivot.x,dy=head.y-pivot.y
   const target=Math.asin(Math.max(-1,Math.min(1,(q.eyeLine-.04-pivot.y)/Math.max(.01,Math.hypot(dx,dy)))))
   turn(joint,Q().setFromAxisAngle(axis,w*Math.max(-1.28,Math.min(.35,target-Math.atan2(dy,dx)))))
  }
  if(signature){
   const muzzle=local(bone('DEF-muzzle')),tip=local(bone('DEF-head'))
   if(k==='5.1')legs[1].front.copy(muzzle).add(V(.23,-.43,.36))
   if(k==='1.3')legs[1].front.lerp(tip.add(V(.08,.29,.19)),q.bow)
   if(k==='1.4'||k==='14.2')legs[1].front.lerp(muzzle.add(V(.09,-.23,.125)),motionEase(.26,.91,cos(a)))
   if(k==='13.2')legs.forEach(l=>l.front.copy(muzzle).add(V(.35+l.side*.13,-.08,.09*l.side)))
  }
  if(k==='10.2')bend('jaw',w*.42*q.strike)
  if(k==='piggyback')turn(bone('DEF-neck_02'),Q().setFromAxisAngle(up,w*.24*sin(2.4*t)))
  if(k==='helium'){
   const tailBase=bone('DEF-tail_01')
   translations.set(tailBase,tailBase.position.clone())
   const target=local(tailBase).add(V(-.736*q.inflate,.28*q.inflate,0))
   tailBase.position.copy(tailBase.parent.worldToLocal(root.localToWorld(target)))
   tailBase.updateWorldMatrix(false,true)
  }
  const tail={zorb:1.12,juggle:-1.98,sumo:-2.23,lift:-2.12,helium:-.16,egg:-1.83,hula:-1.91,carpet:-2.31,cartwheel:-2.2,tandem:-2.88,piggyback:-1.82,rowing:2.36,cossack:-2.52,hopper:-2.18,sack:-2.04,leapfrog:-.87*(q.under||0)}
  bend('tail_01',w*(tail[k]??(upright?-1.25:k==='pushhorse'?-1.02:k==='airboat'?.52:.1)))
  bend('tail_03',w*(k==='skipping'?-.32:.18*sin(a)))
  for(const kit of kits.values())kit.g.visible=false
  if(factories[k]){
   if(!kits.has(k)){const g=group(props);kits.set(k,{g,draw:factories[k](g)})}
   const kit=kits.get(k)
   props.visible=kit.g.visible=true
   kit.draw(q,legs)
   const growth=k==='skipping'?motionEase(1.88,2.4,q.age):k==='stilts'?motionEase(1.14,1.48,q.age):w
   kit.g.scale.setScalar(k==='stilts'?1:growth)
   kit.g.visible=growth>0
   // Deploy the braid from grip height.
   kit.g.position.set(0,k==='skipping'?1.95*(1-growth):0,0)
  }
  legs.forEach((l,i)=>{
   l.initial=chains[i].map(chain=>chain.map(b=>b.getWorldQuaternion(Q())))
   if(k==='skipping')l.hind=V(.12*sin(a)+.14*l.side,.14+jump,l.side*.18)
   if(k==='pushhorse')l.front=V(1.02+l.foot.x,.14+l.foot.y,.19*l.side)
   if(k==='pushjockey')l.hind=V(-.78+l.foot.x,.14+l.foot.y,.19*l.side)
   if(k==='piggyback')return
   if(k==='centaur')l.hind=null
   if(l.front&&k!=='1.1'&&!(k==='leapfrog'&&q.over>0))limb(q,l,i,true)
   if(l.hind)limb(q,l,i,false)
  })
  if(sport){
   const kit=kits.get(k)
   props.visible=kit.g.visible=true
   kit.draw(q,legs)
  }
 }
 function riderPose(m,rider){
  if(!current)return
  const {q}=current,{amount:w,key:k,a,phase,length}=q
  if(q.signature)return signatureRider(T,q,m,rider,root,current.legs)
  if(extremePaired.includes(k))return extremeRider(T,q,m,rider,root)
  if(k==='cart'||k==='carpet')return festivalRider(T,q,m,rider,root)
  if(k==='piggyback'||k==='tandem')return varietyRider(T,q,m,rider,root)
  if(['threeleg','leapfrog','rowing'].includes(k)){
   if(k==='leapfrog')q.seat=local(bone('DEF-spine_03'))
   return sportsRider(T,q,m,rider,root)
  }
  if(!k.startsWith('push')){
   if(k!=='airboat'){
    m.lean=motionMix(m.lean,1.64+.055*sin(2*a),w)
    m.headPitch=motionMix(m.headPitch,-.84,w)
    m.hipX=motionMix(m.hipX,.06,w)
    m.handY=motionMix(m.handY,.09,w)
    m.grip=motionMix(m.grip,.62,w)
    m.sway*=1-w
   }
   return
  }
  const behind=k==='pushhorse',r=motionEase(.56,2.12,q.age),arc=sin(PI*r)
  const goal=behind?V(-2.09,.655+.042*cos(2*a),q.sway):V(1.21,.484+.032*cos(2*a),q.sway)
  rider.position.lerp(root.localToWorld(goal),r).add(V(0,.58*arc,.70*arc).applyQuaternion(root.getWorldQuaternion(Q())))
  const target=root.getWorldQuaternion(Q()).multiply(Q().setFromAxisAngle(axis,behind?0:-1.31+.06*sin(2*a)))
  rider.quaternion.slerp(target,r)
  rider.updateMatrixWorld(true)
  const relative=p=>rider.worldToLocal(root.localToWorld(p)).toArray()
  m.mountPose={weight:r,lean:behind?.32+.07*sin(2*a):.13,headPitch:behind?-.07:.84,roll:.08*sin(a),target:s=>{
   const p=phase+(s>0?.5:0)
   const f=labFoot(p,length,.27,.31),hand=labFoot(p,length,.125,.5)
   const ankle=behind?V(-2.11+f.x,.116+f.y,s*.12):V(.70+.038*s*sin(a),1.08+.064*s*sin(a),s*.205)
   const wrist=behind?V(-1.56,.99+.046*s*sin(a),s*.21+q.sway):V(1.59+hand.x,.112+hand.y,s*.175)
   return {ankle:relative(ankle),wrist:relative(wrist),roll:behind?.37*f.y:.42,
    kneePole:relative(behind?V(-1.54,.36,s*.16):V(.73,.3,s*.21)),
    elbowPole:relative(behind?V(-2,.66,s*.28):V(1.14,.32,s*.27)),rein:false,stirrup:false}
  }}
 }
 function connect(jockey,rider){
  if(!current)return
  if(current.sport){
   const {q,legs}=current
   if(q.key==='1.1'){
    for(const [i,l] of legs.entries()){
     const hand=jockey.contacts.find(c=>c.side===-l.side).grip.clone()
     l.front.lerp(root.worldToLocal(rider.localToWorld(hand)),motionEase(1.6,2.42,q.age))
     limb(q,l,i,true)
    }
   }
   if(q.key==='piggyback'){
    const catchUp=motionEase(1.7,2.36,q.age)
    for(const [i,l] of legs.entries()){
     const s=l.side,hand=jockey.contacts.find(c=>c.side===s).grip.clone()
     l.front.lerp(local(jockey.bones['UpperArm_'+(s>0?'L':'R')]).add(V(.134,-.085,s*.057)),catchUp)
     l.hind.lerp(root.worldToLocal(rider.localToWorld(hand)).add(V(.015,-.155,s*.025)),catchUp)
     limb(q,l,i,true);limb(q,l,i,false)
    }
   }
   if(q.key==='leapfrog'&&q.over>0){
    const back=local(jockey.bones.Spine)
    for(const [i,l] of legs.entries()){
     l.front.lerp(back.clone().add(V(-.045,.138,l.side*.117)),motionEase(.74,1,q.plant))
     limb(q,l,i,true)
    }
   }
   kits.get(q.key).after(q,jockey,rider)
   return
  }
  if(!current.q.key.startsWith('push'))return
  const {q,legs}=current,front=q.key==='pushjockey'
  for(const [i,l] of legs.entries()){
   const contact=jockey.contacts.find(c=>c.side===l.side)
   const ankle=jockey.bones['Foot_'+(l.side>0?'L':'R')]
   const point=front?local(ankle):root.worldToLocal(rider.localToWorld(contact.grip.clone()))
   const catchUp=motionEase(1.48,2.06,q.age)
   const ready=front?V(.96,1.17,.27*l.side):V(-1.48,.85,.24*l.side)
   l[front?'front':'hind']=ready.lerp(point.add(front?V(-.035,.061,0):V(.05,0,0)),catchUp)
   limb(q,l,i,front)
  }
 }
 return {hide,pose,riderPose,connect,prepare,get shrink(){return current?.q.shrink||0}}
}
