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
 const shots=[], candidates=[], finish=race.rank[0].time;
 const order=f=>f.map((h,id)=>({h,id})).filter(o=>o.h.state!=='Retired'&&o.h.state!=='Finished').sort((a,b)=>b.h.x-a.h.x);
 const weights={'Stumbling':8,'Temper tantrum':10,'Panic sprint':9,'Second wind':6,'Retired':3};
 for(const e of race.events)if(e.kind!=='Retired')candidates.push({time:e.time-.55,id:e.id,kind:'Incident',label:e.kind,score:weights[e.kind]||5});
 for(let t=5;t<finish-5;t+=1){
  const a=order(race.frames[Math.floor(t*Hz)]),b=order(race.frames[Math.floor((t-3)*Hz)]);
  if(a.length<2)continue;
  if(a[0].id!==b[0]?.id)candidates.push({time:t-.7,id:a[0].id,kind:'Overtake',score:8});
  for(let j=0;j<a.length;j++){const old=b.findIndex(o=>o.id===a[j].id);if(old-j>=3)candidates.push({time:t-.8,id:a[j].id,kind:'Comeback',score:7});}
  if(a[0].h.x-a[1].h.x<4)candidates.push({time:t,id:a[0].id,kind:'Battle',score:4});
 }
 let t=0;
 while(t<finish-5){
  const available=candidates.filter(c=>c.time>=t&&c.time<t+2.5&&c.time<finish-8).sort((a,b)=>b.score-a.score||a.time-b.time);
  const c=t>=4?available[0]:null;
  if(c){shots.push({...c,start:c.time,end:Math.min(c.time+4,finish-5)});t=c.time+6;}
  else{const kind=t===0?'Start':shots.length%3===1?'Aerial':'Low angle';shots.push({kind,start:t,end:Math.min(t+3.5,finish-5)});t+=7;}
 }
 return shots;
}
function broadcastShot(plan,t,lead){
 if(lead>=DISTANCE-85)return {kind:'Finish'};
 return plan.find(s=>t>=s.start&&t<s.end)||{kind:'Tracking'};
}
function editorialCamera(cam,s,T,frame,lead,wide,replay,shot){
 const xs=frame.map(h=>h.x);
 direct(cam,s,T,xs,lead,wide,replay||shot.kind==='Finish',null);
 if(wide||replay||shot.kind==='Finish'||shot.kind==='Tracking')return;
 const h=frame[shot.id]||frame[xs.indexOf(lead)];
 const [x,z,a]=track(h.x-1.85,h.y);
 const aerial=shot.kind==='Aerial',start=shot.kind==='Start',battle=shot.kind==='Battle'||shot.kind==='Overtake';
 const d=Math.max(aerial?42:start?25:battle?20:13,(aerial?60:start?32:battle?25:17)/cam.aspect);
 const height=aerial?d*.95:start?d*.55:shot.kind==='Low angle'?2.2:d*.32;
 const ahead=start?.65:shot.kind==='Low angle'?.8:.25;
 cam.position.set(x+d*(Math.sin(a)+ahead*Math.cos(a)),height,z+d*(Math.cos(a)-ahead*Math.sin(a)));
 cam.lookAt(x,1.3,z);
}
