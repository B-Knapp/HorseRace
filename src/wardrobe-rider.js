// Wardrobe Lab. No race state, template materials or animation channels are modified.
const riderWardrobeSlots={
 headwear:{top:'Top hat',cordobes:'Córdoba hat',peaked:'Service cap',helmet:'Racing helmet',beret:'Wool beret',none:'None'},
 face:{mask:'Domino mask',clear:'Clear goggles',goggles:'Smoked goggles',none:'None'},
 neck:{bow:'Bow tie',scarf:'Silk cravat',collar:'Stand collar',none:'None'},
 torso:{dinner:'Dinner jacket',uniform:'Dress tunic',jacket:'Show jacket',silks:'Racing silks',base:'Base layer'},
 back:{mantle:'Lined mantle',cape:'Short cape',none:'None'},
 hands:{white:'White gloves',black:'Black gloves',ivory:'Ivory gloves',tan:'Tan gloves'},
 waist:{belt:'Leather belt',sash:'Satin sash',none:'None'},
 legs:{white:'White breeches',ivory:'Ivory breeches',charcoal:'Charcoal breeches',tan:'Tan breeches'},
 feet:{black:'Black boots',brown:'Chestnut boots'},
 accessory:{medal:'Ribbon medal',none:'None'},
 pattern:{sash:'Sash',hoops:'Hoops',diamonds:'Diamonds',stars:'Stars',chevron:'Chevron',quarters:'Quarters',plain:'Plain'},
 sleeves:{bands:'Twin bands',contrast:'Contrast',plain:'Plain',hoops:'Hoops',diamonds:'Diamonds'},
 cover:{plain:'Plain',panels:'Panels',contrast:'Contrast'},
 fabric:{twill:'Twill',satin:'Satin',velvet:'Velvet'}
}
const riderWardrobeDefaults={
 pattern:'sash',sleeves:'bands',cover:'plain',headwear:'helmet',face:'goggles',neck:'scarf',torso:'jacket',back:'none',hands:'tan',
 waist:'belt',legs:'ivory',feet:'brown',accessory:'medal',fabric:'twill',primary:'#254354',accent:'#d6ad6c'
}

// Cut three separate pattern pieces from the existing fitted tunic. Preserve all
// skin weights at the new seams. This keeps the lapels and buttons off the back.
function riderPattern(T,source){
 const g=source.toNonIndexed(),{position:p,uv}=g.attributes
 for(let i=0;i<p.count;i+=3){
  const arm=uv.getX(i)>.5
  const panel=arm?2:(p.getZ(i)+p.getZ(i+1)+p.getZ(i+2)>.05?0:1)
  for(let j=i;j<i+3;j++)uv.setX(j,(panel+(uv.getX(j)%.5)*2)/3)
 }
 return g
}

