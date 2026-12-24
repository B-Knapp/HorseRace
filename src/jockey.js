// Independent jockey motion is part of the deterministic race simulation, not render time.
function riderEase(x){x=clamp(x,0,1);return x*x*(3-2*x)}
function riderSideFor(h,pack){
 let best=1,score=-Infinity
 for(const side of [-1,1]){
  const lane=h.y+side*1.3
  if(Math.abs(lane)>6.65)continue
  let room=10
  for(const o of pack)if(o!==h&&!o.time&&Math.abs(raceGap(h,o))<8)room=Math.min(room,Math.abs(lane-o.y))
  if(room>score){score=room;best=side}
 }
 return best
}
function startJockeyIncident(h,t,random,events,kind,pack){
 if(h.riderState!=='Mounted'||h.dnf||h.time)return
 const p=kind==='Falling'?.84:kind==='Rearing'?.62:1
 if(random()>=p)return
 h.riderPlan={
  start:t,kind,hang:.22+random()*.42,
  dismount:random()<(kind==='Falling'?.86:kind==='Rearing'?.62:.60),
  wait:random()<(kind==='Falling'?.80:kind==='Rearing'?.67:.49),
  side:riderSideFor(h,pack),down:.65+random()*1.25,runSpeed:5.5+random()*1.45
 }
 h.riderSide=h.riderPlan.side;h.riderState='Hanging on';h.riderHang=0
 if(kind!=='Jockey loses balance')events.push({time:t,id:h.id,kind:'Jockey loses balance'})
}
function riderWaiting(h,t){
 const p=h.riderPlan
 return !!p&&p.wait&&!h.dnf&&!h.time&&['Falling off','On ground','Getting up','Chasing','Remounting'].includes(h.riderState)&&t-p.dismountTime<10
}
function resetMounted(h){
 h.riderState='Mounted';h.riderBlend=0;h.riderHang=0;h.riderRoll=0;h.riderPitch=0;h.riderHeight=1.62
 h.riderX=h.x-1.85;h.riderY=h.y;h.riderSpeed=0;h.riderPlan=null
}
function advanceJockey(h,t,pack,events){
 const p=h.riderPlan
 if(h.riderState==='Mounted'||!p){
  h.riderX=h.x-1.85;h.riderY=h.y;h.riderBlend=0;h.riderHang=0;return
 }
 if(h.riderState==='Hanging on'){
  const a=clamp((t-p.start)/p.hang,0,1)
  h.riderHang=Math.sin(a*Math.PI*.7)
  h.riderX=h.x-1.85;h.riderY=h.y
  if(a<1)return
  if(!p.dismount){resetMounted(h);events.push({time:t,id:h.id,kind:'Jockey holds on'});return}
  h.riderState='Falling off';p.dismountTime=p.stage=t
  h.riderSpeed=Math.min(h.v,11.5);h.riderX=h.x-1.85;h.riderY=h.y
  h.riderHeight=1.60;h.riderRoll=0;h.riderPitch=0;h.riderBlend=0
  events.push({time:t,id:h.id,kind:'Jockey falls'})
 }
 if(h.riderState==='Falling off'){
  const a=clamp((t-p.stage)/.78,0,1),e=riderEase(a)
  h.riderBlend=riderEase(a*1.35);h.riderHang=1-e
  h.riderX+=h.riderSpeed*dt;h.riderSpeed=Math.max(0,h.riderSpeed-18*dt)
  h.riderY=clamp(h.riderY+p.side*1.7*dt,-6.65,6.65)
  h.riderHeight=1.60*(1-e)+.25*e+.20*Math.sin(Math.PI*a)
  h.riderRoll=p.side*1.48*e;h.riderPitch=-.62*Math.sin(Math.PI*a)
  if(a>=1){h.riderState='On ground';p.stage=t;h.riderSpeed=0;h.riderBlend=1}
  return
 }
 if(h.riderState==='On ground'){
  if(t-p.stage<p.down)return
  h.riderState='Getting up';p.stage=t
 }
 if(h.riderState==='Getting up'){
  const a=riderEase((t-p.stage)/.7)
  h.riderHeight=.25+.53*a;h.riderRoll=p.side*1.48*(1-a);h.riderPitch=0
  if(a<1)return
  h.riderState=h.dnf||h.time?'Left behind':'Chasing';p.stage=t
  if(h.riderState==='Chasing')events.push({time:t,id:h.id,kind:'Jockey chasing'})
 }
 if(h.riderState==='Chasing'){
  const goalX=h.x-1.85,goalY=clamp(h.y+p.side*.72,-6.65,6.65)
  const dx=goalX-h.riderX,dy=goalY-h.riderY,dist=Math.hypot(dx,dy)
  if(h.dnf||h.time||t-p.stage>6.5||Math.abs(dx)>32){h.riderState='Left behind';p.stage=t;h.riderSpeed=0;events.push({time:t,id:h.id,kind:'Riderless'});return}
  if(Math.abs(dx)<.90&&Math.abs(h.riderY-h.y)<1.3&&h.v<3.2&&h.fallPose<.06&&h.rearPose<.06){
   h.riderState='Remounting';p.stage=t;h.riderSpeed=0;events.push({time:t,id:h.id,kind:'Jockey remounting'});return
  }
  const step=Math.min(dist,p.runSpeed*dt)
  if(dist>.001){h.riderX+=dx/dist*step;h.riderY=clamp(h.riderY+dy/dist*step,-6.65,6.65)}
  h.riderSpeed=step*Hz;h.riderDir=dx<-.15?-1:1;h.riderCycle+=step*5.5
  return
 }
 if(h.riderState==='Remounting'){
  if(h.dnf||h.time||h.fallPose>.2){h.riderState='Left behind';p.stage=t;h.riderBlend=1;return}
  const a=riderEase((t-p.stage)/.95)
  h.riderBlend=1-a;h.riderHeight=.78+.79*a;h.riderRoll=-p.side*.25*Math.sin(Math.PI*a)
  h.riderX+=(h.x-1.85-h.riderX)*.3;h.riderY+=(h.y-h.riderY)*.3
  if(a>=1){resetMounted(h);events.push({time:t,id:h.id,kind:'Jockey remounted'})}
  return
 }
 if(h.riderState==='Left behind'){
  // Walk out of the racing line and wait visibly near the rail.
  const y=p.side*6.65,dy=clamp(y-h.riderY,-dt*1.8,dt*1.8)
  h.riderY+=dy;h.riderSpeed=Math.abs(dy)*Hz;h.riderCycle+=Math.abs(dy)*5.5
  h.riderDir=1;h.riderHeight=.78;h.riderBlend=1;h.riderRoll=h.riderPitch=0
 }
}
function detachedObstacles(pack){
 const hazards=[]
 for(const h of pack)if(h.riderBlend>.52&&h.riderState!=='Remounting'){
  hazards.push({id:100+h.id,owner:h.id,riderObstacle:true,x:h.riderX+1.85,y:h.riderY,v:h.riderSpeed||0,fallPose:h.riderState==='On ground'||h.riderState==='Falling off'?1:0,state:h.riderState})
 }
 return hazards
}
