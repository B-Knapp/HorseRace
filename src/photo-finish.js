// Finish camera: narrow vertical slit, sampled at fixed simulation times.
// The beam looks along the physical finish plane from the outside rail;
// horizontally adjacent columns are successive instants, NOT a wide photograph.
const PHOTO_HEIGHT=200
function photoWindow(race){
 const first=race?.rank?.[0],second=race?.rank?.[1]
 if(!first)return null
 const together=second&&second.time-first.time<=1.25
 const from=Math.max(0,first.time-.32),to=(together?second.time:first.time)+.42
 const width=Math.max(90,Math.min(220,Math.ceil((to-from)*120)))
 return {from,to,width,height:PHOTO_HEIGHT,marks:race.rank.filter(h=>h.time>=from&&h.time<=to).map(h=>({id:h.id,time:h.time,margin:h.time-first.time})),first:first.time}
}
function photoSampleTime(spec,column){return spec.from+(spec.to-spec.from)*(column+.5)/spec.width}
function copySlitColumn(image,pixels,column,width,height,sourceColumn=0,sourceWidth=1){
 // WebGL rows are bottom-up. Average the two pixels across the narrow aperture.
 for(let y=0;y<height;y++){
  const dst=(y*width+column)*4,src=((height-1-y)*sourceWidth+sourceColumn)*8
  for(let c=0;c<3;c++)image[dst+c]=(pixels[src+c]+pixels[src+4+c])>>1
  image[dst+3]=255
 }
}
function makePhotoFinish(T,renderer,scene,poseForPhoto,restorePhotoPose=()=>{}){
 const photoCamera=new T.OrthographicCamera(-.025,.025,6.4,-6.4,.1,100)
 const [lineX,lineZ]=track(DISTANCE)
 photoCamera.position.set(lineX,19,lineZ+21);photoCamera.lookAt(lineX,1.05,lineZ);photoCamera.layers.set(1);photoCamera.updateProjectionMatrix()
 const target=new T.WebGLRenderTarget(2,PHOTO_HEIGHT,{depthBuffer:true})
 target.texture.colorSpace=T.SRGBColorSpace
 let source=null,spec=null,image=null,column=0,ctx=null,done=false,failed=false
 function reset(){
  source=null;spec=image=ctx=null;column=0;done=failed=false
 }
 function begin(race){
  reset();source=race;spec=photoWindow(race);if(!spec)return
  const canvas=$('photoImage');canvas.width=spec.width;canvas.height=spec.height
  ctx=canvas.getContext('2d');image=ctx.createImageData(spec.width,spec.height)
  target.setSize(spec.width*2,spec.height);target.scissorTest=true
  $('photoRange').textContent=raceClock(spec.from)+' – '+raceClock(spec.to)+' · time increases →'
  $('photoMarkers').innerHTML=spec.marks.map(m=>'<span class="photo-marker" style="left:'+((m.time-spec.from)/(spec.to-spec.from)*100).toFixed(3)+'%;--silk:'+colors[m.id]+'" title="Runner '+(m.id+1)+'"></span>').join('')
  $('photoTimes').textContent=spec.marks.map(m=>'#'+(m.id+1)+' '+(m.margin===0?'Winner':('+'+m.margin.toFixed(3)+' s'))).join(' · ')
 }
 function step(race){
  if(source!==race)begin(race)
  if(!spec||done||failed)return
  const old=renderer.getRenderTarget(),before=performance.now()
  try{
   // Incremental capture prevents photo development from stalling live playback.
   // Only animals near the finish plane are posed/drawn.
   let n=0
   do{
    const time=photoSampleTime(spec,column)
    poseForPhoto(race,time)
    // Render each slit directly into its own pair of columns in the atlas.
    // Scissored clears preserve earlier exposures. No synchronous GPU readbacks until all slits are rendered.
    target.viewport.set(column*2,0,2,PHOTO_HEIGHT);target.scissor.copy(target.viewport)
    renderer.setRenderTarget(target);renderer.render(scene,photoCamera)
    column++;n++
   }while(column<spec.width&&n<12&&performance.now()-before<26)
   if(column>=spec.width){
    const pixels=new Uint8Array(spec.width*2*spec.height*4)
    renderer.readRenderTargetPixels(target,0,0,spec.width*2,spec.height,pixels)
    for(let i=0;i<spec.width;i++)copySlitColumn(image.data,pixels,i,spec.width,spec.height,i,spec.width)
    ctx.putImageData(image,0,0);done=true
   }
  }catch(error){failed=true;console.warn('Photo finish unavailable:',error.message)}
  finally{renderer.setRenderTarget(old);restorePhotoPose()}
 }
 return {reset,step,get ready(){return done},get failed(){return failed},get current(){return source},get progress(){return spec?column/spec.width:0}}
}
