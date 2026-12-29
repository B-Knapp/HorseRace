// Costume Lab. Slot IDs are serialized in presets, labels are display-only.
const horseWardrobeSlots={
 horseHead:{peaked:'Police cap',top:'Top hat',cordobes:'Córdoba hat',checks:'Checked browband',none:'None',bonnet:'Ear bonnet'},
 horseEyes:{mask:'Domino mask',none:'None',blinkers:'Racing blinkers'},
 horseNeck:{bib:'Tuxedo',checks:'Police checks',none:'None',collar:'Breast collar'},
 horseBody:{monogram:'Gold Z',none:'None',quarter:'Quarter sheet'},
 horseSaddle:{lights:'Police lights',none:'None',roll:'Saddle roll'},
 horseTail:{none:'None',ribbon:'Tail ribbon'}
}
const horseWardrobeDefaults={horseHead:'bonnet',horseEyes:'blinkers',horseNeck:'collar',horseBody:'quarter',horseSaddle:'roll',horseTail:'ribbon'}

// Tailor the two large panels once per source mesh. Project each pattern point
// onto the original Akhal bind surface and interpolate all four skin weights.
// The result follows the same poses, including deformation during stunts.
// The cache holds CPU arrays only. Wardrobes own and dispose their GPU objects.
const horseWardrobeCuts=new WeakMap()
function horseWardrobePanels(T,source){
 if(horseWardrobeCuts.has(source))return horseWardrobeCuts.get(source)
 const V=(...a)=>new T.Vector3(...a),{position,skinIndex,skinWeight}=source.attributes
 const verts=[],rear=[],front=[],idx=source.index.array
 // Work in the horse's +X-forward bind coordinates, independent of preview pose.
 for(let i=0;i<position.count;i++)verts.push(V(position.getZ(i)*1.1,position.getY(i)*1.1+.039,-position.getX(i)*1.1))
 for(let i=0;i<idx.length;i+=3){
  const p=verts[idx[i]]
  if(p.y<-.05||p.y>.65)continue
  if(p.x<-.16&&p.x>-.86)rear.push(i)
  if(p.x>.06&&p.x<.84&&Math.abs(.66*p.x+.75*p.y-.498)<.3)front.push(i)
 }
 const ray=new T.Ray(),hit=V(),bary=V()
 // Keep only faces crossing the sampling plane for each pattern row.
 function sections(indices,axis){
  const bins=new Map()
  const bin=p=>Math.floor(axis(p)*50)
  for(const i of indices){
   const a=bin(verts[idx[i]]),b=bin(verts[idx[i+1]]),c=bin(verts[idx[i+2]])
   for(let j=Math.min(a,b,c);j<=Math.max(a,b,c);j++){
    if(!bins.has(j))bins.set(j,[])
    bins.get(j).push(i)
   }
  }
  return p=>bins.get(bin(p))||[]
 }
 const hind=sections(rear,p=>p.x),chest=sections(front,p=>.66*p.x+.75*p.y)
 function sample(triangles,origin,normal,gap){
  ray.set(origin,normal.normalize())
  let best=-1,face
  for(const i of triangles(origin)){
   if(!ray.intersectTriangle(verts[idx[i]],verts[idx[i+1]],verts[idx[i+2]],false,hit))continue
   const d=hit.distanceTo(origin)
   if(d>best){best=d;face=i}
  }
  if(best<0)throw Error('Wardrobe panel does not match Akhal bind surface')
  const p=ray.at(best,V())
  T.Triangle.getBarycoord(p,verts[idx[face]],verts[idx[face+1]],verts[idx[face+2]],bary)
  const weights=new Map()
  for(let j=0;j<3;j++)for(let k=0;k<4;k++){
   const i=idx[face+j],bone=skinIndex.getComponent(i,k)
   weights.set(bone,(weights.get(bone)||0)+skinWeight.getComponent(i,k)*bary.getComponent(j))
  }
  return [p.addScaledVector(normal,gap),[...weights]]
 }
 const cut={
  quarter:horseWardrobeGrid(18,36,(u,v)=>{
   // Round the corners, keep clear of both number panels and the tail root.
   const side=2*v-1,theta=side*(1.53+.22*Math.sin(Math.PI*u)-.21*u**6)
   const x=-.325-.405*u+.023*side**4-.038*u*Math.abs(side)
   return sample(hind,V(x,.215,0),V(0,Math.cos(theta),Math.sin(theta)),.021+.008*side**4-.013*(1-u)**6)
  }),
  front:horseWardrobeGrid(16,16,(u,v)=>{
   const t=(2*u-1)*(.16+.75*v),z=.207*v-.06
   return sample(chest,V(.414+.66*z,.30+.75*z,-.02),V(.75*Math.cos(t),-.66*Math.cos(t),Math.sin(t)),.021)
  }),
  collar:horseWardrobeGrid(72,6,(u,v)=>{
   const t=(2*u-1)*Math.PI,z=.066*(v-.5)
   return sample(chest,V(.414+.66*z,.30+.75*z,-.02),V(.75*Math.cos(t),-.66*Math.cos(t),Math.sin(t)),.013)
  })
 }
 if(typeof pairFringe==='function'){
  cut.mantle=horseWardrobeGrid(44,16,(u,v)=>{
   const t=(2*u-1)*(1.55+.33*v),z=.268*v-.142
   return sample(chest,V(.414+.66*z,.30+.75*z,-.02),V(.75*Math.cos(t),-.66*Math.cos(t),Math.sin(t)),.023)
  })
 }
 horseWardrobeCuts.set(source,cut)
 return cut
}

