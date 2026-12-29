// A naturalistic, seeded racecourse landscape. All foliage is textured with
// individual leaves, rather than solid polygon crowns. Instance batches keep
// the number of draw calls independent of the number of trees.
function sceneryRandom(seed){
 let n=seed>>>0
 return ()=>((n=Math.imul(n,1664525)+1013904223>>>0)/4294967296)
}
function makeSky(T){
 const w=1024,h=512,canvas=document.createElement('canvas');canvas.width=w;canvas.height=h
 const c=canvas.getContext('2d'),img=c.createImageData(w,h),d=img.data
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const v=y/h,u=x/w,alt=Math.cos(v*Math.PI),a=Math.max(0,alt),t=Math.pow(a,.57)
  const base=[200-142*t,224-91*t,237-36*t]
  // Broken, softly shaded cumulus, concentrated above the horizon.
  const b=tileNoise(u,v*1.8,8,105),m=tileNoise(u,v*1.8,23,701),f=tileNoise(u,v*1.8,63,39)
  const cloud=clamp((b*.65+m*.25+f*.1-.54)*8,0,1)*clamp(a*16,0,1)*clamp((1-a)*2.9,0,1)
  const white=224+23*clamp((f+m)*.85,0,1),j=(y*w+x)*4
  for(let k=0;k<3;k++)d[j+k]=base[k]*(1-cloud)+[white,white+3,white+7][k]*cloud
  d[j+3]=255
 }
 c.putImageData(img,0,0)
 const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace
 tex.mapping=T.EquirectangularReflectionMapping;return tex
}
function makeFoliageTexture(T,detailed=false){
 const n=detailed?512:384,canvas=document.createElement('canvas');canvas.width=canvas.height=n
 const c=canvas.getContext('2d'),rand=sceneryRandom(63319)
 // Many irregular leafy twigs over transparent space. Each leaf has a
 // shaded underside and brighter tip. Small gaps break up the silhouettes.
 for(let j=0;j<(detailed?67:34);j++){
  const angle=rand()*Math.PI*2,rad=Math.sqrt(rand())*.77
  const cx=n*(.5+Math.cos(angle)*rad*.46),cy=n*(.5+Math.sin(angle)*rad*.43)
  for(let i=0;i<(detailed?48:31);i++){
   const r=Math.sqrt(rand())*(detailed?14+rand()*43:16+rand()*34),a=rand()*Math.PI*2
   const x=cx+Math.cos(a)*r,y=cy+Math.sin(a)*r
   if(Math.hypot((x-n/2)/(n*.49),(y-n/2)/(n*.48))>.98)continue
   const rot=rand()*Math.PI*2,sz=(detailed?2.8:4)+rand()*(detailed?6.5:8),w=sz*(.40+rand()*.31)
   const q=rand(),light=detailed?(1-((y/n)-.5)*.28):1,g=(65+q*84)*light,red=(32+q*53)*light,blue=(24+q*31)*light
   c.save();c.translate(x,y);c.rotate(rot)
   c.fillStyle='rgb('+red.toFixed(0)+','+g.toFixed(0)+','+blue.toFixed(0)+')'
   if(detailed){const grad=c.createLinearGradient(-sz,-w,sz,w);grad.addColorStop(0,'rgb('+Math.round(red*.72)+','+Math.round(g*.76)+','+Math.round(blue*.8)+')');grad.addColorStop(.65,c.fillStyle);grad.addColorStop(1,'rgb('+Math.round(red*1.18)+','+Math.round(g*1.16)+','+Math.round(blue*1.05)+')');c.fillStyle=grad}
   c.beginPath();c.moveTo(-sz,0);c.quadraticCurveTo(-sz*.22,-w,sz,0);c.quadraticCurveTo(sz*.1,w,-sz,0);c.fill()
   c.lineWidth=.62;c.strokeStyle='rgba(193,207,141,.30)';c.beginPath();c.moveTo(-sz*.8,0);c.lineTo(sz*.8,0);c.stroke()
   c.restore()
  }
 }
 const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4
 return tex
}
// The inner ellipse clears the oval and the camera sites even around the
// bends. Use the same surface sampler for every distant copse and field.
function downlandPoint(u,v){
 const a=2*Math.PI*((u%1+1)%1),r=220*v
 const first=Math.sin(Math.PI*Math.min(1,v*2.05))
 const crest=parkRidge(0,u)*.48+9+3*Math.sin(a*5)
 const high=parkRidge(2,u)*.73+12
 const y=first*crest+Math.max(0,Math.sin(Math.PI*(v-.19)/.93))*high
 return [(255+r*.82)*Math.cos(a),y,(140+r)*Math.sin(a)]
}
function meadowAtlas(T){
 const c=document.createElement('canvas'),w=c.width=2048,h=c.height=384
 const ctx=c.getContext('2d'),rand=sceneryRandom(65050)
 const fields=['#889755','#7a944e','#819944','#acaa59','#aec17a','#a6a257','#778d49','#96ae65','#b6a962','#8ea861']
 ctx.fillStyle='#788e48';ctx.fillRect(0,0,w,h)
 // Build a shared jittered grid. Thin headlands, clipped furrows and
 // old hedgerows follow the actual boundaries instead of terrain triangles.
 const cols=32,rows=7,knots=[]
 for(let j=0;j<=rows;j++){
  const strip=[]
  for(let i=0;i<cols;i++){
   const x=(i+.65*(rand()-.5)+.31*Math.sin(j*2+i*.48))*w/cols
   const y=(j+(j===0||j===rows?0:.55*(rand()-.5)))*h/rows
   strip.push([x,y])
  }
  strip.push([strip[0][0]+w,strip[0][1]]);knots.push(strip)
 }
 for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
  const [x,y]=knots[j][i],path=[knots[j][i],knots[j][i+1],knots[j+1][i+1],knots[j+1][i]]
  const base=fields[Math.floor(rand()*fields.length)],tilt=(rand()-.5)*.5
  const track=rand()<.11,trees=rand()<.33,across=rand()<.5
  for(const dx of (i===0?[0,w]:i===cols-1?[0,-w]:[0])){
   ctx.save();ctx.translate(dx,0)
   ctx.beginPath();ctx.moveTo(x,y)
   for(let k=1;k<4;k++)ctx.lineTo(...path[k])
   ctx.closePath();ctx.fillStyle=base;ctx.fill()
   ctx.save();ctx.clip();ctx.translate(x,y);ctx.rotate(tilt)
   ctx.fillStyle='rgba(48,67,33,.105)'
   for(let n=-100;n<185;n+=6){
    if(across)ctx.fillRect(-100,n,285,2)
    else ctx.fillRect(n,-100,2,285)
   }
   ctx.restore()
   ctx.strokeStyle='rgba(45,60,30,.18)';ctx.lineWidth=4;ctx.stroke()
   ctx.strokeStyle=track?'#c6b98a':'#475f32';ctx.lineWidth=track?1.6:1;ctx.stroke()
   if(trees){
    ctx.fillStyle='#354e31'
    for(let n=0;n<18;n++){
     const t=n/18
     ctx.beginPath();ctx.arc(x+(path[1][0]-x)*t,y+(path[1][1]-y)*t,1+.85*Math.sin(4*n+i),0,2*Math.PI);ctx.fill()
    }
   }
   ctx.restore()
  }
 }
 const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace
 map.wrapS=T.RepeatWrapping;map.anisotropy=4
 return map
}
function addDownland(T,scene){
 const vertices=[],uv=[],tint=[],idx=[],nx=384,ny=20
 for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++){
  const u=i/nx,v=j/ny,k=vertices.length/3
  const [x,y,z]=downlandPoint(u,v)
  vertices.push(x,y-(j===0?.23:0),z);uv.push(u,1-v)
  const light=.86+.11*Math.sin(36*Math.PI*u+6*v)
  tint.push(light*(1-.41*v),light*(1-.29*v),light*(1+.042*v))
  if(i<nx&&j<ny)idx.push(k,k+1,k+nx+1,k+1,k+nx+2,k+nx+1)
 }
 const geo=new T.BufferGeometry()
 geo.setIndex(idx);geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
 geo.setAttribute('color',new T.Float32BufferAttribute(tint,3))
 geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.computeVertexNormals()
 const mat=new T.MeshLambertMaterial({vertexColors:true,map:meadowAtlas(T),side:T.DoubleSide})
 scene.add(new T.Mesh(geo,mat))
}
function woodlandLayout(modern=false){
 const rand=sceneryRandom(41917),trees=[]
 // Nearer trees are irregular copses, not a uniform ring. Keep all
 // scenery beyond the camera mounts, race rails and grandstand.
 for(let i=0;i<134;i++){
  const spacing=i*LAP/134
  // Group trees into groves, with windows onto the arable slopes.
  const drift=modern?8.4*Math.sin(spacing*2*Math.PI*11/LAP):0
  const m=(spacing+drift+(rand()-.5)*8+LAP)%LAP,lane=46+rand()*25
  const [x,z]=track(m,lane)
  if(z>R+26&&Math.abs(x)<85&&z<R+53)continue
  if(modern&&((z>R+30&&z<R+64&&Math.abs(x)<111)||(z<-R-35&&z>-R-62&&(Math.abs(x+52)<25||Math.abs(x-38)<22))))continue
  const scale=.68+rand()*.7
  trees.push({x,z,scale,kind:rand()>.64?'tall':'broad',seed:Math.floor(rand()*1e9),far:false})
 }
 if(modern){
  for(let i=0;i<28;i++){
   const u=(i+rand())/28,v=.09+.54*rand()
   const n=3+Math.floor(7*rand()),tall=rand()<.31
   for(let j=0;j<n;j++){
    const [x,y,z]=downlandPoint(u+(j-n/2)*.004,v+.047*(rand()-.5))
    trees.push({x,y:y-.6,z,scale:.61+rand()*.69,kind:tall?'tall':'broad',seed:Math.floor(rand()*1e9),far:true})
   }
  }
  return trees
 }
 for(let i=0;i<92;i++){
  const m=i*LAP/92+(rand()-.5)*12,[x,z]=track(m,88+rand()*48)
  trees.push({x,z,scale:.85+rand()*.85,kind:rand()>.4?'tall':'broad',seed:Math.floor(rand()*1e9),far:true})
 }
 return trees
}
function addWoodland(T,scene,modern=false){
 const tex=makeFoliageTexture(T,modern)
 plantWoodland(T,scene,woodlandLayout(modern),modern,tex)
 if(!modern)return
 // Keep the paddock trees out of the race director's low infield views.
 const shade=scene.userData.paradeTrees=new T.Group()
 shade.visible=false;scene.add(shade)
 const layout=[[-55,17],[-44,18],[-15,16],[-5,18],[7,16],[35,17],[45,15]]
 plantWoodland(T,shade,layout.map(([x,z],i)=>({
  x,z,scale:.85+venueHash(i,0,311)*.32,kind:'broad',seed:4169+396*i,ring:true
 })),true,tex)
}
function plantWoodland(T,scene,trees,modern,leafTex){
 const leaves=[],branches=[],shadows=[]
 const stem=new T.CylinderGeometry(.32,.5,1,modern?9:8,1,modern),leaf=new T.PlaneGeometry(1,1)
 const branchMat=new T.MeshStandardMaterial({color:0x76634b,roughness:1})
 if(trees[0]?.ring){
  // Branch UVs run lengthwise. Taper the fissures to avoid bands on roots.
  const bark=document.createElement('canvas');bark.width=bark.height=256
  const c=bark.getContext('2d'),rand=sceneryRandom(4697)
  c.fillStyle='#877462';c.fillRect(0,0,256,256)
  for(let i=0;i<1350;i++){
   const x=rand()*256,y=rand()*300-44,h=7+rand()*38
   c.strokeStyle=i%3?'rgba(54,41,36,.33)':'rgba(225,207,171,.46)'
   c.lineWidth=.4+rand()*2.3
   c.beginPath();c.moveTo(x,y);c.lineTo(x+rand()*5-2.5,y+h*.6);c.lineTo(x+rand()*6-3,y+h);c.stroke()
  }
  branchMat.map=new T.CanvasTexture(bark);branchMat.map.colorSpace=T.SRGBColorSpace
  branchMat.color.setHex(0xffffff)
 }
 const leafMat=new T.MeshLambertMaterial({map:leafTex,side:T.DoubleSide,alphaTest:.42,color:0xffffff})
 const v=new T.Vector3(),up=new T.Vector3(0,1,0),dummy=new T.Object3D(),color=new T.Color()
 function branch(x1,y1,z1,x2,y2,z2,r){
  v.set(x2-x1,y2-y1,z2-z1);dummy.position.set((x1+x2)/2,(y1+y2)/2,(z1+z2)/2)
  dummy.quaternion.setFromUnitVectors(up,v.clone().normalize());dummy.scale.set(r*2,v.length(),r*2);dummy.updateMatrix()
  branches.push(dummy.matrix.clone())
 }
 for(const tree of trees){
  const {x,y=0,z,scale,kind,seed,far,ring}=tree,rand=sceneryRandom(seed),tall=kind==='tall'
  const poplar=modern&&tall
  const h=(poplar?15.8:tall?12.5:9.5)*scale,r=(poplar?1.7:tall?2.9:4.25)*scale,base=h*(ring?.36:.26)
  const tone=modern?venueHash(seed,0,12):0
  const dx=(rand()-.5)*scale,dz=(rand()-.5)*scale
  branch(x,y,z,x+dx,y+h*.57,z+dz,.33*scale)
  if(ring){
   // Broad roots and bark seams anchor the close trees to the paddock.
   for(let j=0;j<9;j++){
    const a=j*2.39996,d=.48+venueHash(seed,j,47)*.28
    branch(x+d*Math.cos(a),-.08,z+d*Math.sin(a),x+dx*.16,y+.89,z+dz*.16,.14*scale)
   }
  }
  branch(x+dx,y+h*.57,z+dz,x+dx*1.4,y+h*.85,z+dz*1.4,.18*scale)
  // Branches grow into distinct foliage masses with varied height & width.
  const clusters=far?(modern?5:6):ring?16:modern?12:10
  for(let j=0;j<clusters;j++){
   const a=j*2.399963+rand()*.75,level=j/(clusters-1)
   const radius=r*(.25+.65*Math.sin(level*Math.PI))*(.65+rand()*.45)
   const cx=x+Math.cos(a)*radius+dx,cz=z+Math.sin(a)*radius+dz
   const cy=y+base+(h-base)*(.16+level*.78)+(rand()-.5)*scale
   if(!far||!modern)branch(x+dx,y+h*(.30+.29*level),z+dz,cx,cy,cz,(ring?.117:.075)*scale*(1-level*.3))
   const size=scale*(tall?4.05:4.95)*(1-level*.3)*(0.8+rand()*.4)
   // Crossed cards point in multiple directions, including overhead.
   const cards=far?3:ring?7:5,spin=rand()*Math.PI
   for(let k=0;k<cards;k++){
    const angle=spin+k*Math.PI/cards
    dummy.position.set(cx+(rand()-.5)*size*.31,cy+(rand()-.5)*size*.25,cz+(rand()-.5)*size*.31)
    dummy.rotation.set(k===cards-1?Math.PI*.42:(rand()-.5)*.9,angle,(rand()-.5)*.5)
    dummy.scale.set(size*(.88+rand()*.27)*(poplar?.72:1),size*(.82+rand()*.35)*(poplar?1.46:1),1);dummy.updateMatrix()
    color.setRGB(.72+rand()*.17,.84+rand()*.15,.70+rand()*.19)
    if(modern){
     const lit=(.58+.64*level+.18*Math.cos(a-2.5))*(far?.80:1)
     color.multiplyScalar(lit)
     color.b*=poplar?1.48:1.37-.43*tone
     color.r*=poplar?1.07:.77+.95*tone
     color.g*=.82+.21*tone
    }
    leaves.push([dummy.matrix.clone(),color.clone()])
   }
  }
  if(!far)shadows.push([x+1.7*scale,z-1.2*scale,r*(modern?3.1:2.5),r*(modern?2.23:1.65)])
 }
 // Dense lower planting breaks up the bare line of trunks. Reuse the
 // canopy texture and batch so the strip camera pays no extra draw calls.
 if(modern)for(const {x,z,scale,seed,far,ring} of trees){
  if(far||ring)continue
  const rand=sceneryRandom(seed+949)
  for(let j=0;j<6;j++){
   const size=(3.1+rand()*3.8)*scale
   dummy.position.set(x+(rand()-.5)*9,rand()*.33*size,z+(rand()-.5)*8)
   dummy.rotation.set(rand()*.62,rand()*Math.PI,rand()*.67)
   dummy.scale.set(size*1.45,size,1);dummy.updateMatrix()
   color.setRGB(.55+rand()*.36,.66+rand()*.33,.63+rand()*.26)
   leaves.push([dummy.matrix.clone(),color.clone()])
  }
 }
 const leafBatch=new T.InstancedMesh(leaf,leafMat,leaves.length)
 leaves.forEach(([m,c],i)=>{leafBatch.setMatrixAt(i,m);leafBatch.setColorAt(i,c)});scene.add(leafBatch)
 const trunkBatch=new T.InstancedMesh(stem,branchMat,branches.length)
 branches.forEach((m,i)=>trunkBatch.setMatrixAt(i,m));scene.add(trunkBatch)
 // Baked soft woodland shadows, with no full-scene shadow-map cost.
 const canvas=document.createElement('canvas');canvas.width=canvas.height=128
 const c=canvas.getContext('2d'),g=c.createRadialGradient(64,64,5,64,64,64)
 g.addColorStop(0,'rgba(19,34,15,.35)');g.addColorStop(.5,'rgba(19,34,15,.24)');g.addColorStop(1,'rgba(19,34,15,0)')
 c.fillStyle=g;c.fillRect(0,0,128,128)
 const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace
 const mat=new T.MeshBasicMaterial({map:tex,transparent:true,depthWrite:false,opacity:.65})
 const shadowBatch=new T.InstancedMesh(leaf,mat,shadows.length)
 for(let i=0;i<shadows.length;i++){
  const [x,z,w,h]=shadows[i];dummy.position.set(x,.019,z);dummy.rotation.set(-Math.PI/2,0,.30);dummy.scale.set(w,h,1);dummy.updateMatrix();shadowBatch.setMatrixAt(i,dummy.matrix)
 }
 scene.add(shadowBatch)
}
// Continuous ridgelines behind the trees. The same angular coordinate
// feeds all rings so the distant folds run down the visible slopes.
function parkRidge(row,u){
 const a=2*Math.PI*(u%1)
 return 14+row*16+(6+row*3)*Math.sin(a*3+row)+4*Math.sin(a*7+row*2)+
  2.4*Math.cos(a*11-row)+2*Math.sin(a*19+row)+1.1*Math.sin(a*42)+
  .75*Math.sin(a*81+row)+.44*Math.cos(a*155)
}
function addDistantHills(T,scene){
 const positions=[],colors=[],indices=[],segments=512
 for(let row=0;row<3;row++){
  const inner=185+row*61,base=new T.Color([0x476a53,0x638173,0x78949a][row])
  for(let ring=0;ring<4;ring++)for(let i=0;i<=segments;i++){
   const u=i/segments,a=u*Math.PI*2,r=inner+[0,26,57,78][ring]
   const y=parkRidge(row,u)*[0,.57,1,0][ring]
   const shade=.86+.085*ring+.07*Math.sin(39*a+row)+.05*Math.sin(73*a)
   const k=positions.length/3
   positions.push(Math.cos(a)*r,y,Math.sin(a)*r)
   colors.push(base.r*shade,base.g*shade,base.b*shade)
   if(ring<3&&i<segments)indices.push(k,k+1,k+segments+1,k+1,k+segments+2,k+segments+1)
  }
 }
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(positions,3))
 geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 geo.setIndex(indices)
 scene.add(new T.Mesh(geo,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide})))
}
function addScenery(T,scene,modern=false){
 scene.background=modern&&typeof makeParkSky==='function'?makeParkSky(T):makeSky(T)
 if(modern)addDownland(T,scene)
 else addDistantHills(T,scene)
 addWoodland(T,scene,modern)
}