// Separate weave and pattern from dye so dragging a colour picker only needs
// a small palette lookup. Each build keeps one pattern at a time.
function cutRiderCloth(map,options){
 const {abs,sin,cos}=Math,{width,height}=map.image
 const pattern=new Uint8Array(width*height),shade=new Float32Array(width*height)
 const dye=0,trim=1,paper=2,leather=3,gold=4
 const theme=typeof labPairs!=='undefined'&&labPairs.get(options.torso)
 const tailored=options.torso==='jacket',racing=options.torso==='silks'
 for(let j=0;j<height;j++)for(let i=0;i<width;i++){
  const x=(i%height+.5)/height-.5,y=(j+.5)/height,front=i<height,sleeve=i>=2*height
  const u=abs(x),v=y+.008*sin(13*x+17*y)
  let c=dye,light=1
  if(sleeve){
   if(racing){
    const style=options.sleeves
    if(style==='contrast'||style==='bands'&&abs(abs(v-.51)-.095)<.05||
       style==='hoops'&&sin(v*8*Math.PI)>0||
       style==='diamonds'&&cos(4*Math.PI*x)+cos(8*Math.PI*v)>0)c=trim
    if(v>.845){c=style==='contrast'?dye:trim;light*=.85}
    light*=1+.06*sin(93*v+5*sin(10*x))*v
   }
   if(tailored){
    if(v>.81)light=.79
    if(abs(v-.811)<.013||abs(v-.78)<.006)c=trim
    if(abs(x)<.008)light*=.86
   }
  }else{
   if(racing){
    const motif=options.pattern
    if(motif==='sash'&&abs(y-.59-(front?1:-1)*.76*x)<.095||
       motif==='quarters'&&(x>0)!==(y>.56)||
       motif==='hoops'&&cos((y-.58)*Math.PI*6)>0||
       motif==='diamonds'&&cos(x*Math.PI*6)+cos((y-.56)*Math.PI*6)>0||
       motif==='chevron'&&abs(y-.72+.83*u)<.085)c=trim
    if(motif==='stars'){
     // Intersect each ray with a straight edge of a five-pointed star.
     const dx=x*1.13,dy=y-.575,a=abs(Math.atan2(dx,dy)*5/(2*Math.PI))
     const t=abs(a-Math.round(a))*2*Math.PI/5
     if(Math.hypot(dx,dy)*cos(t-2*Math.PI/5)<.245*cos(2*Math.PI/5))c=trim
    }
    if(y<.205&&options.legs==='white'){c=paper;light=y>.196?.83:1}
    else light*=1+.09*cos(64*x+3*sin(23*y))*Math.exp(-((y-.27)**2)/.008)
   }
   if(tailored){
    // Velvet lapel facings, welt pockets, piped centre seam and gilt buttons.
    if(front){
     const lapel=.39*(y-.565)-u
     if(lapel>0){
      c=paper
      if(options.neck==='scarf'&&u<.037+.06*(y-.6))c=trim
     }
     if(lapel<0&&lapel>-(y-.49)*.215&&y<.865){
      light=.71
      if(lapel<-(y-.49)*.215+.009)c=trim
     }
     if(y<.61&&u<.005)light=.57
     if(u>.116&&u<.243&&abs(y-.399-.18*u)<.017)light=.62
     if(u<.018)for(let k=0;k<3;k++)if(Math.hypot(x*.98,y-.55+k*.091)<.017)c=gold
    }else{
     if(abs(y-.793+u*.23)<.009)c=trim
     if(abs(u-.126-.15*(y-.4)**2)<.005)light*=.73
    }
   }
   if(options.torso==='dinner'&&front){
    const edge=.38*(y-.404)-u
    if(edge>0){c=paper;light=.96+.04*cos(x*230);if(u<.009&&cos(68*y)>.83)c=dye}
    else if(edge>-.085&&y>.405&&y<.86-.32*u)light=1.9+.6*cos(32*edge)
    if(x>.12&&x<.21&&abs(y-.655)<.016)c=paper
   }
   if(options.torso==='uniform'){
    if(front&&u<.014&&cos(y*56)>.82)c=gold
    if(abs(y-.56+(front?1:-1)*1.16*x)<.057)c=paper
    if(y>.799&&u>.125&&y<.843)c=gold
   }
   if(options.waist!=='none'&&abs(y-.261)<(options.waist==='belt'?.038:.065)){
    const belt=options.waist==='belt'
    c=belt?leather:trim
    light=belt?1+.24*cos(108*(y-.26)):1+.14*cos(y*156+6*x)
    if(belt&&front&&u<.05&&abs(y-.261)<.035&&(u>.037||abs(y-.261)>.024||u<.007))c=gold
   }
  }
  if(theme)c=pairTailoring(theme.n,x,y,front,sleeve)
  // Directional weave sits on top of the baked folds and gathered cuffs.
  light*=1+.044*sin(72*y+17*x)+.031*cos(43*y-27*x)+.025*sin(151*y+sin(11*x)*8)
  if(options.fabric==='twill')light*=1+.045*sin((i+2*j)*1.57)
  if(options.fabric==='velvet')light*=.88+.077*cos(21*x+11*y)
  const pixel=j*width+i
  pattern[pixel]=c;shade[pixel]=light
 }
 return {pattern,shade}
}
function paintRiderCloth(T,map,{pattern,shade},options){
 const palette=[options.primary,options.accent,'#f5f1df','#412b26','#e5b96a','#224e84']
  .map(c=>new T.Color(c).convertLinearToSRGB().toArray().map(v=>v*255))
 const data=new Uint8ClampedArray(map.image.data.buffer)
 for(let i=0;i<pattern.length;i++){
  const c=palette[pattern[i]],l=shade[i],p=i*4
  data[p]=c[0]*l;data[p+1]=c[1]*l;data[p+2]=c[2]*l;data[p+3]=255
 }
 map.needsUpdate=true
}