function horseWardrobeGrid(cols,rows,point){
 const position=[],indices=[],uv=[],skinIndex=[],skinWeight=[]
 for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
  const u=i/cols,v=j/rows,k=position.length/3,[p,weights]=point(u,v)
  if(weights){
   // Convert bind coordinates back to the source mesh's +Z-forward space.
   position.push(-p.z/1.1,(p.y-.039)/1.1,p.x/1.1)
   const four=weights.sort((a,b)=>b[1]-a[1]).slice(0,4)
   const total=four.reduce((s,w)=>s+w[1],0)
   for(let n=0;n<4;n++){skinIndex.push(four[n]?.[0]||0);skinWeight.push((four[n]?.[1]||0)/total)}
  }else position.push(p.x,p.y,p.z)
  uv.push(u,v)
  if(i&&j)indices.push(k-cols-2,k-cols-1,k,k-cols-2,k,k-1)
 }
 return {position,indices,uv,skinIndex,skinWeight}
}

function createHorseWardrobe(T,{root,saddle}){
 const body=root.getObjectByName('Akhal_Teke_Horse')
 if(!body?.isSkinnedMesh)return {supported:false,apply(){},update(){},dispose(){}}
 const V=(...args)=>new T.Vector3(...args),{PI,sin,cos}=Math
 const sk=body.skeleton,bone=name=>sk.bones.findIndex(o=>o.name==='DEF-'+name)
 const panels=horseWardrobePanels(T,body.geometry)
 const slots={},materials=[],textures=[],sockets={}
 function group(parent,name){
  const g=new T.Group();g.name=name;parent.add(g);return g
 }
 for(const key in horseWardrobeSlots)slots[key]=group(body.parent,'Wardrobe.'+key)
 // Calibrate attachment frames from inverse bind matrices, so restarting the
 // lab while a horse is upside down gives exactly the same fit as at rest.
 const frame=new T.Matrix4().makeRotationY(PI/2).scale(V(1.1,1.1,1.1)).setPosition(0,.039,0)
 function socket(key,joint){
  const i=bone(joint),g=group(sk.bones[i],'Wardrobe.'+key+'.socket')
  g.applyMatrix4(sk.boneInverses[i].clone().multiply(frame.clone().invert()))
  sockets[key]=g
  return g
 }
 function mat(color,roughness=.74,metalness=0){
  const m=new T.MeshStandardMaterial({color,roughness,metalness,side:T.DoubleSide})
  materials.push(m);return m
 }
 const fabric=mat(0x304442),braid=mat(0xe8d4a0),brass=mat(0xe9bd65,.30,.57),hide=mat(0x412b21,.55)
 function print(kind){
  const canvas=document.createElement('canvas')
  canvas.width=kind==='collar'?1024:256;canvas.height=kind==='collar'?64:512
  const tex=new T.CanvasTexture(canvas),m=mat(0xffffff)
  tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;m.map=tex
  textures.push({kind,tex,m});return m
 }
 function paint(primary,accent,options){
  const base='#'+fabric.color.set(primary).getHexString(),trim='#'+braid.color.set(accent).getHexString()
  for(const {kind,tex} of textures){
   if(kind==='plate')continue
   const canvas=tex.image,c=canvas.getContext('2d'),w=canvas.width,h=canvas.height
   c.fillStyle=base;c.fillRect(0,0,w,h)
   // Piped edges, diamond quilting, double rows of saddle stitching.
   if(kind==='quarter'){
    c.lineWidth=1.6
    for(const side of [1,-1])for(let i=-h;i<w+h;i+=40){
     c.strokeStyle='rgba(0,0,0,.22)';c.beginPath();c.moveTo(i,0);c.lineTo(i+side*h,h);c.stroke()
     c.strokeStyle='rgba(255,255,255,.14)';c.beginPath();c.moveTo(i,2);c.lineTo(i+side*h,h+2);c.stroke()
    }
   }
   const inset=kind==='collar'?-40:0
   for(const [d,width,color] of [[3,6,'#261e18'],[8,5,trim],[16,2,trim]]){
    c.lineWidth=width;c.strokeStyle=color
    c.strokeRect(inset+d,d,w-2*(inset+d),h-2*d)
   }
   if(kind==='collar'){
    c.fillStyle=trim
    for(let i=0;i<w;i+=32){c.beginPath();c.arc(i+16,32,3,0,2*PI);c.fill()}
   }
   if(kind==='quarter'&&options.horseBody==='monogram'){
    c.strokeStyle='#ffcc61';c.lineWidth=10;c.lineJoin='bevel'
    for(const y of [88,424]){
     c.save();c.translate(130,y);c.rotate(y<256?PI:0)
     c.beginPath();c.moveTo(-56,-27);c.lineTo(53,-36);c.lineTo(-53,34);c.lineTo(58,24);c.stroke();c.restore()
    }
   }
   if(kind==='collar'&&options.horseNeck==='checks'){
    for(let i=0;i<48;i++)for(let j=0;j<2;j++){
     c.fillStyle=(i+j)%2?'#f9fafc':'#164ca4';c.fillRect(i*w/48,8+j*24,22,24)
    }
   }
   const theme=typeof labPairs!=='undefined'&&labPairs.get(options.horseBody)
   if(theme)pairFabric(c,w,h,kind,theme,trim)
   tex.needsUpdate=true
  }
 }
 function add(parent,g,m,x=0,y=0,z=0){
  const mesh=g.attributes.skinWeight?new T.SkinnedMesh(g,m):new T.Mesh(g,m)
  if(mesh.isSkinnedMesh){mesh.bind(sk,body.bindMatrix);mesh.frustumCulled=false}
  mesh.position.set(x,y,z);mesh.castShadow=true;mesh.receiveShadow=true
  mesh.layers.mask=body.layers.mask;parent.add(mesh);return mesh
 }
 function panel(parent,data,m){
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(data.position,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(data.uv,2))
  if(data.skinWeight.length){
   g.setAttribute('skinIndex',new T.Uint16BufferAttribute(data.skinIndex,4))
   g.setAttribute('skinWeight',new T.Float32BufferAttribute(data.skinWeight,4))
  }
  g.setIndex(data.indices);g.computeVertexNormals()
  return add(parent,g,m)
 }
 function tube(parent,m,path,r){
  return add(parent,new T.TubeGeometry(new T.CatmullRomCurve3(path),20,r,6,false),m)
 }
 panel(slots.horseBody,panels.quarter,print('quarter'))
 panel(slots.horseNeck,panels.collar,print('collar'))

 // Soft ear sleeves, each weighted along its own three-joint chain.
 for(const s of [-1,1]){
  const chain=[1,2,3].map(i=>bone('ear_0'+i+(s<0?'L':'R')))
  const shape=(u,v)=>{
   const t=u*2*PI,r=Math.sqrt(Math.max(.0002,1-v**3))
   const q=Math.min(2,v*3.05),i=Math.min(1,Math.floor(q))
   const x=.757+.041*Math.pow(v,.69),y=.821+.166*v
   const z=-.059+s*(.046+.031*Math.sin(PI*v*.75))-.014*v
   const p=V(x+.037*r*cos(t),y,z+.048*r*sin(t))
   return [p,[[chain[i],1-q+i],[chain[i+1],q-i]]]
  }
  panel(slots.horseHead,horseWardrobeGrid(18,12,shape),fabric)
 }
 const bonnet=socket('horseHead','head')
 const brow=(u,v)=>{
  const d=2*u-1,h=.033*Math.sin(PI*(.08+.84*v))*(1-.76*d*d)
  return V(.754+.113*v+.070*v*(1-Math.abs(d))-.046*d*d+.36*h,.888-.061*v-.053*v*(1-Math.abs(d))-.044*d*d+.004*d+h,-.058+.103*d)
 }
 panel(bonnet,horseWardrobeGrid(16,6,(u,v)=>[brow(u,v)]),fabric)
 for(const v of [.88,1])tube(bonnet,braid,Array.from({length:17},(_,i)=>brow(i/16,v)),v===1?.005:.002)
 // Open the cup toward the muzzle and keep the pupil readable from the side.
 const blinkers=socket('horseEyes','head')
 for(const s of [-1,1]){
  const cup=(u,v)=>{
   const t=(u-.5)*3.12
   return V(.866-(.052-.011*v)*cos(t)+.008*v,.759+.005*s+(.054-.009*v)*sin(t),-.060+(.066+.047*v)*s)
  }
  panel(blinkers,horseWardrobeGrid(16,4,(u,v)=>[cup(u,v)]),fabric)
  tube(blinkers,braid,Array.from({length:17},(_,i)=>cup(i/16,1)),.004)
 }
 const roll=group(saddle,'Wardrobe.horseSaddle.socket')
 sockets.horseSaddle=roll
 roll.position.set(-.47,.175,0)
 add(roll,new T.CylinderGeometry(.093,.093,.55,24),fabric).rotation.x=PI/2
 for(const s of [-1,1]){
  add(roll,new T.CylinderGeometry(.098,.098,.037,24),hide,0,0,s*.175).rotation.x=PI/2
  add(roll,new T.BoxGeometry(.048,.011,.046),brass,0,.10,s*.175)
  add(roll,new T.TorusGeometry(.083,.006,6,24),braid,0,0,s*.275)
  tube(roll,braid,Array.from({length:32},(_,i)=>V(.0023*i*cos(i*.55),.0023*i*sin(i*.55),s*.276)),.003)
 }
 const tail=socket('horseTail','tail_03')
 const bow=group(tail,'Tail bow')
 bow.position.set(-.857,.409,.011)
 const ends=[]
 for(const s of [-1,1]){
  const loop=horseWardrobeGrid(22,5,(u,v)=>{
   const t=2*PI*u,d=2*v-1
   return [V(.043*Math.sin(t)-.031*d*(.82-.47*cos(t)),.016*(1-cos(t))+.008*cos(d*PI),s*.068*(1-cos(t)))]
  })
  panel(bow,loop,fabric)
  const end=panel(bow,horseWardrobeGrid(6,16,(u,v)=>{
   const length=v*(.214+.035*Math.abs(u-.5))
   return [V(-length,.016*sin(10*v)+.027*v,s*(.021+.032*v+.057*u))]
  }),braid)
  ends.push({end,s})
 }
 add(bow,new T.SphereGeometry(.041,12,8),fabric).scale.set(.92,.64,1)
 add(bow,new T.SphereGeometry(.018,10,6),brass,0,.023,0)
 const extras=group(sk.bones[bone('head')],'Formal headgear')
 extras.matrix.copy(bonnet.matrix);extras.position.copy(bonnet.position);extras.quaternion.copy(bonnet.quaternion);extras.scale.copy(bonnet.scale)
 const hats={}
 const white=mat(0xfffaf0),black=mat(0x17151b,.42)
 for(const id of ['top','cordobes']){
  const tall=id==='top',g=hats[id]=group(extras,id)
  // Seat the brim across the poll. Set the crown back and taper its
  // width between the two animated ears, leaving their tips exposed.
  g.position.set(.753,.858,-.061)
  g.rotation.z=.052
  const brim=add(g,new T.CylinderGeometry(tall?.139:.188,tall?.141:.19,.01,56),fabric)
  brim.scale.z=.93
  const crown=group(g,'Fitted crown')
  crown.position.set(-.036,0,0)
  crown.scale.z=.71
  const height=tall?.217:.083
  add(crown,new T.CylinderGeometry(tall?.109:.081,.089,height,48),fabric,0,height/2)
  add(crown,new T.CylinderGeometry(tall?.095:.09,.092,.025,48),braid,0,.022)
 }
 // Low service cap between the ears, with a curved patent peak.
 const patrol=hats.peaked=group(extras,'Mounted police cap')
 patrol.position.set(.765,.851,-.064)
 patrol.rotation.z=-.075
 const capBody=group(patrol,'Oval crown')
 capBody.scale.z=.75
 add(capBody,new T.CylinderGeometry(.103,.102,.047,48),black,0,.021)
 add(capBody,new T.CylinderGeometry(.139,.102,.052,48),fabric,0,.068)
 add(capBody,new T.CylinderGeometry(.134,.14,.012,48),fabric,0,.099)
 const bandCloth=mat(0xffffff)
 bandCloth.vertexColors=true
 const strip=new T.CylinderGeometry(.104,.104,.032,40,2,true)
 const checks=strip.toNonIndexed()
 strip.dispose()
 const colors=[]
 for(let i=0;i<80;i++){
  const dye=(i+Math.floor(i/2))%2?white.color:black.color
  for(let v=0;v<6;v++)colors.push(dye.r,dye.g,dye.b)
 }
 checks.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 add(capBody,checks,bandCloth,0,.023)
 panel(patrol,horseWardrobeGrid(32,5,(u,v)=>{
  const a=(u-.5)*PI
  return [V((.093+.085*v)*cos(a),.008-.032*v*cos(a)-.018*sin(a)**2,(.072+.013*v)*sin(a))]
 }),black)
 const badge=add(patrol,new T.OctahedronGeometry(.028),brass,.129,.075)
 badge.scale.set(.36,1.08,.87);badge.rotation.z=-.50
 for(const side of [-1,1])add(patrol,new T.SphereGeometry(.008,10,8),brass,.032,.006,.075*side)
 const band=group(extras,'Checks'),domino=group(extras,'Mask')
 for(let i=0;i<16;i++)for(let j=0;j<2;j++){
  const a=(i-7.5)*.178
  add(band,new T.BoxGeometry(.014,.019,.021),(i+j)%2?white:fabric,.782+.105*cos(a),.821+j*.018,-.058+.11*sin(a)).rotation.y=-a
 }
 for(const side of [-1,1]){
  panel(domino,horseWardrobeGrid(36,5,(u,v)=>{
   const a=u*2*PI
   return [V(.86+(.032+.051*v)*cos(a),.758+(.025+.046*v)*sin(a),-.058+side*(.096-.016*v+.007*sin(a)))]
  }),black)
 }
 panel(domino,horseWardrobeGrid(14,4,(u,v)=>{
  const a=(u-.5)*PI
  return [V(.863+.088*cos(a)+.029*v,.79-.057*v+.023*cos(a),-.058+.091*sin(a))]
 }),black)
 const bib=group(body.parent,'Dress front')
 const shirt=panel(bib,panels.front,white)
 const knot=group(bib,'Chest bow')
 const bibPoint=V()
 const lamps=group(saddle,'Patrol pack'),flash=policeLightbar(T,lamps,true)
 lamps.position.set(.07,-.104,0);lamps.rotation.z=-.055
 lamps.traverse(o=>{if(o.material&&!materials.includes(o.material)){materials.push(o.material);if(o.material.map)textures.push({kind:'plate',tex:o.material.map,m:o.material})}})
 for(const side of [-1,1]){
  const wing=add(knot,new T.SphereGeometry(1,16,10),black,0,.04,.081*side)
  wing.scale.set(.046,.063,.097);wing.rotation.x=side*.23
 }
 add(knot,new T.SphereGeometry(.053,16,12),black,.035,.04)
 const millinery=typeof fitPairHat==='function'&&fitPairHat(T,extras,true,1,o=>{
  if(o.isMaterial)materials.push(o)
  return o
 })
 const tassels=millinery?panel(slots.horseBody,pairFringe(panels.quarter),mat(0xffffff)):null
 const redBow=mat(0xc62028)
 const loops=[]
 if(millinery)for(const side of [-1,1]){
  const loop=add(knot,new T.CylinderGeometry(.083,.019,.134,20),redBow,0,.04,.078*side)
  loop.rotation.x=side*1.42;loop.scale.x=.49
  const ribbon=panel(knot,horseWardrobeGrid(4,8,(u,v)=>[V(.009+.018*sin(v*6),.026-.161*v+.018*Math.abs(2*u-1),side*(.014+.068*v+.056*u))]),redBow)
  loops.push(loop,ribbon)
 }
 const apron=millinery?panel(bib,panels.mantle,print('apron')):null
 let palette=''
 function apply(options={}){
  const theme=millinery&&labPairs.get(options.horseBody)
  if(millinery)millinery(options.horseHead)
  for(const key in slots){
   const on=!!theme&&key==='horseBody'||options[key]===horseWardrobeDefaults[key]||key==='horseNeck'&&['bib','checks'].includes(options[key])||key==='horseBody'&&options[key]==='monogram'
   slots[key].visible=on
   if(sockets[key])sockets[key].visible=on
  }
  for(const id in hats)hats[id].visible=options.horseHead===id
  band.visible=options.horseHead==='checks';domino.visible=options.horseEyes==='mask'
  lamps.visible=options.horseSaddle==='lights';bib.visible=!!theme||options.horseNeck==='bib'
  if(apron){
   tassels.visible=!!theme&&[3,5,8,10].includes(theme.n)
   if(tassels.visible)tassels.material.color.set(theme.n===10?'#d49c56':options.accent)
   apron.visible=!!theme;shirt.visible=!theme
   knot.visible=!theme||[9,10,11].includes(theme.n)
   knot.scale.setScalar(theme?.n===11?1.32:theme?.n===9||theme?.n===10?.68:1)
   for(const child of knot.children){
    child.material=theme?redBow:black
    child.visible=loops.includes(child)?!!theme:!theme||child===knot.children[2]
   }
  }
  const next=[options.primary,options.accent,options.horseNeck,options.horseBody].join('/')
  if(next!==palette){paint(options.primary||'#254354',options.accent||'#d6ad6c',options);palette=next}
  const sheen=options.fabric==='satin'?.37:options.fabric==='velvet'?.98:.74
  fabric.roughness=sheen
  for(const {m} of textures)m.roughness=sheen
 }
 function update(time=0,speed=0){
  if(bib.visible){
   shirt.skeleton.bones[0].parent.updateWorldMatrix(true,true)
   shirt.getVertexPosition(17*11+8,bibPoint)
   knot.position.copy(bibPoint);knot.position.z+=.022
   knot.rotation.y=-PI/2
  }
  if(lamps.visible)flash(time)
  const drift=Math.min(1,Math.abs(speed)/12)
  for(const {s,end} of ends){
   end.rotation.z=-.13-.23*drift+.09*sin(time*7+s)
   end.rotation.y=s*(.09+.15*drift*sin(time*5+s))
  }
 }
 function dispose(){
  for(const g of [extras,bib,lamps,...Object.values(slots),...Object.values(sockets)]){
   g.removeFromParent();g.traverse(o=>o.geometry?.dispose())
  }
  for(const m of materials)m.dispose()
  for(const {tex} of textures)tex.dispose()
 }
 apply(horseWardrobeDefaults)
 return {supported:true,slots,sockets,apply,update,dispose}
}
