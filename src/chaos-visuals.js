// Original props built in Three.js. Every motion is a function of recorded time;
// no frame-dependent animation or gameplay decisions happen in the renderer.
function makeChaosVisuals(T,scene){
 const cache=new Map(),ball=new T.SphereGeometry(1,12,8),boxGeo=new T.BoxGeometry(1,1,1)
 const mat=(color,options={})=>new T.MeshStandardMaterial({color,roughness:.62,...options})
 function mesh(group,geometry,material,x,y,z,sx=1,sy=1,sz=1){
  const m=new T.Mesh(geometry,material);m.position.set(x,y,z);m.scale.set(sx,sy,sz);group.add(m);return m
 }
 function box(g,m,x,y,z,w,h,d){return mesh(g,boxGeo,m,x,y,z,w,h,d)}
 function ell(g,m,x,y,z,w,h,d){return mesh(g,ball,m,x,y,z,w,h,d)}
 function cyl(g,m,x,y,z,r1,r2,h,angle=0){const o=mesh(g,new T.CylinderGeometry(r1,r2,h,20),m,x,y,z);o.rotation.z=angle;return o}
 function wallTexture(){
  const canvas=document.createElement('canvas');canvas.width=1024;canvas.height=384
  const c=canvas.getContext('2d');c.fillStyle='#cfbca1';c.fillRect(0,0,1024,384)
  for(let row=0;row<10;row++)for(let col=-1;col<12;col++){
   const x=col*102+(row%2)*51,y=row*40
   const shade=(row*17+col*29+900)%5
   c.fillStyle=['#a15b42','#b36b4c','#9c503c','#b97552','#985542'][shade];c.fillRect(x+2,y+2,98,36)
   c.fillStyle='#e1a18155';c.fillRect(x+5,y+4,90,3)
  }
  // An original, obviously painted perspective tunnel, not a copied cartoon asset.
  c.save();c.translate(512,384);c.beginPath();c.moveTo(-252,0);c.lineTo(-252,-165);c.bezierCurveTo(-252,-350,252,-350,252,-165);c.lineTo(252,0);c.closePath()
  c.fillStyle='#d2c4ab';c.fill();c.scale(.88,.91)
  c.beginPath();c.moveTo(-252,0);c.lineTo(-252,-165);c.bezierCurveTo(-252,-350,252,-350,252,-165);c.lineTo(252,0);c.closePath();c.clip()
  const grad=c.createLinearGradient(0,-320,0,0);grad.addColorStop(0,'#151819');grad.addColorStop(.65,'#26282b');grad.addColorStop(1,'#5d5a53');c.fillStyle=grad;c.fillRect(-260,-350,520,350)
  c.fillStyle='#a8a69b';c.beginPath();c.moveTo(-135,0);c.lineTo(-8,-152);c.lineTo(8,-152);c.lineTo(135,0);c.fill()
  c.strokeStyle='#d8c367';c.lineWidth=5;c.beginPath();c.moveTo(0,0);c.lineTo(0,-62);c.stroke();c.restore()
  c.font='bold 34px Arial';c.textAlign='center';c.fillStyle='#f1e3c8';c.fillText('SHORTCUT',512,48)
  const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;return tex
 }
 // Small articulated original actors, animated deterministically in local space.
 function animal(g,kind,i){
  const a=new T.Group();g.add(a)
  const sheep=kind==='sheep',coat=mat(sheep?[0xe6e1d3,0xc5bfab,0xf4eee1][i%3]:[0x94613b,0x432b21,0xc69b68][i%3]),face=mat(sheep?0x44413b:0x4b3226),feet=mat(0x302c28)
  if(sheep){
   ell(a,coat,0,.69,0,.65,.48,.39)
   for(let j=0;j<12;j++){const theta=j*2.4;ell(a,coat,.39*Math.cos(theta),.68+.26*Math.sin(theta),.28*Math.sin(theta*2),.27,.24,.24)}
   ell(a,face,.59,.81,0,.26,.30,.22)
   for(const z of [-.22,.22])ell(a,face,.56,.91,z,.16,.075,.17)
  }else{
   ell(a,coat,0,.53,0,.54,.26,.23);ell(a,coat,.46,.74,0,.24,.24,.19);ell(a,face,.66,.67,0,.22,.12,.14)
   for(const z of [-.16,.16])ell(a,face,.42,.67,z,.13,.23,.08)
   const tail=ell(a,coat,-.61,.72,0,.32,.075,.075);tail.rotation.z=-.64;a.tail=tail
  }
  const legs=[]
  for(const x of [-.34,.34])for(const z of [-.17,.17]){
   const l=new T.Group();a.add(l);l.position.set(x,sheep?.52:.42,z)
   cyl(l,face,0,-.17,0,.075,.055,.39);ell(l,feet,.035,-.36,0,.11,.075,.085);legs.push(l)
  }
  a.legs=legs;return a
 }
 function human(g){
  const a=new T.Group();g.add(a)
  const shirt=mat(0x527a88),denim=mat(0x304f63),skin=mat(0xd4a47c),boot=mat(0x493020),straw=mat(0xc8ab61)
  const torso=ell(a,shirt,0,.95,0,.25,.39,.19);const head=ell(a,skin,0,1.40,0,.155,.20,.15)
  cyl(a,straw,0,1.56,0,.24,.25,.06);cyl(a,straw,0,1.65,0,.16,.18,.17)
  const arms=[],legs=[]
  for(const z of [-.19,.19]){
   const arm=new T.Group();a.add(arm);arm.position.set(0,1.15,z);cyl(arm,shirt,.02,-.16,0,.085,.075,.32);ell(arm,skin,.04,-.35,0,.08,.11,.08);arms.push(arm)
   const leg=new T.Group();a.add(leg);leg.position.set(0,.68,z*.63);cyl(leg,denim,0,-.21,0,.10,.075,.43);box(leg,boot,.08,-.50,0,.26,.17,.16);legs.push(leg)
  }
  a.arms=arms;a.legs=legs;return a
 }
 function strideActor(a,t,speed=1){for(const [i,l] of a.legs.entries())l.rotation.z=Math.sin(t*9+i*Math.PI*.73)*.62*speed}
 function build(key){
  const g=new T.Group(),dark=mat(0x1a1a20),metal=mat(0xb6bec2,{metalness:.62,roughness:.36}),red=mat(0x9b2427)
  let flame=[],smoke=[],keys=[],actors=[],attendant=null,handle=null,pail=null,beam=null,lights=[],carrot=null
  if(key==='marbles'){
   // Instancing keeps the hundreds of glassy marbles inexpensive.
   const n=320,inst=new T.InstancedMesh(ball,mat(0xffffff,{roughness:.18,metalness:.25}),n),o=new T.Object3D(),rng=chaosRng(7832)
   const palette=[0x285db9,0xe9bbe4,0xd32a43,0x22a48d,0xf5cb41,0xcde2f6],color=new T.Color()
   for(let i=0;i<n;i++){
    const rr=.10+rng()*.12;o.position.set(rng()*26,rr+.03,(rng()-.5)*12.7);o.scale.setScalar(rr);o.updateMatrix();inst.setMatrixAt(i,o.matrix);color.setHex(palette[i%palette.length]);inst.setColorAt(i,color)
   }
   g.add(inst)
   // A small spill bin explains the marbles and makes the hazard legible.
   const bin=box(g,red,-.8,.38,-6.5,1.2,.72,.85);bin.rotation.z=-.55
  }else if(key==='wall'){
   const tex=wallTexture(),face=mat(0xffffff,{map:tex}),brick=mat(0x92593f)
   mesh(g,new T.BoxGeometry(.55,4.8,14),[face,face,brick,brick,brick,brick],0,2.4,0)
   box(g,brick,0,4.77,0,.76,.20,14.2)
  }else if(key==='rockets'){
   for(const side of [-1,1]){
    const p=new T.Group();p.position.z=side*.72;g.add(p)
    cyl(p,metal,0,0,0,.25,.25,1.2,Math.PI/2)
    cyl(p,red,.81,0,0,0,.25,.53,-Math.PI/2)
    cyl(p,dark,-.68,0,0,.20,.29,.22,Math.PI/2)
    for(const x of [-.35,.33])cyl(p,dark,x,0,0,.265,.265,.095,Math.PI/2)
    box(p,red,-.52,-.24,side*.14,.30,.39,.09)
    for(const [c,opacity,n] of [[0xf26913,.93,1],[0xffdc50,.98,.6]]){
     const o=mesh(p,new T.ConeGeometry(.22*n,1.15*n,18),new T.MeshBasicMaterial({color:c,transparent:true,opacity,depthWrite:false}),-1.24,0,0);o.rotation.z=Math.PI/2;flame.push(o)
    }
    for(let i=0;i<7;i++){const o=ell(p,new T.MeshStandardMaterial({color:0xb0b5c0,transparent:true,opacity:.19,depthWrite:false}),-1.5-i*.37,0,0,.23,.23,.23);smoke.push(o)}
   }
   box(g,dark,0,.03,0,.23,.10,1.5)
  }else if(key==='boot'){
   const leather=mat(0x57321f),sole=mat(0x272226),trim=mat(0xa6794b)
   ell(g,leather,.51,.82,0,1.65,.67,.74);box(g,sole,.37,.30,0,3.05,.24,1.48);box(g,sole,-.65,.10,0,.85,.28,1.46)
   ell(g,leather,-.67,2.08,0,.72,1.65,.73);cyl(g,trim,-.67,3.35,0,.74,.74,.25)
   for(let i=0;i<5;i++){const lace=box(g,trim,-.05,1.45+i*.30,0,.11,.10,1.06);lace.rotation.x=(i%2?.14:-.14)}
   cyl(g,mat(0xd5d8cf),-.67,4.10,0,.60,.6,1.45)
   // Rebase the model on the top of the shaft for a proper swinging leg.
   for(const part of g.children){part.position.x+=.67;part.position.y-=4.10}
  }else if(key==='piano'){
   const wood=mat(0x271b1a,{roughness:.36}),polish=mat(0x442b24,{roughness:.29}),white=mat(0xf6f1df)
   // Upright piano with recognisable keyboard, brass pedals, legs and lid.
   box(g,wood,0,1.04,0,1.16,1.53,2.55);box(g,polish,.04,1.83,0,1.30,.17,2.69)
   box(g,polish,.70,.91,0,.52,.23,2.63)
   for(let i=0;i<21;i++){const z=(i-10)*.115;box(g,white,.86,1.045,z,.31,.058,.106);if(![2,6].includes(i%7))box(g,dark,.77,1.10,z+.055,.19,.053,.05)}
   for(const side of [-1,1]){box(g,wood,.72,.42,side*1.1,.22,.76,.22);box(g,wood,-.42,.26,side*1.05,.22,.51,.22)}
   for(let i=0;i<3;i++)box(g,mat(0xcda759,{metalness:.55}),.59,.15,(i-1)*.18,.21,.06,.085)
   for(let i=0;i<12;i++){const k=box(g,i%3?white:dark,0,0,0,.25,.06,.12);k.visible=false;keys.push(k)}
  }else if(key==='ufo'){
   const alloy=mat(0x92aeb5,{metalness:.72,roughness:.25}),glass=mat(0x7cb8c7,{metalness:.35,roughness:.17})
   ell(g,alloy,0,0,0,3.6,.60,3.6);ell(g,alloy,0,-.32,0,2.4,.55,2.4);ell(g,glass,0,.57,0,1.5,1.12,1.5)
   for(let i=0;i<12;i++){const a=i*Math.PI/6;lights.push(ell(g,new T.MeshBasicMaterial({color:i%2?0x91ff8c:0x74dfff}),3.12*Math.cos(a),-.15,3.12*Math.sin(a),.25,.16,.25))}
   beam=mesh(g,new T.CylinderGeometry(.35,2.3,1,32,1,true),new T.MeshBasicMaterial({color:0x8bffd0,transparent:true,opacity:.19,depthWrite:false,side:T.DoubleSide}),0,-5,0,1,10,1)
   ell(g,new T.MeshBasicMaterial({color:0xc3ffe2}),0,-.78,0,.65,.1,.65)
  }else if(key==='milk'){
   attendant=human(g)
   pail=new T.Group();g.add(pail)
   cyl(pail,metal,0,.23,0,.25,.18,.43)
   cyl(pail,mat(0xeae8dd),0,.448,0,.22,.22,.035)
   handle=mesh(pail,new T.TorusGeometry(.25,.023,6,16,Math.PI),metal,0,.42,0);handle.rotation.y=Math.PI/2
   box(g,mat(0x73543d),-.18,.23,1.0,.42,.10,.39);for(const x of [-.35,0])for(const z of [.84,1.16])box(g,mat(0x73543d),x,.12,z,.065,.24,.065)
  }else if(key==='sheep'){
   for(let i=0;i<9;i++)actors.push(animal(g,'sheep',i))
   attendant=human(g)
   const stick=cyl(attendant,mat(0x664b2b),.38,.56,.24,.025,.035,1.25,.20)
  }else if(key==='carrot'){
   cyl(g,mat(0x684d32),.88,.03,0,.035,.045,2.1,Math.PI/2)
   cyl(g,dark,1.90,-.40,0,.013,.013,.82)
   carrot=new T.Group();g.add(carrot);carrot.position.set(1.90,-.89,0)
   const root=mesh(carrot,new T.ConeGeometry(.13,.48,16),mat(0xf68a1f),0,0,0);root.rotation.z=Math.PI
   for(let i=0;i<4;i++){const leaf=ell(carrot,mat(0x4c922d),0,.27,0,.035,.16,.045);leaf.rotation.z=(i-1.5)*.5;leaf.rotation.x=(i-1.5)*.4}
  }else if(key==='hounds'){
   for(let i=0;i<3;i++)actors.push(animal(g,'hound',i))
  }else if(key==='sinkhole'){
   const soil=mat(0x6a4830),edge=mat(0x9c754d),shadow=new T.MeshBasicMaterial({color:0x191817})
   // An irregular dark excavation decal and a raised fractured rim make the
   // obstacle read as a hole without changing the shared ground mesh.
   ell(g,shadow,0,.045,0,6.5,.025,5.1)
   ell(g,mat(0x413328),0,.051,0,5.6,.029,4.15)
   ell(g,shadow,0,.078,0,4.8,.025,3.8)
   for(let i=0;i<30;i++){const a=i*2*Math.PI/30,r=.9+.09*Math.sin(i*2.9);const rock=ell(g,i%2?soil:edge,6.4*r*Math.cos(a),.12,4.95*r*Math.sin(a),.7+.2*Math.sin(i*3),.20+.13*Math.sin(i*4)**2,.5);rock.rotation.y=-a}
   for(let i=0;i<12;i++){const a=i*2.4;const rock=box(g,edge,6.1*Math.cos(a),.25,5.0*Math.sin(a),.52,.31,.31);rock.rotation.set(i,2*i,.4*i);keys.push(rock)}
  }else if(key==='loop'){
   const steel=mat(0x788e95,{metalness:.48}),lane=mat(0x68533b),rail=mat(0xc6c8c4)
   // The bottom tangent is aligned with the selected racer's track lane.
   for(const side of [-1,1])mesh(g,new T.TorusGeometry(3.5,.13,10,72),steel,0,3.5,side*.87)
   for(let i=0;i<44;i++){const a=2*Math.PI*i/44,b=box(g,i%3?lane:rail,3.5*Math.sin(a),3.5*(1-Math.cos(a)),0,.53,.12,1.85);b.rotation.z=a}
   for(const side of [-1,1]){box(g,steel,-.25,.17,side*1.1,5.7,.30,.17);const brace=box(g,steel,-2.0,1.42,side*1.05,.13,2.9,.15);brace.rotation.z=-.47}
  }else if(key==='hat'){
   const silk=mat(0x20212b,{roughness:.85}),band=mat(0xb52d38,{roughness:.78})
   cyl(g,silk,0,.05,0,.50,.50,.09)
   cyl(g,silk,0,.46,0,.31,.27,.79)
   cyl(g,band,0,.18,0,.29,.29,.17)
   cyl(g,silk,0,.86,0,.34,.34,.075)
  }
  scene.add(g);g.visible=false;return {g,flame,smoke,keys,actors,attendant,handle,pail,beam,lights,carrot}
 }
 function place(group,m,lane,height=0){const [x,z,yaw]=track(m,lane);group.position.set(x,height,z);group.rotation.set(0,yaw,0)}
 const v=new T.Vector3(),q=new T.Quaternion(),offset=new T.Vector3()
 return {draw(recording,t,frame,variants){
  for(const p of cache.values())p.g.visible=false
  for(const e of activeChaos(recording,t)){
   let p=cache.get(e.key);if(!p){p=build(e.key);cache.set(e.key,p)}
   const {g}=p,age=t-e.start,h=e.target===null?null:frame[e.target],n=e.target===null?null:variants[e.target]
   if(h&&(h.state==='Finished'||h.state==='Retired'))continue
   g.visible=true;g.scale.setScalar(1)
   if(e.key==='marbles'){place(g,e.x,0,-.35*(1-motionEase(0,.9,age)))}
   else if(e.key==='wall'){
    place(g,e.x,0,-5*(1-motionEase(0,1.2,age)))
    if(e.end-t<.65)g.position.y-=5*motionEase(0,.65,.65-(e.end-t))
   }else if(e.key==='rockets'){
    if(!n?.root.visible){g.visible=false;continue}
    n.saddle.getWorldPosition(v);n.root.getWorldQuaternion(q);g.position.copy(v).add(offset.set(-.53,-.48,0).applyQuaternion(q));g.quaternion.copy(q)
    if(field[e.target].species==='rhino'||field[e.target].species==='cow')g.scale.z=1.28
    const power=t<e.impact?0:e.outcome==='Sputtering engine'?(Math.sin(age*24)>.2?.45:0):e.outcome==='Erratic thrust'?.65+.35*Math.sin(age*19):1
    for(const [i,f] of p.flame.entries()){f.visible=power>.03;f.scale.set(.85,.45+power*1.35+.16*Math.sin(age*36+i),.85)}
    for(const [i,o] of p.smoke.entries()){o.visible=age>.6;o.position.y=.10*Math.sin(i*.9+age*4);o.scale.setScalar(.17+i%7*.048+Math.sin(age*3+i)*.04)}
   }else if(e.key==='boot'){
    const kick=bootKickPose(e,t,h)
    place(g,kick.m,kick.lane,kick.height);g.rotation.order='YXZ';g.rotation.z=kick.angle
    g.scale.setScalar(kick.scale)
   }else if(e.key==='piano'){
    const u=clamp(age/1.4,0,1),after=Math.max(0,t-e.impact),dodge=e.outcome==='Narrow escape'?1.9:e.outcome==='Glancing blow'?.85:0
    const impactX=e.impactX??h.x,impactLane=e.impactLane??h.y
    place(g,(t<e.impact?h.x:impactX)-1.7,(t<e.impact?h.y:impactLane)+dodge,12*(1-u*u)+Math.max(0,1.25*Math.sin(after*7)*Math.exp(-after*2.8)))
    g.rotation.z=after>0?-.15*Math.sin(after*8)*Math.exp(-after):.06*Math.sin(age*4)
    for(const [i,k] of p.keys.entries()){k.visible=after>0&&after<1.4;k.position.set(Math.sin(i*2.9)*after*2,Math.max(0,1.4+after*(2+i%3)-after*after*4),Math.cos(i*2.9)*after*2);k.rotation.set(after*4+i,after*5,0)}
   }else if(e.key==='ufo'){
    const hold=e.outcome==='Rejected specimen'?2.9:e.outcome==='Alien turbo charge'?4.2:5.6
    const after=t-e.impact,exit=motionEase(hold,hold+1.65,after)
    place(g,h.x-1.85,h.y,11.5+12*(1-motionEase(0,1.4,age))+exit*21)
    g.rotateY(age*.65);p.beam.visible=age>.6&&after<hold+.1
    p.beam.scale.y=Math.max(.01,g.position.y-.6);p.beam.position.y=-p.beam.scale.y/2-.45
    p.beam.material.opacity=.12+.10*Math.sin(age*7)**2
    for(const [i,l] of p.lights.entries())l.scale.set(.20+.08*Math.sin(age*9+i)**2,.16,.20+.08*Math.sin(age*9+i)**2)
   }else if(e.key==='milk'){
    const after=t-e.impact,hold=e.outcome==='Interrupted milking'?2.6:e.outcome==='Full milk pail'?5.1:4
    const entering=motionEase(0,2.1,age),leaving=motionEase(hold,hold+2,after)
    const side=(e.impactLane??h.y)>0?-1:1
    place(g,after<0?h.x-2.25:(e.impactX??h.x)-2.25,after<0?h.y:e.impactLane??h.y)
    g.scale.z=side
    const a=p.attendant;a.position.set(-.13,.04,1.0+(1-entering)*4+leaving*4);a.rotation.y=Math.PI/2
    const seated=motionEase(0,.25,after)*(1-motionEase(hold-.2,hold+.3,after))
    a.position.y=-.27*seated
    for(const [i,l] of a.legs.entries())l.rotation.z=seated*(-1.0)+(1-seated)*.54*Math.sin(age*10+i*Math.PI)
    for(const [i,l] of a.arms.entries())l.rotation.z=seated*(1.2+.30*Math.sin(age*11+i*Math.PI))
    p.pail.position.set(.44,.02,.62+leaving*4);p.handle.rotation.z=leaving*.7
   }else if(e.key==='sheep'){
    place(g,e.x,0)
    for(const [i,a] of p.actors.entries()){
     const progress=motionEase(.4+i*.32,10+i*.32,age)
     a.position.set((i%3-1)*1.1,.03,10.5-progress*21+Math.floor(i/3)*.95)
     a.rotation.y=Math.PI/2;strideActor(a,age+i*.22,progress>0&&progress<1?1:0)
    }
    p.attendant.position.set(-1.2,0,14-24*motionEase(1.6,13.2,age));p.attendant.rotation.y=Math.PI/2;strideActor(p.attendant,age,.8)
   }else if(e.key==='carrot'){
    if(!n?.root.visible){g.visible=false;continue}
    n.saddle.getWorldPosition(v);n.root.getWorldQuaternion(q);g.position.copy(v).add(offset.set(.24,.42,.08).applyQuaternion(q));g.quaternion.copy(q)
    g.rotateZ(.11*Math.sin(age*5));p.carrot.rotation.z=.38*Math.sin(age*8)
    p.carrot.visible=!(e.outcome==='Carrot acquired'&&t>e.impact+2)
   }else if(e.key==='hounds'){
    place(g,h.x-2,h.y)
    const fading=motionEase(e.outcome==='Hounds give up'?3.4:6.4,8,age)
    for(const [i,a] of p.actors.entries()){
     a.position.set(-2.5-i*1.3-6*fading,.06+.065*Math.sin(age*16+i),((i%3)-1)*.84+Math.sin(age*4+i)*.25)
     a.rotation.y=.13*Math.sin(age*5+i);strideActor(a,age*1.6+i,.95)
     a.tail.rotation.z=-.55+.24*Math.sin(age*14+i)
    }
   }else if(e.key==='sinkhole'){
    place(g,e.x+3,0);const opening=motionEase(0,1.3,age)
    g.scale.set(Math.max(.01,opening),1,Math.max(.01,opening))
    // Falling racers kick loose a second flurry of turf and stones.
    const fallTimes=Object.values(e.contacts).map(c=>c.fallTime).filter(Number.isFinite)
    const recent=fallTimes.filter(a=>a<=t&&t-a<1.2).at(-1)
    const burst=recent===undefined?age:t-recent
    for(const [i,k] of p.keys.entries()){
     const a=i*2.4,b=Math.max(0,burst*(1.7+i%3*.25)-burst*burst*2)
     k.position.set((6.1+b*.9)*Math.cos(a),.25+b,(5+b*.5)*Math.sin(a))
     k.rotation.set(i+b*2,2*i,.4*i+b*2)
    }
   }else if(e.key==='loop'){
    place(g,(e.impactX??h.x)-1.85,e.impactLane??h.y)
    const opening=motionEase(0,1.1,age),closing=motionEase(6.6,8,age);g.position.y=-7*(1-opening+closing)
   }else if(e.key==='hat'){
    const head=n?.jockey?.bones?.Head||n?.jockey?.helmet
    if(!head||h.riderBlend>.5){g.visible=false;continue}
    head.getWorldPosition(v);head.getWorldQuaternion(q)
    const rest=n.jockey.rest?.Head?.q;if(rest)q.multiply(rest.clone().invert())
    g.position.copy(v).add(offset.set(0,.20,0).applyQuaternion(q));g.quaternion.copy(q);g.scale.setScalar(.8+.2*motionEase(0,.25,age))
   }
  }
 }}
}
