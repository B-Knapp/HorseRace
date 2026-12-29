// A close-fitting silk cover, curved peak, leather harness and smoked racing
// goggles. Measurements in millimetres from the fitted rigs' head pivots,
// in the rest model's +Z forward frame. Two batches per rider, built once.
function fitSilkCap(T,model,head,id,primary,accent){
 const {PI,sin,cos,pow,abs,sign}=Math,tau=2*PI
 const silk=new T.Color(primary),trim=new T.Color(accent)
 const leather=new T.Color(0x191821),binding=new T.Color(0x332f38),metal=new T.Color(0xdcdecb)
 const orientation=head.getWorldQuaternion(new T.Quaternion()).invert().multiply(model.getWorldQuaternion(new T.Quaternion()))
 const female=id%2,fit=female?[.95,.935,.91]:[1,1,1]
 let xyz=[],rgb=[],indices=[]
 function patch(cols,rows,point,tint,wrap=false){
  const offset=xyz.length/3,width=wrap?cols:cols+1
  for(let j=0;j<=rows;j++)for(let i=0;i<width;i++){
   const u=i/cols,v=j/rows
   xyz.push(...point(u,v))
   const c=typeof tint==='function'?tint(u,v):tint
   rgb.push(c.r,c.g,c.b)
   if(j===rows||i===cols)continue
   const a=offset+j*width+i,b=offset+j*width+(i+1)%width
   indices.push(a,b,a+width,b,b+width,a+width)
  }
 }
 function finish(name,materialName,roughness){
  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
  geometry.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
  geometry.setIndex(indices);geometry.computeVertexNormals()
  const material=new T.MeshStandardMaterial({side:T.DoubleSide,vertexColors:true,roughness})
  material.name=materialName
  const mesh=new T.Mesh(geometry,material)
  const old=model.getObjectByName(name)
  old.parent.remove(old)
  mesh.name=name;mesh.quaternion.copy(orientation)
  mesh.scale.set(...fit).multiplyScalar(.001)
  mesh.frustumCulled=false
  head.add(mesh)
  xyz=[];rgb=[];indices=[]
 }
 function button(x,y,z,rx,ry,rz,tint){
  patch(10,5,(u,v)=>[x+rx*sin(tau*u)*sin(PI*v),y+ry*cos(PI*v),z+rz*cos(tau*u)*sin(PI*v)],tint,true)
 }
 const rim=a=>48+22*cos(a)
 // Eight cut panels, each slightly gathered at its seam. Keep the lane
 // colour dominant even in the distant field view.
 const panels=[0x11,0x44,0x55,0x33,0x11,0x00,0x44,0x55][id]
 for(let i=0;i<8;i++){
  const color=panels&(1<<i)?trim:silk
  patch(5,10,(u,v)=>{
   const a=(i+u-.5)*PI/4,p=v*PI/2,r=cos(p)*(1-.015*cos(tau*u))
   return [96*sin(a)*r,rim(a)+(178-rim(a))*sin(p),116*cos(a)*r-5*sin(p)]
  },(u,v)=>color.clone().multiplyScalar((.77+.23*sin(u*PI))*(.89+.16*v)))
 }
 button(0,178,-5,11,6,11,trim)
 // Piped edge, shadow band and lining follow the lower edge of the cover.
 for(const [y,h,r1,r2,c] of [[0,4,1,.994,silk],[-5,5,.981,1,leather],[-6,1,.73,.981,binding]]){
  patch(40,1,(u,v)=>{
   const a=tau*u,r=r1+v*(r2-r1)
   return [96*r*sin(a),rim(a)+y+h*v,116*r*cos(a)]
  },c,true)
 }
 function peak(u,v,offset){
  const a=(u-.5)*2.69,f=cos(a),length=50*v*f
  return [(90+length*.30)*sin(a),rim(a)-1-7*v+offset,(103+length)*f]
 }
 patch(24,3,(u,v)=>peak(u,v,0),silk)
 patch(24,2,(u,v)=>peak(u,v,-5),leather)
 patch(24,1,(u,v)=>peak(u,1,-5*v),binding)
 for(const s of [-1,1]){
  const strap=(points,width)=>patch(6,points.length-1,(u,v)=>{
   const [x,y,z]=points[Math.round(v*(points.length-1))]
   return [s*(x+2*sin(tau*u)),y,z+width*.58*cos(tau*u)]
  },leather,true)
  const jaw=female?60:64
  strap([[78,58,36],[75,18,33],[female?65:67,-4,37],[jaw,-28,44],[jaw-4,-44,48],[jaw-11,-55,54],
    ...(female?[[34,-65,62],[19,-72,69],[0,-75,74]]:[[32,-71,66],[16,-78,72],[0,-81,72]])],15)
  strap([[74,46,-51],[74,11,-34],[68,-6,-15],[jaw,-28,44]],17)
  button(jaw*s,-27,43,4,6,6,metal)
 }
 finish('RaceHelmet','JockeyHelmetSilk',.38)
 // Soft frames and convex glass wrap from the bridge towards each temple.
 // A baked sky band gives the lenses a readable reflection without a probe.
 const sky=new T.Color(0x89b9ce),glass=new T.Color(0x0d1824)
 const curve=n=>sign(n)*pow(abs(n),.78)
 for(const s of [-1,1]){
  const lens=(u,r,depth)=>{
   const x=36+33.5*r*curve(cos(tau*u)),y=37+22*r*curve(sin(tau*u))
   return [s*x,y,114-.0066*x*x+depth]
  }
  patch(24,4,(u,v)=>lens(u,v,6+6*(1-v*v)),(u,v)=>{
   const y=curve(sin(tau*u))*v
   return glass.clone().lerp(sky,Math.max(0,y)*.57)
  },true)
  patch(24,5,(u,v)=>lens(u,1+.16*sin(PI*v),6-20*v),leather,true)
  patch(24,2,(u,v)=>lens(u,.845+v*.17,7+sin(PI*v)),binding,true)
  patch(6,1,(u,v)=>lens(.29+.119*u,.51+.115*v,11.7),metal)
  patch(14,1,(u,v)=>{
   const a=.95+u*(PI-.95)
   return [s*(84+4*sin(a))*sin(a),36+14*(v-.5),105*cos(a)+14*(1-u)]
  },leather)
  button(s*79,36,57,4,8,6,metal)
 }
 button(0,41,116,12,6,5,leather)
 finish('RaceGoggles','JockeyGoggles',.23)
}
