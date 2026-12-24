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