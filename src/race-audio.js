// Runtime Foley is synchronized to the simulation; the ambient bed is a loop,
// separate from the timed hoof/gate cues. Audio cannot affect race randomness.
function createRaceAudio(){
 let ac=null,master=null,crowdGain=null,crowdSource=null,thump=null,clack=null,enabled=true,volume=.72,lastTime=null,lastPhase=-1,lastRace=null,lastRemaining=false,lastParadeStep=-1,lastWinner=false
 let loadFailed=false,readyPromise=null
 try{enabled=localStorage.getItem('itrf.sound.enabled')!=='false';const v=localStorage.getItem('itrf.sound.volume');if(v!==null&&Number.isFinite(+v))volume=clamp(+v,0,1)}catch{}
 function preferences(){
  try{localStorage.setItem('itrf.sound.enabled',String(enabled));localStorage.setItem('itrf.sound.volume',String(volume))}catch{}
  $('soundToggle').textContent=enabled?'Sound on':'Sound off';$('soundToggle').setAttribute('aria-pressed',String(enabled));$('soundVolume').value=Math.round(volume*100)
 }
 function noiseBuffer(kind){
  const rate=ac.sampleRate,duration=kind==='hoof'?.16:.14,b=ac.createBuffer(1,Math.round(rate*duration),rate),a=b.getChannelData(0)
  let seed=172739,low=0,mid=0
  for(let i=0;i<a.length;i++){
   const t=i/rate,rand=((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)*2-1
   low+=.075*(rand-low);mid+=.35*(rand-mid)
   if(kind==='hoof')a[i]=(.67*Math.sin(t*2*Math.PI*72)*Math.exp(-t*43)+.46*low*Math.exp(-t*22)+.20*mid*Math.exp(-t*66))*Math.min(1,t*900)
   else a[i]=(.64*(rand-mid)*Math.exp(-t*55)+.20*Math.sin(t*2*Math.PI*410)*Math.exp(-t*33))*Math.min(1,t*2200)
  }
  return b
 }
 async function unlock(){
  if(!enabled)return
  if(ac){if(ac.state==='suspended')await ac.resume().catch(()=>{});return}
  const Audio=window.AudioContext||window.webkitAudioContext;if(!Audio)return
  try{
   ac=new Audio();master=ac.createGain();master.gain.value=volume*.78
   const compressor=ac.createDynamicsCompressor();compressor.threshold.value=-16;compressor.ratio.value=3;master.connect(compressor);compressor.connect(ac.destination)
   crowdGain=ac.createGain();crowdGain.gain.value=.01;crowdGain.connect(master)
   thump=noiseBuffer('hoof');clack=noiseBuffer('metal')
   await ac.resume()
   if(!readyPromise)readyPromise=fetch('./assets/trackside-crowd.mp3?v=0.10.1').then(r=>{if(!r.ok)throw Error('Crowd audio unavailable');return r.arrayBuffer()}).then(b=>ac.decodeAudioData(b)).then(buffer=>{
    crowdSource=ac.createBufferSource();crowdSource.buffer=buffer;crowdSource.loop=true;crowdSource.connect(crowdGain);crowdSource.start()
   }).catch(()=>{loadFailed=true})
  }catch{loadFailed=true}
 }
 function gain(value){if(master&&ac)master.gain.setTargetAtTime(value,ac.currentTime,.07)}
 function setEnabled(value){enabled=value;preferences();gain(enabled?volume*.78:0);if(enabled)void unlock()}
 function setVolume(value){volume=clamp(value,0,1);preferences();gain(enabled?volume*.78:0)}
 function play(buffer,level,rate=1,pan=0,delay=0){
  if(!ac||!master||!enabled||ac.state!=='running'||!buffer||level<.002)return
  const source=ac.createBufferSource(),g=ac.createGain();source.buffer=buffer;source.playbackRate.value=rate;g.gain.value=level;source.connect(g)
  if(ac.createStereoPanner){const stereo=ac.createStereoPanner();stereo.pan.value=clamp(pan,-1,1);g.connect(stereo);stereo.connect(master)}else g.connect(master)
  source.start(ac.currentTime+Math.max(0,delay))
 }
 function gateBell(){
  if(!ac||!enabled||ac.state!=='running')return
  for(let i=0;i<5;i++)play(clack,.14,.77+i*.11,(i-2)*.27,i*.032)
  const g=ac.createGain(),start=ac.currentTime
  g.gain.setValueAtTime(.075,start);g.gain.exponentialRampToValueAtTime(.0001,start+.55);g.connect(master)
  for(const [freq,level] of [[770,1],[1332,.24],[1931,.13]]){
   const o=ac.createOscillator(),amp=ac.createGain();o.frequency.value=freq;amp.gain.value=level;o.connect(amp);amp.connect(g);o.start(start);o.stop(start+.57)
  }
 }
 function spatial(hit,cam){
  if(!cam)return {atten:.54,pan:0}
  const dx=hit.x-cam.position.x,dz=hit.z-cam.position.z,dist=Math.hypot(dx,dz,cam.position.y)
  const m=cam.matrixWorld?.elements,pan=m?clamp((dx*m[0]+dz*m[2])/25,-.92,.92):0
  return {atten:1/(1+Math.pow(dist/23,1.45)),pan}
 }
 function tick({phase,t,remaining,race,presentation,cam,liveRate=1.5}){
  const newRace=race!==lastRace,changed=phase!==lastPhase,wasRemaining=lastRemaining
  if(newRace||changed||t<lastTime){lastTime=t;lastParadeStep=-1;lastWinner=false}
  lastRace=race;lastPhase=phase;lastRemaining=remaining>0
  if(!ac||!enabled||ac.state!=='running'){lastTime=t;return}
  const winner=!!race?.rank?.length&&t>=race.rank[0].time
  const finish=phase===1&&!remaining&&race?.rank?.length&&race.rank[0].time-t<8
  const event=phase===1&&!remaining&&race?.events?.some(e=>e.time<=t&&e.time>t-1.5&&['Falling','Jockey falls','Rearing','Collision'].includes(e.kind))
  const cheer=phase===2?.86:phase===1&&finish?.76:event?.72:presentation?.kind==='parade'?.38:phase===3?.27:phase===1?.30:.20
  if(crowdGain)crowdGain.gain.setTargetAtTime(cheer*(phase===3?.65:1),ac.currentTime,.22)
  if(phase===1&&!remaining&&wasRemaining&&!changed&&!newRace)gateBell()
  if(phase===1&&winner&&!lastWinner&&!newRace)play(clack,.035,1.2)
  lastWinner=winner
  // Walk sounds during the staged parade; use only the featured runner's pace.
  if(presentation?.kind==='parade'){
   const step=Math.floor(presentation.seconds*3.4)
   if(step!==lastParadeStep){if(lastParadeStep>=0)play(thump,.095,.77+(step%4)*.08,Math.sin(step*.55)*.25);lastParadeStep=step}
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
