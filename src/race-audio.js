// Runtime Foley is synchronized to the simulation; the ambient bed is a loop,
// separate from the timed hoof/gate cues. Audio cannot affect race randomness.
function createRaceAudio(){
 let ac=null,master=null,fxGain=null,commentary=null,crowdGain=null,crowdSource=null,thump=null,clack=null,rocketNoise=null,enabled=true,volume=.72,lastTime=null,lastPhase=-1,lastRace=null,lastRemaining=false,lastParadeStep=-1,lastWinner=false,lastClosed=0,lastLoadingSeconds=null
 let loadFailed=false,readyPromise=null
 try{enabled=localStorage.getItem('itrf.sound.enabled')!=='false';const v=localStorage.getItem('itrf.sound.volume');if(v!==null&&Number.isFinite(+v))volume=clamp(+v,0,1)}catch{}
 function preferences(){
  try{localStorage.setItem('itrf.sound.enabled',String(enabled));localStorage.setItem('itrf.sound.volume',String(volume))}catch{}
  $('soundToggle').textContent=enabled?'Sound on':'Sound off';$('soundToggle').setAttribute('aria-pressed',String(enabled));$('soundVolume').value=Math.round(volume*100)
 }
 function noiseBuffer(kind){
  const rate=ac.sampleRate,duration=kind==='rocket'?1.15:kind==='hoof'?.16:.14,b=ac.createBuffer(1,Math.round(rate*duration),rate),a=b.getChannelData(0)
  let seed=172739,low=0,mid=0
  for(let i=0;i<a.length;i++){
   const t=i/rate,rand=((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)*2-1
   low+=.075*(rand-low);mid+=.35*(rand-mid)
   if(kind==='hoof')a[i]=(.67*Math.sin(t*2*Math.PI*72)*Math.exp(-t*43)+.46*low*Math.exp(-t*22)+.20*mid*Math.exp(-t*66))*Math.min(1,t*900)
   else if(kind==='rocket')a[i]=(.72*low+.22*(rand-mid))*Math.min(1,t*22)*Math.floor(10*Math.min(1,(duration-t)*4))/10
   else a[i]=(.64*(rand-mid)*Math.exp(-t*55)+.20*Math.sin(t*2*Math.PI*410)*Math.exp(-t*33))*Math.min(1,t*2200)
  }
  return b
 }
 async function unlock(){
  if(!enabled)return
  if(ac){if(ac.state==='suspended')await ac.resume().catch(()=>{});commentary?.preload();return}
  const Audio=window.AudioContext||window.webkitAudioContext;if(!Audio)return
  try{
   ac=new Audio();master=ac.createGain();master.gain.value=volume*.78
   const compressor=ac.createDynamicsCompressor();compressor.threshold.value=-16;compressor.ratio.value=3;master.connect(compressor);compressor.connect(ac.destination)
   fxGain=ac.createGain();fxGain.gain.value=1;fxGain.connect(master)
   crowdGain=ac.createGain();crowdGain.gain.value=.01;crowdGain.connect(fxGain)
   if(typeof createCommentary==='function'){
    const voiceGain=ac.createGain();voiceGain.gain.value=1.2;voiceGain.connect(master)
    commentary=createCommentary(ac,voiceGain,speaking=>fxGain.gain.setTargetAtTime(speaking?.36:1,ac.currentTime,speaking?.055:.22))
    commentary.preload()
   }
   thump=noiseBuffer('hoof');clack=noiseBuffer('metal');rocketNoise=noiseBuffer('rocket')
   await ac.resume()
   if(!readyPromise)readyPromise=fetch('./assets/trackside-crowd.mp3?v=0.10.1').then(r=>{if(!r.ok)throw Error('Crowd audio unavailable');return r.arrayBuffer()}).then(b=>ac.decodeAudioData(b)).then(buffer=>{
    crowdSource=ac.createBufferSource();crowdSource.buffer=buffer;crowdSource.loop=true;crowdSource.connect(crowdGain);crowdSource.start()
   }).catch(()=>{loadFailed=true})
  }catch{loadFailed=true}
 }
 function gain(value){if(master&&ac)master.gain.setTargetAtTime(value,ac.currentTime,.07)}
 function setEnabled(value){enabled=value;preferences();gain(enabled?volume*.78:0);if(enabled)void unlock();else commentary?.stop()}
 function setVolume(value){volume=clamp(value,0,1);preferences();gain(enabled?volume*.78:0)}
 function play(buffer,level,rate=1,pan=0,delay=0){
  if(!ac||!master||!enabled||ac.state!=='running'||!buffer||level<.002)return
  const source=ac.createBufferSource(),g=ac.createGain();source.buffer=buffer;source.playbackRate.value=rate;g.gain.value=level;source.connect(g)
  if(ac.createStereoPanner){const stereo=ac.createStereoPanner();stereo.pan.value=clamp(pan,-1,1);g.connect(stereo);stereo.connect(fxGain)}else g.connect(fxGain)
  source.start(ac.currentTime+Math.max(0,delay))
 }
 function gateBell(){
  if(!ac||!enabled||ac.state!=='running')return
  for(let i=0;i<5;i++)play(clack,.14,.77+i*.11,(i-2)*.27,i*.032)
  const g=ac.createGain(),start=ac.currentTime
  g.gain.setValueAtTime(.075,start);g.gain.exponentialRampToValueAtTime(.0001,start+.55);g.connect(fxGain)
  for(const [freq,level] of [[770,1],[1332,.24],[1931,.13]]){
   const o=ac.createOscillator(),amp=ac.createGain();o.frequency.value=freq;amp.gain.value=level;o.connect(amp);amp.connect(g);o.start(start);o.stop(start+.57)
  }
 }
 function sweep(from,to,duration,level,pan=0){
  if(!ac||!enabled||ac.state!=='running')return
  const o=ac.createOscillator(),g=ac.createGain(),start=ac.currentTime
  o.type='sine';o.frequency.setValueAtTime(from,start);o.frequency.exponentialRampToValueAtTime(to,start+duration)
  g.gain.setValueAtTime(.0001,start);g.gain.exponentialRampToValueAtTime(level,start+.025);g.gain.exponentialRampToValueAtTime(.0001,start+duration)
  o.connect(g);if(ac.createStereoPanner){const p=ac.createStereoPanner();p.pan.value=pan;g.connect(p);p.connect(fxGain)}else g.connect(fxGain)
  o.start(start);o.stop(start+duration+.01)
 }
 function chaosSound(e,impact,cam){
  const [x,z]=track(impact?(e.impactX??e.x):e.x,e.impactLane??e.lane),{atten,pan}=spatial({x,z},cam),gain=Math.max(.35,atten)
  if(e.key==='rockets'&&impact){play(rocketNoise,.9*gain,e.outcome==='Sputtering engine'?1.6:.70,pan);sweep(210,570,.58,.075*gain,pan)}
  else if(e.key==='boot'){if(impact){play(thump,.95*gain,.52,pan);sweep(120,720,.44,.11*gain,pan)}else sweep(670,135,.65,.07*gain,pan)}
  else if(e.key==='piano'){if(impact){play(thump,.64*gain,.75,pan);for(let i=0;i<5;i++)play(clack,.19*gain,.71+i*.14,pan,i*.036)}else sweep(670,170,.90,.045*gain,pan)}
  else if(e.key==='marbles'&&!impact){for(let i=0;i<12;i++)play(clack,.075*gain,1.7+(i%5)*.24,pan,i*.035)}
  else if(e.key==='wall'&&!impact){play(thump,.64*gain,.65,pan);play(clack,.35*gain,.72,pan,.18)}
  else if(e.key==='ufo'){sweep(impact?740:190,impact?135:920,impact?1.2:.9,.075*gain,pan);sweep(impact?525:230,impact?100:770,1.1,.045*gain,pan)}
  else if(e.key==='milk'){if(impact)for(let i=0;i<4;i++)play(clack,.12*gain,1.15+i*.1,pan,i*.16)}
  else if(e.key==='sheep'){sweep(impact?280:420,185,.36,.055*gain,pan);play(thump,.14*gain,1.4,pan,.12)}
  else if(e.key==='sinkhole'){play(rocketNoise,.68*gain,.53,pan);play(thump,.55*gain,.5,pan,.15)}
  else if(e.key==='carrot'&&impact)play(clack,.12*gain,2,pan)
  else if(e.key==='hounds'){for(let i=0;i<3;i++)play(thump,.45*gain,1.35+i*.23,pan,i*.17);sweep(245,145,.22,.075*gain,pan)}
  else if(e.key==='loop')sweep(impact?180:410,impact?780:150,impact?1.3:.52,.07*gain,pan)

 }
 // Outcome sounds occur at the observed release, not on the initial sighting.
 function ufoReleaseSound(e,cam){
  const [x,z]=track(e.impactX??e.x,e.impactLane??e.lane),{atten,pan}=spatial({x,z},cam),gain=Math.max(.3,atten)
  if(e.outcome==='Rejected specimen'){sweep(860,100,.38,.10*gain,pan);play(thump,.27*gain,.8,pan,.27)}
  else if(e.outcome==='Alien turbo charge'){sweep(150,1150,.7,.095*gain,pan);sweep(575,1550,.5,.055*gain,pan)}
  else sweep(620,240,.55,.058*gain,pan)
 }
 function spatial(hit,cam){
  if(!cam)return {atten:.54,pan:0}
  const dx=hit.x-cam.position.x,dz=hit.z-cam.position.z,dist=Math.hypot(dx,dz,cam.position.y)
  const m=cam.matrixWorld?.elements,pan=m?clamp((dx*m[0]+dz*m[2])/25,-.92,.92):0
  return {atten:1/(1+Math.pow(dist/23,1.45)),pan}
 }
 function tick({phase,t,remaining,race,presentation,cam,betting=true,liveRate=1.5}){
  const newRace=race!==lastRace,changed=phase!==lastPhase,wasRemaining=lastRemaining
  if(newRace||changed||t<lastTime){lastTime=t;lastParadeStep=-1;lastWinner=false;lastClosed=0;lastLoadingSeconds=null}
  lastRace=race;lastPhase=phase;lastRemaining=remaining>0
  if(!ac||!enabled||ac.state!=='running'){lastTime=t;return}
  commentary?.tick({phase,t,remaining,race,presentation,betting})
  const winner=!!race?.rank?.length&&t>=race.rank[0].time
  const finish=phase===1&&!remaining&&race?.rank?.length&&race.rank[0].time-t<8
  const event=phase===1&&!remaining&&race?.events?.some(e=>e.time<=t&&e.time>t-1.5&&(e.chaosKey||['Falling','Jockey falls','Rearing','Collision'].includes(e.kind)))
  const cheer=phase===2?.86:phase===1&&finish?.76:event?.72:presentation?.kind==='parade'?.38:phase===3?.27:phase===1?.30:.20
  if(crowdGain)crowdGain.gain.setTargetAtTime(cheer*(phase===3?.65:1),ac.currentTime,.22)
  if(phase===1&&!remaining&&wasRemaining&&!changed&&!newRace)gateBell()
  if(phase===1&&winner&&!lastWinner&&!newRace)play(clack,.035,1.2)
  lastWinner=winner
  if((phase===1||phase===3)&&!remaining&&!changed&&!newRace&&lastTime!==null&&t>lastTime&&t-lastTime<1.2){
   for(const e of race?.incidents||[]){
    if(e.start>lastTime&&e.start<=t)chaosSound(e,false,cam)
    if(e.impact>e.start&&e.impact>lastTime&&e.impact<=t)chaosSound(e,true,cam)
    if(e.key==='ufo'){const timing=ufoVisualTiming(e),cue=timing.rejected?timing.release-.72:timing.release;if(cue>lastTime&&cue<=t)ufoReleaseSound(e,cam)}
    if(e.key==='sinkhole')for(const c of Object.values(e.contacts)){
     if(Number.isFinite(c.fallTime)&&c.fallTime>lastTime&&c.fallTime<=t){
      const [x,z]=track(c.fallX,c.fallLane),{pan,atten}=spatial({x,z},cam)
      play(thump,.73*Math.max(.3,atten),.48,pan);play(rocketNoise,.42*Math.max(.3,atten),1.3,pan)
     }
    }
   }
  }
  // Walk sounds during the staged parade; use only the featured runner's pace.
  if(presentation?.kind==='parade'){
   const step=Math.floor(presentation.seconds*3.4)
   if(step!==lastParadeStep){if(lastParadeStep>=0)play(thump,.095,.77+(step%4)*.08,Math.sin(step*.55)*.25);lastParadeStep=step}
  }else if(presentation?.kind==='gate'){
   const moving=presentation.positions.filter(p=>p.speed>.18),step=Math.floor(presentation.seconds*3.2)
   const closed=presentation.stalls.filter(p=>p.rearOpen===0).length
   const continuous=lastLoadingSeconds!==null&&presentation.seconds-lastLoadingSeconds<.7
   if(continuous&&moving.length&&step!==lastParadeStep){
    const p=moving[step%moving.length],{pan,atten}=spatial(p,cam)
    play(thump,.13*atten,.78+(step%4)*.07,pan)
   }
   if(continuous&&closed>lastClosed)play(clack,.105,.9,0)
   lastParadeStep=step;lastClosed=closed;lastLoadingSeconds=presentation.seconds
  }else if((phase===1||phase===3)&&!remaining&&race?.frames&&lastTime!==null&&t>lastTime&&t-lastTime<.9){
   const hits=[]
   hoofDustEvents(race.frames,t,e=>{if(e.age<=Math.min(.24,t-lastTime)+1e-6){const p=spatial(e,cam);hits.push({...e,...p})}})
   hits.sort((a,b)=>b.atten-a.atten)
   for(const h of hits.slice(0,10)){
    const rate=(.78+(h.seed%13)*.036)*(phase===3?.68:1)
    play(thump,h.atten*(h.impact?.65:.105)*Math.min(1.2,h.speed/12),rate,h.pan)
   }
  }
  lastTime=t
 }
 return {unlock,setEnabled,setVolume,tick,preferences,get enabled(){return enabled},get loadFailed(){return loadFailed}}
}
const raceAudio=typeof window!=='undefined'&&typeof document!=='undefined'?createRaceAudio():null
