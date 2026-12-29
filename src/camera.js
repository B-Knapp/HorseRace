function direct(cam,s,T,xs,lead,wide,replay,focusLane){
 const lapOffset=Math.min(DISTANCE-LAP,Math.floor(lead/LAP)*LAP)
 let front=Math.min(lead-lapOffset,LAP+4),span=Math.min(24,Math.max(0,lead-Math.min(...xs)))
 let focus=front-span*.30, distance=Math.max(19,(span+17)/(.61*cam.aspect))
 let [x,z,a]=track(focus),ahead=0,height=.48
 if(front<33){ahead=.62-front*.02;height=.42}
 else if(front<170){ahead=.45-(front-33)*.006;height=.87;distance*=1.17}
 else if(front<315){ahead=-.22+(front-170)*.003;height=.34}
 else if(front<458){ahead=.66-(front-315)*.006;height=.77;distance*=1.2}
 else if(front<580){ahead=.46-(front-458)*.005;height=.36}
 else if(lapOffset===0){ahead=.15;height=.45}
 else{
 x=Math.min(55,front-545);z=R;a=0;distance=Math.max(24,32/cam.aspect)
 ahead=(55-x)/distance;height=.51
 }
 if(focusLane!==null){
  ;[x,z,a]=track(front-1,focusLane)
  distance=Math.max(12,16/cam.aspect);height=.29;ahead=.32
 }else if(front>225&&front<267){
  distance=Math.max(23,25/cam.aspect);height=.23;ahead=(246-front)/distance
 }
 cam.position.set(x+distance*(ahead*Math.cos(a)+Math.sin(a)),distance*height,z+distance*(Math.cos(a)-ahead*Math.sin(a)))
 cam.lookAt(x,1.15,z);
 if(wide){
 let radius=Math.max(145,252/cam.aspect)
 cam.position.set(0,radius*1.38,radius*.86);cam.lookAt(0,0,11)
 s.fog=null;cam.far=Math.max(650,radius*3);cam.updateProjectionMatrix()
 }else if(!s.fog)s.fog=new T.Fog(0xc1d8de,100,410)
 if(replay&&!wide){
  cam.position.set(55,8,R+Math.max(28,27/cam.aspect))
  cam.lookAt(55,1,R)
 }
}
 // Precompute editorial shots from the recorded race, independent of render rate.
