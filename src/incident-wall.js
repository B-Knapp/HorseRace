// A real masonry shell with a flat hand-painted perspective trick. The
// simulation still owns every impact, lane and outcome; this module is visual.
const WALL_W=14,WALL_H=4.8,WALL_THICK=.48,WALL_PX_W=2048,WALL_PX_H=704
const WALL_REV='1'
async function loadIncidentWall(T){
 const loader=new T.TextureLoader(),dir='./assets/incident/wall/',pack={}
 try{
  await Promise.all(['front','rear','brick','brick-normal','brick-rough'].map(async name=>{
   const tex=await loader.loadAsync(dir+name+'.webp?v='+WALL_REV)
   tex.colorSpace=name==='brick-normal'||name==='brick-rough'?T.NoColorSpace:T.SRGBColorSpace
   tex.anisotropy=4;pack[name]=tex
  }))
  return pack
 }catch(error){console.warn('Detailed painted wall unavailable; using original wall',error);return null}
}
// The open-bottom outline includes the split legs, the horse's shoulders and
// ears, and the jockey's helmet. Small stepped fractures make the edge look
// like snapped brick rather than a perfectly laser-cut cartoon silhouette.
const WALL_HOLE=[[-.63,-.02],[-.67,.16],[-.49,.22],[-.48,.73],[-.65,.93],[-.67,1.13],[-.90,1.31],[-.99,1.53],[-.94,1.68],[-.87,1.89],[-.67,2.02],[-.48,2.08],[-.38,2.29],[-.46,2.43],[-.47,2.62],[-.65,2.96],[-.53,3.07],[-.34,2.83],[-.24,2.81],[-.23,3.06],[-.31,3.14],[-.35,3.29],[-.26,3.44],[-.10,3.53],[.09,3.54],[.25,3.48],[.34,3.32],[.30,3.14],[.24,3.08],[.25,2.81],[.35,2.85],[.54,3.04],[.66,2.93],[.48,2.60],[.45,2.43],[.39,2.29],[.48,2.08],[.68,2.02],[.87,1.88],[.95,1.68],[.99,1.53],[.89,1.31],[.66,1.13],[.65,.93],[.48,.73],[.49,.22],[.67,.16],[.63,-.02],[.30,-.02],[.28,.47],[.12,.69],[-.12,.69],[-.28,.47],[-.30,-.02]]
function wallHolePoints(lane){return WALL_HOLE.map(([z,y])=>[z+lane,y])}
function wallPixel(z,y){return [(WALL_W/2-z)/WALL_W*WALL_PX_W,(1-y/WALL_H)*WALL_PX_H]}
function wallInside(p,poly){
 let inside=false
 for(let i=0,j=poly.length-1;i<poly.length;j=i++){
  const [x,y]=poly[i],[a,b]=poly[j]
  if((y>p[1])!==(b>p[1])&&p[0]<(a-x)*(p[1]-y)/(b-y)+x)inside=!inside
 }
 return inside
}
function wallContactLanes(contacts,t){
 return Object.values(contacts||{}).filter(c=>c.start!=null&&c.start<=t&&Number.isFinite(c.lane)).map(c=>c.lane)
}
function makeIncidentPaintedWall(T,pack){
 if(!pack?.front||!pack?.rear)return null
 const group=new T.Group();group.name='Painted brick shortcut'
 // Separate front and rear surfaces use identical holes, revealing the real
 // track straight through. A photo-scan normal map still reads through paint.
 const faceNormal=pack['brick-normal'].clone(),faceRough=pack['brick-rough'].clone()
 for(const tex of [faceNormal,faceRough]){
  tex.wrapS=tex.wrapT=T.RepeatWrapping
  tex.repeat.set(WALL_PX_W/293,WALL_PX_H/293)
  tex.offset.y=Math.ceil(WALL_PX_H/293)-WALL_PX_H/293;tex.needsUpdate=true
 }
 // Both painted faces share a tiny, dynamically updated black/white mask.
 // The high-detail colour images and normal maps never upload on impact.
 const mask=document.createElement('canvas');mask.width=WALL_PX_W/2;mask.height=WALL_PX_H/2
 const ctx=mask.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,mask.width,mask.height)
 const maskTexture=new T.CanvasTexture(mask)
 maskTexture.generateMipmaps=false;maskTexture.minFilter=T.LinearFilter
 // The approach-side UVs must face the approaching horses, so the sign
 // reads correctly. Mirror the same mask's UVs (not its image) on that face.
 const frontMask=maskTexture.clone();frontMask.repeat.x=-1;frontMask.offset.x=1;frontMask.needsUpdate=true
 const faces=[]
 for(const [key,x,yaw,alphaMap] of [['front',-WALL_THICK/2,-Math.PI/2,frontMask],['rear',WALL_THICK/2,Math.PI/2,maskTexture]]){
  const m=new T.MeshStandardMaterial({map:pack[key],alphaMap,normalMap:faceNormal,normalScale:new T.Vector2(.42,.42),roughnessMap:faceRough,roughness:.92,alphaTest:.5,side:T.FrontSide})
  const mesh=new T.Mesh(new T.PlaneGeometry(WALL_W,WALL_H),m)
  mesh.name='Wall '+key;mesh.rotation.y=yaw;mesh.position.set(x,WALL_H/2,0);group.add(mesh);faces.push(mesh)
 }
 const sideTex=pack.brick.clone(),sideNormal=pack['brick-normal'].clone()
 for(const tex of [sideTex,sideNormal]){tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.repeat.set(7,1);tex.needsUpdate=true}
 const capMat=new T.MeshStandardMaterial({map:sideTex,normalMap:sideNormal,normalScale:new T.Vector2(.35,.35),roughness:.94,color:0xbdad90})
 const cap=new T.Mesh(new T.BoxGeometry(WALL_THICK+.18,.17,WALL_W+.14),capMat)
 cap.position.set(0,WALL_H+.045,0);cap.name='Masonry coping';group.add(cap)
 const jambMat=new T.MeshStandardMaterial({map:pack.brick,normalMap:pack['brick-normal'],roughness:.95,color:0xc2ac93})
 for(const z of [-WALL_W/2,WALL_W/2]){
  const edge=new T.Mesh(new T.BoxGeometry(WALL_THICK,WALL_H,.15),jambMat)
  edge.position.set(0,WALL_H/2,z);group.add(edge)
 }
 // Dynamic side strips make each hole visibly punch through a thick wall.
 // Rebuild only on a changed contact list; a single fixed-capacity buffer,
 // no mesh creation or scene lighting shader changes on impact.
 const maxVertices=8*WALL_HOLE.length*6
 const edgeGeometry=new T.BufferGeometry(),positions=new Float32Array(maxVertices*3),uvs=new Float32Array(maxVertices*2)
 edgeGeometry.setAttribute('position',new T.BufferAttribute(positions,3).setUsage(T.DynamicDrawUsage))
 edgeGeometry.setAttribute('uv',new T.BufferAttribute(uvs,2).setUsage(T.DynamicDrawUsage))
 edgeGeometry.computeVertexNormals();edgeGeometry.setDrawRange(0,0)
 const broken=new T.Mesh(edgeGeometry,new T.MeshStandardMaterial({map:pack.brick,color:0xb69b82,roughness:1,side:T.DoubleSide,flatShading:true}))
 broken.name='Exposed brick depth';broken.frustumCulled=false;group.add(broken)
 let previous=''
 function punch(contacts,t){
  const lanes=wallContactLanes(contacts,t),signature=lanes.join(',')
  if(previous===signature)return;previous=signature
  const polys=lanes.map(wallHolePoints)
  ctx.fillStyle='#fff';ctx.fillRect(0,0,mask.width,mask.height)
  ctx.fillStyle='#000'
  for(const poly of polys){
   ctx.beginPath()
   poly.forEach(([z,y],i)=>{const [x,q]=wallPixel(z,y);if(i)ctx.lineTo(x*.5,q*.5);else ctx.moveTo(x*.5,q*.5)})
   ctx.closePath();ctx.fill()
  }
  maskTexture.needsUpdate=true;frontMask.needsUpdate=true
  let v=0
  const put=(x,y,z,u,w)=>{positions.set([x,y,z],3*v);uvs.set([u,w],2*v);v++}
  for(let i=0;i<polys.length;i++){
   const poly=polys[i]
   for(let j=0;j<poly.length;j++){
    const a=poly[j],b=poly[(j+1)%poly.length],mid=[(a[0]+b[0])/2,(a[1]+b[1])/2]
    // Skip bottom opening and segments that are removed by an overlapping hole.
    if(mid[1]<.025||polys.some((other,k)=>k!==i&&wallInside(mid,other)))continue
    const z0=Math.max(-WALL_W/2,Math.min(WALL_W/2,a[0])),z1=Math.max(-WALL_W/2,Math.min(WALL_W/2,b[0]))
    if(Math.abs(z0-z1)<1e-6&&Math.abs(a[1]-b[1])<1e-6)continue
    const u=Math.hypot(b[0]-a[0],b[1]-a[1])*.5
    put(-WALL_THICK/2,a[1],z0,0,0);put(WALL_THICK/2,a[1],z0,.24,0);put(WALL_THICK/2,b[1],z1,.24,u)
    put(-WALL_THICK/2,a[1],z0,0,0);put(WALL_THICK/2,b[1],z1,.24,u);put(-WALL_THICK/2,b[1],z1,0,u)
   }
  }
  edgeGeometry.setDrawRange(0,v)
  edgeGeometry.attributes.position.needsUpdate=true;edgeGeometry.attributes.uv.needsUpdate=true
  edgeGeometry.computeVertexNormals()
 }
 const chipGeo=new T.BoxGeometry(1,1,1)
 const chips=[0x96543e,0x844833,0xb47758,0xc6b397].map(color=>new T.MeshStandardMaterial({color,roughness:.92,flatShading:true}))
 const dustCanvas=document.createElement('canvas');dustCanvas.width=dustCanvas.height=64
 const dc=dustCanvas.getContext('2d'),grad=dc.createRadialGradient(32,32,2,32,32,31)
 grad.addColorStop(0,'rgba(221,200,175,.8)');grad.addColorStop(.48,'rgba(203,177,147,.42)');grad.addColorStop(1,'rgba(189,160,132,0)')
 dc.fillStyle=grad;dc.fillRect(0,0,64,64)
 const dustTexture=new T.CanvasTexture(dustCanvas);dustTexture.colorSpace=T.SRGBColorSpace
 const sprays=[]
 for(let i=0;i<8;i++){
  const actor=new T.Group(),fragments=[],dust=[]
  actor.visible=false;group.add(actor)
  for(let j=0;j<13;j++){
   const m=new T.Mesh(chipGeo,chips[j%chips.length]);actor.add(m);fragments.push(m)
  }
  for(let j=0;j<5;j++){
   const o=new T.Sprite(new T.SpriteMaterial({map:dustTexture,transparent:true,opacity:0,depthWrite:false,color:0xe3d1b7}))
   actor.add(o);dust.push(o)
  }
  sprays.push({actor,fragments,dust})
 }
 return {group,punch,sprays,edgeGeometry,faces,maskTexture}
}
function poseIncidentWallDebris(wall,contacts,t){
 for(const [i,{actor,fragments,dust}] of wall.sprays.entries()){
  const c=contacts?.[i],u=t-c?.start
  actor.visible=c?.start!=null&&u>=0&&u<1.3
  if(!actor.visible)continue
  actor.position.z=c.lane
  for(const [j,o] of fragments.entries()){
   const life=.85+(.06*(j%3)),a=j*2.399+i*.73
   o.visible=u<life
   o.position.set(.15+(2.9+j%4)*u,Math.max(.08,.65+(j%7)*.27+u*(1.6+j%3)-7.5*u*u),Math.sin(a)*(.16+1.8*u))
   o.rotation.set(j+u*8,u*6,j*.61-u*7)
   const size=(1-Math.max(0,Math.min(1,(u-.65)/.3)))
   o.scale.set(.14+.07*(j%3),.12+.03*(j%2),.18+.04*(j%4)).multiplyScalar(Math.max(.001,size))
  }
  for(const [j,o] of dust.entries()){
   const a=j*2.4+i*.5
   o.position.set(.18+(1.25+j*.13)*u,.64+j*.33+.8*u,Math.sin(a)*(.24+1.45*u))
   o.scale.setScalar(.38+u*(1.45+j*.08))
   o.material.opacity=.58*Math.min(1,u/.10)*Math.max(0,1-u/1.3)
  }
 }
}
