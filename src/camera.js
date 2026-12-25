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
 const major=new Set(['Stumbling','Temper tantrum','Rearing','Falling','Fall','Collision','Jockey falls','Jockey remounting']);
 const events=race.events.filter(e=>e.chaosKey||major.has(e.kind)).slice();
 // Include physical stumbles that originate outside the random incident engine.
 for(let k=1;k<race.frames.length;k++)for(let id=0;id<race.frames[k].length;id++){
  if(race.frames[k][id].state==='Stumbling'&&race.frames[k-1][id].state!=='Stumbling'&&!events.some(e=>e.id===id&&Math.abs(e.time-k/Hz)<1))
   events.push({time:k/Hz,id,kind:'Stumbling'});
 }
 const importance=e=>e.priority??(e.kind==='Falling'||e.kind==='Fall'||e.kind==='Jockey falls'?3:e.kind==='Rearing'||e.kind==='Collision'||e.kind==='Jockey remounting'?2:1);
 const incidents=events.map(e=>({...e,priority:importance(e),start:Math.max(0,e.time-(e.category==='Global'?.85:anticipation))})).filter(e=>e.time<finishStart).sort((a,b)=>a.start-b.start);
 const order=t=>race.frames[Math.min(race.frames.length-1,Math.max(0,Math.floor(t*Hz)))].map((h,id)=>({h,id})).filter(o=>o.h.state!=='Retired'&&o.h.state!=='Finished').sort((a,b)=>b.h.x-a.h.x);
 let t=0,previous='';
 while(t<finishStart){
  const urgent=incidents.filter(e=>e.start<=t+.001&&e.time>=t).sort((a,b)=>b.priority-a.priority||a.time-b.time)[0];
  let shot;
  if(urgent)shot={kind:'Incident',id:urgent.id,label:urgent.kind,focusX:urgent.focusX,chaosKey:urgent.chaosKey};
  else if(!shots.length)shot={kind:'Start'};
  else{
   const now=order(t),before=order(t-4),leader=now[0];
   if(leader&&before[0]&&leader.id!==before[0].id&&previous!=='Overtake')shot={kind:'Overtake',id:leader.id};
   else if(leader&&now[1]&&leader.h.x-now[1].h.x<4&&previous!=='Battle')shot={kind:'Battle',id:leader.id};
   else shot={kind:previous==='Tracking'?(shots.length%2?'Grandstand':'Rail'):'Tracking'};
  }
  const gag=urgent?.chaosKey?race.incidents?.find(e=>e.uid===urgent.chaosUid):null;
  const cover=gag?Math.min(gag.end,gag.start+(gag.category==='Global'?12:10))+.25:0;
  let end=Math.min(finishStart,Math.max(cover,t+(urgent?minimum:previous==='Tracking'?minimum:12)));
  const next=incidents.find(e=>e.start>t+.001&&e.start<end&&(!urgent||e.priority>urgent.priority));
  if(next)end=next.start;
  shots.push({...shot,start:t,end});previous=shot.kind;t=end;
 }
 shots.push({kind:'Finish',start:finishStart,end:Infinity});
 return shots;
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
// Period television coverage: stationary trackside cameras on tripods and towers.
function editorialCamera(cam,s,T,frame,lead,wide,replay,shot){
 const xs=frame.map(h=>h.x);
 if(wide||replay||shot.kind==='Finish'){cam.fov=38;cam.updateProjectionMatrix();direct(cam,s,T,xs,lead,wide,replay||shot.kind==='Finish',null);return;}
 if(!s.fog)s.fog=new T.Fog(0xc1d8de,100,410);
 const h=frame[shot.id]||frame[xs.indexOf(lead)];
 const focusRider=shot.kind==='Incident'&&shot.label?.startsWith('Jockey')&&h.riderBlend>.35;
 const opening=shot.kind==='Start'?startCameraFraming(frame,lead):null;
 const globalFocus=Number.isFinite(shot.focusX),focusM=globalFocus?shot.focusX+(shot.chaosKey==='marbles'?9:shot.chaosKey==='sinkhole'?3:0):h.x
 const [x,z]=opening?[opening.x,opening.z]:globalFocus?track(focusM):focusRider?track(h.riderX,h.riderY):track(h.x-1.85,h.y);
 // Select a physical camera once per editorial shot, then pan and zoom only.
 if(!shot.mount){
  if(shot.kind==='Start'){const [cx,cz]=track(15,18);shot.mount=[cx,4.8,cz]}
  else{
  const m=globalFocus?focusM+16:shot.kind==='Winner'?h.x+9:h.x+Math.min(85,Math.max(25,h.speed*3));
  const [cx,cz]=track(m,shot.kind==='Rail'?10:shot.kind==='Grandstand'?34:shot.kind==='Winner'?12:23);
  shot.mount=[cx,shot.kind==='Rail'?2.4:shot.kind==='Grandstand'?10:shot.kind==='Winner'?3.4:shot.chaosKey==='sinkhole'?8:5.5,cz];
  }
 }
 const [cx,cy,cz]=shot.mount;
 cam.position.set(cx,cy,cz);
 const focusY=globalFocus?2.1:shot.chaosKey==='ufo'?7:shot.chaosKey==='loop'?4.2:shot.chaosKey==='boot'?4.3:shot.chaosKey==='piano'?3.8:1.4+(h.air||0)*.75
 cam.lookAt(x,focusY,z);
 const distance=Math.hypot(cx-x,cy-focusY,cz-z);
 const width=opening?opening.width:shot.kind==='Incident'?(globalFocus?38:shot.chaosKey==='ufo'?32:shot.chaosKey==='loop'?27:shot.chaosKey==='hounds'?22:shot.chaosKey==='milk'?15:shot.chaosKey==='carrot'?12:shot.chaosKey==='boot'?32:shot.chaosKey==='piano'?26:shot.chaosKey==='hat'?13:18):shot.kind==='Winner'?13:32;
 cam.fov=Math.max(12,Math.min(65,2*Math.atan(width/(2*Math.max(.5,cam.aspect)*Math.max(1,distance)))*180/Math.PI));
 cam.updateProjectionMatrix();
}