function broadcastPlan(race){
 const shots=[], finish=race.rank[0]?.time??race.endTime, minimum=9, anticipation=2.25;
 const finishStart=Math.max(0,finish-5);
 // Minor mishaps play out within the current shot. Only significant
 // incidents (including scripted chaos) may trigger editorial coverage.
 const major=new Set(['Rearing','Falling','Fall','Collision','Jockey falls','Jockey remounting']);
 const minor=new Set(['Stumbling','Temper tantrum']);
 const events=race.events.filter(e=>!minor.has(e.kind)&&(e.chaosKey||major.has(e.kind)));
 const importance=e=>e.priority??(e.kind==='Falling'||e.kind==='Fall'||e.kind==='Jockey falls'?3:e.kind==='Rearing'||e.kind==='Collision'||e.kind==='Jockey remounting'?2:1);
 const incidents=events.map(e=>({...e,priority:importance(e),start:Math.max(0,e.time-(e.category==='Global'?.85:anticipation))})).filter(e=>e.time<finishStart).sort((a,b)=>a.start-b.start);
 const order=t=>race.frames[Math.min(race.frames.length-1,Math.max(0,Math.floor(t*Hz)))].map((h,id)=>({h,id})).filter(o=>o.h.state!=='Retired'&&o.h.state!=='Finished').sort((a,b)=>b.h.x-a.h.x);
 let t=0,previous='';
 while(t<finishStart){
  const urgent=incidents.filter(e=>e.start<=t+.001&&e.time>=t).sort((a,b)=>b.priority-a.priority||a.time-b.time)[0];
  let shot;
  if(urgent)shot={kind:'Incident',id:urgent.id,label:urgent.kind,focusX:urgent.focusX,chaosKey:urgent.chaosKey};
  else if(!shots.length)shot={kind:'Tracking'};
  else{
   const now=order(t),before=order(t-4),leader=now[0];
   if(leader&&before[0]&&leader.id!==before[0].id&&previous!=='Overtake')shot={kind:'Overtake',id:leader.id};
   else if(leader&&now[1]&&leader.h.x-now[1].h.x<4&&previous!=='Battle')shot={kind:'Battle',id:leader.id};
   else shot={kind:previous==='Tracking'?(curve(leader?.h.x||0)?'Rail':((leader?.h.x||0)%LAP<320?'Infield':'Grandstand')):'Tracking'};
  }
  const gag=urgent?.chaosKey?race.incidents?.find(e=>e.uid===urgent.chaosUid):null;
  const cover=gag?(gag.key==='hounds'?gag.end+3.1:Math.min(gag.end,gag.start+(gag.category==='Global'?12:10))+.25):0;
  let end=Math.min(finishStart,Math.max(cover,t+(urgent?minimum:shot.kind==='Start'?minimum:movingShot(shot)?21:12)));
  // A fall can take over after the gag lands. Shorten anticipation if necessary.
  if(gag){
   const release=Math.max(t+6,gag.impact+2)
   const fall=incidents.find(e=>e.kind==='Falling'&&e.time>=release+.35&&e.start<end)
   if(fall)end=Math.min(end,Math.max(release,fall.start))
  }
  const next=incidents.find(e=>e.start>t+.001&&e.start<end&&(!urgent||e.priority>urgent.priority)&&(e.priority>=2||e.start-t>=minimum));
  if(next)end=next.start;
  const at=race.frames[Math.min(race.frames.length-1,Math.floor(t*Hz))];
  shots.push({...shot,start:t,end,mount:stationaryMount(shot,at)});previous=shot.kind;t=end;
 }
 shots.push({kind:'Finish',start:finishStart,end:Infinity});
 return shots
}

// Use the same seeded assignments as the animator. All timestamps are race
// seconds, except the desired lead and hold which are measured on television.
function directGaits(race,gaits){
 const shots=broadcastPlan(race)
 if(!gaits.size)return shots
 const rate=LIVE_RATE*1000,finish=shots.at(-1).start
 const reserved=shots.filter(s=>s.kind==='Incident').map(s=>{
  const gag=race.incidents?.find(e=>e.key===s.chaosKey&&e.start>=s.start&&e.start<s.end)
  // Once the pack has cleared a hazard or a punchline has played, we can cut.
  const release=gag?.category==='Global'?gag.start+5.5:gag?.end??s.start+6
  return {start:s.start,end:Math.min(s.end,Math.max(s.start+6,release))}
 })
 const cues=[]
 for(const gait of [...gaits.values()].sort((a,b)=>a.start-b.start)){
  const {id,key}=gait
  // Keep the original visual onset whenever possible. Search nearby recorded
  // frames for a clear window if a fall, another gait or a gag has the camera.
  const origin=Math.round(gait.start*Hz)
  let cue=null
  // In busy stretches allow a shorter lead and one full second in gait.
  for(const [before,after,limit] of [[.75,1.6,5],[.5,1.1,10],[.5,1.1,16]]){
   if(cue)break
   const lead=before*rate,hold=(key==='kangaroo'?1.42:key==='desync'?2.6:1.9)+after*rate
   for(let delta=0;delta<=limit*Hz&&!cue;delta++){
    for(const k of [origin-delta,origin+delta]){
     // The scored nose position must never depend on camera availability.
     if(key==='elastic'&&k!==origin)continue
     const onset=k/Hz,start=onset-lead,end=onset+hold
     if(start<0||end>finish||end>gait.finish)continue
     if(reserved.some(s=>s.start<end&&s.end>start))continue
     const h=race.frames[k]?.[id]
     if(!h||h.x<DISTANCE/3||h.x>DISTANCE-155||h.speed<8||h.air||h.rearPose)continue
     if(race.frames.slice(Math.floor(start*Hz),Math.ceil(end*Hz)).some(row=>{
      const r=row[id]
      return r.fallPose||r.sinkDepth||r.riderBlend||r.state==='Retired'
     }))continue
     if(race.incidents?.some(e=>e.key==='ufo'&&e.target===id&&e.end>start&&e.start<end))continue
     // These assignments belong solely to this sampler, never the simulation.
     gait.start=onset
     cue={kind:'Gait',id,key,start,end}
     cues.push(cue);reserved.push(cue)
     break
    }
   }
  }
 }
 if(!cues.length)return shots
 let plan=shots
 for(const cue of cues.sort((a,b)=>a.start-b.start)){
  cue.offset=gaitCameraOffset(race.frames,cue)
  const next=[]
  for(const s of plan){
   if(s.end<=cue.start||s.start>=cue.end){next.push(s);continue}
   if(s.start<cue.start)next.push({...s,end:cue.start})
   if(s.start<=cue.start)next.push(cue)
   // Never cut back to a finished incident.
   if(s.end>cue.end)next.push(s.kind==='Incident'?{kind:'Tracking',start:cue.end,end:s.end}:{...s,start:cue.end})
  }
  plan=next
 }
 // Absorb short pieces of ordinary coverage left between deliberate cuts.
 for(let i=1;i<plan.length-1;i++){
  const s=plan[i],prev=plan[i-1],next=plan[i+1]
  if(s.kind==='Incident'||s.kind==='Gait'||s.end-s.start>=6*rate)continue
  if(next.kind==='Gait'&&prev.kind!=='Incident'&&prev.kind!=='Gait')prev.end=s.end
  else if(prev.kind==='Gait'&&next.kind!=='Incident'&&next.kind!=='Gait'&&next.kind!=='Finish')next.start=s.start
  else if(prev.kind==='Gait'&&s.end-s.start<rate)prev.end=s.end
  else if(next.kind==='Gait'&&s.end-s.start<rate)next.start=s.start
  else continue
  plan.splice(i--,1)
 }
 for(const shot of plan){
  if(shot.kind!=='Finish')shot.mount=stationaryMount(shot,race.frames[Math.floor(shot.start*Hz)])
 }
 return plan
}

