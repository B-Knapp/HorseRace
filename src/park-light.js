// Bellweather Park • natural light, close-up shadows and race-day surfaces.
function makeParkSky(T){
 const w=1536,h=768,c=document.createElement('canvas')
 c.width=w;c.height=h
 const ctx=c.getContext('2d'),image=ctx.createImageData(w,h),data=image.data
 // Equirectangular texture. Match the cream horizon to the distance fog.
 const lightU=.5+Math.atan2(6,-8)/(2*Math.PI)
 for(let y=0;y<h;y++){
  const alt=Math.max(0,Math.cos(Math.PI*y/h)),t=Math.pow(alt,.55)
  const sky=[218-172*t,229-103*t,229-40*t]
  const cloudBand=Math.min(1,alt*15)*Math.min(1,(1-alt)*4)
  for(let x=0;x<w;x++){
   const u=x/w,v=y/h*2.5,index=(y*w+x)*4
   const dot=.61*Math.sqrt(1-alt*alt)*Math.cos(2*Math.PI*(u-lightU))+.7926*alt
   const glow=Math.pow(Math.max(0,dot),8)
   let cover=0,shade=0
   if(cloudBand>0){
    const broad=tileNoise(u,v,9,697),middle=tileNoise(u,v,27,13),fine=tileNoise(u,v,81,57)
    const n=.54*broad+.28*middle+.13*fine+.05*tileNoise(u,v,211,77)
    cover=motionEase(.46,.65,n)*cloudBand
    shade=203+35*middle+14*fine+9*alt
   }
   for(let k=0;k<3;k++){
    const air=sky[k]+glow*(100-k*34)
    data[index+k]=air+(shade+3*k+glow*15-air)*cover
   }
   data[index+3]=255
  }
 }
 ctx.putImageData(image,0,0)
 const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace
 tex.mapping=T.EquirectangularReflectionMapping
 return tex
}

// Reuse the existing directional light. Only animated silhouettes use a depth
// pass. A small local frustum avoids a park-sized shadow map and distant acne.
function parkLight(T,scene,renderer,sun,hemi,horses){
 const enabled=new URLSearchParams(location.search).get('shadows')!=='off'
 const compact=renderer.capabilities.maxTextureSize<4096||matchMedia('(pointer: coarse)').matches
 hemi.color.setHex(0xe0eeff);hemi.groundColor.setHex(0x9a986c);hemi.intensity=1.54
 sun.color.setHex(0xffebc7);sun.intensity=2.11
 const direction=new T.Vector3(-8,13,6).normalize().multiplyScalar(62)
 const target=new T.Vector3(),ray=new T.Vector3()
 if(enabled){
  renderer.shadowMap.enabled=true
  renderer.shadowMap.type=T.PCFSoftShadowMap
  renderer.shadowMap.autoUpdate=false
  const shadow=sun.shadow,size=compact?1024:2048
  shadow.mapSize.set(size,size)
  shadow.bias=-.00039;shadow.normalBias=.028
  Object.assign(shadow.camera,{left:-27,right:27,top:27,bottom:-27,near:1,far:112})
  shadow.camera.updateProjectionMatrix()
  sun.castShadow=true;scene.add(sun.target)
  for(const variants of horses)for(const horse of Object.values(variants)){
   for(const root of horse.photoObjects)root.traverse(o=>{
    if(o.isSkinnedMesh)o.castShadow=true
   })
  }
 }
 return cam=>{
  if(scene.fog){scene.fog.color.setHex(0xd9e5e5);scene.fog.near=83;scene.fog.far=425}
  if(!enabled)return
  // Intersect the optical axis with the subject plane, even for the lab.
  cam.getWorldDirection(ray)
  const distance=ray.y<-.015?Math.min(145,Math.max(0,(1.4-cam.position.y)/ray.y)):18
  target.copy(cam.position).addScaledVector(ray,distance)
  target.y=0
  sun.target.position.copy(target)
  sun.position.copy(target).add(direction)
  renderer.shadowMap.needsUpdate=true
 }
}

// Combine solid parts by region and primitive. A coloured instance attribute
// keeps draw calls independent of the number of paint colours used on site.
function batchParkParts(T,scene,cube,oval){
 const zones=new Map(),tint=new T.Color()
 for(const o of scene.children){
  if(o.geometry!==cube&&o.geometry!==oval)continue
  if(!o.isMesh||o.isInstancedMesh||o.material.transparent||o.material.map)continue
  const key=[o.geometry.id,Math.floor(o.position.x/68),Math.floor(o.position.z/68)].join('/')
  if(!zones.has(key))zones.set(key,[])
  zones.get(key).push(o)
 }
 const mat=new T.MeshStandardMaterial({roughness:.81})
 const remove=new Set()
 for(const list of zones.values()){
  const batch=new T.InstancedMesh(list[0].geometry,mat,list.length)
  list.forEach((o,i)=>{
   o.updateMatrix();batch.setMatrixAt(i,o.matrix);batch.setColorAt(i,tint.copy(o.material.color));remove.add(o)
  })
  batch.computeBoundingSphere();scene.add(batch)
 }
 // Remove in one pass instead of repeatedly searching a large scene.
 const keep=scene.children.filter(o=>!remove.has(o))
 for(const o of remove)o.parent=null
 scene.children.length=0;scene.children.push(...keep)
}

