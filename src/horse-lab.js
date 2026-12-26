import * as T from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {clone} from 'three/addons/utils/SkeletonUtils.js';
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js';
import {unzipSync} from 'three/addons/libs/fflate.module.js';

const $=id=>document.getElementById(id), stage=$('stage'), status=$('status'), loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
const scene=new T.Scene(), camera=new T.PerspectiveCamera(36,1,.02,120);
const renderer=new T.WebGLRenderer({antialias:true});
renderer.setPixelRatio(Math.min(devicePixelRatio,1.6));renderer.outputColorSpace=T.SRGBColorSpace;
renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.1;
renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
stage.append(renderer.domElement);
const orbit=new OrbitControls(camera,renderer.domElement);orbit.enableDamping=true;orbit.dampingFactor=.10;
scene.background=new T.Color(0x65767b);
scene.add(new T.HemisphereLight(0xfff7e8,0x65777b,2.15));
const sun=new T.DirectionalLight(0xffedda,2.5);sun.position.set(-4,8,5);
sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);Object.assign(sun.shadow.camera,{left:-12,right:12,top:9,bottom:-9,near:.1,far:40});sun.shadow.normalBias=.03;
scene.add(sun);
const ground=new T.Mesh(new T.PlaneGeometry(100,100),new T.MeshStandardMaterial({color:0x65716a,roughness:.94}));ground.rotation.x=-Math.PI/2;ground.position.y=-.018;ground.receiveShadow=true;scene.add(ground);
const grid=new T.GridHelper(24,48,0x98a5a1,0x788582);grid.position.y=.002;grid.material.transparent=true;grid.material.opacity=.26;scene.add(grid);
const group=new T.Group();scene.add(group);
const actors=[],models=[],helpers=[],actorMaterials=[];let loadedRider=null,loadingRider=null,rebuilding=false;
let playing=true,phase=0,elapsed=0,duration=1,last=performance.now(),report=last,frames=0,view='side',span=4,height=2.3;
const fitValues=()=>({height:0,fore:0,width:.48}),fitOverrides=[fitValues(),fitValues()];
const labelClip=clip=>clip?clip.name.split('|').pop().replaceAll('_',' '):'Static pose';
const fmt=n=>Math.round(n).toLocaleString();
const fileLimit=150*1024*1024;
const setStatus=message=>{status.textContent=message;};
const reportError=error=>{console.error(error);setStatus('Load failed • '+error.message);};
const unpack=async encoded=>{
 const bytes=Uint8Array.from(atob(encoded),c=>c.charCodeAt(0));
 return new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
};
async function request(url){const r=await fetch(url);if(!r.ok)throw Error(r.status+' '+url);return r.arrayBuffer();}
function resize(){const w=Math.max(1,stage.clientWidth),h=Math.max(1,stage.clientHeight);renderer.setSize(w,h);camera.aspect=w/h;camera.updateProjectionMatrix();}
new ResizeObserver(resize).observe(stage);resize();
function fitCamera(v=view){
 view=v;const margin=1.18,halfV=T.MathUtils.degToRad(camera.fov/2);
 const distance=margin*Math.max((height+.20)/2/Math.tan(halfV),span/2/Math.tan(halfV)/camera.aspect,2.7);
 orbit.target.set(0,height*.46,0);const dir=v==='front'?new T.Vector3(1,.11,0):v==='quarter'?new T.Vector3(.55,.36,1):new T.Vector3(0,.07,1);
 camera.position.copy(orbit.target).addScaledVector(dir.normalize(),distance);orbit.update();
}
function measure(data){
 const obj=clone(data.scene),holder=new T.Group();holder.add(obj);
 const mixer=new T.AnimationMixer(obj),ref=data.animations.find(a=>/\bidle\b/i.test(a.name))||data.animations.find(a=>/walk/i.test(a.name))||data.animations[0];
 if(ref){mixer.clipAction(ref).play();mixer.setTime(0);}
 holder.updateMatrixWorld(true);holder.traverse(o=>{if(o.isSkinnedMesh)o.skeleton.update();});
 const bounds=new T.Box3().setFromObject(holder,true),size=bounds.getSize(new T.Vector3());
 if(!Number.isFinite(size.y)||size.y<=.0001)throw Error('Model has no usable visible height');
 mixer.stopAllAction();
 holder.traverse(o=>{if(o.isSkinnedMesh)o.skeleton.dispose();});
 return {scale:2.3/size.y,minY:bounds.min.y,center:bounds.getCenter(new T.Vector3()),size};
}
function addModel(data,title,description,turn=90){
 const info={data,title,description,turn,fit:measure(data),triangles:0,bones:0,clips:data.animations.length};
 let uniqueBones=new Set();
 data.scene.traverse(o=>{if(o.isMesh)info.triangles+=(o.geometry.index||o.geometry.attributes.position).count/3;if(o.isSkinnedMesh)o.skeleton.bones.forEach(b=>uniqueBones.add(b.uuid));});
 info.bones=uniqueBones.size;models.push(info);
 for(const id of ['model','other'])$(id).add(new Option(title,String(models.length-1)));
 return models.length-1;
}
function activeModel(part){return models[+$(part?'other':'model').value];}
function activeClip(part){return activeModel(part)?.data.animations[+$(part?'second':'clip').value]||null;}
function selectClip(part,preferred){
 const model=activeModel(part),select=$(part?'second':'clip');if(!model)return;
 select.replaceChildren(...model.data.animations.map((a,i)=>new Option(labelClip(a),String(i))));
 if(!model.clips)select.add(new Option('Static pose','-1'));
 const i=model.data.animations.findIndex(a=>preferred?.test(a.name));select.value=String(i>=0?i:model.clips?0:-1);
 $(part?'yaw2':'yaw1').value=String(model.turn);
}
function clipPeriod(model,clip){return clip?(model?.title.startsWith('Akhal-Teke')&&/^(Run_Gallop|Trot)$/.test(clip.name)?clip.duration/4:clip.duration):1;}
function activeYaw(part){return +$(part?'yaw2':'yaw1').value*Math.PI/180;}
function meta(part){
 const m=activeModel(part),clip=activeClip(part);if(!m)return '';
 return m.description+'\n'+fmt(m.triangles)+' tris · '+m.bones+' bones · '+m.clips+' clips\n'+(clip?clip.duration.toFixed(3)+' s native clip'+(clipPeriod(m,clip)<clip.duration?' · '+clipPeriod(m,clip).toFixed(3)+' s stride':''):'No animation provided');
}
function clearActors(){
 for(const a of actors){a.mixer.stopAllAction();a.holder.traverse(o=>{if(o.isSkinnedMesh)o.skeleton.dispose();});}
 for(const helper of helpers){group.remove(helper);helper.geometry.dispose();helper.material.dispose();}
 for(const material of actorMaterials)material.dispose();
 group.clear();actors.length=helpers.length=actorMaterials.length=0;
}
const cube=new T.BoxGeometry(),oval=new T.SphereGeometry(.5,10,7),materials=new Map();
function part(parent,color,x,y,z,a,b,d,rot=0,round=false){
 if(!materials.has(color))materials.set(color,new T.MeshStandardMaterial({color,flatShading:true}));
 const mesh=new T.Mesh(round?oval:cube,materials.get(color));mesh.position.set(x,y,z);mesh.scale.set(a,b,d);mesh.rotation.z=rot;parent.add(mesh);return mesh;
}
async function loadRider(){
 if(loadedRider)return loadedRider;
 if(!loadingRider)loadingRider=(async()=>{
  const old=await loader.parseAsync(await unpack(jockeyData),'');
  const asset={T,clone,jockey:old,fittedJockeys:null};
  try{asset.fittedJockeys=await loadFittedJockeys(T,GLTFLoader);if(asset.fittedJockeys)createFittedRider(T,0,asset);}
  catch(e){console.warn('Fitted jockey unavailable in lab',e);asset.fittedJockeys=null;}
  loadedRider=asset;return asset;
 })().catch(e=>{loadingRider=null;throw e;});
 return loadingRider;
}
function inferSaddle(pivot){
 // Use actual skinned surface points around the back at the reference posture.
 // This is a starting point for interactive fitting; not a production socket.
 let top=-Infinity,side=0;const v=new T.Vector3(),local=new T.Vector3();
 pivot.updateWorldMatrix(true,true);
 pivot.traverse(mesh=>{
  if(!mesh.isMesh)return;if(mesh.isSkinnedMesh)mesh.skeleton.update();
  const pos=mesh.geometry.attributes.position;if(!pos)return;
  const stride=Math.max(1,Math.floor(pos.count/13000));
  for(let i=0;i<pos.count;i+=stride){
   mesh.getVertexPosition(i,v);v.applyMatrix4(mesh.matrixWorld);
   local.copy(v);pivot.parent.worldToLocal(local);
   if(local.x>-.42&&local.x<.06&&local.y>.65&&local.y<2.02&&Math.abs(local.z)<.23)top=Math.max(top,local.y);
   if(local.x>-.48&&local.x<.18&&local.y>.9&&local.y<1.65)side=Math.max(side,Math.abs(local.z));
  }
 });
 return {height:Number.isFinite(top)?top+.055:1.62,fore:-.18,width:clamp(side+.105,.40,.60)};
}
function createActor(model,clip,partIndex,i,n){
 const holder=new T.Group(),pivot=new T.Group(),obj=clone(model.data.scene);
 holder.add(pivot);pivot.add(obj);group.add(holder);
 pivot.rotation.y=activeYaw(partIndex);pivot.scale.setScalar(model.fit.scale);
 const middle=model.fit.center.clone().applyAxisAngle(new T.Vector3(0,1,0),pivot.rotation.y);
 pivot.position.set(-middle.x,-model.fit.minY,-middle.z).multiplyScalar(model.fit.scale);
 const mixer=new T.AnimationMixer(obj);
 if(clip){mixer.clipAction(clip).play();mixer.setTime(0);}
 holder.updateMatrixWorld(true);
 const saddle=inferSaddle(pivot);
 let jockey=null;
 if($('rider').checked&&loadedRider){
  try{jockey=createRiggedJockey(T,part,i%8,loadedRider);}
  catch(error){console.warn('Fitted rider error',error);jockey=createRiggedJockey(T,part,i%8,{...loadedRider,fittedJockeys:null});}
  holder.add(jockey.rider);jockey.rider.visible=true;
 }
 const count=Array.isArray(obj.children)?obj.children.length:0;
 obj.traverse(o=>{if(!o.isMesh)return;
  o.frustumCulled=false;o.castShadow=true;o.receiveShadow=true;
  const mats=Array.isArray(o.material)?o.material:[o.material];
  const clones=mats.map(m=>{const mat=m.clone();mat.wireframe=$('wire').checked;actorMaterials.push(mat);return mat;});
  o.material=Array.isArray(o.material)?clones:clones[0];
 });
 if($('bones').checked&&model.bones){const helper=new T.SkeletonHelper(obj);helper.material.depthTest=false;helper.material.transparent=true;helper.renderOrder=5;group.add(helper);helpers.push(helper);}
 return {holder,pivot,obj,mixer,clip,model,partIndex,jockey,saddle};
}
function rebuild({refit=true}={}){
 if(!models.length)return;
 clearActors();const mode=$('layout').value,n=mode==='compare'?2:mode==='eight'?8:1;
 $('compare').hidden=n!==2;$('primary-label').textContent=n===2?'Left horse':'Primary horse';$('fit-target').options[1].disabled=n!==2;
 if(n!==2)$('fit-target').value='primary';
 let horseLength=0; for(let i=0;i<n;i++){const second=n===2&&i===1?1:0,model=activeModel(second);horseLength=Math.max(horseLength,Math.max(model.fit.size.x,model.fit.size.z)*model.fit.scale);}
 const spacing=Math.max(4.1,horseLength+.48);
 for(let i=0;i<n;i++){
  const index=n===2&&i===1?1:0,actor=createActor(activeModel(index),activeClip(index),index,i,n);
  actor.holder.position.set(n===8?(i%4-1.5)*spacing:n===2?(i-.5)*spacing:0,0,n===8?(Math.floor(i/4)-.5)*3.05:0);actors.push(actor);
 }
 duration=clipPeriod(actors[0].model,actors[0].clip);span=n===8?spacing*4:n===2?spacing*2:spacing;height=$('rider').checked?3.0:2.4;
 $('stats1').textContent=meta(0);$('stats2').textContent=meta(1);
 $('tris').textContent=fmt(actors.reduce((s,a)=>s+a.model.triangles,0))+' horse triangles';
 $('fit').hidden=!$('rider').checked;
 setStatus(n===2?'Side by side · normalized height · independent animation clips':n===8?'Eight separate skeletons · staggered cycles · horse-only triangle count':'Single subject · drag to inspect');
 if(n===8&&refit)fitCamera('quarter');else if(refit)fitCamera('side');
 updateFitControls();
}
function currentFit(){return fitOverrides[$('fit-target').value==='secondary'?1:0];}
function updateFitControls(){
 const f=currentFit();for(const key of ['height','fore','width']){$(key).value=f[key];$(key+'-label').textContent=(f[key]>=0&&key!=='width'?'+':'')+f[key].toFixed(2)+' m';}
}
for(const key of ['height','fore','width'])$(key).oninput=()=>{currentFit()[key]=+$(key).value;updateFitControls();};
$('fit-target').onchange=updateFitControls;
$('fit-reset').onclick=()=>{fitOverrides[$('fit-target').value==='secondary'?1:0]=fitValues();updateFitControls();};
function resetAnimation(){phase=elapsed=0;}
for(const id of ['layout','model','other','clip','second','yaw1','yaw2','wire','bones'])$(id).onchange=()=>{
 try{if(id==='model'||id==='other'){selectClip(id==='other'?1:0,/walk/i);resetAnimation();}
 if(id==='clip'||id==='second')resetAnimation();
 rebuild({refit:!['wire','bones','clip','second'].includes(id)});
 }catch(e){reportError(e);}
};
$('rider').onchange=async()=>{
 try{
  if($('rider').checked&&!loadedRider){
   $('rider').disabled=true;$('rider-status').textContent='Loading current game jockey…';
   await loadRider();
   $('rider-status').textContent=loadedRider.fittedJockeys?'Current fitted game jockey • provisional fit.':'Classic rig fallback • provisional fit.';
  }
  rebuild();
 }catch(e){$('rider').checked=false;reportError(e);$('rider-status').textContent='Jockey load failed; horse comparison is still available.';}
 finally{$('rider').disabled=false;}
};
function pause(on){playing=!on;$('play').textContent=playing?'Pause':'Play';$('play').setAttribute('aria-label',playing?'Pause animation':'Play animation');}
function seek(value){phase=((value%1)+1)%1;elapsed=phase*duration;}
$('play').onclick=()=>pause(playing);
$('seek').oninput=()=>{pause(true);seek(+$('seek').value/1000);};
$('prev').onclick=()=>{pause(true);seek(phase-1/(duration*60));};
$('next').onclick=()=>{pause(true);seek(phase+1/(duration*60));};
$('side').onclick=()=>fitCamera('side');$('front').onclick=()=>fitCamera('front');$('quarter').onclick=()=>fitCamera('quarter');$('reset').onclick=()=>fitCamera(view);
async function parseGLB(bytes){
 if(bytes.byteLength<20||bytes.byteLength>fileLimit)throw Error('GLB must be at most 150 MB');
 const view=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
 if(view.getUint32(0,true)!==0x46546c67||view.getUint32(4,true)!==2||view.getUint32(8,true)!==bytes.byteLength)throw Error('Invalid or incomplete GLB');
 return loader.parseAsync(new Uint8Array(bytes).buffer,'');
}
$('file').onchange=async e=>{
 const files=[...e.target.files];e.target.value='';let added=-1;const failures=[];
 $('file').disabled=true;setStatus('Importing local models…');
 try{
  for(const f of files){
   if(f.size>fileLimit){failures.push(f.name+': file exceeds 150 MB');continue;}
   try{
    const bytes=new Uint8Array(await f.arrayBuffer());
    const entries=/\.zip$/i.test(f.name)?unzipSync(bytes,{filter:x=>/\.glb$/i.test(x.name)&&x.originalSize<=fileLimit&&!/mint-jockey|rig-horse/i.test(x.name)}):{[f.name]:bytes};
    if(!Object.keys(entries).length)throw Error('ZIP contains no supported self-contained GLB');
    for(const [path,data] of Object.entries(entries)){
     try{const gltf=await parseGLB(data);
      added=addModel(gltf,path.split('/').pop().replace(/\.glb$/i,''),'Local import · not uploaded',90);
     }catch(error){failures.push(path+' • '+error.message);}
    }
   }catch(error){failures.push(f.name+' • '+error.message);}
  }
  if(added>=0){$('layout').value='compare';$('other').value=String(added);selectClip(1,/gallop|run/i);resetAnimation();rebuild();}
  if(failures.length)setStatus('Skipped '+failures.join('; '));else if(added>=0)setStatus('Imported locally · facing can be adjusted per horse');
 }finally{$('file').disabled=false;}
};
function draw(now){
 try{
  const rate=+$('speed').value,dt=Math.min(.1,(now-last)/1000);last=now;
  if(playing){elapsed+=dt*rate;phase=(phase+dt*rate/duration)%1;}
  for(const [i,a] of actors.entries()){
   const offset=actors.length===8?i*.127:0,seconds=clipPeriod(a.model,a.clip);
   const p=($('sync').checked?(phase+offset):(elapsed/seconds+offset))%1;
   if(a.clip)a.mixer.setTime(p*seconds);
   if(a.jockey){
    const f=fitOverrides[a.partIndex],run=/gallop|run|canter/i.test(a.clip?.name||'');
    a.jockey.rider.position.set(a.saddle.fore+f.fore,a.saddle.height+f.height,0);
    const m=runnerMotion({state:'Cruising',speed:run?16:a.clip?3:0,cycle:p*2*Math.PI,energy:100},i,p*seconds);
    m.mountWidth=f.width||(a.saddle.width);m.bootFit={width:m.mountWidth,y:-.37};m.riderState='Mounted';
    a.jockey.pose(m,new T.Vector3(.88,-.05,0));
   }
  }
  $('clock').textContent=(phase*duration).toFixed(3)+' s';$('rate').textContent=rate.toFixed(2)+'×';$('seek').value=phase*1000;
  orbit.update();renderer.render(scene,camera);frames++;
  if(now-report>750){$('fps').textContent=Math.round(frames*1000/(now-report))+' FPS';$('draws').textContent=fmt(renderer.info.render.calls)+' draw calls';report=now;frames=0;}
 }catch(error){console.error(error);setStatus('Render failed • '+error.message);return;}
 requestAnimationFrame(draw);
}
async function start(){
 fitCamera();
 const results=await Promise.allSettled([loader.parseAsync(await unpack(runnerData),''),loader.loadAsync('assets/horse-lab/santesteban.glb?v=2.0'),loader.loadAsync('assets/akhal/akhal-race.glb?v=0.15.0')]);
 const available=[];
 if(results[0].status==='fulfilled')available.push(addModel(results[0].value,'Quaternius • Classic race horse','Original game model · CC0'));
 if(results[1].status==='fulfilled')available.push(addModel(results[1].value,'Jurczyk / Santesteban','Realistic candidate · walk only · CC BY 4.0'));
 let akhal=-1;if(results[2].status==='fulfilled'){akhal=addModel(results[2].value,'Akhal-Teke • Racing model','Optimized Animal Animator model · CC BY 4.0');available.push(akhal)}
 $('loading').hidden=true;
 if(available.length){$('model').value=String(available[0]);$('other').value=String(akhal>=0?akhal:(available[1]??available[0]));if(available.length<2)$('layout').value='single';selectClip(0,akhal>=0?/gallop/i:/walk/i);selectClip(1,akhal>=0?/gallop/i:/walk/i);rebuild();}
 if(results.some(r=>r.status==='rejected'))setStatus('Some bundled models failed to load • use Import GLB / ZIP');
 requestAnimationFrame(draw);
}
start().catch(e=>{$('loading').hidden=true;reportError(e);requestAnimationFrame(draw);});
