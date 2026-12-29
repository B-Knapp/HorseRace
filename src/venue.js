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
 const n=768,canvas=document.createElement('canvas');canvas.width=canvas.height=n
 const ctx=canvas.getContext('2d'),image=ctx.createImageData(n,n),d=image.data
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
  const u=x/n,v=y/n,j=(y*n+x)*4
  const broad=tileNoise(u,v,5,19),mid=tileNoise(u,v,17,73),fine=tileNoise(u,v,64,11)
  const grain=venueHash(x,y,92),variation=(broad-.5)*(trackSurface?15:7)+(mid-.5)*13+(fine-.5)*14+(grain-.5)*17
  const worn=trackSurface?clamp((broad*.48+mid*.52-.45)*1.1,0,.52):0
  const base=trackSurface?[93+52*worn,132-18*worn,60+20*worn]:[78,116,55]
  const mow=0
  d[j]=clamp(base[0]+variation+mow,0,255)
  d[j+1]=clamp(base[1]+variation+mow,0,255)
  d[j+2]=clamp(base[2]+variation*.7+mow*.6,0,255)
  d[j+3]=255
 }
 ctx.putImageData(image,0,0)
 // Flecks of exposed soil and short blades; wrap strokes at every tile edge.
 for(let i=0;i<36000;i++){
  const x=venueHash(i,6,70)*n,y=venueHash(i,9,70)*n
  const a=venueHash(i,19,70),w=trackSurface?.7:1.05,h=1+venueHash(i,34,70)*3
  ctx.strokeStyle=a>.68?'rgba(209,204,147,.25)':a<.27?'rgba(37,63,24,.28)':'rgba(112,153,66,.26)'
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
 grass.repeat.set(105,105)
 const ground=new T.Mesh(new T.PlaneGeometry(900,900),new T.MeshStandardMaterial({map:grass,roughness:1}))
 ground.rotation.x=-Math.PI/2;ground.position.y=-.006;scene.add(ground)
 const turf=surfaceTexture(T,renderer,true),pos=[],uv=[],color=[]
 const lanes=[-8,-7.3,-5.7,-4.1,-2.4,0,2.5,5.7,7.3,8]
 function vertex(d,u){
  const [x,z]=track(d,u),edge=Math.max(0,(Math.abs(u)-6.8)/1.2)
  const wear=Math.exp(-((u+3.5)*(u+3.5))/10.5)
  const mow=.5+.5*Math.tanh(4*Math.cos(d*Math.PI/12));
  const wav=.91+.09*mow+.026*Math.sin(d*.17+u*.3)+.017*Math.cos(d*.049-u)
  pos.push(x,.012,z);uv.push(d/7.5,u/7.5)
  color.push(wav*(.95+.10*wear-.11*edge),wav*(1.02-.14*wear-.16*edge),wav*(.92-.07*wear-.12*edge))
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
 return grass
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
  part(scene,0xc9c9bc,x,7.75,R+39.2,20,.25,15.8).rotation.x=.045
  part(scene,0x425b57,x,7.55,R+31.6,19.9,.45,.3)
  part(scene,0x294b4c,x,5.35,R+45.02,19.6,1.4,.11)
  for(let k=-9;k<=9;k+=3){
   part(scene,0xccd0c0,x+k,5.35,R+44.94,.12,1.4,.15)
   part(scene,0x9daba6,x+k,7.94,R+39.2,.095,.1,15.65).rotation.x=.045
  }
  part(scene,0xe2ddc7,x,7.28,R+31.6,19.6,.10,.32)
  for(const a of [-9.5,9.5]){
   part(scene,0x60756b,x+a,4.15,R+32,.24,7.4,.24)
   part(scene,0x60756b,x+a,4.15,R+45,.24,7.4,.24)
  }
  part(scene,0xece9d6,x,1.55,R+30.5,19.6,.11,.11)
  part(scene,0xa8a49a,x,.045,R+24.7,19.95,.09,10.3)
  part(scene,0x6d746d,x,.1,R+29.85,19.95,.18,.25)
  // Signs stand behind the rail, not across the race course.
  const signZ=R+19.8
  part(scene,0x344f48,x,1.02,signZ,17.5,1.36,.2)
  makeSign(T,scene,['BELLWEATHER','ITRF','PARKSIDE STABLES','TURF CLUB'][i%4],x,1.02,signZ-.111,17.1,1.23,Math.PI,'#304b43','#eee7cf')
 }
 for(const [m,number] of [[LAP-600,'600'],[LAP-400,'400'],[LAP-200,'200']]){
  const [x,z,yaw]=track(m,-8.8)
  part(scene,0xeae7d5,x,.95,z,.17,1.9,.17)
  const panel=part(scene,0x304b43,x,1.78,z,1.65,.77,.16);panel.rotation.y=yaw
  makeSign(T,scene,number,x+.09*Math.sin(yaw),1.78,z+.09*Math.cos(yaw),1.54,.68,yaw)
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
function addCourseLandscaping(T,scene,part,grass){
 // A subdued mown infield pattern at an actual landscape scale, independent
 // of the small seamless surface texture. Keep the animation-lab area flat.
 const p=[],uv=[],col=[],r=R-9.5
 const vert=(x,z,t)=>{p.push(x,.004,z);uv.push((x+450)/900,(450-z)/900);col.push(t,t,t)}
 for(let x=-HALF_STRAIGHT-r;x<HALF_STRAIGHT+r;x+=4){
  const xx=Math.min(x+4,HALF_STRAIGHT+r),z1=Math.sqrt(Math.max(0,r*r-Math.max(0,Math.abs(x)-HALF_STRAIGHT)**2)),z2=Math.sqrt(Math.max(0,r*r-Math.max(0,Math.abs(xx)-HALF_STRAIGHT)**2))
  const tone=Math.floor((x+HALF_STRAIGHT+r)/8)%2?.92:1.015
  for(const [a,b] of [[x,-z1],[xx,-z2],[xx,z2],[x,-z1],[xx,z2],[x,z1]])vert(a,b,tone)
 }
 const mesh=(pos,tex,colors,material)=>{
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(tex,2));g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.computeVertexNormals()
  scene.add(new T.Mesh(g,new T.MeshStandardMaterial({...material,vertexColors:true,side:T.DoubleSide,roughness:1})))
 }
 mesh(p,uv,col,{map:grass})
 // Muted gravel maintenance path with grass verges outside the turf.
 const a=[],b=[],c=[]
 for(let d=0;d<LAP;d+=2){
  for(const [m,l] of [[d,13.9],[d,16.2],[d+2,16.2],[d,13.9],[d+2,16.2],[d+2,13.9]]){
   const [x,z]=track(m,l),q=.89+.11*venueHash(Math.floor(m/2),Math.round(l),831)
   a.push(x,.007,z);b.push(m/7.5,l/7.5);c.push(q,q,q*.96)
  }
 }
 mesh(a,b,c,{color:0x9d9f92})
 // Low infield timing board and flower borders typical of a turf club.
 for(const x of [-51,-35]){
  part(scene,0x555b52,x,1.55,-3,.45,3.1,.45)
 }
 part(scene,0xcfcbc0,-43,3.2,-3,17.5,3.5,.55)
 part(scene,0x253e36,-43,3.2,-3,16.9,3.0,.65)
 makeSign(T,scene,'BELLWEATHER PARK',-43,3.2,-2.64,16.5,2.75,0,'#263f37','#e9e5d4')
 makeSign(T,scene,'BELLWEATHER PARK',-43,3.2,-3.36,16.5,2.75,Math.PI,'#263f37','#e9e5d4')
 // Flowering planting beds, low enough not to obstruct camera sightlines.
 for(const bx of [-57,-29]){
  part(scene,0x8d9385,bx,.11,-3,5.6,.22,3.2)
  part(scene,0x554e39,bx,.24,-3,5.25,.18,2.87)
  for(let k=0;k<32;k++){
   const x=bx+(venueHash(k,bx,771)-.5)*4.8,z=-3+(venueHash(k,bx,53)-.5)*2.55
   part(scene,0x436542,x,.39,z,.32,.33,.32,0,true)
   part(scene,[0xe4d1b7,0xc34c5b,0xe1b654][k%3],x,.54,z,.16,.11,.16,0,true)
  }
 }
}
