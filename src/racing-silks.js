// Cut each shirt once in the imported bind pose. All riders of the same build
// share the altered geometry, including the original skeleton and weights.
const tailoredSilks=new WeakMap()
function cutRacingShirt(T,mesh){
 const source=mesh.geometry
 if(tailoredSilks.has(source))return tailoredSilks.get(source)
 const g=source.clone(),{position:p,skinIndex,skinWeight}=g.attributes
 g.computeBoundingBox()
 const {min,max}=g.boundingBox,height=max.y-min.y,width=max.x
 const V=(...a)=>new T.Vector3(...a)
 const joint=name=>{
  const i=mesh.skeleton.bones.findIndex(b=>b.name===name)
  return V().setFromMatrixPosition(mesh.skeleton.boneInverses[i].clone().invert()).applyMatrix4(mesh.bindMatrix.clone().invert())
 }
 const a=joint('upperarm_r'),b=joint('lowerarm_r'),c=joint('hand_r')
 const armBones=mesh.skeleton.bones.map(b=>/^(upperarm|lowerarm|hand)_/.test(b.name))
 const arm=new Float32Array(p.count),bodyUV=[],armUV=[]
 const ramp=(v,l,h)=>T.MathUtils.smoothstep(v,l,h)
 const projection=(v,l,r)=>v.clone().sub(l).dot(r.clone().sub(l))/l.distanceToSquared(r)
 for(let i=0;i<p.count;i++){
  const point=V().fromBufferAttribute(p,i),side=point.x<0?1:-1
  point.x*=side
  for(let j=0;j<4;j++)if(armBones[skinIndex.getComponent(i,j)])arm[i]+=skinWeight.getComponent(i,j)
  const u=point.x*side/width,v=(point.y-min.y)/height
  const upper=projection(point,a,b),lower=projection(point,b,c)
  const fraction=ramp(upper+lower,.72,1.28)
  const t=T.MathUtils.lerp(.5*upper,.5+.5*lower,fraction)
  const axis=a.clone().lerp(b,Math.max(0,upper)).lerp(b.clone().lerp(c,lower),fraction)
  const radial=point.clone().sub(axis)
  const across=(radial.z*(1-fraction)-fraction*radial.y)/height
  bodyUV.push(.25+u*.51,.05+.9*v)
  armUV.push(.75+Math.max(-.22,Math.min(.22,across)),Math.max(.02,Math.min(.98,.2+.82*t)))
  // Ease the shoulders, gather the sleeves at the wrists and blouse the
  // jacket over the waistband. Distances scale with each body, not lane.
  const gathers=Math.sin(48*t+17*across)*.0038+Math.sin(72*t-18*across)*.0023
  const sleeve=(.032+gathers+.006*Math.cos(7*t))*(1-ramp(t,.68,.816))
  const folds=.004*Math.sin(47*v+u*12)+.003*Math.sin(34*v-u*19)
  const jacket=(.029+folds)*(1-ramp(v,.7,.9))*ramp(v,.12,.32)
  const expand=V(point.x,0,point.z-.033).normalize().multiplyScalar(jacket)
  expand.lerp(radial.normalize().multiplyScalar(sleeve),ramp(arm[i],.1,.87))
  point.addScaledVector(expand,height)
  p.setXYZ(i,side*point.x,point.y,point.z)
 }
 g.computeVertexNormals()
 // Keep a separate pattern piece for the sleeves. Split only the vertices
 // along the armhole seam, so armbands wrap the arm even when it bends.
 const duplicate=[],index=g.index.array,uv=bodyUV.slice(),piece=new Uint8Array(p.count),sleeveIndices=[]
 for(let i=0;i<index.length;i+=3){
  const sleeve=arm[index[i]]+arm[index[i+1]]+arm[index[i+2]]>=1.4
  for(let j=i;j<i+3;j++){
   piece[index[j]]|=sleeve?2:1
   if(sleeve)sleeveIndices.push(j)
  }
 }
 const seam=new Map()
 for(const j of sleeveIndices){
  const vertex=index[j]
  if(piece[vertex]===3&&!seam.has(vertex)){
   seam.set(vertex,p.count+duplicate.length);duplicate.push(vertex)
  }
  const k=index[j]=seam.get(vertex)??vertex
  uv[k*2]=armUV[vertex*2];uv[k*2+1]=armUV[vertex*2+1]
 }
 for(const [name,attr] of Object.entries(g.attributes)){
  if(name==='uv')continue
  const n=attr.itemSize,arr=new attr.array.constructor(uv.length/2*n)
  arr.set(attr.array)
  for(const [i,v] of duplicate.entries())arr.set(attr.array.subarray(v*n,(v+1)*n),(p.count+i)*n)
  g.setAttribute(name,new T.BufferAttribute(arr,n,attr.normalized))
 }
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 g.computeBoundingBox();g.computeBoundingSphere()
 tailoredSilks.set(source,g)
 return g
}
function racingSilkPrint(T,id,primary,accent){
 const size=256,pixels=new Uint8Array(size*size*8)
 const ink=new T.Color(primary).convertLinearToSRGB(),trim=new T.Color(accent).convertLinearToSRGB()
 const {abs,sin,cos,min,floor,round}=Math
 const waist=new T.Color(0xefeeeb).convertLinearToSRGB(),belt=new T.Color(0x33282a).convertLinearToSRGB(),brass=new T.Color(0xd7a456).convertLinearToSRGB()
 for(let j=0;j<size;j++)for(let i=0;i<size*2;i++){
  const x=(i%size+.5)/size-.5,y=(j+.5)/size,sleeve=i>=size
  const wave=sin(6*x+18*y),line=y+.008*wave
  let contrast=false
  if(sleeve){
   // Contrasting arm bands, checks, epaulettes, hoops and narrow piping.
   const band=abs(line-.485)
   switch(id){
    case 0:contrast=band<.117||abs(band-.142)<.009;break
    case 1:contrast=abs(band-.115)<.06;break
    case 2:contrast=(floor(12*x)+floor(line*8))%2===0;break
    case 3:contrast=line<.41||abs(line-.77)<.06;break
    case 4:contrast=abs(8*x-round(8*x))+abs(4*y-round(4*y))<.42;break
    case 5:contrast=abs(line-.74)<.094||abs(line-.4)<.056;break
    case 6:contrast=abs(line-.49)<.089||line>.82;break
    case 7:contrast=abs(band-.105)<.045;break
   }
  }else{
   switch(id){
    case 0:contrast=abs(y-.611-.89*x)<.081;break
    case 1:contrast=abs(y-.44)<.081||abs(y-.742)<.081;break
    case 2:contrast=abs(y-.61)+1.28*abs(x)<.245;break
    case 3:contrast=(x>0)!==(y>.56);break
    case 4:contrast=abs(y-.52-1.09*abs(x))<.078;break
    case 5:contrast=abs(x)<.061;break
    case 6:contrast=abs(y-.649+.95*x)<.098;break
    case 7:contrast=(floor(x*6)+floor(y*5))%2===0;break
   }
  }
  // Topstitching, placket, stitched waist and softly shadowed satin pleats.
  let tone=contrast?trim:ink
  if((sleeve&&y>.862)||(!sleeve&&y>.861+1.36*x*x))tone=trim
  if(!sleeve&&y<.246)tone=y<.203?waist:abs(x)<.026?brass:belt
  const ridge=sin(66*y+18*x+2*wave)+.57*cos(41*y-22*x)
  let light=1+.068*ridge+.023*sin(151*y+wave*8)+.015*((i+j)%2)
  if(!sleeve){
   if(abs(x)<.011)light*=.78
   if(abs(abs(x)-.016)<.004)light+=.12
   if(y<.244)light=.95+ridge*.045
   if(abs(y-.253)<.006)light*=1.17
  }else if(line>.85)light*=.85+.11*wave
  const offset=(j*size*2+i)*4
  pixels[offset]=min(255,255*tone.r*light)
  pixels[offset+1]=min(255,255*tone.g*light)
  pixels[offset+2]=min(255,255*tone.b*light)
  pixels[offset+3]=255
 }
 const map=new T.DataTexture(pixels,size*2,size)
 map.colorSpace=T.SRGBColorSpace;map.generateMipmaps=true
 map.minFilter=T.LinearMipmapLinearFilter;map.magFilter=T.LinearFilter;map.anisotropy=4;map.needsUpdate=true
 return map
}
// Tuck the breeches into the high boots. Keep the fit centred on the
// bind-pose calf, clear of the sole, ankle pivot and stirrup.
function fitRidingLeg(T,mesh,boot){
 const source=mesh.geometry
 if(tailoredSilks.has(source))return tailoredSilks.get(source)
 const g=source.clone(),p=g.attributes.position,joint=mesh.skeleton.bones.findIndex(b=>b.name==='calf_r')
 const knee=new T.Vector3().setFromMatrixPosition(mesh.skeleton.boneInverses[joint].clone().invert()).applyMatrix4(mesh.bindMatrix.clone().invert())
 for(let i=0;i<p.count;i++){
  const x=p.getX(i),z=p.getZ(i),h=p.getY(i)/knee.y
  const ease=T.MathUtils.smoothstep
  const amount=boot?-.137*ease(h,.81,1.04):.25*ease(h,.8,.979)*(1-ease(h,1.07,1.34))
  p.setX(i,x+amount*(x-Math.sign(x)*Math.abs(knee.x)))
  p.setZ(i,z+amount*(z-knee.z))
 }
 g.computeVertexNormals()
 tailoredSilks.set(source,g)
 return g
}
// The imported collar and cuff panels have separate normals from the
// jacket. Blend the stitched boundaries without moving the seam vertices.
function smoothSilkTrim(T,mesh,shirt){
 const source=mesh.geometry
 if(tailoredSilks.has(source))return tailoredSilks.get(source)
 const g=source.clone()
 const key=(p,i)=>[p.getX(i),p.getY(i),p.getZ(i)].map(n=>n.toFixed(4)).join('/')
 const seams=new Map(),{position,normal}=g.attributes,jacket=shirt.geometry.attributes
 for(let i=0;i<position.count;i++)seams.set(key(position,i),i)
 const dir=new T.Vector3()
 for(let i=0;i<jacket.position.count;i++){
  const j=seams.get(key(jacket.position,i))
  if(j===undefined)continue
  dir.fromBufferAttribute(normal,j).add(new T.Vector3().fromBufferAttribute(jacket.normal,i)).normalize()
  normal.setXYZ(j,dir.x,dir.y,dir.z);jacket.normal.setXYZ(i,dir.x,dir.y,dir.z)
 }
 tailoredSilks.set(source,g)
 return g
}
function dressRacingSilks(T,model,id,primary,accent){
 let shirt,trim
 model.traverse(o=>{
  if(!o.isMesh)return
  const mat=o.material
  switch(mat.name){
   case 'JockeySilk':
    shirt=o;o.geometry=cutRacingShirt(T,o)
    mat.map=racingSilkPrint(T,id,primary,accent)
    mat.color.setHex(0xffffff);mat.roughness=.36;mat.needsUpdate=true
    break
   case 'JockeyTrim':trim=o;mat.color.set(accent);mat.roughness=.43;break
   case 'JockeyBreeches':
    if(o.name==='FittedBreeches')o.geometry=fitRidingLeg(T,o,false)
    mat.color.setHex(0xfffcf7).multiplyScalar(1.12);mat.roughness=.72
    if(mat.normalMap)mat.normalScale.multiplyScalar(1.43)
    break
   case 'JockeyGloves':mat.color.setHex(0x262227);mat.roughness=.37;break
   case 'JockeyLeather':
    if(o.name==='FittedBoots')o.geometry=fitRidingLeg(T,o,true)
    mat.roughness=.29
    if(mat.map){mat.color.setHex(0xe6ecff).multiplyScalar(1.36);mat.normalScale.multiplyScalar(1.25)}
    break
  }
 })
 if(shirt&&trim)trim.geometry=smoothSilkTrim(T,trim,shirt)
}
// A folded stand collar covers the join between the tunic and the neck.
// Share the trim material so the same collar dyes with a costume.
function fitSilkCollar(T,model,sex){
 const neck=model.getObjectByName('neck_01'),trim=model.getObjectByName('JockeyTunic_2')
 const profile=[[74,-22],[78,-18],[71,11],[72,14],[71,17],[64,16],[62,5]]
 const geo=new T.LatheGeometry(profile.map(p=>new T.Vector2(...p)),32)
 const collar=new T.Mesh(geo,trim.material)
 collar.name='SilkCollar'
 collar.quaternion.copy(neck.getWorldQuaternion(new T.Quaternion()).invert().multiply(model.getWorldQuaternion(new T.Quaternion())))
 const female=sex==='female'
 collar.position.set(0,female?.019:.002,female?.031:.018).applyQuaternion(collar.quaternion)
 collar.scale.set(female?.0008:.001,.001,female?.00094:.00102)
 collar.rotateX(.17)
 neck.add(collar)
}
