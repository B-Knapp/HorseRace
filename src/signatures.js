// Costume actions are selected separately from the unrestricted stunt pool.
const signatures=Object.create(null)
for(const [costume,ids,titles] of [
 ['hat','1.1 1.2 1.3 1.4','Viennese Waltz|Gentleman’s Stroll|Curtain Call|High Society'],
 ['zorro','2.1','Duelling Zorros'],
 ['police','3.1','Traffic Patrol'],
 ['pair1','4.1 4.4','Peg Leg|Hoist the Colours'],
 ['pair2','5.1 5.2','Following Clues|Surveillance'],
 ['pair3','6.1 6.3','Walk Like an Egyptian|Mummy Shuffle'],
 ['pair4','7.1 7.4','Royal Wave|Royal Etiquette'],
 ['pair5','8.1 8.2 8.3 8.4','Saturday Night Fever|The Travolta|Soul Train|Disco Floor'],
 ['pair7','9.1 9.2','Biplane|Barrel Roll'],
 ['pair8','10.1 10.2','Through the Hoop|Lion Tamer'],
 ['pair9','11.1 11.2 11.3 11.4','Pancake Flip|Rolling Pin|Soup Service|Kitchen Rush'],
 ['pair10','12.1 12.2 12.3 12.4','Rodeo Buck|Lasso Trick|Line Dance|Cowboy Showdown'],
 ['pair11','13.1 13.2 13.3 13.4','Guitar Gallop|Trumpet Trot|Sombrero Dance|Maraca Marathon'],
 ['pair15','14.1 14.2','Longship|Horn Charge']
])ids.split(' ').forEach((key,i)=>{
 const period=({'3.1':2.36,'8.1':1.775,'8.4':1.775,'10.2':1.775,'1.1':3.55,'2.1':1.775,'1.3':2.36,'7.4':3.55,'9.2':3.55,'10.1':2.36,'8.2':3.55,'13.3':3.55,'14.1':1.68})[key]||1.08
 const high=['9.2','12.2','14.1','4.4','11.2','10.1','12.1'].includes(key)
 signatures[key]=[key+' · '+titles.split('|')[i],2/period,2,.1,high?2.13:1.91,key==="10.1"?5.91:high?5.27:4.59,
 (['1.1','2.1','10.1','10.2','14.1','1.4','13.2','14.2','12.1','5.1','11.1','11.3','11.4','4.4','9.1','9.2'].includes(key)?.38:1.03),costume]
})
function signaturePose(T,sample,legs){
 const {sin,cos,PI}=Math,{key:k,phase:p,t}=sample,V=(...v)=>new T.Vector3(...v)
 const a=p*2*PI,u=sin(a),v=cos(a),beat=cos(2*a),wave=sin(2*a)
 const ramp=(l,h)=>motionEase(l,h,p),pulse=(l,h)=>ramp(l,h)*(1-ramp(1-h,1-l))
 const dance=['1.1','13.3'].includes(k),step=dance?3*a:a
 const q={x:-.3,y:1.27+.047*cos(2*step),z:.073*sin(step),pitch:1.22,roll:.054*sin(step),turn:0,partner:null,heading:0}
 const side=['1.2','5.2','8.3','12.3'].includes(k)
 if(side){q.z-=.55;q.partner=V(.04,.59+.05*beat,.62)}
 if(k==='1.1'||k==='13.3'){
  const angle=2*PI*(Math.floor(Math.max(0,t-2.45)/3.55)+motionEase(0,3.55,Math.max(0,t-2.45)%3.55)),rad=k==='1.1'?.84:1.19
  q.turn=angle;q.x=-rad*cos(angle);q.z=rad*sin(angle)
  q.partner=V(rad*cos(angle),.67+.046*cos(6*a),-rad*sin(angle));q.heading=angle+PI
  if(k==='13.3'){q.y+=.12;q.partner.y+=.12}
 }
 if(k==='2.1'){q.x=-1.48+.25*u;q.partner=V(1.12+.25*u,.59+.05*beat,.08);q.heading=PI;q.pitch=1.09+.13*v}
 if(k==='5.2'){
  const bob=.035*beat
  q.pitch=.14;q.y=.99+bob;q.x=-1.25;q.z=-.46;q.roll=0
  q.partner=V(.49,.64+bob,.46);q.eyeLine=1.39+bob
 }
 if(k==='4.1'){q.roll=.19*u;q.y+=.11*u;q.pitch+=.06*v}
 if(k==='4.4'){q.pitch=0;q.bow=0}
 if(k==='1.3'||k==='7.4'){
  q.bow=k==='7.4'?pulse(.09,.38):pulse(.16,.41)
  q.pitch=1.36-.98*q.bow;q.y=1.31-.15*q.bow;q.z=q.roll=0
 }
 if(['5.1','9.1','9.2','10.1','12.1'].includes(k)){
  const bow=k==='5.1'?.53+.09*u:0
  q.bow=bow;q.x=-.55;q.pitch=-.39*bow;q.y=1.37+.035*beat;q.roll=.023*u
  if(k[0]==='9'){
   q.lift=(k==='9.2'?1.48:.93)+.065*u
   q.y+=q.lift;q.roll=k==='9.2'?2*PI*ramp(.26,.74):.22*u
   q.pitch=.05*v
  }
  if(k==='10.1'){
   const jump=pulse(.14,.48)
   q.x=-.64-1.77*u;q.lift=.69*jump;q.y+=q.lift;q.pitch=-.29*wave*jump;q.roll=q.z=0
   // Swing the ring out alongside the lane for the return stroke.
   q.ringAngle=PI*(1-pulse(.035,.21))
   q.partner=V(0,.62,1.44);q.heading=PI/2-q.ringAngle
   q.rimPoint=(x,y,z)=>V(x,y,z-1.11).applyAxisAngle(V(0,1,0),-q.ringAngle).add(V(0,1.87,1.11))
   q.hoop=q.rimPoint(0,0,0)
  }
  if(k==='12.1'){q.pitch=.51*u;q.y+=.64*Math.max(0,-u)+.18*v*v}
 }
 if(k==='6.1'){q.turn=1.49;q.roll=.035*v;q.x+=.12*u;q.pitch=1.38}
 if(k==='6.3'){q.pitch=1.09+.025*beat;q.roll=.085*u}
 if(k==='8.1'||k==='8.4'){q.turn=.23*wave;q.z=.25*v;q.roll=-.15*v;q.y+=.075*beat+(k==='8.4'?.15:0);q.pitch+=.1*u}
 if(k==='8.2'){q.turn=2*PI*ramp(.32,.68);q.roll=.16*wave;q.y+=.14*pulse(.28,.46)-.07*wave*wave}
 if(k==='8.3'){q.y-=.2*u*u;q.partner.y-=.17*u*u}
 if(k==='10.2'){
  q.strike=ramp(.28,.43)*(1-ramp(.49,.82))
  q.partner=V(1.43+.16*q.strike,1.11,.04);q.heading=PI
  q.x=-1.17+.62*q.strike;q.pitch=1.19-.76*q.strike;q.y+=.24*q.strike
 }

 if(k==='11.2'){q.y+=.73;q.x+=.085*u}
 if(k==='12.3'){q.z+=.21*v;q.partner.z+=.21*v}
 if(k==='12.4'){q.y-=.17;q.roll=.21*u;q.z=.15*u}
 if(k==='14.1'){q.x=.14;q.y=1.04;q.pitch=1.28+.23*u;q.partner=V(-.92,1.06,0)}
 const dir=new T.Quaternion().setFromEuler(new T.Euler(q.roll,q.turn,0,'YXZ'))
 q.orientation=dir.clone().multiply(new T.Quaternion().setFromAxisAngle(V(0,0,1),q.pitch))
 q.point=(x,y,z)=>V(x,y,z).applyQuaternion(dir).add(V(q.x,q.y,q.z))
 q.step=step;q.hands=[]
 for(const [i,l] of legs.entries()){
  const s=l.side,b=step+i*PI,h=sin(b),c=cos(b),f=labFoot(step/(2*PI)+i*.5,k==='6.3'?.84:2,k==='1.4'||k==='13.2'?.56:.3,.46)
  const kick=['12.3','13.3','8.2'].includes(k)?Math.max(0,-h)**3:0
  l.hind=V(q.x+.15+f.x+.44*kick,.134+f.y+.34*kick,q.z+s*.21)
  if(dance||k==='6.1')l.hind=q.point(.15+f.x,.14+f.y+.29*kick-q.y+(k==='13.3'?.12:0),s*(.19+.28*h))
  if(k==='6.1'){
   // Lift the thigh, kick sideways, then stamp on alternating beats.
   const lift=Math.max(0,h),kick=lift*lift*(1-c)*.85
   l.march=lift;l.kick=kick
   l.hind=q.point(.12+.24*c,.14+.68*lift-q.y,s*(.26+.54*kick))
   l.hind.y=.14+.68*lift
  }
  if(['8.1','8.4','8.2'].includes(k))l.hind=q.point(.16+.12*h,.14+(k==='8.4'?.15:0)-q.y+.22*Math.max(0,-s*v)**2,s*(.32+.16*Math.max(0,-s*v)))
  if(k==='1.3'||k==='7.4')l.hind=V(q.x+.1,.14,s*.26)
  if(k==='4.1'&&i)l.hind.y+=.68
  if(k==='11.2')l.hind=V(.12*h,.87+.21*f.y,s*.23)
  if(k==='14.1')l.hind=V(.89,.62,s*.36)
  let hand=[.84,.53+.17*h,.36*s],wrist=[.22,.17+.12*h,s*.27]
  if(q.bow!=null&&!['1.3','7.4','4.4'].includes(k)){
   const fold=q.lift||0
   l.hind=q.point(.03+.38*h,-1.23+f.y+.34*fold,s*.19)
   hand=[1.16+.32*c,-1.22+f.y+.46*fold+.42*q.bow,s*.21]
   if(k[0]!=='9'&&k!=='10.1'){
    l.hind=V(q.x+.02+.36*h,.14+f.y+.75*Math.max(0,-u)*(k==='12.1'),s*.21)
    l.front=V(q.x+1.18+.29*c,.14+f.y*(1-q.bow)+.73*Math.max(0,u)*(k==='12.1'),s*.23)
   }
   if(k==='12.1'){l.hind.x-=.5*Math.max(0,-u);l.front.y+=.46*Math.max(0,u);wrist=i?[.12,.94,.35]:wrist}
  }
  switch(k){
   case '1.1':hand=[1.23,-.03+.13*s,.27*s];break
   case '1.2':hand=i?[.59,-.15,.46]:[-.55,.22,.06];wrist=[-.24,.03,s*.07];break
   case '1.3':case '7.4':hand=i?[.86,.46+.45*q.bow,.33]:[.62+.44*q.bow,.41,-.04];break
   case '1.4':case '14.2':hand=i?[1.12-.19*v,1.1+.49*v,.29]:k==='14.2'?[-.33,.44,-.45]:[-.48,.25,-.04];break
   case '2.1':hand=i?[.96+.2*v,.65+.16*u,.29]:[-.55,.86,-.56];wrist=i?[.53,.54-.13*u,.25]:[-.37,.42,-.34];break
   case '3.1':{
    const stop=(1+s*Math.tanh(4*u))/2
    hand=[.98-.59*stop,.64+.91*stop+.21*wave*(1-stop),s*(.7+.47*v*(1-stop))]
    wrist=[.37,.29+.44*stop,s*.36];break
   }
   case '4.4':wrist=[.08,.44+.25*h,s*.21];break
   case '5.1':if(i)l.front=V(1.13+.09*u,.42,.42);break
   case '5.2':hand=[1.76,-.09,s*.41];wrist=[.44,.36,s*.34];break
   case '6.1':hand=[.35,.82+s*.39+.055*beat,s*.99];break
   case '6.3':hand=[1.36,.72+.04*h,.26*s];break
   case '7.1':hand=i?[.54,1.52,.61+.23*wave]:hand;wrist=i?[.16,.94,.34+.2*wave]:wrist;break
   case '8.1':case '8.2':case '8.4':{
    const point=.5+.5*Math.tanh(2.7*(k==='8.2'?beat:v))
    hand=i?[.73-.42*point,.06+1.62*point,-.42+1.35*point]:[.31,.16,-.45]
    wrist=i?[.34,.01+.71*point,-.19+.68*point]:[.16,.18,-.34];break
   }
   case '9.1':case '9.2':l.hind=q.point(.35,-.45,s*.21);hand=[.79,-.46,s*.23];break
   case '8.3':case '12.3':case '13.3':hand=[.64+.41*c,.54+.46*h,.66*s];wrist=[.31+.23*c,.32+.36*h,.34*s];break
   case '10.1':{
    const tuck=pulse(.13,.4)
    l.hind.lerp(q.point(.31,-.58,s*.2),tuck)
    hand=[1.16+.29*c-.42*tuck,-1.22+f.y*(1-tuck)+.68*tuck,s*.21]
    wrist=[.4,.64+s*.32,s*.09];break
   }
   case '10.2':hand=[.6+1.02*q.strike,.95+.34*s*wave-.62*q.strike,s*(.55-.29*q.strike)];wrist=[.45,.52+.31*h,.25*s];break

   case '11.1':hand=i?[.93,.67+.18*wave,.4]:hand;wrist=[.55,.38+.1*u,.29*s];break
   case '11.3':hand=[1.17,.64,.51*s-.28];wrist=[.52,.51+.1*v,.22*s];break
   case '11.4':hand=i?[1,.96+.08*sin(4*a),.24*cos(4*a)]:[.91,.45,-.28];break
   case '12.2':if(i)hand=[.72,1.61,.53];break
   case '12.4':hand=[.26,.28,.49*s];break
   case '13.1':hand=[.63,.89-.3*s+(i?.14*wave:0),.67*s];wrist=[.36,.71,s*.12];break
   case '13.2':hand=[1.12+s*.19,1.44+.09*v,.18*s];break
   case '13.4':hand=[.73,.86+.37*h,.56*s];break
   case '14.1':hand=[.67+.33*u,.32+.13*v,.62*s];wrist=[.32+.17*u,.26+.11*v,.38*s];break
  }
  l.front??=q.point(...hand);q.hands.push(V(...wrist))
 }
 return q
}
function signatureRider(T,q,m,rider,root,legs){
 const {sin,cos,PI}=Math,{partner,heading,step,key:k,amount:w}=q
 const V=(...p)=>new T.Vector3(...p)
 if(!partner){
  const lean=k==='1.3'||k==='7.4'?1.52-.54*q.bow:k==='4.4'?.25:q.pitch>.8?1.52:.68+.67*(q.bow||0)
  m.lean=motionMix(m.lean,lean,w)
  m.headPitch=motionMix(m.headPitch,-.41*m.lean,w)
  m.sway*=1-w
  if(!['3.1','7.1','8.1','8.2','8.4','11.1','11.3','12.1','13.1','1.3','4.4'].includes(k))return
 }else{
  const arc=sin(PI*w)
  rider.position.lerp(root.localToWorld(partner.clone().add(V(0,.08,0))),w)
  rider.position.add(V(0,.59*arc,.85*arc).applyQuaternion(root.getWorldQuaternion(new T.Quaternion())))
  rider.quaternion.slerp(root.getWorldQuaternion(new T.Quaternion()).multiply(new T.Quaternion().setFromAxisAngle(V(0,1,0),heading)),w)
 }
 rider.updateMatrixWorld(true)
 const rel=p=>rider.worldToLocal(root.localToWorld(p.clone())).toArray()
 m.mountPose={weight:w,lean:partner?k==='14.1'?.18+.25*sin(step):.09:m.lean,headPitch:partner?-.08:m.headPitch,roll:.062*sin(step),target:s=>{
  const i=+(s>0),f=labFoot(step/(2*PI)+i*.5,1.12,.23,.47)
  const kick=['12.3','13.3'].includes(k)?.33*Math.max(0,-s*sin(step))**3:0
  let ankle=[f.x+kick,.11-(partner?.y??0)-.08+f.y+kick,s*.13],wrist=q.hands[i].toArray()
  if(k==='1.1')wrist=rel(legs[1-i].front)
  if(k==='10.1')wrist=rel(q.rimPoint(0,-.57+s*.22,Math.sqrt(1.11**2-(-.57+s*.22)**2)))
  if(k==='10.2')ankle=[0,-.54,s*.15]
  if(k==='13.3')ankle[1]+=.12
  if(k==='14.1')ankle=[.42,-.42,s*.18]
  if(!partner){
   ankle=[.11,-.47,s*.38]
   const arm=q.hands[i]
   wrist=arm.clone().applyAxisAngle(V(0,0,1),-q.pitch).toArray()
   if(k==='1.3'&&i)wrist=[.29+.26*q.bow,.48+.16*q.bow,.14]
   if(k==='11.3'&&!i)wrist=[.38,.34,-.65]
   if(k==='4.4')wrist=[-.12,.42+.24*s*sin(step),-.32]
  }
  return {ankle,wrist,kneePole:[.52,-.21,s*.32],elbowPole:[-.16,.15,s*.41],roll:0,rein:false,stirrup:!partner}
 }}
}
// Fixed topology per kit. Reuse the same meshes on seek, loop and replay.
function signatureRig(k,g,{T,V,bar,mesh,ring,block,group,root,local,chains,bone}){
 const {PI,sin,cos}=Math,gold=0xefba4c,red=0xb51f31,ink=0x201e29,wood=0x975025,cream=0xffedc7,steel=0xb7c6d1
 const up=V(0,1,0),pool=[],restore=[]
 let index=0
 function item(make,p){
  const o=pool[index]??=make()
  index++;o.layers.enable(1);o.position.copy(p);o.rotation.set(0,0,0);o.scale.setScalar(1);return o
 }
 const ball=(p,c,x,y=x,z=x)=>{const o=item(()=>mesh(g,new T.SphereGeometry(1,16,12),c),p);o.scale.set(x,y,z);return o}
 const box=(p,c,x,y,z)=>{const o=item(()=>block(g,c,0,0,0,1,1,1),p);o.scale.set(x,y,z);return o}
 const hoop=(p,c,r,w)=>item(()=>ring(g,c,r,w),p)
 const line=(a,b,c,r,end=r)=>{
  const d=b.clone().sub(a),o=item(()=>mesh(g,new T.CylinderGeometry(end,r,1,20),c),a.clone().lerp(b,.5))
  o.scale.y=Math.max(.0001,d.length());o.quaternion.setFromUnitVectors(up,d.normalize());return o
 }
 const shift=(p,...d)=>p.clone().add(V(...d))
 function reset(){for(const [o,p,r] of restore){o.position.copy(p);o.rotation.copy(r)}restore.length=0}
 function after(q,jockey,rider){
  index=0
  const {a,t,travel,point:P}=q,u=sin(a),v=cos(a),wave=sin(2*a)
  const hands=jockey.contacts.map(c=>root.worldToLocal(rider.localToWorld(c.grip.clone())))
  const foot=(i,front)=>local(chains[i][front].at(-1)),L=foot(0,1),R=foot(1,1),J=hands[0],muzzle=local(bone('DEF-muzzle'))
  const mid=L.clone().lerp(R,.5),plus=(...d)=>shift(R,...d)
  if(q.partner&&q.amount>.35){
   // Leave the reins looped at the saddle when the rider is on foot.
   for(const c of jockey.contacts)c.rein=false
  }
  const growth=motionEase(.97,2.24,q.age)
  g.scale.setScalar(growth);g.position.copy(mid).multiplyScalar(1-growth);g.visible=growth>.001
  switch(k){
   case '1.2':{
    const end=V(R.x+.17*v,.05+.18*Math.max(0,u),R.z)
    line(R,end,ink,.029);ball(R,gold,.074);ball(end,gold,.04);break
   }
   case '7.4':{
    for(const crown of [root.getObjectByName('pair4'),rider.getObjectByName('pair4')]){
     if(!crown)continue
     restore.push([crown,crown.position.clone(),crown.rotation.clone()])
     crown.rotation.z+=.095*sin(5*a)*q.bow
    }break
   }
   case '1.3':{
    for(const hat of [root.getObjectByName('Formal headgear')?.getObjectByName('top'),rider.getObjectByName('signatureTop')]){
     if(!hat)continue
     restore.push([hat,hat.position.clone(),hat.rotation.clone()])
     hat.position.y+=.105*q.bow;hat.rotation.z-=.56*q.bow
    }break
   }
   case '1.4':{
    line(R,plus(0,.031,0),cream,.23);line(plus(0,.031,0),plus(0,.22,0),0xffffff,.087,.151)
    line(plus(0,.21,0),plus(0,.223,0),gold,.153);ball(plus(0,.225,0),wood,.135,.009,.135)
    hoop(plus(.146,.137,0),gold,.061,.015);break
   }
   case '2.1':{
    const meet=R.clone().lerp(J,.5).add(V(.08*v,.27+.18*u,0))
    for(const [i,h] of [R,J].entries()){
     const d=meet.clone().sub(h).normalize().applyAxisAngle(V(0,0,1),.52*(i?1:-1)*Math.max(0,-u))
     line(h,h.clone().addScaledVector(d,1.19),steel,.026,.007)
     ball(h.clone().addScaledVector(d,.12),gold,.098);hoop(h,gold,.115,.016)
    }break
   }
   case '3.1':for(const [i,h] of [L,R].entries()){
    ball(h,0xffffff,.123,.132,.115)
    for(let j=0;j<4;j++)line(h,shift(h,h.y>2.3?.03:j===0?.26:.09,h.y>2.3?.23:.04,(j-1.5)*.05),0xffffff,.031)
   }break
   case '4.1':{
    const h=foot(1,0),end=shift(h,0,-.69,0)
    line(h,end,wood,.126,.052);line(h,shift(h,0,-.13,0),gold,.14);ball(end,ink,.062,.041,.062);break
   }
   case '4.4':{
    const base=local(bone('DEF-tail_01')).add(V(.15,.04,-.29))
    const top=shift(base,0,2.36,0),flag=shift(top,0,-.11-1.18*(1-motionEase(2,4.3,t)),0)
    line(top,base,wood,.044);ball(top,gold,.08)
    line(top,J,cream,.015);line(J,hands[1],cream,.016);line(hands[1],base,cream,.015)
    for(let i=0;i<18;i++)box(shift(flag,-.04-.08*i,-.41+.032*sin(a-i*.4),.092*sin(2*a-i*.39)),ink,.087,.83,.061)
    const skull=shift(flag,-.72,-.34,.129);ball(skull,cream,.19,.17,.04)
    for(const s of [-1,1]){ball(shift(skull,.073*s,0,.042),ink,.043);line(shift(skull,.23*s,-.13,.02),shift(skull,-.23*s,-.36,.02),cream,.027)}break
   }
   case '5.1':{
    const glass=shift(muzzle,.31,-.09,.31),normal=V(.67,-.67,.31).normalize()
    const edge=glass.clone().lerp(R,.58)
    line(R,edge,wood,.047,.032);ball(edge,gold,.052)
    const frame=hoop(glass,gold,.202,.022)
    frame.quaternion.setFromUnitVectors(V(0,0,1),normal)
    const lens=ball(glass,0xcbefff,.185,.185,.012);lens.quaternion.copy(frame.quaternion)
    if(!lens.material.transparent){lens.material=lens.material.clone();Object.assign(lens.material,{transparent:true,opacity:.29,depthWrite:false})}break
   }
   case '5.2':{
    const human=jockey.bones.Head?local(jockey.bones.Head):V(.49,1.34,.45)
    const seam=V(Math.max(muzzle.x+.31,local(bone('DEF-head')).x+.43,human.x+.47),1.46+.035*cos(2*a),0)
    for(const s of [-1,1]){
     const angle=-s*.22
     const y=q.eyeLine-seam.y
     const page=(z,h,w,d,c=cream,offset=0)=>{
      const pos=V(offset,h,z*s).applyAxisAngle(up,angle).add(seam)
      box(pos,c,.018,d,w).rotation.y=angle
     }
     // Leave two open windows on each leaf, with a narrow bridge.
     page(.46,(y+.98)/2,.92,.82-y)
     page(.46,(y-.98)/2,.92,.82+y)
     for(const z of [.123,.797])page(z,y,.246,.16)
     page(.46,y,.058,.16)
     page(.46,.813,.81,.077,ink,.014)
     for(let j=0;j<9;j++)for(const z of [.245,.675])
      page(z,-.82+j*.067,j%4?.36:.29,.018,0x665f50,.014)
    }break
   }
   case '6.3':{
    // Wrap around the tilted torso, then unwind a continuous linen strip.
    const body=(x,y,z)=>V(x,y,z).applyQuaternion(q.orientation).add(V(q.x,q.y,q.z))
    for(let i=0;i<11;i++){
     const band=hoop(body(.08+.092*i,.015,0),i%2?cream:0xdcc59c,.39,.06)
     band.scale.set(.89,1.09,1.22)
     band.quaternion.copy(q.orientation);band.rotateY(PI/2+.09*sin(i*2))
    }
    const strip=i=>body(.52,.02,.34).add(V(-.084*i,.085*sin(3*a-.37*i)-.011*i,.12*sin(.17*i)))
    for(let i=0;i<21;i++){
     const b=strip(i),d=strip(i+1).sub(b)
     const cloth=box(b.addScaledVector(d,.5),cream,d.length()+.012,.103,.018)
     cloth.quaternion.setFromUnitVectors(V(1,0,0),d.normalize())
    }break
   }

   case '8.4':case '13.3':{
    const disco=k==='8.4'
    line(V(0,.01,0),V(0,.13,0),ink,disco?1.23:1.91)
    if(disco)for(let x=-2;x<=2;x++)for(let z=-2;z<=2;z++){
     const tile=box(V(x*.36,.14,z*.36),0xff00ff,.339,.043,.339)
     if(!tile.material.userData.tile){tile.material=tile.material.clone();tile.material.userData.tile=true}
     tile.material.color.setHSL((t*.52+x*.19+z*.08+2)%1,.91,.53);tile.material.emissive.copy(tile.material.color).multiplyScalar(.54)
    }else{
     line(V(0,.15,0),V(0,.22,0),ink,.64);line(V(0,.21,0),V(0,.65,0),ink,.35,.17)
     hoop(V(0,.22,0),gold,.62,.035).rotation.x=PI/2;line(V(0,.23,0),V(0,.3,0),red,.36)
    }break
   }
   case '9.1':case '9.2':{
    for(const s of [-1,1]){
     for(const h of [-.19,.82]){
      const wing=ball(P(.67,h,1.15*s),red,.43,.072,1.14);wing.rotation.x=q.roll
      line(P(.34,h,.26*s),P(.34,h,2.04*s),gold,.032)
     }
     for(const x of [.49,.94])line(P(x,-.19,1.71*s),P(x,.82,1.71*s),wood,.032)
     line(P(.49,-.19,.43*s),P(.94,.82,1.71*s),steel,.011)
    }break
   }
   case '10.1':{
    const rim=hoop(q.hoop,red,1.11,.052);rim.rotation.y=PI/2-q.ringAngle
    for(let i=0;i<18;i++)ball(q.rimPoint(0,1.11*sin(i*PI/9),1.11*cos(i*PI/9)),gold,.069)
    break
   }
   case '10.2':{
    line(V(1.43,.01,0),V(1.43,.46,0),red,.62,.49)
    for(const y of [.05,.45])hoop(V(1.43,y,0),gold,y>.3?.5:.62,.044).rotation.x=PI/2
    for(let i=0;i<12;i++)ball(V(1.43+.56*cos(i*PI/6),.23,.56*sin(i*PI/6)),cream,.081)
    line(J,shift(J,-.67,.47*u,0),ink,.025);break
   }
   case '11.1':{
    const pan=plus(.67,0,0),h=Math.max(0,u)
    line(R,pan,wood,.04);line(pan,shift(pan,0,.09,0),ink,.32,.37)
    const cake=ball(shift(pan,-.61*h,.12+1.08*h,0),0xda8a31,.27,.036,.27)
    cake.rotation.z=2*PI*Math.min(.5,q.phase)*2
    line(J,shift(J,0,.03,0),cream,.29);break
   }
   case '11.2':{
    line(V(0,.37,-.84),V(0,.37,.84),0xdb944e,.36)
    line(V(0,.37,-1.24),V(0,.37,1.24),wood,.095)
    for(let i=0;i<6;i++){const angle=i*PI/3+travel/.36;line(V(.357*sin(angle),.37+.357*cos(angle),-.81),V(.357*sin(angle),.37+.357*cos(angle),.81),wood,.01)}
    break
   }
   case '11.3':case '11.4':{
    const soup=k==='11.3',pot=soup?mid:shift(L,0,0,.29),r=soup?.49:.37
    line(shift(pot,0,-.26,0),shift(pot,0,.19,0),soup?steel:0x347394,soup?r:.19,r)
    hoop(shift(pot,0,.2,0),cream,r,.026).rotation.x=PI/2
    ball(shift(pot,0,.2,0),soup?0xc55318:cream,r-.02,.033,r-.02).rotation.z=.068*wave
    const end=soup?shift(pot,.15*sin(4*a),.23,-.22+.15*cos(4*a)):shift(pot,.16*sin(4*a),.23,.17*cos(4*a))
    if(soup){
     const grip=shift(pot,-.29,.41,-.43)
     line(J,grip,wood,.03);line(grip,end,wood,.026);ball(end,wood,.06,.031,.083)
    }else line(R,end,steel,.027)
    if(!soup)for(let i=0;i<7;i++)ball(shift(end,.14*sin(i),.36*Math.max(0,sin(4*a+i)),.18*cos(i)),cream,.033)
    break
   }
   case '12.2':{
    const loop=plus(.54*u,.69,.43*v)
    hoop(loop,0xd3984b,.82,.024).rotation.set(PI/2+.13*v,0,.12*u)
    line(R,shift(loop,-.82*u,0,-.82*v),0xd3984b,.021);break
   }
   case '12.4':hoop(P(.12,.24,0),wood,.51,.061).rotation.x=PI/2;box(P(.61,.24,0),gold,.07,.19,.24);break
   case '13.1':{
    const body=P(.71,.64,.38),neck=P(.73,1.28,-.93)
    ball(body,wood,.134,.38,.43);ball(shift(body,0,.19,-.43),wood,.12,.32,.34)
    line(body,neck,ink,.073);ball(shift(body,.139,.06,-.07),ink,.021,.125,.125)
    for(let i=0;i<4;i++)line(shift(body,.156,-.079+i*.018,.24),shift(neck,.084,i*.018,0),cream,.006)
    for(let i=0;i<3;i++)ball(shift(neck,0,.07*i,-.09*i),gold,.058);break
   }
   case '13.2':{
    const tip=shift(muzzle,1.04,.05,0)
    line(muzzle,tip,gold,.038);line(shift(tip,-.39,0,0),tip,gold,.055,.24)
    hoop(tip,gold,.24,.023).rotation.y=PI/2;ball(tip,wood,.012,.204,.204)
    for(let i=0;i<3;i++)line(shift(muzzle,.32+.11*i,-.18,0),shift(muzzle,.32+.11*i,.13,0),gold,.029)
    break
   }
   case '13.4':for(const [i,h] of [L,R].entries()){
    const head=shift(h,.19+.16*sin(4*a+i*PI),.33,0)
    line(h,head,wood,.037);ball(head,i?red:0x008969,.14,.195,.14);hoop(head,gold,.137,.026).rotation.x=PI/2
   }break
   case '14.1':{
    for(let i=0;i<5;i++){
     ball(V(0,.22+.105*i,0),i%2?wood:0x71351a,1.86+.089*i,.21,.64+.052*i)
    }
    for(const s of [-1,1]){
     const rail=i=>V(2.17*sin(i*PI/24),.75+.23*(i/12)**4,s*.82*cos(i*PI/24))
     for(let i=-12;i<12;i++)line(rail(i),rail(i+1),0x582e1b,.046)
     line(V(-1.52,3.78,0),rail(s*10),cream,.013)
     line(V(-1.52,3.63,0),V(-1.52,3.63,s*1.04),wood,.042)
     for(let i=-2;i<=2;i++){
      const spot=V(.61*i,.66,s*(.85-.047*i*i))
      ball(spot,i%2?red:0x304563,.294,.294,.052);hoop(spot,gold,.28,.025);ball(spot,gold,.083)
      for(let j=0;j<8;j++)ball(shift(spot,.232*cos(j*PI/4),.232*sin(j*PI/4),s*.044),gold,.016)
     }
     for(const grip of [s>0?R:L,s>0?hands[0]:hands[1]]){
      const blade=shift(grip,-1.04*u,.13-grip.y,s*1.05)
      line(grip,blade,wood,.036);ball(blade,wood,.16,.046,.32)
     }
    }
    line(V(-2.07,.67,0),V(-2.26,1.25,0),wood,.15,.078)
    hoop(V(-2.12,1.25,0),gold,.14,.041)
    line(V(-1.52,.62,0),V(-1.52,3.89,0),wood,.048)
    for(let i=0;i<10;i++)box(V(-1.52+.12*sin(i*.32),2.91,(i-4.5)*.185),i%2?cream:red,.092,1.67,.19)
    line(V(1.65,.48,0),V(2.08,1.56,0),wood,.22,.116);ball(V(2.18,1.56,0),gold,.29,.15,.13)
    for(const s of [-1,1]){ball(V(2.18,1.61,.12*s),ink,.035);line(V(2,1.64,.08*s),V(1.88,1.93,.14*s),cream,.069,.006)}
    break
   }
   case '14.2':{
    const rim=plus(-.12,.19,0).lerp(muzzle,motionEase(.31,.94,v)),tip=plus(.91,.31+.56*v,0)
    const arc=i=>rim.clone().lerp(tip,i/12).add(V(0,-.37*sin(PI*i/12),0))
    for(let i=0;i<12;i++)line(arc(i),arc(i+1),i%4?cream:gold,.022+.019*i,.041+.019*i)
    const axis=arc(12).sub(arc(11)).normalize()
    hoop(tip,gold,.25,.024).quaternion.setFromUnitVectors(V(0,0,1),axis)
    ball(tip,ink,.225,.225,.012).quaternion.setFromUnitVectors(V(0,0,1),axis)
    break
   }
  }
 }
 return {draw(){},after,reset}
}
