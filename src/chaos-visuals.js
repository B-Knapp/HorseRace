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
 function build(key){
  const g=new T.Group(),dark=mat(0x1a1a20),metal=mat(0xb6bec2,{metalness:.62,roughness:.36}),red=mat(0x9b2427)
  let flame=[],smoke=[],keys=[]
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
  }else if(key==='piano'){
   const wood=mat(0x271b1a,{roughness:.36}),polish=mat(0x442b24,{roughness:.29}),white=mat(0xf6f1df)
   // Upright piano with recognisable keyboard, brass pedals, legs and lid.
   box(g,wood,0,1.04,0,1.16,1.53,2.55);box(g,polish,.04,1.83,0,1.30,.17,2.69)
   box(g,polish,.70,.91,0,.52,.23,2.63)
   for(let i=0;i<21;i++){const z=(i-10)*.115;box(g,white,.86,1.045,z,.31,.058,.106);if(![2,6].includes(i%7))box(g,dark,.77,1.10,z+.055,.19,.053,.05)}
   for(const side of [-1,1]){box(g,wood,.72,.42,side*1.1,.22,.76,.22);box(g,wood,-.42,.26,side*1.05,.22,.51,.22)}
   for(let i=0;i<3;i++)box(g,mat(0xcda759,{metalness:.55}),.59,.15,(i-1)*.18,.21,.06,.085)
   for(let i=0;i<12;i++){const k=box(g,i%3?white:dark,0,0,0,.25,.06,.12);k.visible=false;keys.push(k)}
  }else if(key==='hat'){
   const silk=mat(0x20212b,{roughness:.85}),band=mat(0xb52d38,{roughness:.78})
   cyl(g,silk,0,.05,0,.50,.50,.09)
   cyl(g,silk,0,.46,0,.31,.27,.79)
   cyl(g,band,0,.18,0,.29,.29,.17)
   cyl(g,silk,0,.86,0,.34,.34,.075)
  }
  scene.add(g);g.visible=false;return {g,flame,smoke,keys}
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
    const u=motionEase(0,1.05,age),after=Math.max(0,t-e.impact)
    const m=t<e.impact?h.x-5+u*1.0:(e.impactX??h.x)-4+Math.min(3,after*7)
    place(g,m,t<e.impact?h.y:e.impactLane??h.y,12*(1-u)+Math.max(0,after-.40)*8);g.rotation.z=-.24+u*.37
    g.scale.setScalar(1.10)
   }else if(e.key==='piano'){
    const u=clamp(age/1.4,0,1),after=Math.max(0,t-e.impact),dodge=e.outcome==='Narrow escape'?1.9:e.outcome==='Glancing blow'?.85:0
    const impactX=e.impactX??h.x,impactLane=e.impactLane??h.y
    place(g,(t<e.impact?h.x:impactX)-1.7,(t<e.impact?h.y:impactLane)+dodge,12*(1-u*u)+Math.max(0,1.25*Math.sin(after*7)*Math.exp(-after*2.8)))
    g.rotation.z=after>0?-.15*Math.sin(after*8)*Math.exp(-after):.06*Math.sin(age*4)
    for(const [i,k] of p.keys.entries()){k.visible=after>0&&after<1.4;k.position.set(Math.sin(i*2.9)*after*2,Math.max(0,1.4+after*(2+i%3)-after*after*4),Math.cos(i*2.9)*after*2);k.rotation.set(after*4+i,after*5,0)}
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
