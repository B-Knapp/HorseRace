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
 let radius=Math.max(125,215/cam.aspect)
 cam.position.set(0,radius*1.38,radius*.75);cam.lookAt(0,0,0)
 s.fog=null;cam.far=Math.max(650,radius*3);cam.updateProjectionMatrix()
 }else if(!s.fog)s.fog=new T.Fog(0xcce5e3,90,390)
 if(replay&&!wide){
  cam.position.set(55,8,R+Math.max(28,27/cam.aspect))
  cam.lookAt(55,1,R)
 }
}
 // Precompute editorial shots from the recorded race, independent of render rate.
function broadcastPlan(race){
 const shots=[], finish=race.rank[0].time, minimum=9, anticipation=2.25;
 const finishStart=Math.max(0,finish-5);
 const major=new Set(['Stumbling','Temper tantrum','Falling','Fall','Collision','Jockey falls']);
 const events=race.events.filter(e=>major.has(e.kind)).slice();
 // Include physical stumbles that originate outside the random incident engine.
 for(let k=1;k<race.frames.length;k++)for(let id=0;id<race.frames[k].length;id++){
  if(race.frames[k][id].state==='Stumbling'&&race.frames[k-1][id].state!=='Stumbling'&&!events.some(e=>e.id===id&&Math.abs(e.time-k/Hz)<1))
   events.push({time:k/Hz,id,kind:'Stumbling'});
 }
 const incidents=events.map(e=>({...e,start:Math.max(0,e.time-anticipation)})).filter(e=>e.time<finishStart).sort((a,b)=>a.start-b.start);
 const order=t=>race.frames[Math.min(race.frames.length-1,Math.max(0,Math.floor(t*Hz)))].map((h,id)=>({h,id})).filter(o=>o.h.state!=='Retired'&&o.h.state!=='Finished').sort((a,b)=>b.h.x-a.h.x);
 let t=0,previous='';
 while(t<finishStart){
  const urgent=incidents.find(e=>e.start<=t+.001&&e.time>=t);
  let shot;
  if(urgent)shot={kind:'Incident',id:urgent.id,label:urgent.kind};
  else if(!shots.length)shot={kind:'Start'};
  else{
   const now=order(t),before=order(t-4),leader=now[0];
   if(leader&&before[0]&&leader.id!==before[0].id&&previous!=='Overtake')shot={kind:'Overtake',id:leader.id};
   else if(leader&&now[1]&&leader.h.x-now[1].h.x<4&&previous!=='Battle')shot={kind:'Battle',id:leader.id};
   else shot={kind:previous==='Tracking'?(shots.length%2?'Aerial':'Low angle'):'Tracking'};
  }
  let end=Math.min(finishStart,t+(urgent?minimum:previous==='Tracking'?minimum:12));
  const next=incidents.find(e=>e.start>t+.001&&e.start<end);
  if(next&&!urgent)end=next.start;
  shots.push({...shot,start:t,end});previous=shot.kind;t=end;
 }
 shots.push({kind:'Finish',start:finishStart,end:Infinity});
 return shots;
}
function broadcastShot(plan,t,lead){
 return plan.find(s=>t>=s.start&&t<s.end)||{kind:'Tracking'};
}
function editorialCamera(cam,s,T,frame,lead,wide,replay,shot){
 const xs=frame.map(h=>h.x);
 direct(cam,s,T,xs,lead,wide,replay||shot.kind==='Finish',null);
 if(wide||replay||shot.kind==='Finish')return;
 const h=frame[shot.id]||frame[xs.indexOf(lead)];
 const [x,z,a]=track(h.x-1.85,h.y);
 const aerial=shot.kind==='Aerial',start=shot.kind==='Start',battle=shot.kind==='Battle'||shot.kind==='Overtake';
 const tracking=shot.kind==='Tracking';
 const d=Math.max(aerial?42:start?25:tracking?27:battle?20:13,(aerial?60:start?32:tracking?35:battle?25:17)/cam.aspect);
 const height=aerial?d*.95:start?d*.55:shot.kind==='Low angle'?2.2:d*.32;
 const ahead=start?.65:shot.kind==='Low angle'?.8:.25;
 cam.position.set(x+d*(Math.sin(a)+ahead*Math.cos(a)),height,z+d*(Math.cos(a)-ahead*Math.sin(a)));
 cam.lookAt(x,1.3,z);
}
