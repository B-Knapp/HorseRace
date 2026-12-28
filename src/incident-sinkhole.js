// CC0 scan textures from Poly Haven, custom terrain geometry.
// Pure presentation: the mouth is centered on chaos.js's unchanged collision
// ellipse (e.x+3, lane 0), with its recorded opening and debris timing.
const INCIDENT_SINK_RADII=[5.6,4.35]
function incidentSinkEdge(a){
 return 1+.026*Math.sin(7*a+.4)+.017*Math.cos(13*a+.2)+.025*Math.sin(3*a-.8)+.012*Math.cos(23*a)
}
function incidentSinkRandom(seed){
 let state=seed>>>0;return ()=>((state=Math.imul(state,1664525)+1013904223>>>0)/4294967296)
}
// Both course surfaces (the huge under-plane and turf strip) need to be
// cut at the same world-space location. Bind their shaders once at startup;
// draw() only changes shared uniforms. No shader recompilation per incident,
// no changes to crowd/horse/sky materials, and no gameplay dependency.
function bindIncidentSinkholeGround(T,groundObjects){
 const data={transform:{value:new T.Vector4(0,0,1,0)},opening:{value:0}}
 const seen=new Set()
 for(const object of groundObjects||[]){
  object.traverse(o=>{
   if(!o.isMesh)return
   for(const material of Array.isArray(o.material)?o.material:[o.material]){
    if(!material||seen.has(material)||!material.isMeshStandardMaterial)continue
    seen.add(material)
    const previousCompile=material.onBeforeCompile,previousKey=material.customProgramCacheKey()
    material.onBeforeCompile=function(shader,renderer){
     previousCompile.call(this,shader,renderer)
     shader.uniforms.uIncidentSinkTransform=data.transform
     shader.uniforms.uIncidentSinkOpening=data.opening
     shader.vertexShader=shader.vertexShader
      .replace('#include <common>','#include <common>\nvarying vec2 vIncidentSinkXZ;')
      .replace('#include <project_vertex>','vIncidentSinkXZ = ( modelMatrix * vec4( transformed, 1.0 ) ).xz;\n#include <project_vertex>')
     shader.fragmentShader=shader.fragmentShader
      .replace('#include <common>',`#include <common>
       varying vec2 vIncidentSinkXZ;
       uniform vec4 uIncidentSinkTransform;
       uniform float uIncidentSinkOpening;`)
      .replace('#include <clipping_planes_fragment>',`#include <clipping_planes_fragment>
       if(uIncidentSinkOpening > 0.001){
        vec2 d=vIncidentSinkXZ-uIncidentSinkTransform.xy;
        float c=uIncidentSinkTransform.z, s=uIncidentSinkTransform.w;
        vec2 el=vec2(c*d.x-s*d.y,s*d.x+c*d.y)/vec2(5.6,4.35)/uIncidentSinkOpening;
        float r2=dot(el,el);
        if(r2<.84) discard;
        if(r2<1.22){
         float a=atan(el.y,el.x);
         float edge=1.0+.026*sin(7.0*a+.4)+.017*cos(13.0*a+.2)+.025*sin(3.0*a-.8)+.012*cos(23.0*a);
         if(r2<edge*edge) discard;
        }
       }`)
    }
    material.customProgramCacheKey=()=>previousKey+'|incidentSinkholeGround-v1'
    material.needsUpdate=true
   }
  })
 }
 return data
}
function setIncidentSinkholeGround(data,group,opening){
 if(!data)return
 if(!group){data.opening.value=0;return}
 const a=group.rotation.y
 data.transform.value.set(group.position.x,group.position.z,Math.cos(a),Math.sin(a))
 // Match the actual group scale, including the small starting floor.
 data.opening.value=Math.max(.01,opening)
}
async function loadIncidentSinkhole(T){
 const loader=new T.TextureLoader(),pack={}
 try{
  await Promise.all(['roots','grass','rock'].flatMap(kind=>['color','normal'].map(async channel=>{
   const tex=await loader.loadAsync('./assets/incident/sinkhole/'+kind+'-'+channel+'.webp?v=1')
   tex.wrapS=tex.wrapT=T.RepeatWrapping
   tex.colorSpace=channel==='color'?T.SRGBColorSpace:T.NoColorSpace
   tex.anisotropy=4
   pack[kind+'_'+channel]=tex
  })))
  return pack
 }catch(error){
  console.warn('Sinkhole scan textures unavailable; using original procedural incident',error)
  return null
 }
}
// Indexed contour bands: 144 segments keep shader-cutout silhouette aligned
// to the irregular 23rd-harmonic edge; duplicated seam permits repeat UVs.
// Each ring specifies radius relative to the mouth, depth, radial corrugation,
// height relief, and independent ambient-darkening factor.
function incidentSinkBand(T,rings,mat,tiles=14,top=false,startingRing=0){
 const slices=144,positions=[],uv=[],colors=[],index=[]
 for(let j=0;j<rings.length;j++){
  const [radius,y,rough,height,brightness]=rings[j]
  for(let i=0;i<=slices;i++){
   const a=i/slices*2*Math.PI,phase=j+startingRing
   const scallop=(.54*Math.sin(9*a+.8*phase)+.30*Math.cos(17*a-1.6*phase)+.16*Math.sin(31*a+phase))
   const r=incidentSinkEdge(a)*radius+rough*scallop
   const h=y+height*(.64*Math.sin(11*a+.9*phase)+.36*Math.cos(29*a+phase))
   const x=INCIDENT_SINK_RADII[0]*r*Math.cos(a),z=INCIDENT_SINK_RADII[1]*r*Math.sin(a)
   positions.push(x,h,z)
   if(top)uv.push(x*.86,z*.86)
   else uv.push(i/slices*tiles,-y*.82+.16*Math.sin(4*a))
   const shade=brightness*(.93+.07*Math.cos(9*a+.7*phase))
   colors.push(shade,shade,shade)
   if(j>0&&i<slices){
    const a0=(j-1)*(slices+1)+i,b=a0+1,d=j*(slices+1)+i,c=d+1
    // Top normals face up, side normals face in toward the falling runner.
    index.push(a0,d,b,b,d,c)
   }
  }
 }
 const geometry=new T.BufferGeometry()
 geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3))
 geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 geometry.setIndex(index);geometry.computeVertexNormals()
 return new T.Mesh(geometry,mat)
}
function makeIncidentSinkhole(T,pack){
 if(!pack)return null
 const group=new T.Group();group.name='Scanned turf sinkhole'
 const random=incidentSinkRandom(0x9360a1),debris=[]
 const makeMat=(kind,tint,scale)=>new T.MeshStandardMaterial({
  map:pack[kind+'_color']||null,normalMap:pack[kind+'_normal']||null,normalScale:new T.Vector2(scale,scale),
  color:tint,roughness:.97,metalness:0,vertexColors:true,side:T.DoubleSide
 })
 const turf=makeMat('grass',0x9eab87,.50)
 const roots=makeMat('roots',0x9b7d62,.68)
 const rock=makeMat('rock',0x8e8278,.62)
 // Torn sod is a very narrow, uneven lip, not a ring of rocks or a mound.
 // Overlap the clipped plane by a few centimeters so subpixel ragged edges
 // cannot expose the background at a very shallow camera angle.
 const lip=incidentSinkBand(T,[
  [1.070,.022,.011,.003,.80],
  [1.026,.070,.001,.033,.89],
  [1.009,.063,0,.025,.79]
 ],turf,12,true)
 lip.name='Torn sod lip';group.add(lip)
 // Roots/soil strata descend immediately behind the lip, ending in
 // naturally corrugated rock. Darkening is baked per vertex rather than
 // additional light/shadow passes.
 const upper=incidentSinkBand(T,[
  [1.009,.063,0,.025,.67],
  [.984,-.24,.018,.085,.53],
  [.980,-.62,.030,.105,.41],
  [.937,-1.15,.031,.145,.30],
  [.963,-1.76,.040,.16,.20]
 ],roots,17,false,2)
 upper.name='Exposed roots and soil';group.add(upper)
 const shaft=incidentSinkBand(T,[
  [.963,-1.76,.040,.16,.20],
  [.904,-2.30,.066,.22,.14],
  [.849,-2.98,.060,.28,.105],
  [.745,-3.8,.063,.23,.073],
  [.669,-4.8,.034,.15,.045],
  [.48,-5.25,.035,.10,.023],
  [.015,-5.65,.005,.01,.012],
  [0,-5.66,0,0,.01]
 ],rock,15,false,6)
 shaft.name='Deep fractured cliff shaft';group.add(shaft)
 // Uneven thin fracture traces radiate through surrounding turf.
 const crackPos=[],crackUv=[]
 for(let i=0;i<16;i++){
  const a=i*Math.PI*2/16+(random()-.5)*.25
  const length=.07+random()*.19,origin=incidentSinkEdge(a)*1.045
  let previous=null
  for(let j=0;j<=5;j++){
   const q=j/5,angle=a+(random()-.5)*.020*q,rad=origin+q*length
   const x=5.6*rad*Math.cos(angle),z=4.35*rad*Math.sin(angle)
   const halfWidth=.045*(1-q)+.006,dx=Math.sin(angle)*halfWidth,dz=-Math.cos(angle)*halfWidth
   const pair=[[x-dx,.032,z-dz],[x+dx,.032,z+dz]]
   if(previous){
    for(const v of [previous[0],previous[1],pair[1],previous[0],pair[1],pair[0]]){
     crackPos.push(...v);crackUv.push(v[0]*.65,v[2]*.65)
    }
   }
   previous=pair
  }
 }
 const crackGeo=new T.BufferGeometry();crackGeo.setAttribute('position',new T.Float32BufferAttribute(crackPos,3));crackGeo.setAttribute('uv',new T.Float32BufferAttribute(crackUv,2));crackGeo.computeVertexNormals()
 const crackMat=new T.MeshStandardMaterial({color:0x3b2a19,map:pack.roots_color,roughness:1,side:T.DoubleSide})
 group.add(new T.Mesh(crackGeo,crackMat))
 // A handful of broken, UV-mapped sod/stone wedges. Their independent
 // deterministic ballistic motion remains driven by the existing incident.
 const debrisGeometry=new T.IcosahedronGeometry(1,1)
 const p=debrisGeometry.getAttribute('position')
 for(let i=0;i<p.count;i++){
  const x=p.getX(i),y=p.getY(i),z=p.getZ(i)
  const s=.82+.15*Math.sin(21*x+11*y+8*z)+.075*Math.sin(19*x-31*z)
  p.setXYZ(i,x*s,y*s,z*s)
 }
 p.needsUpdate=true;debrisGeometry.computeVertexNormals()
 const turfChunk=new T.MeshStandardMaterial({color:0xa79a75,map:pack.grass_color,normalMap:pack.grass_normal,normalScale:new T.Vector2(.3,.3),roughness:.98})
 const rockChunk=new T.MeshStandardMaterial({color:0x7f7261,map:pack.rock_color,normalMap:pack.rock_normal,normalScale:new T.Vector2(.36,.36),roughness:.98})
 for(let i=0;i<12;i++){
  const mesh=new T.Mesh(debrisGeometry,i%3?turfChunk:rockChunk)
  mesh.scale.set(.16+random()*.19,.09+random()*.13,.13+random()*.17)
  mesh.name='Fractured turf debris '+(i+1)
  const a=i*2.4;mesh.position.set(6.1*Math.cos(a),.25,5*Math.sin(a));mesh.rotation.set(i,2*i,.4*i)
  group.add(mesh);debris.push(mesh)
 }
 return {group,debris}
}
