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
function woodlandLayout(modern=false){
 const rand=sceneryRandom(41917),trees=[]
 // Nearer trees are irregular copses, not a uniform ring. Keep all
 // scenery beyond the camera mounts, race rails and grandstand.
 for(let i=0;i<134;i++){
  const m=(i*LAP/134+(rand()-.5)*8+LAP)%LAP,lane=46+rand()*25
  const [x,z]=track(m,lane)
  if(z>R+26&&Math.abs(x)<85&&z<R+53)continue
  if(modern&&((z>R+30&&z<R+64&&Math.abs(x)<111)||(z<-R-35&&z>-R-62&&(Math.abs(x+52)<25||Math.abs(x-38)<22))))continue
  const scale=.68+rand()*.7
  trees.push({x,z,scale,kind:rand()>.64?'tall':'broad',seed:Math.floor(rand()*1e9),far:false})
 }
 for(let i=0;i<92;i++){
  const m=i*LAP/92+(rand()-.5)*12,[x,z]=track(m,88+rand()*48)
  trees.push({x,z,scale:.85+rand()*.85,kind:rand()>.4?'tall':'broad',seed:Math.floor(rand()*1e9),far:true})
 }
 return trees
}
function addWoodland(T,scene,modern=false){
 const trees=woodlandLayout(modern),leaves=[],branches=[],shadows=[]
 // A low infield crown brushes the bottom of the distant backstretch pan.
 trees.push({x:-10,z:5,scale:.48,kind:"broad",seed:7189,far:false})
 const stem=new T.CylinderGeometry(.32,.5,1,modern?11:8),leaf=new T.PlaneGeometry(1,1)
 const leafTex=makeFoliageTexture(T,modern)
 const branchMat=new T.MeshStandardMaterial({color:0x76634b,roughness:1})
 const leafMat=new T.MeshLambertMaterial({map:leafTex,side:T.DoubleSide,alphaTest:.42,color:0xffffff})
 const v=new T.Vector3(),up=new T.Vector3(0,1,0),dummy=new T.Object3D(),color=new T.Color()
 function branch(x1,y1,z1,x2,y2,z2,r){
  v.set(x2-x1,y2-y1,z2-z1);dummy.position.set((x1+x2)/2,(y1+y2)/2,(z1+z2)/2)
  dummy.quaternion.setFromUnitVectors(up,v.clone().normalize());dummy.scale.set(r*2,v.length(),r*2);dummy.updateMatrix()
  branches.push(dummy.matrix.clone())
 }
 for(const tree of trees){
  const {x,z,scale,kind,seed,far}=tree,rand=sceneryRandom(seed),tall=kind==='tall'
  const h=(tall?12.5:9.5)*scale,r=(tall?2.9:4.25)*scale,base=h*.26
  const dx=(rand()-.5)*scale,dz=(rand()-.5)*scale
  branch(x,0,z,x+dx,h*.57,z+dz,.33*scale)
  branch(x+dx,h*.57,z+dz,x+dx*1.4,h*.85,z+dz*1.4,.18*scale)
  // Branches grow into distinct foliage masses with varied height & width.
  const clusters=far?6:modern?13:10
  for(let j=0;j<clusters;j++){
   const a=j*2.399963+rand()*.75,level=j/(clusters-1)
   const radius=r*(.25+.65*Math.sin(level*Math.PI))*(.65+rand()*.45)
   const cx=x+Math.cos(a)*radius+dx,cz=z+Math.sin(a)*radius+dz
   const cy=base+(h-base)*(.16+level*.78)+(rand()-.5)*scale
   branch(x+dx,h*(.30+.29*level),z+dz,cx,cy,cz,.075*scale*(1-level*.3))
   const size=scale*(tall?4.05:4.95)*(1-level*.3)*(0.8+rand()*.4)
   // Crossed cards point in multiple directions, including overhead.
   const cards=far?3:modern?6:5,spin=rand()*Math.PI
   for(let k=0;k<cards;k++){
    const angle=spin+k*Math.PI/cards
    dummy.position.set(cx+(rand()-.5)*size*.31,cy+(rand()-.5)*size*.25,cz+(rand()-.5)*size*.31)
    dummy.rotation.set(k===cards-1?Math.PI*.42:(rand()-.5)*.9,angle,(rand()-.5)*.5)
    dummy.scale.set(size*(.88+rand()*.27),size*(.82+rand()*.35),1);dummy.updateMatrix()
    color.setRGB(.72+rand()*.17,.84+rand()*.15,.70+rand()*.19)
    if(modern){
     const lit=.72+.46*level+.17*Math.cos(a-2.5)
     color.multiplyScalar(lit)
     color.b*=1.18
     color.r*=.9+venueHash(seed,0,12)*.4
    }
    leaves.push([dummy.matrix.clone(),color.clone()])
   }
  }
  if(!far)shadows.push([x+1.7*scale,z-1.2*scale,r*2.5,r*1.65])
 }
 // Dense lower planting breaks up the bare line of trunks. Reuse the
 // canopy texture and batch so the strip camera pays no extra draw calls.
 if(modern)for(const {x,z,scale,seed} of trees){
  const rand=sceneryRandom(seed+949)
  for(let j=0;j<8;j++){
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
 scene.background=makeSky(T);addDistantHills(T,scene);addWoodland(T,scene,modern)
}
