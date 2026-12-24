// Seamless, seeded venue textures and lightweight trackside detail.
function venueHash(x,y,seed=0){
 let n=Math.imul((x|0)^0x45d9f3b,374761393)+Math.imul((y|0)^seed,668265263)
 n=Math.imul(n^(n>>>13),1274126177)
 return ((n^(n>>>16))>>>0)/4294967296
}
function tileNoise(u,v,scale,seed){
 const x=u*scale,y=v*scale,i=Math.floor(x),j=Math.floor(y)
 let a=x-i,b=y-j;a=a*a*(3-2*a);b=b*b*(3-2*b)
 const wrap=n=>((n%scale)+scale)%scale
 const k=(p,q)=>venueHash(wrap(p),wrap(q),seed)
 const lo=k(i,j)*(1-a)+k(i+1,j)*a,hi=k(i,j+1)*(1-a)+k(i+1,j+1)*a
 return lo*(1-b)+hi*b
}
function surfaceTexture(T,renderer,trackSurface=false){
 const n=512,canvas=document.createElement('canvas');canvas.width=canvas.height=n
 const ctx=canvas.getContext('2d'),image=ctx.createImageData(n,n),d=image.data
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
  const u=x/n,v=y/n,j=(y*n+x)*4
  const broad=tileNoise(u,v,5,19),mid=tileNoise(u,v,17,73),fine=tileNoise(u,v,64,11)
  const grain=venueHash(x,y,92),variation=(broad-.5)*27+(mid-.5)*22+(fine-.5)*14+(grain-.5)*17
  const worn=trackSurface?clamp((broad*.54+mid*.46-.28)*1.55,0,.84):0
  const base=trackSurface?[119+38*worn,141-10*worn,77+14*worn]:[83,122,64]
  const mow=trackSurface?0:(x<n/2?5:-4)
  d[j]=clamp(base[0]+variation+mow,0,255)
  d[j+1]=clamp(base[1]+variation+mow,0,255)
  d[j+2]=clamp(base[2]+variation*.7+mow*.6,0,255)
  d[j+3]=255
 }
 ctx.putImageData(image,0,0)
 // Flecks of exposed soil and short blades; wrap strokes at every tile edge.
 for(let i=0;i<18000;i++){
  const x=venueHash(i,6,70)*n,y=venueHash(i,9,70)*n
  const a=venueHash(i,19,70),w=trackSurface?.7:1.05,h=1+venueHash(i,34,70)*3
  ctx.strokeStyle=a>.62?'rgba(204,194,129,.19)':a<.26?'rgba(62,72,42,.22)':'rgba(101,126,67,.23)'
  ctx.lineWidth=w
  const xs=x<3?[0,n]:x>n-3?[0,-n]:[0],ys=y<4?[0,n]:y>n-4?[0,-n]:[0]
  for(const ox of xs)for(const oy of ys){
   ctx.beginPath();ctx.moveTo(x+ox,y+oy);ctx.lineTo(x+ox+(a-.5)*2.3,y+oy-h);ctx.stroke()
  }
 }
 const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace
 tex.wrapS=tex.wrapT=T.RepeatWrapping
 tex.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy())
 return tex
}
function addVenueGround(T,scene,renderer){
 const grass=surfaceTexture(T,renderer,false)
 grass.repeat.set(75,75)
 const ground=new T.Mesh(new T.PlaneGeometry(900,900),new T.MeshStandardMaterial({map:grass,roughness:1}))
 ground.rotation.x=-Math.PI/2;ground.position.y=-.006;scene.add(ground)
 const turf=surfaceTexture(T,renderer,true),pos=[],uv=[],color=[]
 const lanes=[-8,-7.3,-5.7,-4.1,-2.4,0,2.5,5.7,7.3,8]
 function vertex(d,u){
  const [x,z]=track(d,u),edge=Math.max(0,(Math.abs(u)-6.8)/1.2)
  const wear=Math.exp(-((u+3.5)*(u+3.5))/10.5)
  const wav=.97+.035*Math.sin(d*.17+u*.3)+.02*Math.cos(d*.049-u)
  pos.push(x,.012,z);uv.push(x/8,z/8)
  color.push(wav*(.91+.09*wear-.14*edge),wav*(.98-.13*wear-.18*edge),wav*(.90-.10*wear-.12*edge))
 }
 for(let m=0;m<LAP;m+=2)for(let i=1;i<lanes.length;i++){
  const a=lanes[i-1],b=lanes[i]
  for(const [d,u] of [[m,a],[m,b],[m+2,b],[m,a],[m+2,b],[m+2,a]])vertex(d,u)
 }
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 geo.setAttribute('color',new T.Float32BufferAttribute(color,3))
 geo.computeVertexNormals()
 scene.add(new T.Mesh(geo,new T.MeshStandardMaterial({map:turf,vertexColors:true,roughness:.97,side:T.DoubleSide})))
}
function makeSign(T,scene,label,x,y,z,w,h,angle=0,bg='#344f48',fg='#f2e8d1'){
 const canvas=document.createElement('canvas');canvas.width=512;canvas.height=128
 const c=canvas.getContext('2d');c.fillStyle=bg;c.fillRect(0,0,512,128)
 c.strokeStyle='rgba(255,255,255,.5)';c.lineWidth=4;c.strokeRect(8,8,496,112)
 c.fillStyle=fg;c.font='bold '+(label.length<5?101:68)+'px Arial';c.textAlign='center';c.textBaseline='middle';c.fillText(label,256,66,475)
 const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace
 const mesh=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:tex,side:T.DoubleSide}))
 mesh.position.set(x,y,z);mesh.rotation.y=angle;scene.add(mesh)
}
// Tiered grandstands, crowd blocks and distance markers, all batched by the renderer.
function addVenueDetails(T,scene,part){
 const crowd=[0xeee4c8,0x8a3740,0x385e76,0x937a47,0x3e534d,0xa0a7a3]
 for(let i=0;i<8;i++){
  const x=i*20-70
  // Rear wall and tiered concrete terraces.
  part(scene,0x40524e,x,3.25,R+45.3,19.85,6.5,.45)
  for(let row=0;row<5;row++){
   const z=R+32+row*2.65,y=1.1+row*1.05
   part(scene,0xa2a59a,x,y/2,z,19.7,y,2.72)
   part(scene,row%2?0x456e72:0x537f7e,x,y+.12,z+.35,18.9,.25,.57)
   for(let k=0;k<13;k++){
    const q=venueHash(i*91+row,k,202)
    if(q<.27)continue
    const px=x-8.6+k*1.43,seatZ=z+.25
    part(scene,crowd[Math.floor(venueHash(i*41+row,k,77)*crowd.length)],px,y+.57,seatZ,.36,.62,.35,0,true)
    part(scene,q>.6?0xb88c6b:0xe1bda0,px,y+.99,seatZ,.25,.27,.26,0,true)
   }
  }
  part(scene,0xd9ddcd,x,7.75,R+39.2,20,.28,15.8).rotation.x=.045
  part(scene,0x425b57,x,7.55,R+31.6,19.9,.45,.3)
  for(const a of [-9.5,9.5]){
   part(scene,0x60756b,x+a,4.15,R+32,.24,7.4,.24)
   part(scene,0x60756b,x+a,4.15,R+45,.24,7.4,.24)
  }
  part(scene,0xece9d6,x,1.55,R+30.5,19.6,.11,.11)
  // Signs stand behind the rail, not across the race course.
  const signZ=R+19.8
  part(scene,0x344f48,x,1.02,signZ,17.5,1.36,.2)
  makeSign(T,scene,['BELLWEATHER','ITRF','PARKSIDE STABLES','TURF CLUB'][i%4],x,1.02,signZ-.111,17.1,1.23,Math.PI,'#304b43','#eee7cf')
 }
 for(const [m,number] of [[200,'400'],[400,'200']]){
  const [x,z,yaw]=track(m,-8.8)
  part(scene,0xeae7d5,x,.95,z,.17,1.9,.17)
  const panel=part(scene,0x304b43,x,1.78,z,1.65,.77,.16);panel.rotation.y=yaw
  makeSign(T,scene,number,x+.09*Math.sin(yaw),1.78,z+.09*Math.cos(yaw),1.54,.68,yaw)
 }
 // Trees with offset crowns and tonal variation rather than single identical spheres.
 for(let i=0;i<86;i++){
  const [x,z]=track(i*LAP/86,55+11*Math.sin(i*7)),scale=.75+venueHash(i,6,42)*.65
  part(scene,0x77644b,x,2.1*scale,z,.65*scale,4.2*scale,.65*scale)
  for(let j=0;j<3;j++){
   const palette=[0x4e7446,0x386e48,0x64844d,0x416a41]
   part(scene,palette[(i+j)%4],x+(j-1)*1.35*scale,(5.1+(j===1?1.8:0))*scale,z+(j===1?.2:1.2)*scale,5.6*scale,(5.5+(j===1?1.8:0))*scale,5.2*scale,0,true)
  }
 }
}
// Contact shadows provide ground attachment without expensive full-scene shadow maps.
let contactShadowMaterial
function addContactShadow(T,root,width=3.8,depth=1.5){
 if(!contactShadowMaterial){
  const canvas=document.createElement('canvas');canvas.width=canvas.height=128
  const c=canvas.getContext('2d'),g=c.createRadialGradient(64,64,5,64,64,64)
  g.addColorStop(0,'rgba(20,27,18,.64)');g.addColorStop(.43,'rgba(23,32,20,.46)');g.addColorStop(1,'rgba(23,32,20,0)')
  c.fillStyle=g;c.fillRect(0,0,128,128)
  const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace
  contactShadowMaterial=new T.MeshBasicMaterial({map:tex,transparent:true,depthWrite:false,opacity:.85,toneMapped:false})
 }
 const mesh=new T.Mesh(new T.PlaneGeometry(width,depth),contactShadowMaterial)
 mesh.rotation.x=-Math.PI/2;mesh.position.set(0,.031,0);root.add(mesh)
 return mesh
}
