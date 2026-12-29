// Presentation-only positions. They never enter simulate(), price(), or race standings.
const PARADE_SLOT_MS=9000, PARADE_MS=8*PARADE_SLOT_MS
const PARADE_Z=R-20, PARADE_X=-23, PARADE_SPEED=1.05, PARADE_SPACING=PARADE_SPEED*PARADE_SLOT_MS/1000
const PARADE_MIN_X=PARADE_X-4*PARADE_SPACING-3.5, PARADE_MAX_X=PARADE_X+4*PARADE_SPACING+3.5
const ENCLOSURE_X=28, ENCLOSURE_Z=R-21
// The parade has its own distance-driven gait, not the 6-7 metre racing stride.
const paradeStrides={horse:1.55,cow:1.45,camel:1.85,donkey:1.22,reindeer:1.48,stag:1.52,rhino:1.50,buffalo:1.55,costume:1.80}
function paradeAt(field,ms){
 const elapsed=Math.max(0,ms),pass=elapsed%PARADE_MS,ordered=field.slice().sort((a,b)=>a.gate-b.gate),slot=Math.floor(pass/PARADE_SLOT_MS)
 const seconds=elapsed/1000,travel=pass*PARADE_SPEED/1000,progress=(pass%PARADE_SLOT_MS)/PARADE_SLOT_MS
 // One continuous shot per entrant, hard cut to the next at the same walking
 // mark. Recycle the line far outside the lens; no rapid whip-pan between shots.
 const span=ordered.length*PARADE_SPACING,wrap=offset=>((offset+span/2)%span+span)%span-span/2
 const positions=field.map(h=>({x:PARADE_X+wrap(travel-h.gate*PARADE_SPACING-PARADE_SPACING/2),z:PARADE_Z,yaw:0,speed:PARADE_SPEED,cycle:seconds*PARADE_SPEED*2*Math.PI/(paradeStrides[h.species]||paradeStrides.horse)}))
 const featured=ordered[slot],p=positions[featured.id]
 return {id:featured.id,slot,x:p.x,z:p.z,seconds,progress,positions,species:featured.species,tallWardrobe:featured.costume==='hat'}
}
// A fixed trackside pedestal pans with the featured entrant. The lens is
// adjusted slowly for distance and runner height, not moved through the air.
// Leave sufficient lower-frame space for the profile graphic and the hooves.
function paradeCameraSpec(p,aspect){
 const tall=['camel','reindeer','stag'].includes(p.species),heavy=['rhino','buffalo','costume','camel'].includes(p.species)
 const height=(p.species==='camel'?3.7:tall?3.5:3.15)+(p.tallWardrobe?.75:0),width=heavy?5.0:4.4
 const narrow=aspect<1.4,cx=PARADE_X+2.1,cy=2.65,cz=PARADE_Z+11.8
 const tx=p.x+.20,ty=height*(narrow?.30:.37),tz=p.z
 const distance=Math.hypot(cx-tx,cy-ty,cz-tz)
 const zoom=1.02-.04*motionEase(0,1,p.progress)
 const vertical=Math.max(height*(narrow?1.90:(tall||p.tallWardrobe)?1.55:1.45),width*1.23/Math.max(.5,aspect))*zoom
 return {cx,cy,cz,tx,ty,tz,fov:clamp(2*Math.atan(vertical/(2*distance))*180/Math.PI,13,72)}
}
// Stalls load on separate, straight approach lanes; no simulation RNG is touched.
const GATE_LOAD_TRAVEL=6.8,GATE_LOAD_WALK=4.8,GATE_LOAD_STAGGER=.16,GATE_STARTER_PAUSE_MS=3000,GATE_CAMERA_CUT=6
function gateLoadingAt(field,ms){
 const seconds=Math.max(0,ms)/1000
 const positions=field.map(h=>{
  const departure=.35+h.gate*GATE_LOAD_STAGGER,arrival=departure+GATE_LOAD_WALK
  const u=clamp((seconds-departure)/GATE_LOAD_WALK,0,1),ramp=.11
  // Trapezoidal speed with eased-in/out acceleration, integrated into distance.
  const d=u<ramp?u*u/(2*ramp):u-ramp/2
  const progress=u>1-ramp?1-(1-u)*(1-u)/(2*ramp*(1-ramp)):d/(1-ramp)
  const travel=GATE_LOAD_TRAVEL*clamp(progress,0,1)
  const speed=GATE_LOAD_TRAVEL/(GATE_LOAD_WALK*(1-ramp))*Math.min(1,u/ramp,(1-u)/ramp)
  const [x,z,yaw]=track(-1.85-GATE_LOAD_TRAVEL+travel,(h.gate-3.5)*STALL_WIDTH)
  const rearOpen=1-motionEase(arrival+.12,arrival+.65,seconds)
  return {id:h.id,gate:h.gate,x,z,yaw,speed,cycle:travel*2*Math.PI/(paradeStrides[h.species]||paradeStrides.horse),loaded:seconds>=arrival,rearOpen}
 })
 const stalls=positions.slice().sort((a,b)=>a.gate-b.gate),loaded=stalls.filter(p=>p.loaded).length
 return {seconds,positions,stalls,loaded,secured:stalls.every(p=>p.rearOpen===0)}
}
function gateCameraSpec(p,aspect){
 const [x,z]=track(0),front=p.seconds>=GATE_CAMERA_CUT
 // Fixed rear three-quarter pedestal, then cut to the starting camera.
 const cx=x+(front?15:-13.8),cy=front?4.8:4.6,cz=z+(front?18:17)
 const tx=x+(front?-1:-5.7),ty=front?1.4:1.65,tz=z
 const distance=Math.hypot(cx-tx,cy-ty,cz-tz),width=23
 const vertical=front?width/Math.max(.5,aspect):Math.max(7.1,width/Math.max(.5,aspect))
 return {cx,cy,cz,tx,ty,tz,fov:clamp(2*Math.atan(vertical/(2*distance))*180/Math.PI,front?12:24,front?65:82)}
}
function enclosureAt(race,field,seconds){
 if(!race?.rank?.length)return null
 const winner=race.rank[0],h=race.frames.at(-1)[winner.id],mounted=(h.riderBlend||0)<.15&&h.riderState==='Mounted'
 const age=Math.max(0,seconds),celebrate=mounted?motionEase(.35,.85,age%5.5)*(1-motionEase(2.5,3.5,age%5.5)):0
 return {id:winner.id,x:ENCLOSURE_X,z:ENCLOSURE_Z,yaw:-.13,seconds:age,mounted,celebrate,tallWardrobe:mounted&&field[winner.id].costume==='hat'}
}
function presentationCamera(cam,scene,T,presentation){
 if(!scene.fog)scene.fog=new T.Fog(0xc1d8de,100,410)
 if(presentation.kind==='parade'||presentation.kind==='gate'){
  const p=presentation.kind==='gate'?gateCameraSpec(presentation,cam.aspect):paradeCameraSpec(presentation,cam.aspect)
  cam.position.set(p.cx,p.cy,p.cz);cam.lookAt(p.tx,p.ty,p.tz);cam.fov=p.fov;cam.updateProjectionMatrix();return
 }
 const cx=ENCLOSURE_X+3.7,cz=ENCLOSURE_Z+9.4,cy=2.85,targetY=presentation.tallWardrobe?1.86:1.55
 cam.position.set(cx,cy,cz);cam.lookAt(presentation.x,targetY,presentation.z)
 const distance=Math.hypot(cx-presentation.x,cz-presentation.z,cy-targetY),width=presentation.tallWardrobe?9.5:8.9
 cam.fov=clamp(2*Math.atan(width/(2*Math.max(.5,cam.aspect)*distance))*180/Math.PI,23,78);cam.updateProjectionMatrix()
}
// Physical infield paddock and winner's enclosure; no object enters a racing lane.
function addPresentationVenue(T,s,part,park=false){
 const white=0xf1eee2,green=0x35564b,stone=0x9c9a83
 const rail=(x1,x2,z,open=false)=>{
  for(let x=x1;x<=x2+.01;x+=2.8){if(open&&Math.abs(x-ENCLOSURE_X)<2.5)continue;part(s,white,x,.50,z,.10,1,.10)}
  for(const y of [.48,.95]){
   if(open){for(const [a,b] of [[x1,ENCLOSURE_X-2.5],[ENCLOSURE_X+2.5,x2]])part(s,white,(a+b)/2,y,z,b-a,.10,.095)}
   else part(s,white,(x1+x2)/2,y,z,x2-x1,.10,.095)
  }
 }
 // Long walking lane all inside the oval, front rail is low to expose the entrants.
 const lo=PARADE_MIN_X,hi=PARADE_MAX_X,z=PARADE_Z
 if(park)addPaddockSurfaces(T,s,part)
 else part(s,0x929e70,(lo+hi)/2,.019,z,hi-lo,.025,3.2)
 rail(lo,hi,z-2.5);for(let x=lo;x<=hi;x+=4)part(s,white,x,.32,z+3.8,.10,.64,.10)
 part(s,white,(lo+hi)/2,.58,z+3.8,hi-lo,.08,.09)
 const wx=ENCLOSURE_X,wz=ENCLOSURE_Z
 if(!park)part(s,0xb1b384,wx,.03,wz,11.8,.034,7.8)
 rail(wx-6,wx+6,wz-4);rail(wx-6,wx+6,wz+4,true)
 for(const x of [wx-6,wx+6]){
  for(const y of [.48,.95])part(s,white,x,y,wz,.10,.10,8)
  for(const dz of [-4,0,4])part(s,white,x,.5,wz+dz,.11,1,.11)
 }
 for(const x of [wx-4.8,wx+4.8]){
  if(!park)part(s,green,x,1.35,wz-3.8,.17,2.7,.17)
  part(s,stone,x,.23,wz-3.1,1.25,.46,1.15)
  for(let k=0;k<9;k++){
   const dx=(venueHash(k,x,91)-.5)*.9,dz=(venueHash(k,x,77)-.5)*.7
   part(s,0x497244,x+dx,.65,wz-3.1+dz,.28,.44,.28,0,true)
   part(s,[0xe8b34c,0xb83349,0xe8dfc4][k%3],x+dx,.87,wz-3.1+dz,.17,.17,.17,0,true)
  }
 }
 if(!park)part(s,green,wx,2.40,wz-3.82,9.8,.55,.18)
 if(!park)makeSign(T,s,"WINNER'S ENCLOSURE",wx,2.40,wz-3.715,9.5,.49,0,'#334e45','#f3e9ce')
 // Trophy on a branded pedestal behind the winner, with a light metallic cup and handles.
 part(s,green,wx+3.1,.48,wz-1.55,.88,.96,.88)
 part(s,white,wx+3.1,.95,wz-1.55,1.02,.10,1.02)
 if(park)return
 part(s,0xa47c36,wx+3.1,1.12,wz-1.55,.38,.24,.38)
 part(s,0xe1b855,wx+3.1,1.43,wz-1.55,.55,.53,.55,0,true)
 for(const side of [-1,1])part(s,0xdeb657,wx+3.1+.36*side,1.48,wz-1.55,.22,.35,.15,0,true)
}
// Animated spectators are instanced: two arms per person, with low-rate cheering updates.
function crowdLayout(){
 const people=[]
 for(let i=0;i<54;i++){const x=-70+i*2.6;people.push({x,z:R+17.8+(i%3)*.70,facing:Math.PI,seed:i+31})}
 for(let i=0;i<15;i++)people.push({x:PARADE_X-16+i*2.25,z:PARADE_Z-4.25-(i%2)*.55,facing:0,seed:117+i})
 for(let i=0;i<9;i++)people.push({x:ENCLOSURE_X-5.5+i*1.35,z:ENCLOSURE_Z-5.0-(i%2)*.35,facing:0,seed:202+i})
 return people
}
function makeTracksideCrowd(T,s){
 const people=crowdLayout(),n=people.length,material=new T.MeshStandardMaterial({roughness:.86}),body=new T.InstancedMesh(new T.SphereGeometry(.5,8,5),material,n),head=new T.InstancedMesh(new T.SphereGeometry(.5,8,5),material,n),legs=new T.InstancedMesh(new T.BoxGeometry(1,1,1),material,n*2),arms=new T.InstancedMesh(new T.BoxGeometry(1,1,1),material,n*2)
 const dummy=new T.Object3D(),col=new T.Color(),palette=[0x60788f,0x9b594b,0xccbfa3,0x618064,0x554b62,0xbda46f,0x496b65]
 function set(mesh,index,x,y,z,sx,sy,sz,rot,color){
  dummy.position.set(x,y,z);dummy.scale.set(sx,sy,sz);dummy.rotation.set(0,0,rot);dummy.updateMatrix();mesh.setMatrixAt(index,dummy.matrix)
  if(color!==undefined){col.setHex(color);mesh.setColorAt(index,col)}
 }
 people.forEach((p,i)=>{
  const h=.89+.2*venueHash(p.seed,7,31),c=palette[i%palette.length];p.h=h
  set(body,i,p.x,1.14*h,p.z,.39,.57*h,.3,0,c)
  set(head,i,p.x,1.62*h,p.z,.24,.29,.24,0,[0xdab18b,0x9a654d,0xd6b792,0xb78761][i%4])
  for(const side of [-1,1])set(legs,i*2+(side===1?1:0),p.x+.10*side,.46*h,p.z,.14,.83*h,.18,0,0x424b4d)
 })
 s.add(body,head,legs,arms);arms.instanceMatrix.setUsage(T.DynamicDrawUsage);arms.frustumCulled=false
 let last=-Infinity
 return {draw(now,excitement){
  if(now-last<.09&&now>=last)return
  last=now
  people.forEach((p,i)=>{for(const side of [-1,1]){
   const wave=.5+.5*Math.sin(now*(3.4+(i%4)*.18)+p.seed),lift=clamp(excitement*(.55+.45*wave)+(i%6===0?.14:0),0,1),a=side*(.15+lift*2.5)
   const shoulder=p.x+side*.21,l=.40*p.h
   set(arms,i*2+(side===1?1:0),shoulder+Math.sin(a)*l/2,1.34*p.h-Math.cos(a)*l/2,p.z,.105,l,.115,a,palette[i%palette.length])
  }})
  arms.instanceMatrix.needsUpdate=true
 }}
}