// Hoof-shaped tears, rolled lips and displaced sod. All three colours are
// baked into one mesh. The running lanes and the gate remain physically flat.
function addTurfMarks(T,s){
 const rng=sceneryRandom(631004),pos=[],col=[],tint=new T.Color()
 const vertex=(x,y,z,c,light)=>{
  pos.push(x,y,z);tint.setHex(c).multiplyScalar(light);col.push(tint.r,tint.g,tint.b)
 }
 for(let j=0;j<770;j++){
  const m=rng()*LAP,lane=rng()<.56?-4.6+4.2*rng():-5.8+11.6*rng()
  const n=1+Math.floor(rng()*3)
  for(let k=0;k<n;k++){
   const d=(m+k*(.8+rng()*.53))%LAP
   if(d<.6||d>LAP-.6)continue
   const [x,z,yaw]=track(d,lane+(k%2-.5)*.38)
   const a=yaw+(rng()-.5)*.44,size=.05+.054*rng(),shade=.64+.43*rng()
   const point=(u,v,y,c)=>vertex(x+size*(u*Math.cos(a)+v*Math.sin(a)),y,z+size*(v*Math.cos(a)-u*Math.sin(a)),c,shade)
   const mud=j%4?0x75623d:0x554831
   for(let i=0;i<7;i++){
    const a0=i*Math.PI*2/7,a1=(i+1)*Math.PI*2/7
    point(.08,0,.015,mud);point(Math.cos(a0),.68*Math.sin(a0),.016,0x82733e);point(Math.cos(a1),.68*Math.sin(a1),.016,mud)
   }
   point(-.58,-.68,.017,0x625237);point(-1.32,.05,.018+size*.46,0x9baf50);point(-.73,.7,.017,0x505533)
  }
 }
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setAttribute('color',new T.Float32BufferAttribute(col,3))
 const mat=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-.5,polygonOffsetUnits:-1})
 s.add(new T.Mesh(geo,mat))
}

// Fine gravel shoulders cut to an uneven edge, with a recessed drainage
// channel just beyond the barrier and tufts of longer grass.
function addCourseVerges(T,s,assets){
 const random=sceneryRandom(3357),tufts=[],dyes=[],tint=new T.Color()
 for(const side of [-1,1]){
  const strip=courseStripData(side*7.87,side*8.28,.014,1.55,.75)
  for(let i=0;i<strip.positions.length;i+=3){
   const j=i/3*2,d=strip.uv[j]*LAP/Math.round(LAP/1.55),outside=Math.abs(strip.uv[j+1])>5.15
   const l=(outside?8.31:7.83)+.11*Math.sin(.88*d)+.1*(venueHash(Math.round(d*4)%3000,side,9)-.5)
   const [x,z]=track(d,l*side);strip.positions[i]=x;strip.positions[i+2]=z
   const tone=outside?.76:.48
   strip.colors[i]=tone;strip.colors[i+1]=tone;strip.colors[i+2]=tone*.86
  }
  courseStrip(T,s,strip,{map:assets.gravel||null,color:0xb9ad8d,roughness:1})
  courseStrip(T,s,courseStripData(side*8.48,side*8.59,.011),{color:0x625f4a,roughness:1})
  for(let i=0;i<5600;i++){
   const m=random()*LAP,l=side*(7.18+random()*.62)
   if(side<0&&(m<8||m>LAP-8))continue
   const [x,z]=track(m,l),h=.034+random()*.092
   for(let j=0;j<3;j++){
    const dx=random()*.13-.065,dz=random()*.12-.06
    tufts.push(x+dx-.017,.012,z+dz,x+dx+.017,.012,z+dz+.012,x+dx*1.83,h,z+dz*1.75)
    tint.setHex(j===1?0x839441:0x6d8538).multiplyScalar(.6+random()*.5)
    for(const t of [.56,.56,1.5])dyes.push(t*tint.r,t*tint.g,t*tint.b)
   }
  }
 }
 const blades=new T.BufferGeometry()
 blades.setAttribute('position',new T.Float32BufferAttribute(tufts,3));blades.setAttribute('color',new T.Float32BufferAttribute(dyes,3))
 s.add(new T.Mesh(blades,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide})))
}

// A compact copy for the board survives a new field, replays and a page reload.
function parkResultCard(number,rank){
 return {number,rows:rank.map(h=>{
  const cs=Math.round(100*h.time),pad=n=>String(n).padStart(2,'0')
  return {place:finishPosition(rank,h.id),name:h.name,gate:h.gate+1,time:Math.floor(cs/6000)+':'+pad(Math.floor(cs/100)%60)+'.'+pad(cs%100)}
 })}
}
