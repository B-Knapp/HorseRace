// Textured Race Horse tack (vinish.dev, CC BY 4.0), separated and fitted for ITRF.
// Attachment-space equipment: all measurements are game metres, +X forward.
async function loadRaceTack(T,GLTFLoader){
 if(new URLSearchParams(location.search).get('tack')==='classic')return null
 const dir='./assets/race-tack/',v='?v=0.13.4'
 const fetchPart=async p=>{const r=await fetch(dir+p+v);if(!r.ok)throw Error('Race tack '+r.status);return r}
 const manifest=await (await fetchPart('manifest.json')).json()
 const chunks=await Promise.all(manifest.parts.map(async p=>(await fetchPart(p)).arrayBuffer()))
 const bytes=await new Response(new Blob(chunks).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
 if(bytes.byteLength!==manifest.bytes)throw Error('Incomplete tack asset')
 const {scene}=await new GLTFLoader().parseAsync(bytes,'')
 const templates={}
 for(const n of ['RaceSaddle','RaceCloth','RaceBridle','RaceStirrup']){
  templates[n]=scene.getObjectByName(n);if(!templates[n])throw Error('Missing tack part '+n)
 }
 return {templates,numberMaterials:new Map(),clothMaterials:new Map(),numberGeometry:new Map()}
}
// Each mount has a tailored saddle width, skirt depth and girth. Broad/horned
// heads use a bitless halter rather than stretching horse-shaped leather.
const raceTackFits={
 horse:{s:[1,1,1.06],belly:[.36,.66],head:[1.04,1.10,1.23],bit:[0,.005,.085]},
 akhal:{s:[.93,.94,.97],belly:[.33,.63],head:[.94,.91,1.04],bit:[0,.005,.08]},
 donkey:{s:[.88,.98,1.12],belly:[.36,.59],head:[.83,1.13,1.38],bit:[0,.005,.095]},
 camel:{s:[.96,1.02,1.03],belly:[.37,.75],halter:[.37,.21,.115,.075]},
 cow:{s:[1.05,1.15,1.20],belly:[.42,.76],halter:[.58,.57,.30,.085]},
 reindeer:{s:[.88,1.0,1.12],belly:[.36,.62],halter:[.32,.28,.15,.10]},
 stag:{s:[.87,.98,1.03],belly:[.33,.61],halter:[.36,.24,.145,.09]},
 rhino:{s:[1.10,1.22,1.63],belly:[.54,.79],halter:[.30,.24,.21,.18]},
 buffalo:{s:[1.09,1.24,1.67],belly:[.56,.86],halter:[.33,.32,.23,.18]},
 costume:{s:[1.07,1.08,1.55],belly:[.52,.59],halter:[.36,.24,.19,.15]}
}
// Per-vertex radial clearance (millimetres) for the original RaceCloth mesh.
// Measured against 60 mounted Akhal poses across idle, parade and race gaits.
const AKHAL_CLOTH_CLEARANCE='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AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAUACAAUABcAIwAhACwAIQArAB0AJwAVAB8ADAAWAAsAFQARABwAEQAcABIAHAAKABUADAAXABYAIAAdACgAIgAtACIALQAYACMACAAUAAAABQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAMAAgAOAA8AGwARABwADwAZAAcAEgAAAAoAAAAIAAAACwAEAA8AAQALAAAACAAAAAoACAATAA8AGgATAB4AEAAbAAQADwAAAAQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAEAAAAJAAEACwAAAAoAAAAEAAAAAAAAAAAAAAACAAAAAQAAAAIAAAAAAAAAAgAAAAUAAQALAAEADAAAAAoAAAADAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAIAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAYAAAAFAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAQALAAAACQAAAAEAAAAAAAAAAAAAAAAAAAAAAAAACwAEAA4AAAAEAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAIADQAGABEAAgAMAAAAAQAAAAAAAAAAAAAAAAAAAAAABAAPAAoAFQAHABIAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAwAPAAoAFAAHABIAAAAGAAAAAAAAAAAAAAAAAAAABgAJABQADAAXAAkAFAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAFABAADgAZABAAGwAHABEAAAAEAAAAAAAAAAIABwARABIAHAAPABoADAAWAAAAAwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAgAEwAQABoAEgAdABAAGwAGABAAAQALAAYAEAARABwAGQAkABAAGwAOABkAAAALAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABAAwACgAVAAsAFQALABYADQAXAAkAEwAHABIACQAUABAAGgATAB0ADgAZAA4AGQAJABQAAwAOAAAABgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAFAAIADQACAA0AAAALAAEADAADAA0ABQAPAAUAEAAHABEACwAWABAAGwAMABcACQAUAAwAFwAJABQAAwAOAAAACAAAAAEAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAGAAAABQACAAwABAAPAAMADgAFABAACgAVAAsAFgACAA0AAAAIAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAACAAEADAAGABEABwARAAIADQACAAwAAAALAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAwAAAAAACoANwAAAAAAdQCCAAAAAACwALwAAAAAANMA3wAAAAAA5QDwAAAAAADrAPYAAAAAAOEA7AAAAAAA2wDlAAAAAADRANsAAgAAAMkA0wAMAAEAwwDOABEABgDKANQAEQAHANQA3wANAAIA4ADrAAwAAgDiAO0ACwAAAOoA9QAAAAAA4ADsAAAAAADGANIAAAAAAJoApwAAAAAAOwBHAAAAAAAUACAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA='

// Keep the donor cloth's topology and UVs. Its measured envelope is in
// scaled saddle space, so convert the outward displacement to mesh space.
// Only the Akhal gets this geometry; every other mount keeps the donor fit.
function fitAkhalRaceCloth(asset,source,scale){
 const cache=asset.akhalClothGeometry??=new Map()
 if(cache.has(source))return cache.get(source)
 const pos=source.attributes.position,bytes=atob(AKHAL_CLOTH_CLEARANCE)
 if(pos.count*2!==bytes.length)return source
 const geometry=source.clone(),p=geometry.attributes.position
 for(let i=0;i<p.count;i++){
  const y=p.getY(i)*scale[1]+.45,z=p.getZ(i)*scale[2],r=Math.hypot(y,z)
  // Allow another 8 mm for interpolation between sampled animation frames.
  const d=(bytes.charCodeAt(i*2)+256*bytes.charCodeAt(i*2+1)+8)*.001
  if(r>0&&d>0){p.setY(i,(y*(1+d/r)-.45)/scale[1]);p.setZ(i,z*(1+d/r)/scale[2])}
 }
 geometry.computeVertexNormals();geometry.computeBoundingBox();geometry.computeBoundingSphere()
 cache.set(source,geometry);return geometry
}
function createRaceTack(T,asset,id,species,saddle,root,headDirection){
 const fit=raceTackFits[species],bootFit=jockeyBootFits[species],V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),Q=()=>new T.Quaternion(),Y=V(0,1,0)
 const set=new T.Group(),bridle=new T.Group(),loose=new T.Group()
 const leather=new T.MeshStandardMaterial({color:0x372820,roughness:.76}),metal=new T.MeshStandardMaterial({color:0xb4b3ae,roughness:.32,metalness:.7})
 const instantiate=name=>asset.templates[name].clone(true)
 const add=(parent,geometry,material)=>{const o=new T.Mesh(geometry,material);parent.add(o);o.castShadow=true;o.receiveShadow=true;return o}
 const seat=instantiate('RaceSaddle'),cloth=instantiate('RaceCloth');set.add(seat,cloth);set.scale.set(...fit.s)
 // A numbered fabric overlay follows the curved donor cloth rather than floating
 // as a billboard. Projection is mirrored on opposite sides, not the numeral.
 if(!asset.numberMaterials.has(id)){
  const canvas=document.createElement('canvas');canvas.width=canvas.height=256
  const c=canvas.getContext('2d');c.font='bold 174px Arial';c.textAlign='center';c.textBaseline='middle';c.lineWidth=7;c.strokeStyle='#242027';c.strokeText(String(id+1),128,133);c.fillStyle='#fffdf3';c.fillText(String(id+1),128,133)
  const texture=new T.CanvasTexture(canvas);texture.colorSpace=T.SRGBColorSpace
  asset.numberMaterials.set(id,new T.MeshStandardMaterial({map:texture,alphaTest:.4,roughness:.92,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2,side:T.DoubleSide}))
 }
 const overlays=[]
 cloth.traverse(o=>{
  if(!o.isMesh)return
  if(!asset.clothMaterials.has(id)){const m=o.material.clone();m.color.set(colors[id]);asset.clothMaterials.set(id,m)}
  o.material=asset.clothMaterials.get(id)
  const source=o.geometry
  if(species==='akhal')o.geometry=fitAkhalRaceCloth(asset,source,fit.s)
  let g=asset.numberGeometry.get(o.geometry)
  if(!g){
   const p=o.geometry.attributes.position,n=o.geometry.attributes.normal,original=source.attributes.position,index=o.geometry.index,verts=[],uv=[]
   const count=index?index.count:p.count
   for(let i=0;i<count;i+=3){
    const ix=[0,1,2].map(k=>index?index.getX(i+k):i+k)
    const side=Math.sign(ix.reduce((s,j)=>s+original.getZ(j),0))
    if(!side||ix.some(j=>side*original.getZ(j)<.19))continue
    for(const j of ix){verts.push(p.getX(j)+n.getX(j)*.0015,p.getY(j)+n.getY(j)*.0015,p.getZ(j)+side*.003)
     uv.push(.5+side*(original.getX(j)+.35)/.38,.5+(original.getY(j)+.195)/.31)}
   }
   g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(verts,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.computeVertexNormals();asset.numberGeometry.set(o.geometry,g)
  }
  const overlay=new T.Mesh(g,asset.numberMaterials.get(id));overlay.position.copy(o.position);overlay.quaternion.copy(o.quaternion);overlay.scale.copy(o.scale);overlays.push([o.parent,overlay])
 })
 for(const [p,o] of overlays)p.add(o)
 // Girth follows a mount-specific cross section, outside the belly.
 const [width,depth]=fit.belly
 const points=[]
 for(let i=0;i<=20;i++){const a=Math.PI*i/20;points.push(V(.14,-.10-depth*.86*Math.sin(a),width*Math.cos(a)))}
 const strip=new T.TubeGeometry(new T.CatmullRomCurve3(points),24,.024,8,false)
 const girth=add(saddle,strip,new T.MeshStandardMaterial({color:0x4a3c2f,roughness:.9}));girth.scale.x=1.5
 // A fitted head frame: donor tack is horse-shaped, other heads use tailored
 // straps below the antlers/horns. Align with the natural rest head yaw.
 const headFrame=new T.Group();bridle.add(headFrame)
 headFrame.rotation.y=Math.atan2(headDirection.z,-headDirection.x)
 const bits=[]
 const band=(pts,r=.014)=>add(headFrame,new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p=>V(...p))),18,r,6,false),leather)
 if(fit.head){
  const actual=instantiate('RaceBridle');actual.scale.set(...fit.head);headFrame.add(actual)
  for(const s of [-1,1])bits.push(V(fit.bit[0],fit.bit[1],s*fit.bit[2]))
 }else{
  const [length,height,wide,nose]=fit.halter
  // Open nostrils, band follows muzzle; side straps connect behind cheeks.
  band([[-.045,-.03,-nose],[-.075,.06,-nose],[-.10,.105,0],[-.075,.06,nose],[-.045,-.03,nose],[-.06,-.04,0],[-.045,-.03,-nose]],.013)
  for(const s of [-1,1]){
   band([[-.045,-.03,s*nose],[-length*.44,height*.35,s*wide*.87],[-length*.92,height*.79,s*wide]],.016)
   const ring=add(headFrame,new T.TorusGeometry(.035,.006,6,18),metal);ring.position.set(-.045,-.027,s*(nose+.014))
   bits.push(ring.position.clone())
  }
  band([[-length*.92,height*.79,-wide],[-length,height, -wide*.55],[-length,height+.025,0],[-length,height,wide*.55],[-length*.92,height*.79,wide]],.016)
 }
 // Dynamic, reusable strap segments. Width and thickness remain independent.
 const box=new T.BoxGeometry(1,1,1),segments=(count,w,d)=>Array.from({length:count},()=>({o:add(loose,box,leather),w,d}))
 const draw=(links,pts)=>links.forEach(({o,w,d},i)=>{const a=pts[i],b=pts[i+1],axis=b.clone().sub(a),len=axis.length();o.visible=len>.0001;o.position.copy(a).lerp(b,.5);o.quaternion.setFromUnitVectors(Y,axis.normalize());o.scale.set(w,len+.002,d)})
 const sides=[-1,1].map(s=>({s,iron:instantiate('RaceStirrup'),rein:segments(4,.014,.008),strap:segments(2,.037,.013)}))
 for(const side of sides)loose.add(side.iron)
 saddle.add(set);root.add(bridle,loose)
 function update(mouth,headDelta,riderRoot,contacts){
  bridle.position.copy(mouth);bridle.quaternion.copy(headDelta);bridle.updateWorldMatrix(true,true)
  const fromSaddle=p=>root.worldToLocal(saddle.localToWorld(p)),fromRider=p=>root.worldToLocal(riderRoot.localToWorld(p.clone()))
  for(const [i,{s,iron,rein,strap}] of sides.entries()){
   const hand=contacts.find(c=>c.side===s),attached=hand?.stirrup
   const buckle=fromSaddle(V(.045,-.045,s*width*.86)),park=fromSaddle(V(.165,bootFit.y-.055,s*bootFit.width))
   const ankle=attached?fromRider(hand.foot):park
   iron.position.copy(ankle);iron.quaternion.copy(attached?root.getWorldQuaternion(Q()).invert().multiply(riderRoot.getWorldQuaternion(Q())).multiply(hand.footDelta):saddle.quaternion)
   const ringTop=V(0,.129,0).applyQuaternion(iron.quaternion).add(iron.position)
   draw(strap,[buckle,buckle.clone().lerp(ringTop,.5).add(V(0,0,s*.012)),ringTop])
   const bit=root.worldToLocal(headFrame.localToWorld(bits[i].clone()))
   const grip=hand?.rein?fromRider(hand.grip):fromSaddle(V(-.15,.06,s*width*.78))
   const guide=grip.clone().lerp(bit,.47);guide.z=s*Math.max(Math.abs(guide.z),width*.82);guide.y=Math.max(guide.y-.035,fromSaddle(V(0,.015,0)).y-.10)
   const p1=grip.clone().lerp(guide,.5);p1.y-=.025
   const p3=guide.clone().lerp(bit,.5);p3.y-=.025
   draw(rein,[grip,p1,guide,p3,bit])
  }
 }
 return {update,loose}
}