// Score rail positions once per shot. Prefer the outside unless another
// runner screens the subject. Never swivel between rails during a bound.
function gaitCameraOffset(frames,shot){
 let best=Infinity,offset
 for(const lane of [14,-14])for(const ahead of [2.5,-3.5,6,-6]){
  let score=0
  for(let i=Math.floor(shot.start*Hz);i<shot.end*Hz;i+=3){
   const frame=frames[i],h=frame[shot.id],distance=lane-h.y
   for(const other of frame){
    if(other===h||other.state==='Retired')continue
    const depth=(other.y-h.y)/distance
    if(depth>0&&depth<1)score+=Math.max(0,3.4-Math.abs(other.x-h.x-ahead*depth))
   }
  }
  if(score<best){best=score;offset={lane,ahead}}
 }
 return offset
}
function gaitCameraSpec(h,shot,aspect){
 const m=h.x-1.85,{lane,ahead}=shot.offset
 const [cx,cz]=cameraRail(m+ahead,lane),[tx,tz]=cameraRail(m-.28,h.y)
 const cy=shot.key==='helicopter'?6.3:4.3,ty=['tumbleweed','elastic','desync'].includes(shot.key)?1.45:2.02,d=Math.hypot(cx-tx,cy-ty,cz-tz)
 // Constant headroom includes the airborne jockey. Do not chase vertical motion.
 const height=Math.max(5.35,7.8/Math.max(.55,aspect))
 return {cx,cy,cz,tx,ty,tz,fov:2*Math.atan(height/(2*d))*180/Math.PI}
}
function broadcastShot(plan,t,lead){
 return plan.find(s=>t>=s.start&&t<s.end)||{kind:'Tracking'};
}
// Ease from the starting gate framing to the moving pack during the first
// bend. Weight the leading group rather than snapping to whichever runner
// happens to move into first place.
function startCameraFraming(frame,lead){
 const u=clamp((lead-16)/24,0,1),blend=u*u*(3-2*u)
 let lane=0,total=0
 for(const h of frame){
  const w=Math.exp(-Math.max(0,lead-h.x)/8)
  lane+=h.y*w;total+=w
 }
 const [x,z]=track(lead-1-.85*blend,blend*lane/Math.max(total,1e-6))
 return {x,z,width:23+9*blend}
}
function stationaryMount(shot,frame){
 const h=frame[shot.id]||frame.reduce((a,b)=>b.x>a.x?b:a)
 if(shot.kind==='Start'){const [cx,cz]=track(15,18);return [cx,4.8,cz]}
 const globalFocus=Number.isFinite(shot.focusX),focusM=globalFocus?shot.focusX+(shot.chaosKey==='marbles'?9:shot.chaosKey==='sinkhole'?3:0):h.x
 const m=globalFocus?focusM+16:shot.kind==='Winner'?h.x+9:h.x+Math.min(85,Math.max(25,h.speed*3))
 const [cx,cz]=track(m,shot.kind==='Rail'?12:shot.kind==='Infield'?-37:shot.kind==='Grandstand'?34:shot.kind==='Winner'?12:23)
 return [cx,shot.kind==='Rail'?3.8:shot.kind==='Infield'?4.5:shot.kind==='Grandstand'?10:shot.kind==='Winner'?3.4:shot.chaosKey==='sinkhole'?8:5.5,cz]
}
// Period television coverage: stationary trackside cameras on tripods and towers.
function editorialCamera(cam,s,T,frame,lead,wide,replay,shot){
 const xs=frame.map(h=>h.x);
 if(wide||replay||shot.kind==='Finish'){cam.fov=38;cam.updateProjectionMatrix();direct(cam,s,T,xs,lead,wide,replay||shot.kind==='Finish',null);return;}
 if(!s.fog)s.fog=new T.Fog(0xc1d8de,100,410);
 const h=frame[shot.id]||frame[xs.indexOf(lead)];
 const focusRider=shot.kind==='Incident'&&shot.label?.startsWith('Jockey')&&h.riderBlend>.35;
 const opening=shot.kind==='Start'?startCameraFraming(frame,lead):null;
 const globalFocus=Number.isFinite(shot.focusX),focusM=globalFocus?shot.focusX+(shot.chaosKey==='marbles'?9:shot.chaosKey==='sinkhole'?3:0):h.x
 // Pan with the middle of the field into and out of a shared obstacle.
 // Linger on the crossing itself, then follow the horses instead of empty turf.
 let subject=focusM
 if(globalFocus){
  const running=frame.filter(r=>r.state!=='Retired').map(r=>r.x).sort((a,b)=>b-a)
  const delta=(running[Math.floor(running.length/2)]??focusM)-focusM
  const u=clamp(Math.abs(delta)/20,0,1)
  subject+=delta*u*u*(3-2*u)
 }
 const [x,z]=opening?[opening.x,opening.z]:globalFocus?track(subject):focusRider?track(h.riderX,h.riderY):shot.chaosKey==='hounds'?track(h.x-7,Math.max(-7,h.y-3)):track(h.x-1.85,h.y);
 // Fixed physical mount is selected from the recorded shot-start frame.
 if(!shot.mount)shot.mount=stationaryMount(shot,frame);
 const [cx,cy,cz]=shot.mount;
 cam.position.set(cx,cy,cz);
 const focusY=shot.kind==='Gait'?2.02:globalFocus?2.1:shot.chaosKey==='ufo'?8.5:shot.chaosKey==='boot'?4.3:shot.chaosKey==='piano'?3.8:1.4+(h.air||0)*.75
 cam.lookAt(x,focusY,z);
 const distance=Math.hypot(cx-x,cy-focusY,cz-z);
 const width=shot.kind==='Gait'?Math.max(8,5.6*cam.aspect):opening?opening.width:shot.kind==='Incident'?(globalFocus?38:shot.chaosKey==='ufo'?42:shot.chaosKey==='hounds'?38:shot.chaosKey==='milk'?15:shot.chaosKey==='carrot'?12:shot.chaosKey==='boot'?32:shot.chaosKey==='piano'?26:18):shot.kind==='Winner'?13:32;
 cam.fov=Math.max(12,Math.min(65,2*Math.atan(width/(2*Math.max(.5,cam.aspect)*Math.max(1,distance)))*180/Math.PI));
 cam.updateProjectionMatrix();
}

