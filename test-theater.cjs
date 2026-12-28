const fs=require('node:fs'),assert=require('node:assert/strict')
const source=fs.readFileSync('src/theater.js','utf8')
async function check(native){
 const controls={},events={},$=id=>controls[id]??={classList:{add(){},remove(){}}}
 const document={addEventListener:(name,callback)=>events[name]=callback,
  exitFullscreen:async()=>{document.fullscreenElement=null;events.fullscreenchange()}}
 if(native)$('broadcastStage').requestFullscreen=async()=>{
  document.fullscreenElement=$('broadcastStage');events.fullscreenchange()
 }
 const cameraSelector=$('cameraMode'),raceAudio=null,race=null
 let phase=0,field=[],cameraMode='split',overview=true
 await eval(source+`
 ;(async()=>{
  assert.equal(cameraMode,'split')
  await toggleTheater()
  assert.equal(cameraMode,'moving')
  assert.equal(cameraSelector.value,'moving')
  assert.equal(overview,false)
  cameraMode='stationary'
  theaterControls()
  assert.equal(cameraMode,'stationary')
  if(native)await document.exitFullscreen()
  else await toggleTheater()
  assert.equal(cameraMode,'split')
  assert.equal(cameraSelector.value,'split')
  assert.equal(overview,true)
  cameraMode='stationary'
  await toggleTheater()
  phase=1;theaterControls()
  assert.equal(cameraMode,'moving')
  await toggleTheater()
  assert.equal(cameraMode,'stationary')
  assert.equal(overview,false)
 })()`)
}
Promise.all([check(true),check(false)]).then(()=>console.log('Native and fallback fullscreen camera checks passed'))