function createRiderWardrobe(T,riderRig){
 if(!riderRig.modern)throw Error('The wardrobe requires a fitted racing jockey.')
 const {rider,bones,rest}=riderRig,{PI,sin,cos}=Math
 const get=name=>rider.getObjectByName(name)
 const shirt=get('JockeyTunic_1'),trim=get('JockeyTunic_2'),collar=get('SilkCollar')
 const cap=get('RaceHelmet'),goggles=get('RaceGoggles'),boots=get('FittedBoots'),pants=get('FittedBreeches'),gloves=get('JockeyGloves')
 const hair=get('RaceHair')
 const initial=[shirt,trim,collar,cap,goggles,boots,pants,gloves,hair].map(o=>[o,o.material,o.geometry,o.visible])
 const resources=new Set(),keep=value=>{resources.add(value);return value}
 for(const [o] of initial)if(o!==hair)o.material=keep(o.material.clone())
 shirt.geometry=keep(riderPattern(T,shirt.geometry))
 const cloth=keep(new T.DataTexture(new Uint8Array(768*256*4),768,256))
 cloth.colorSpace=T.SRGBColorSpace;cloth.generateMipmaps=true
 cloth.magFilter=T.LinearFilter;cloth.minFilter=T.LinearMipmapLinearFilter;cloth.anisotropy=4
 shirt.material.map=cloth
 cap.geometry=keep(cap.geometry.clone())
 // The hair tucked under the helmet sits very close to the skull. Give it
 // room over the temples when the rider goes bare-headed.
 const smoked=goggles.geometry,clear=keep(smoked.clone())
 const lens=clear.attributes.color,rgba=[]
 for(let i=0;i<lens.count;i++){
  const r=lens.getX(i),g=lens.getY(i),b=lens.getZ(i)
  if(b>r*1.4)rgba.push(.28+r,.45+g,.55+b,.21+g)
  else rgba.push(r,g,b,1)
 }
 clear.setAttribute('color',new T.Float32BufferAttribute(rgba,4))
 // Sculpt only copies of the weighted surfaces. Keep ankle pivots and soles fixed.
 const raceBoot=keep(boots.geometry.clone()),raceLeg=keep(pants.geometry.clone())
 const originalBoot=boots.geometry,originalLeg=pants.geometry
 function pivot(mesh,name){
  const sk=mesh.skeleton
  return new T.Vector3().setFromMatrixPosition(sk.boneInverses[sk.bones.findIndex(b=>b.name===name)].clone().invert()).applyMatrix4(mesh.bindMatrix.clone().invert())
 }
 const kneePt=pivot(boots,'calf_r'),anklePt=pivot(boots,'foot_r')
 const ease=T.MathUtils.smoothstep
 for(const geo of [raceBoot,raceLeg]){
  const p=geo.attributes.position
  for(let i=0;i<p.count;i++){
   const x=p.getX(i),y=p.getY(i),z=p.getZ(i),h=y/kneePt.y
   if(geo===raceBoot){
    const shaft=ease(h,.26,.66)*(1-ease(h,.74,.94))
    const mid=anklePt.clone().lerp(kneePt,ease(h,.2,1))
    p.setX(i,x+(.055*shaft+.055*(1-ease(h,.22,.4)))*(Math.sign(x)*Math.abs(mid.x)-x))
    p.setZ(i,z+.065*shaft*(mid.z-z))
   }else{
    const fold=.0025*sin(h*104+32*x+17*z)*(ease(h,1.03,1.13)*(1-ease(h,1.21,1.38))+ease(h,1.45,1.65))
    p.setZ(i,z+fold)
   }
  }
  geo.computeVertexNormals()
 }
 const tucked=hair.geometry,loose=keep(tucked.clone()),hp=loose.attributes.position
 for(let i=0;i<hp.count;i++){
  const amount=T.MathUtils.smoothstep(hp.getY(i),53,93)
  hp.setXYZ(i,hp.getX(i)*(1+.14*amount),hp.getY(i)+5*amount,hp.getZ(i)*(1+.09*amount))
 }
 loose.computeVertexNormals()
 const female=cap.scale.x<.001
 // On the smaller body the outside seam can cross the leather by ~2 mm.
 // Taper only the cuff in bind space. Never alter the shared race geometry.
 if(female){
  pants.geometry=raceLeg
  const p=pants.geometry.attributes.position
  const calf=pants.skeleton.bones.findIndex(b=>b.name==='calf_r')
  const knee=new T.Vector3().setFromMatrixPosition(pants.skeleton.boneInverses[calf].clone().invert())
   .applyMatrix4(pants.bindMatrix.clone().invert())
  for(let i=0;i<p.count;i++){
   const tuck=.098*(1-T.MathUtils.smoothstep(p.getY(i)/knee.y,1.06,1.22))
   const x=p.getX(i),z=p.getZ(i)
   p.setX(i,x+tuck*(Math.sign(x)*Math.abs(knee.x)-x))
   p.setZ(i,z+tuck*(knee.z-z))
  }
  pants.geometry.computeVertexNormals()
 }
 const fittedLeg=raceLeg
 const options={...riderWardrobeDefaults},imports=new Map(),sockets={}
 // Standard attachment frames in the GLB's +Z forward, +Y up bind space.
 // Cancel each bone's rest orientation so sockets work even when fitted mid-pose.
 function socket(slot,joint){
  const anchor=new T.Group()
  anchor.name='Wardrobe_'+slot
  anchor.quaternion.copy(rest[joint].q).invert().multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),PI/2))
  bones[joint].add(anchor)
  return sockets[slot]=anchor
 }
 const hat=new T.Group(),scarf=new T.Group(),back=socket('back','Neck')
 socket('headwear','Head').add(hat)
 socket('neck','Neck').add(scarf)
 socket('face','Head');socket('waist','SpineLow');socket('accessory','Spine');socket('torso','Spine')
 for(const side of ['L','R']){
  socket('hand'+side,'Hand_'+side);socket('leg'+side,'Thigh_'+side);socket('foot'+side,'Foot_'+side)
 }
 const material=(color,roughness,metalness=0)=>keep(new T.MeshStandardMaterial({color,roughness,metalness}))
 const outer=material(0xffffff,.78),lining=material(0xffffff,.42),brass=material(0xe6b659,.31,.48)
 function add(parent,g,m,x=0,y=0,z=0){
  const mesh=new T.Mesh(keep(g),m)
  mesh.position.set(x,y,z);parent.add(mesh);return mesh
 }
 const lathe=points=>new T.LatheGeometry(points.map(([r,y])=>new T.Vector2(r,y)),40)
 hat.scale.copy(cap.scale)
 const ivory=material(0xfffafa,.55),formal={}
 for(const id of ['top','cordobes','peaked']){
  const g=formal[id]=new T.Group()
  if(id==='top')g.name='signatureTop'
  sockets.headwear.add(g);g.scale.copy(cap.scale)
  g.position.y=.077;g.position.z=-.005
  const tall=id==='top',service=id==='peaked'
  const brim=add(g,new T.CylinderGeometry(service?103:tall?159:218,service?105:tall?161:220,9,56),outer,0,0,service?55:0)
  brim.scale.z=1.08
  if(service)brim.rotation.x=.15
  add(g,lathe(tall?[[97,0],[102,36],[108,151],[119,224],[115,228],[0,228]]:
   service?[[99,0],[101,35],[137,80],[133,89],[0,89]]:[[105,0],[102,79],[96,91],[0,91]]),outer).scale.z=1.13
  add(g,new T.CylinderGeometry(107,107,23,48),service?brass:lining,0,19).scale.z=1.12
  if(service){
   for(let i=0;i<40;i++)for(let j=0;j<2;j++){
    const a=i*PI/20
    add(g,new T.BoxGeometry(18,13,5),(i+j)%2?outer:ivory,108*sin(a),13+j*13,122*cos(a)).rotation.y=a
   }
   add(g,new T.OctahedronGeometry(25),brass,0,59,140).scale.z=.42
  }
 }
 const mask=new T.Group(),bowTie=new T.Group()
 sockets.face.add(mask);sockets.neck.add(bowTie)
 mask.scale.copy(cap.scale);mask.scale.multiplyScalar(1080)
 mask.rotation.y=-PI/2
 jockeyZorroMask(T,mask,true)
 mask.traverse(o=>{if(o.geometry){keep(o.geometry);keep(o.material)}})
 bowTie.position.set(0,female?-.005:-.023,female?.115:.103)
 for(const side of [-1,1]){
  add(bowTie,new T.CylinderGeometry(.034,.011,.057,16),outer,.033*side,0,0).rotation.z=-side*PI/2
 }
 add(bowTie,new T.SphereGeometry(.019,14,10),outer)
 const crown=lathe([[68,70],[88,68],[110,76],[119,87],[120,99],[114,115],[97,132],[72,145],[40,156],[0,160]])
 const cp=crown.attributes.position
 for(let i=0;i<cp.count;i++){
  const x=cp.getX(i),y=cp.getY(i),z=cp.getZ(i)
  cp.setXYZ(i,x+(y-69)*.27,y+.16*z-.095*x+1.8*sin(.12*x+.03*z),1.17*z-4)
 }
 crown.computeVertexNormals()
 add(hat,crown,outer)
 const rim=add(hat,lathe([[80,-10],[88,-9],[90,-6],[89,3],[81,7]]),lining,0,69,-4)
 rim.scale.z=1.24;rim.rotation.x=-.16
 add(hat,new T.SphereGeometry(7,12,8),outer,25,160,-3)
 const cockade=add(hat,new T.CylinderGeometry(13,13,6,24),brass,-40,116,127)
 cockade.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),new T.Vector3(-.41,-.06,1).normalize())
 add(cockade,new T.CylinderGeometry(9,9,2,24),lining,0,3,0)
 add(cockade,new T.OctahedronGeometry(7),brass,0,4,0).scale.y=.4
 // Folded neckerchief and centre knot follow the neck, independent of head yaw.
 scarf.scale.set(female?.00086:.001,.001,female?.00097:.001)
 const wrap=add(scarf,lathe([[69,-32],[87,-23],[91,-17],[89,-11],[93,-5],[91,3],[85,6],[88,12],[85,18],[56,21],[52,7]]),lining,0,female?14:0,female?29:17)
 wrap.rotation.x=.17;wrap.rotation.z=-.055;wrap.scale.z=1.08
 add(scarf,new T.SphereGeometry(1,18,10),lining,0,female?-6:-22,female?123:113).scale.set(30,26,24)

 // Pin the medal to the nearest point on the jacket, blending its three skin
 // weight sets. A single bone would drift through the cloth when crouching.
 const badge=new T.Group(),badgeAnchor=new T.Group()
 const p=shirt.geometry.attributes.position,point=i=>new T.Vector3().fromBufferAttribute(p,i)
 const pin=new T.Vector3(female?.076:.089,female?1.16:1.279,.35),ray=new T.Ray(pin,new T.Vector3(0,0,-1))
 let depth=-Infinity,indices,weights
 for(let i=0;i<p.count;i+=3){
  const tri=new T.Triangle(point(i),point(i+1),point(i+2))
  const hit=ray.intersectTriangle(tri.a,tri.b,tri.c,false,new T.Vector3())
  if(!hit||hit.z<=depth)continue
  depth=hit.z;indices=[i,i+1,i+2];weights=tri.getBarycoord(hit,new T.Vector3()).toArray()
 }
 shirt.parent.add(badgeAnchor)
 badgeAnchor.add(badge);badge.position.z=.005
 const ribbon=add(badge,new T.BoxGeometry(.049,.049,.006),lining,0,.004,0)
 for(const x of [-.014,.014])add(ribbon,new T.BoxGeometry(.006,.049,.003),outer,x,0,.003)
 add(badge,new T.CylinderGeometry(.025,.025,.009,24),brass,0,-.032,.003).rotation.x=PI/2
 add(badge,new T.TorusGeometry(.019,.0018,5,24),brass,0,-.032,.008)
 add(badge,new T.OctahedronGeometry(.012),lining,0,-.032,.009).scale.z=.36
 const pts=[new T.Vector3(),new T.Vector3(),new T.Vector3()],xDir=new T.Vector3(),yDir=new T.Vector3(),normal=new T.Vector3(),basis=new T.Matrix4()
 function pinMedal(){
  for(let i=0;i<3;i++)shirt.getVertexPosition(indices[i],pts[i])
  badgeAnchor.position.set(0,0,0)
  for(let i=0;i<3;i++)badgeAnchor.position.addScaledVector(pts[i],weights[i])
  normal.crossVectors(xDir.subVectors(pts[1],pts[0]),yDir.subVectors(pts[2],pts[0])).normalize()
  if(normal.z<0)normal.negate()
  xDir.set(0,1,0).cross(normal).normalize()
  yDir.crossVectors(normal,xDir)
  badgeAnchor.quaternion.setFromRotationMatrix(basis.makeBasis(xDir,yDir,normal))
 }
 // The cape and its border share one light, two-sided sheet. Simulated time
 // drives the folds directly, including when paused or seeking backwards.
 const nx=18,ny=15,capeGeo=new T.PlaneGeometry(1,1,nx,ny),cpPos=capeGeo.attributes.position
 const capeMat=material(0xffffff,.64)
 capeMat.side=T.DoubleSide;capeMat.vertexColors=true
 const capeColor=new T.Float32BufferAttribute(new Float32Array(cpPos.count*3),3)
 capeGeo.setAttribute('color',capeColor)
 const cape=add(back,capeGeo,capeMat)
 const underside=material(0xa81022,.48)
 underside.side=T.FrontSide
 const liningMesh=add(cape,capeGeo,underside)
 liningMesh.frustumCulled=false
 cape.frustumCulled=false
 function update(time=0,speed=0){
  if(badgeAnchor.visible)pinMedal()
  if(!cape.visible)return
  const wind=T.MathUtils.clamp(speed/16,0,1)
  for(let j=0,i=0;j<=ny;j++)for(let k=0;k<=nx;k++,i++){
   const u=k/nx*2-1,v=j/ny,a=time*8-v*10
   const fold=.011*sin(14*u+v*.8)+v*.017*sin(a+3*u)
   const tails=options.torso==='pair8'
   const span=(tails?.74:options.back==="mantle"?1.34:1)*((female?.142:.163)+v*.118)
   cpPos.setXYZ(i,u*span+.03*v*v*sin(a),-.026-.026*u*u-v*(tails?.48-.14*wind:.34-.135*wind)+(tails?.15*v**5*(1-Math.abs(u)):0)+v*v*(.016+.029*wind)*cos(a+u),
    -.081+.039*u*u-.075*Math.min(1,v*4)-v*(tails?.20+.14*wind:options.back==='mantle'?.42+.29*wind:.10+.19*wind)+fold)
  }
  cpPos.needsUpdate=true;capeGeo.computeVertexNormals()
 }
 const drape=typeof pairMantle==='function'&&pairMantle(T,capeGeo,keep)
 if(drape)cape.add(drape.mantle)
 const millinery=typeof fitPairHat==='function'&&fitPairHat(T,sockets.headwear,false,cap.scale.x*1000,keep)
 function refresh(){
  const show=slot=>!imports.has(slot)
  shirt.visible=trim.visible=show('torso')
  // A matching under-collar seals the skin cutout even without neckwear.
  collar.visible=show('neck')&&options.neck!=='scarf'
  scarf.visible=show('neck')&&options.neck==='scarf'
  cap.visible=show('headwear')&&options.headwear==='helmet'
  hat.visible=show('headwear')&&options.headwear==='beret'
  for(const [key,g] of Object.entries(formal))g.visible=show('headwear')&&options.headwear===key
  mask.visible=show('face')&&options.face==='mask'
  bowTie.visible=show('neck')&&options.neck==='bow'
  if(millinery)millinery(show('headwear')?options.headwear:null)
  hair.geometry=!!(millinery&&labPairs.has(options.headwear))||cap.visible||hat.visible||formal[options.headwear]?.visible?tucked:loose
  goggles.visible=show('face')&&options.face!=='none'&&!mask.visible
  const transparent=options.face==='clear'
  if(goggles.material.transparent!==transparent){
   goggles.geometry=transparent?clear:smoked
   Object.assign(goggles.material,{transparent,depthWrite:!transparent,needsUpdate:true})
  }
  pants.geometry=options.legs==='white'?fittedLeg:originalLeg
  boots.geometry=options.feet==='black'?raceBoot:originalBoot
  cape.visible=show('back')&&options.back!=='none'
  liningMesh.visible=options.back==='mantle'
  if(drape){
   drape.apply(options.torso)
   capeMat.visible=!drape.mantle.visible
   if(!capeMat.visible)liningMesh.visible=false
  }
  capeMat.side=liningMesh.visible?T.BackSide:T.DoubleSide
  badgeAnchor.visible=show('torso')&&show('accessory')&&options.accessory==='medal'&&!!indices
  gloves.visible=show('hands');pants.visible=show('legs');boots.visible=show('feet')
  const leather={white:0xffffff,ivory:0xf8f0db,black:0x242229,charcoal:0x464550,tan:0xbe8556}
  pants.material.color.setHex(leather[options.legs])
  gloves.material.color.setHex(leather[options.hands])
  boots.material.color.setHex(options.feet==='brown'?0xffb989:0xe6eaff).multiplyScalar(options.feet==='brown'?2.9:1.2)
  const roughness={twill:.59,satin:.435,velvet:.87}[options.fabric]
  shirt.material.metalness=0;boots.material.roughness=.42
  shirt.material.roughness=outer.roughness=capeMat.roughness=roughness
  const dye=outer.color.set(options.primary),accent=lining.color.set(options.accent)
  collar.material.color.copy(options.neck==='none'?dye:accent)
  trim.material.color.copy(options.torso==='silks'?accent:dye)
  if(millinery&&options.torso==='pair11'){
   outer.color.setHex(0xc41b26);bowTie.scale.set(1.54,1.44,1.2)
  }else bowTie.scale.setScalar(1)
  if(bowTie.visible)collar.material.color.setHex(0xfff9ef)

  if(options.legs==='charcoal'&&['uniform','dinner','base'].includes(options.torso))pants.material.color.copy(dye)
  const {position,color}=cap.geometry.attributes
  for(let i=0;i<position.count;i++){
   const x=position.getX(i),y=position.getY(i),z=position.getZ(i)
   const az=Math.atan2(x/96,z/116),h=y-48-22*cos(az)
   if(h<-.01&&!(z>109&&y>60))continue // Retain the leather straps and hardware.
   const panel=cos(8*az)
   const c=(options.cover==='contrast'||y>177||h<4||(options.cover==='panels'&&cos(4*az)<0))?accent:dye
   const light=.91+.09*panel
   color.setXYZ(i,c.r*light,c.g*light,c.b*light)
  }
  color.needsUpdate=true
  for(let i=0;i<cpPos.count;i++){
   const c=i%(nx+1)===0||i%(nx+1)===nx||i>=(nx+1)*(options.back==="mantle"?ny*.85:ny)?accent:dye
   capeColor.setXYZ(i,c.r,c.g,c.b)
  }
  capeColor.needsUpdate=true
  for(const pieces of imports.values())for(const o of pieces){
   const m=o.material
   if(m.name==='WardrobePrimary')m.color.copy(dye)
   if(m.name==='WardrobeAccent')m.color.copy(accent)
  }
 }
 let cutKey='',paintKey='',cut
 function apply(values={}){
  for(const [key,choices] of Object.entries(riderWardrobeSlots)){
   if(Object.hasOwn(choices,values[key]))options[key]=values[key]
  }
  for(const k of ['primary','accent'])if(/^#[a-f0-9]{6}$/i.test(values[k]))options[k]=values[k]
  const waist=imports.has('waist')?'none':options.waist
  const pattern=[options.pattern,options.sleeves,options.legs,options.torso,options.fabric,options.neck,waist].join('/')
  if(pattern!==cutKey){cut=cutRiderCloth(cloth,{...options,waist});cutKey=pattern}
  const key=pattern+options.primary+options.accent
  if(key!==paintKey){paintRiderCloth(T,cloth,cut,options);paintKey=key}
  refresh()
 }

 // Imported GLBs use the same bind pose as the fitting templates. The caller
 // owns their scene, textures and geometry. Each copy uses this rider's bones.
 function detach(slot){
  const old=imports.get(slot)
  if(!old)return
  for(const o of old){o.removeFromParent();o.material.dispose()}
  imports.delete(slot)
 }
 function wear(slot,garmentScene){
  if(!Object.hasOwn(riderWardrobeSlots,slot)||slot==='fabric')throw Error('Unknown garment slot')
  const meshes=[],skeleton=shirt.skeleton
  garmentScene.traverse(mesh=>{
   if(!mesh.isSkinnedMesh)return
   if(mesh.skeleton.bones.length!==skeleton.bones.length||mesh.skeleton.bones.some((b,i)=>b.name!==skeleton.bones[i].name)){
    throw Error('Garment joint order must match the fitting template')
   }
   meshes.push(mesh)
  })
  if(!meshes.length)throw Error('No fitted garment in this model')
  const pieces=meshes.map(mesh=>{
   const o=new T.SkinnedMesh(mesh.geometry,mesh.material.clone())
   o.name=mesh.name;o.frustumCulled=false
   o.bind(skeleton,shirt.bindMatrix)
   shirt.parent.add(o)
   return o
  })
  detach(slot);imports.set(slot,pieces);apply()
 }
 function remove(slot){detach(slot);apply()}
 function dispose(){
  for(const slot of imports.keys())detach(slot)
  for(const anchor of [...Object.values(sockets),badgeAnchor])anchor.removeFromParent()
  for(const [o,material,geometry,visible] of initial)Object.assign(o,{material,geometry,visible})
  for(const item of resources)item.dispose()
  resources.clear()
 }
 apply();update()
 return {apply,update,dispose,sockets,wear,remove}
}