// Camera car follows a continuous, recorded rail coordinate, not a horse transform.
// Work in unwrapped race metres so crossing the lap seam never resets the rig.
function cameraCarPath(race){
 const samples=[],step=1/Hz
 let position=-1.85,velocity=0,aim=position,lane=0,width=24,upper=null
 for(const frame of race.frames){
  const active=frame.filter(h=>h.state!=='Retired'&&h.state!=='Finished')
  const pack=active.length?active:frame.filter(h=>h.state!=='Retired')
  // Centre ordinary tracking on the densest group of up to six. Prefer
  // the leading group in a tie, and let the upper strip follow stragglers.
  const ordered=(pack.length?pack:frame).slice().sort((a,b)=>b.x-a.x)
  let best=0,count=0
  for(let i=0;i<ordered.length;i++){
   let n=1
   while(n<6&&i+n<ordered.length&&ordered[i].x-ordered[i+n].x<=25)n++
   if(n>count){best=i;count=n}
  }
  const runners=ordered.slice(best,best+count)
  const front=Math.max(...runners.map(h=>h.x)),weights=runners.map(h=>Math.exp(-Math.max(0,front-h.x)/22))
  const sum=weights.reduce((a,b)=>a+b,0)
  const centre=runners.reduce((s,h,i)=>s+(h.x-1.85)*weights[i],0)/sum
  const pace=runners.reduce((s,h,i)=>s+Math.max(0,h.speed||0)*weights[i],0)/sum
  const lateral=runners.reduce((s,h,i)=>s+h.y*weights[i],0)/sum
  // Feed-forward pack speed, plus a damped positional correction. Acceleration
  // is deliberately limited; a sudden surge or retirement is not a teleport.
  const desired=clamp(pace+(centre-position)*.55,0,37)
  velocity+=clamp((desired-velocity)*1.45,-8,8)*step
  position+=velocity*step
  aim+=(centre+pace*.44-aim)*(1-Math.exp(-step*2.1))
  lane+=(lateral-lane)*(1-Math.exp(-step*.9))
  const span=front-Math.min(...runners.map(h=>h.x))
  const desiredWidth=clamp(span+5,16,30)
  width+=(desiredWidth-width)*(1-Math.exp(-step*.65))
  const field=frame.filter(h=>h.state!=='Retired'&&(h.sinkDepth||0)<4.8)
  const bounds=overviewBounds(field.length?field:frame)
  if(!upper)upper={...bounds}
  else for(const key of Object.keys(bounds))upper[key]+=(bounds[key]-upper[key])*(1-Math.exp(-step*1.25))
  samples.push({position,aim,lane,width,velocity,...upper})
 }
 return samples
}
function carSample(samples,t){
 const f=clamp(t*Hz,0,samples.length-1),k=Math.floor(f),a=samples[k],b=samples[k+1]||a
 return Object.fromEntries(Object.keys(a).map(key=>[key,a[key]+(b[key]-a[key])*(f-k)]))
}
// Averaging nearby points rounds the offset lane at the straight/bend joins.
// This removes the instantaneous lateral-rail speed change of the raw oval.
function cameraRail(m,lane){
 const step=4,k=Math.floor(m/step),u=m/step-k,v=1-u
 const weights=[v*v*v/6,(3*u*u*u-6*u*u+4)/6,(-3*u*u*u+3*u*u+3*u+1)/6,u*u*u/6]
 const points=weights.map((_,i)=>track((k+i-1)*step,lane))
 return [0,1].map(axis=>points.reduce((sum,p,i)=>sum+p[axis]*weights[i],0))
}
function cameraCarSpec(sample,aspect){
 const center=sample.position,lead=clamp(sample.aim-center,-6,6)
 const [cx,cz]=cameraRail(center+2.5,14.5)
 const [tx,tz]=cameraRail(center+lead,sample.lane*.4)
 const cy=4.1,ty=1.45,distance=Math.hypot(cx-tx,cy-ty,cz-tz)
 const fov=clamp(2*Math.atan(sample.width/(2*Math.max(.55,aspect)*distance))*180/Math.PI,23,76)
 return {cx,cy,cz,tx,ty,tz,fov}
}
// Upper strip follows the live field (not isolated retired runners). Fit both
// projected axes, including a safety envelope for tall costumes and animals.
function overviewBounds(active){
 const points=active.map(h=>track(h.x-1.85,h.y))
 const minX=Math.min(...points.map(p=>p[0])),maxX=Math.max(...points.map(p=>p[0]))
 const minZ=Math.min(...points.map(p=>p[1])),maxZ=Math.max(...points.map(p=>p[1]))
 return {upperX:(minX+maxX)/2,upperZ:(minZ+maxZ)/2,upperM:(Math.max(...active.map(h=>h.x))+Math.min(...active.map(h=>h.x)))/2,upperSpread:Math.hypot(maxX-minX,maxZ-minZ)}
}
function fieldOverviewSpec(frame,aspect,sample){
 const eligible=frame.filter(h=>h.state!=='Retired'&&(h.sinkDepth||0)<4.8)
 const active=eligible.length?eligible:frame
 const points=active.map(h=>track(h.x-1.85,h.y))
 const {upperX:tx,upperZ:tz,upperM,upperSpread:spread}=sample||overviewBounds(active),ty=1.8
 const [, ,yaw]=track(upperM)
 const nx=Math.sin(yaw),nz=Math.cos(yaw),rx=nz,rz=-nx
 const cy=clamp(8+spread*.075,8,19)
 // Fixed modest elevation; adjust road distance before widening the lens.
 let distance=Math.max(18,spread*.46),fov=30
 for(let pass=0;pass<12;pass++){
  const hyp=Math.hypot(distance,cy-ty),s=(cy-ty)/hyp,c=distance/hyp
  let required=0
  for(const [x,z] of points){
   const dx=x-tx,dz=z-tz,out=dx*nx+dz*nz,side=dx*rx+dz*rz
   for(const y of [0,4.6]){
    const dy=y-ty,depth=hyp-out*c-dy*s,vertical=dy*c-out*s
    required=Math.max(required,(Math.abs(side)+2.4)/(Math.max(.5,depth)*aspect),(Math.abs(vertical)+.5)/Math.max(.5,depth))
   }
  }
  fov=2*Math.atan(Math.max(required*1.10,spread*.36/(hyp*aspect)))*180/Math.PI
  if(fov<=47)break
  distance*=1.28
 }
 return {cx:tx+nx*distance,cy,cz:tz+nz*distance,tx,ty,tz,fov:clamp(fov,10,65)}
}
function applyCameraSpec(cam,s,T,spec){
 if(!s.fog)s.fog=new T.Fog(0xc1d8de,100,410)
 cam.position.set(spec.cx,spec.cy,spec.cz);cam.lookAt(spec.tx,spec.ty,spec.tz)
 cam.fov=spec.fov;cam.updateProjectionMatrix()
}
function movingShot(shot){return ['Tracking','Battle','Overtake'].includes(shot?.kind)}
// Pixel-independent layout; renderer uses one canvas and one scene.
function broadcastViewports(w,h,split){
 const strip=split?Math.round(h*.20):0
 return {main:{x:0,y:0,w,h:h-strip},upper:strip?{x:0,y:h-strip,w,h:strip}:null}
}

