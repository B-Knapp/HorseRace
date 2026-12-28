// Optional browser fullscreen; mobile/browser fallback stays inside the app.
let theaterFallback=false,windowCamera=null
const stage=$('broadcastStage')
function theaterActive(){return !!document.fullscreenElement||theaterFallback}
function theaterControls(){
 const full=theaterActive()
 // Only set a default on entry. Replays and phase changes refresh these
 // controls too, and should respect a manual camera selection.
 if(full&&!windowCamera){
  windowCamera={cameraMode,overview,phase,field}
  cameraMode='moving'
  overview=false
 }else if(!full&&windowCamera){
  cameraMode=windowCamera.cameraMode
  overview=windowCamera.overview&&phase===windowCamera.phase&&field===windowCamera.field
  windowCamera=null
 }
 if(cameraSelector)cameraSelector.value=cameraMode
 $('fullBroadcast').textContent=full?'Exit full screen':'Full-screen broadcast'
 $('fsFinishReplay').hidden=!full||phase!==2||!race?.rank?.length
 $('fsIncidentReplay').hidden=!full||phase!==2||!race||!incidentReplayClip(race)
 $('fsSkipReplay').hidden=!full||phase!==3
 $('fsBack').hidden=!full
}
async function toggleTheater(){
 if(theaterActive()){
  if(document.fullscreenElement)await document.exitFullscreen?.().catch(()=>{})
  theaterFallback=false;stage.classList.remove('theater-fallback')
 }else{
  try{if(typeof stage.requestFullscreen!=='function')throw Error('Fullscreen unavailable');await stage.requestFullscreen()}
  catch{theaterFallback=true;stage.classList.add('theater-fallback')}
 }
 theaterControls()
}
$('fullBroadcast').onclick=()=>{void raceAudio?.unlock();void toggleTheater()}
$('fsBack').onclick=()=>{if(theaterActive())void toggleTheater()}
$('fsFinishReplay').onclick=()=>$('replay').onclick()
$('fsIncidentReplay').onclick=()=>$('incidentReplay').onclick()
$('fsSkipReplay').onclick=()=>$('skipReplay').onclick()
document.addEventListener('fullscreenchange',theaterControls)
document.addEventListener('keydown',e=>{if(e.key==='Escape'){
 if(!$('photoPanel').hidden)$('photoPanel').hidden=true
 else if(theaterFallback)void toggleTheater()
}})
$('soundToggle').onclick=()=>raceAudio?.setEnabled(!raceAudio.enabled)
$('soundVolume').oninput=()=>{raceAudio?.setVolume(+$('soundVolume').value/100);void raceAudio?.unlock()}
// Browser audio requires a gesture; allow the first betting interaction to unlock it.
document.addEventListener('pointerdown',()=>{void raceAudio?.unlock()},{once:true})
raceAudio?.preferences();theaterControls()