// Live television rundown. Marks are on the unwrapped two-lap course.
// Only the physical posts drive cuts. Race events normally play inside a shot.
const coursePlans=new WeakMap()
function courseCoverage(plan,path,race){
 if(!path?.length||!race)return plan
 if(coursePlans.has(plan))return coursePlans.get(plan)
 const {frames,rank}=race,first=rank[0],finish=first?.time??race.endTime
 const at=m=>{
  const k=path.findIndex(p=>p.aim>=m)
  return k<0?finish:k/Hz
 }
 const cuts=[],add=(kind,start,id)=>cuts.push({kind,start,id,course:true})
 const post=Math.max(0,finish-1.35)
 add('Start',0)
 const release=frames.findIndex(row=>row.some(h=>h.x>=12))
 if(release>0&&release/Hz<post)add('Break',release/Hz)
 // Keep the break, rail pass and distant pan on the correct side of the oval.
 // If a gag overlaps a boundary, let it land before handing over.
 const scenes=(race.incidents||[]).map(e=>{
  const contacts=Object.values(e.contacts||{}).map(c=>c.start).filter(Number.isFinite)
  const thru=e.target==null?Math.max(e.start+4,...contacts)+1.65:e.end+(e.key==='hounds'?2.9:1)
  return {from:e.start,to:thru,id:e.target,key:e.key,x:e.x}
 })
 const reveals=plan.filter(s=>s.kind==='Gait').map(s=>({from:s.start,to:s.end,id:s.id,key:s.key,gait:true}))
 const focus=[...scenes,...reveals]
 for(const [m,kind] of [[150,'Tracking'],[466,'Approach'],[635,'Infield'],[890,'Rail'],[1008,'Grandstand']]){
  let start=at(m)
  for(const e of scenes)if(e.from<start&&start<e.to){
   // Move a neutral establishing cut earlier if the camera would miss its mark.
   const early=e.from-.5
   start=early<at(m-45)||early<cuts.at(-1).start+6||e.to-start<2.5?e.to:early
  }
  start=Math.max(start,cuts.at(-1).start+6)
  // Don't let the end of a long incident consume the entire home view.
  // Keep the same subject in both angles if the scene spans the handover.
  if(kind==='Grandstand'&&start>post-6)start=Math.max(cuts.at(-1).start+6,at(m))
  if(start>=post-5)continue
  add(kind,start)
 }
 // A single tight insert follows a late pass or a neck-and-neck duel. No reference
 // to final placings, and never take it over another reveal or the winning post.
 const last=cuts.at(-1)
 if(last.kind==='Grandstand'){
  let previous,duel=0
  for(let k=Math.floor(last.start*Hz);k<frames.length&&k/Hz<=post-2.1;k++){
   const row=frames[k],pair=row.filter(h=>h.state!=='Retired').sort((a,b)=>b.x-a.x)
   if(pair.length<2)continue
   const leader=row.indexOf(pair[0]),pass=previous!=null&&previous!==leader
   duel=pair[0].x-pair[1].x<1.1?duel+1:0
   if((pass||duel>=Hz)&&k/Hz>=last.start+6&&post-k/Hz<=4&&
     !focus.some(e=>e.from<post&&e.to>k/Hz)){
    add('Action',k/Hz);break
   }
   previous=leader
  }
 }
 if(first){
  add('Finish',post)
  // The simulation records only until the last finisher. Leave short finishes
  // on the post rather than manufacturing extra motion or delaying results.
  const through=Math.max(finish+1,Math.min(finish+2.4,(rank[2]?.time??finish)+.2))
  if(race.endTime-through>=1.1)add('Runout',through,first.id)
 }
 for(let i=0;i<cuts.length;i++){
  const s=cuts[i];s.end=cuts[i+1]?.start??Infinity
  s.focus=focus.filter(e=>e.from<s.end&&e.to>s.start)
 }
 coursePlans.set(plan,cuts)
 return cuts
}
function broadcastEase(u){u=clamp(u,0,1);return u*u*(3-2*u)}
function courseCameraSpec(shot,sample,aspect,t,frame){
 const {kind,start,end}=shot
 if(kind==='Start')return gateCameraSpec({seconds:GATE_CAMERA_CUT},aspect)
 const lens=(cx,cy,cz,tx,ty,tz,height)=>{
  const d=Math.hypot(cx-tx,cy-ty,cz-tz)
  return {cx,cy,cz,tx,ty,tz,fov:clamp(2*Math.atan(height/(2*d))*180/Math.PI,3,78)}
 }
 const ratio=Math.max(.6,aspect)
 if(kind==='Finish')return lens(48,6.2,R+36,48,1.55,R,Math.max(14,53/ratio))
 if(kind==='Runout'){
  const h=frame[shot.id],m=h.x-1.1
  const [tx,tz]=cameraRail(m,h.y),[cx,cz]=cameraRail(m+15,15)
  return lens(cx,3.2,cz,tx,1.65,tz,Math.max(7.4,16/ratio))
 }
 // Smoothing is in the sampled rail path. Scan the field once, from the
 // front group through midfield to the tail, without ever tracking a stride.
 const u=clamp((t-start)/(end-start),0,1),scan=broadcastEase((u-.08)/.8)
 const spread=Math.min(36,sample.upperSpread)
 let m=sample.aim,lane=sample.lane*.55,ty=1.65,room=6,width=sample.width
 if(kind==='Tracking'){
  m=sample.upperM+(.38-.74*scan)*spread+1.4
  width=16+4*Math.sin(Math.PI*u)
 }
 if(kind==='Action'){
  const front=frame.filter(h=>h.state!=='Retired').sort((a,b)=>b.x-a.x)
  if(front.length){
   m=front[0].x-1.5
   const weights=front.map(h=>Math.exp((h.x-front[0].x)/2))
   lane=front.reduce((a,h,i)=>a+h.y*weights[i],0)/weights.reduce((a,b)=>a+b,0)
  }
  width=14
 }
 let attention=0
 for(const e of shot.focus){
  if(t<e.from||t>=e.to)continue
  const h=frame[e.id],global=e.id==null
  if(!global&&!h)continue
  const w=Math.min(broadcastEase((t-e.from)/(e.gait?1.65:1.28)),broadcastEase((e.to-t)/1.75))*(1-attention)
  const subject=global?e.x:h.x-(e.key==='hounds'?6:1.85)
  const reach=global?13:e.key==='ufo'?26:16
  const target=m+clamp(subject-m,-reach,reach)
  const tall=e.key==='ufo'?20:e.key==='boot'?15:e.key==='piano'?12:global?9:7
  m+=(target-m)*w
  lane+=((global?0:h.y*.76)-lane)*w
  width+=((global?44:e.key==='hounds'?27:e.gait?15:19)-width)*w
  room+=(tall-room)*w;ty+=(tall*.38-ty)*w
  attention+=w
 }
 const [tx,tz]=cameraRail(m,lane)
 if(kind==='Tracking'||kind==='Action'){
  const rig=kind==='Action'?m+5:sample.position+clamp(m-sample.position,-8,8)*.64+1.8
  const [cx,cz]=cameraRail(rig,17+Math.max(0,room-7)*.55)
  return lens(cx,3.55,cz,tx,ty,tz,Math.max(room,width/ratio))
 }
 // Fixed pedestals. Physical distance controls subject size on the low pass.
 let cx,cy,cz,base,margin
 switch(kind){
  case 'Break':cx=75;cy=6;cz=0;base=13;margin=1.32;break
  case 'Approach':cx=36;cy=2.65;cz=R+20;base=7.8;margin=1;break
  case 'Infield':cx=6;cy=10;cz=R+20;base=21;margin=1.6;break
  case 'Rail':cx=-62;cy=5.9;cz=R-25;base=10;margin=1.12;break
  case 'Grandstand':cx=-22;cy=30;cz=R+33;base=13;margin=1.25;break
  default:return cameraCarSpec(sample,aspect)
 }
 const dx=cx-tx,dz=cz-tz,h=Math.hypot(dx,dz),d=Math.hypot(h,cy-ty)
 const [ax,az]=cameraRail(m+1,lane)
 const yaw=Math.atan2(az-tz,ax-tx)
 const along=Math.abs((dx*Math.cos(yaw)+dz*Math.sin(yaw))/h)
 const across=Math.abs((dx*Math.sin(yaw)-dz*Math.cos(yaw))/h)
 const depth=width*along+12*across
 const projected=(width*across+12*along)*margin/ratio
 const fit=Math.max(base,room+depth*Math.abs(cy-ty)/d,projected)
 const height=kind==='Approach'?Math.max(base+.105*d,room,projected*.83):fit
 return lens(cx,cy,cz,tx,ty,tz,height*d/Math.max(5,d-depth*.19))
}
