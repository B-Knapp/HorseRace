import * as T from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import {makeJockeyHeadwear,makeSilkTexture,makeLabTack} from './jockey-kit.js?v=0.13.1';

const $=id=>document.getElementById(id);
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z), Q=()=>new T.Quaternion();
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)), smooth=x=>{x=clamp(x);return x*x*(3-2*x)};
const X=V(1,0,0),Z=V(0,0,1);
const duration={idle:3,walk:1.10,run:.72,ride:.76,fall:1.25,rise:1.90,mount:2.65,sequence:7};
const scene=new T.Scene();scene.background=new T.Color(0x65766f);
const camera=new T.PerspectiveCamera(33,1,.025,100);
const renderer=new T.WebGLRenderer({antialias:true,alpha:false});
renderer.setPixelRatio(Math.min(devicePixelRatio,1.35));renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.18;
$('stage').append(renderer.domElement);
const controls=new OrbitControls(camera,renderer.domElement);controls.enableDamping=true;controls.minDistance=.65;controls.maxDistance=12;controls.maxPolarAngle=Math.PI*.49;
const hemi=new T.HemisphereLight(0xfff1dc,0x758a85,2.1);scene.add(hemi);
const key=new T.DirectionalLight(0xfff2e1,2.6);key.position.set(3,5,4);key.castShadow=true;key.shadow.mapSize.set(1024,1024);Object.assign(key.shadow.camera,{left:-3,right:3,top:3,bottom:-3,near:.1,far:14});key.shadow.bias=-.0006;scene.add(key);
const fill=new T.DirectionalLight(0xc4e4f8,1.1);fill.position.set(-3,2,-3);scene.add(fill);
const ground=new T.Mesh(new T.PlaneGeometry(100,100),new T.MeshStandardMaterial({color:0x7d8b80,roughness:.98}));ground.rotation.x=-Math.PI/2;ground.receiveShadow=true;scene.add(ground);
const grid=new T.GridHelper(20,40,0xabb9a8,0x8d9d8c);grid.position.y=.002;grid.material.transparent=true;grid.material.opacity=.25;scene.add(grid);
new ResizeObserver(()=>{const w=$('stage').clientWidth,h=$('stage').clientHeight;if(!w||!h)return;renderer.setSize(w,h);camera.aspect=w/h;camera.updateProjectionMatrix()}).observe($('stage'));
const actor=new T.Group();scene.add(actor);
const loader=new GLTFLoader();
let data,kitData,model,bones={},meshes=[],shapeGeometry=[],skeleton,helper,hat,headwear,tack,horse,horseMixer,horseActions={},horseSaddleBone,horseHead,horseRestQ,horseSeat=V(0,1.28,0),bitRest=[],rest={},baseRot={},basePos={},mode='idle',sex='male',outfitType='silks',playing=true,time=0,ready=false,leg=1,arm=1,hip0=V(),horseBack=1.28,horseCenter=0,headBounds={width:.167,height:.145,depth:.194},skinBody,casualSkinIndex,jockeySkinIndex;
const silkTexture=makeSilkTexture();
const names=['pelvis','spine_01','spine_02','spine_03','neck_01','head',...['l','r'].flatMap(s=>['thigh_','calf_','foot_','ball_','upperarm_','lowerarm_','hand_'].map(n=>n+s))];
function fit(view='three-quarter'){
 const mounted=['ride','fall','rise','mount','sequence'].includes(mode),target=V(0,mounted?1.22:.87,0);
 const dist=mounted?5.8:3.6;controls.target.copy(target);
 const position=view==='front'?V(0,target.y+.23,dist):view==='side'?V(dist,target.y+.24,0):V(dist*.60,target.y+.32,dist*.80);
 camera.position.copy(position);controls.update();
 $('viewTag').textContent=labelMode()+' · '+(view==='three-quarter'?'THREE-QUARTER':view.toUpperCase());
}
function labelMode(){return $('motion').selectedOptions[0].textContent.toUpperCase()}
fit();
async function fetchOk(url){const r=await fetch(url);if(!r.ok)throw new Error(url+' returned '+r.status);return r}
async function loadPack(root,manifest){
 const meta=await (await fetchOk(root+manifest)).json();
 const chunks=await Promise.all(meta.parts.map(async p=>(await fetchOk(root+p)).arrayBuffer()));
 const stream=new Blob(chunks).stream().pipeThrough(new DecompressionStream('gzip'));
 const raw=await new Response(stream).arrayBuffer();if(raw.byteLength!==meta.bytes)throw Error('Incomplete wardrobe download');
 return [meta,await loader.parseAsync(raw,'')];
}
async function load(){
 const root='assets/human-lab/';
 const [[meta,asset],[km,kit]]=await Promise.all([loadPack(root,'wardrobe.json?v=0.13.0'),loadPack(root,'jockey-kit.json?v=0.13.1')]);
 data=meta;kitData=km;model=asset.scene;actor.add(model);model.updateWorldMatrix(true,true);
 model.traverse(o=>{
  if(o.isBone){bones[o.name]=o;baseRot[o.name]=o.quaternion.clone();basePos[o.name]=o.position.clone()}
  if(o.isSkinnedMesh){meshes.push(o);skeleton??=o.skeleton;o.frustumCulled=false;o.castShadow=true;o.receiveShadow=true;o.material=o.material.clone()}
 });
 if(Object.keys(bones).length!==53||!names.every(n=>bones[n]))throw Error('Character skeleton incomplete');
 // The kit has precisely the same joint order and bind transforms as the base.
 // Detach its garment meshes from the export-only armature and bind to our one live skeleton.
 kit.scene.updateMatrixWorld(true,true);
 const kitMeshes=[];kit.scene.traverse(o=>{if(o.isSkinnedMesh)kitMeshes.push(o)});
 for(const o of kitMeshes){
  if(o.skeleton.bones.length!==skeleton.bones.length||!o.skeleton.bones.every((b,i)=>b.name===skeleton.bones[i].name))throw Error('Jockey kit skeleton mismatch');
  model.attach(o);o.userData.jockeyKit=true;o.frustumCulled=false;o.castShadow=true;o.receiveShadow=true;o.material=o.material.clone();meshes.push(o);
 }
 // GLTFLoader creates SkinnedMesh primitives per material; use a common skeleton.
 for(const m of meshes){
   if(m.skeleton!==skeleton)m.bind(skeleton,m.bindMatrix);
   // Bake morphs on slider changes instead of applying eight texture-based GPU morphs per draw.
   // Keep independent data for every primitive (including eyes and eyelashes).
   const geo=m.geometry=m.geometry.clone(), source={};
   for(const key of ['position','normal']){
    const base=geo.attributes[key];if(!base)continue;
    source[key]={base:Float32Array.from(base.array),targets:(geo.morphAttributes[key]||[]).map(a=>Float32Array.from(a.array))};
   }
   shapeGeometry.push({mesh:m,source,names:{...m.morphTargetDictionary}});
   if(m.material.name==='Skin'){
    skinBody=m;casualSkinIndex=geo.index;
    const p=source.position.base,ix=geo.index.array,kept=[];
    for(let i=0;i<ix.length;i+=3){
     const vertices=[ix[i],ix[i+1],ix[i+2]];
     // The fitted racing shell covers arms, hands, legs and torso; keep the exposed neck/head.
     if(vertices.every(j=>p[j*3+1]>1.378&&Math.abs(p[j*3])<.23))kept.push(...vertices)
    }
    jockeySkinIndex=new T.Uint16BufferAttribute(kept,1);
   }
   geo.morphAttributes={};m.morphTargetInfluences=undefined;m.morphTargetDictionary=undefined;
  }
 helper=new T.SkeletonHelper(model);helper.material.depthTest=false;helper.material.transparent=true;helper.renderOrder=8;helper.visible=false;scene.add(helper);
 // Parent top hat to head using world-space reference, so it follows even through a fall.
 hat=new T.Group();
 const black=new T.MeshStandardMaterial({color:0x171a1d,roughness:.7});
 const band=new T.MeshStandardMaterial({color:0x942d41,roughness:.55});
 function cylinder(r1,r2,h,y,mat){const m=new T.Mesh(new T.CylinderGeometry(r1,r2,h,32),mat);m.position.y=y;m.castShadow=true;hat.add(m)}
 cylinder(.113,.12,.025,0,black);cylinder(.083,.087,.14,.075,black);cylinder(.088,.088,.035,.027,band);
 scene.add(hat);hat.visible=false;
 headwear=makeJockeyHeadwear();scene.add(headwear.group);headwear.group.visible=false;
 tack=makeLabTack(scene);tack.root.visible=false;
 ready=true;applyShape();applyColors();$('loading').hidden=true;for(const id of ['seek','play','prev','next'])$(id).disabled=false;
 // Horse comes from the already-published CC0 runner asset, with no race code involved.
 try{
  const bytes=Uint8Array.from(atob(runnerData),c=>c.charCodeAt(0));
  const unpack=await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  const h=await loader.parseAsync(unpack,'');horse=new T.Group();horse.add(h.scene);scene.add(horse);
  h.scene.updateWorldMatrix(true,true);
  // Match the published game's known working Quaternius scale and ground offset.
  h.scene.scale.setScalar(.48);h.scene.position.y=.039;
  horse.updateWorldMatrix(true,true);
  // The Quaternius horse faces +Z in the source; the race rotates it to +X.
  horseSaddleBone=h.scene.getObjectByName('Torso2');
  horseHead=h.scene.getObjectByName('Head');
  if(horseSaddleBone){horseRestQ=horseSaddleBone.getWorldQuaternion(Q());horseSeat=horseSaddleBone.getWorldPosition(V()).add(V(0,.35,-.131))}
  else horseSeat=V(0,1.20,-.075);
  horseBack=horseSeat.y;horseCenter=horseSeat.z;
  if(horseHead)bitRest=[-1,1].map(s=>horseHead.worldToLocal(V(s*.105,1.696,1.607)));
  horse.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;o.frustumCulled=false}});
  horseMixer=new T.AnimationMixer(h.scene);for(const clip of h.animations){const name=clip.name.split('|').pop();horseActions[name]=horseMixer.clipAction(clip).play()}
  horse.visible=false;
 }catch(e){console.warn('Horse reference unavailable',e);$('motionNote').textContent='Horse reference could not load. Human animation tests remain available.'}
}
function applyShape(){
 if(!ready)return;
 actor.position.set(0,0,0);actor.quaternion.identity();actor.updateMatrixWorld(true);
 const val=id=>Number($(id).value)/100;
 const weights={gender_female:sex==='female'?1:0,gender_male:sex==='male'?1:0};
 for(const [id,key] of [['height','height'],['weight','weight'],['muscle','muscle']]){
  const v=val(id);weights[key+(key==='height'?'_short':'_min')]=Math.max(0,-v);weights[key+(key==='height'?'_tall':'_max')]=Math.max(0,v);
  $(id+'Value').textContent=v===0?'Default':(v>0?'+':'')+Math.round(v*100)+'%';
 }
 for(const {mesh,source,names} of shapeGeometry){
  for(const [key,{base,targets}] of Object.entries(source)){
   const attribute=mesh.geometry.attributes[key],out=attribute.array;out.set(base);
   for(const [n,i] of Object.entries(names)){
    const w=weights[n]??0,delta=targets[i];if(!w||!delta)continue;
    for(let j=0;j<out.length;j++)out[j]+=delta[j]*w;
   }
   if(key==='normal')for(let j=0;j<out.length;j+=3){const l=Math.hypot(out[j],out[j+1],out[j+2])||1;out[j]/=l;out[j+1]/=l;out[j+2]/=l}
   attribute.needsUpdate=true;
  }
  mesh.geometry.computeBoundingSphere();
 }
 // Offsets in the provided sidecar are absolute world-space delta vectors, not local bone offsets.
 for(const [n,b] of Object.entries(bones)){b.quaternion.copy(baseRot[n]);b.position.copy(basePos[n])}
 actor.updateMatrixWorld(true);
 const order=[];model.traverse(o=>{if(o.isBone)order.push(o)});
 for(const b of order){
  const origin=data.bones[b.name];if(!origin)continue;const p=V(...origin);
  for(const [n,w] of Object.entries(weights)){const d=data.offsets[n]?.[b.name];if(d&&w)p.addScaledVector(V(...d),w)}
  b.position.copy(b.parent.worldToLocal(p));b.updateWorldMatrix(false,true);
 }
 actor.updateMatrixWorld(true);skeleton.calculateInverses();skeleton.update();
 rest={};for(const [n,b] of Object.entries(bones)){rest[n]={p:b.getWorldPosition(V()),q:b.getWorldQuaternion(Q()),local:b.position.clone(),localQ:b.quaternion.clone()}}
 const head=rest.head.p,body=skinBody.geometry.attributes.position;let minX=Infinity,maxX=-Infinity,minZ=Infinity,maxZ=-Infinity,maxY=-Infinity;
 for(let i=0;i<body.count;i++){const x=body.getX(i),y=body.getY(i),z=body.getZ(i);if(y<head.y+.025)continue;minX=Math.min(minX,x);maxX=Math.max(maxX,x);minZ=Math.min(minZ,z);maxZ=Math.max(maxZ,z);maxY=Math.max(maxY,y)}
 headBounds={width:clamp(maxX-minX,.135,.205),height:clamp(maxY-head.y,.12,.19),depth:clamp(maxZ-minZ,.16,.23)};
 hip0=rest.pelvis.p.clone();leg=rest.thigh_l.p.distanceTo(rest.calf_l.p)+rest.calf_l.p.distanceTo(rest.foot_l.p);arm=rest.upperarm_l.p.distanceTo(rest.lowerarm_l.p)+rest.lowerarm_l.p.distanceTo(rest.hand_l.p);
 for(const s of ['l','r'])for(const [a,b] of [['thigh_','calf_'],['calf_','foot_'],['upperarm_','lowerarm_'],['lowerarm_','hand_']]){
  const r=rest[a+s];r.dir=rest[b+s].p.clone().sub(r.p);r.len=r.dir.length();r.dir.normalize();
 }
}
function colorFor(m,value,gain=1){m.color.set(value).multiplyScalar(gain);}
function applyColors(){
 if(!ready)return;
 const racing=outfitType==='silks',primary=$('shirt').value,accent=$('accent').value,pants=$('pants').value,boots=$('boots').value;
 silkTexture.paint(primary,accent,$('pattern').value);
 headwear.updateColors(primary,accent);
 for(const m of meshes){
  const mat=m.material,n=mat.name;
  if(n==='Skin'){colorFor(mat,$('skin').value,1.61);const index=racing?jockeySkinIndex:casualSkinIndex;if(m.geometry.index!==index)m.geometry.setIndex(index)}
  if(n==='Cloth_shirt'){m.visible=!racing;colorFor(mat,primary,2)}
  if(n==='Cloth_jeans'){m.visible=!racing;colorFor(mat,pants,2)}
  if(n==='Cloth_boots')colorFor(mat,boots,2);
  if(m.userData.jockeyKit){
   m.visible=racing;
   if(n==='JockeySilk'){mat.color.set(0xffffff);if(mat.map!==silkTexture.texture){mat.map=silkTexture.texture;mat.needsUpdate=true}}
   if(n==='JockeyTrim')mat.color.set(accent);
   if(n==='JockeyBreeches')mat.color.set(pants);
   if(n==='JockeyLeather'||n==='JockeyBootRim'||n==='JockeyGloves')mat.color.set(boots);
  }
  mat.wireframe=$('wire').checked;
 }
 const tri=meshes.filter(o=>o.visible).reduce((n,o)=>n+(o.geometry.index?.count??o.geometry.attributes.position.count)/3,0);
 $('stats').textContent='53 joints · '+Math.round(tri).toLocaleString()+' visible triangles · '+((data.compressedBytes+kitData.compressedBytes)/1e6).toFixed(2)+' MB wardrobe download';
}
function world(name){return bones[name].getWorldPosition(V())}
function rotate(name,delta){const b=bones[name];b.quaternion.copy(b.parent.getWorldQuaternion(Q()).invert().multiply(delta).multiply(rest[name].q));b.updateWorldMatrix(false,true)}
function aim(name,goal){const d=goal.clone().sub(world(name)).normalize();rotate(name,Q().setFromUnitVectors(rest[name].dir,d))}
function ik(start,target,pole,l1,l2){
 const d=target.clone().sub(start);const distance=Math.max(.0001,d.length());d.multiplyScalar(1/distance);
 const len=clamp(distance,Math.abs(l1-l2)+.0001,l1+l2-.0001);
 let v=pole.clone().sub(start);v.addScaledVector(d,-v.dot(d));if(v.lengthSq()<1e-7){v=Math.abs(d.z)<.9?Z.clone():X.clone();v.addScaledVector(d,-v.dot(d))}v.normalize();
 const along=(l1*l1-l2*l2+len*len)/(2*len);
 return [start.clone().addScaledVector(d,along).addScaledVector(v,Math.sqrt(Math.max(0,l1*l1-along*along))),start.clone().addScaledVector(d,len)];
}
function limb(a,b,c,target,pole){const [joint,end]=ik(world(a),target,pole,rest[a].len,rest[b].len);aim(a,joint);aim(b,end);return world(c)}
function euler(x,y,z){return Q().setFromEuler(new T.Euler(x,y,z,'YXZ'))}
function sample(keys,p){
 p=clamp(p);let i=1;while(i<keys.length-1&&p>keys[i][0])i++;const a=keys[i-1],b=keys[i],t=smooth((p-a[0])/(b[0]-a[0]));return a.slice(1).map((v,j)=>v+(b[j+1]-v)*t);
}
// Each pose holds the pelvis in scene space; limb destinations are relative to it (x lateral, z forward).
function frame(kind,p){
 const swing=Math.sin(p*Math.PI*2),wave=Math.cos(p*Math.PI*2);
 const unit=leg/.80, handUnit=arm/.52;
 const pose={hip:[0,hip0.y,0],lean:0,roll:0,yaw:0,rootRoll:0,rootPitch:0,feet:[],hands:[],knee:[],elbow:[],footPitch:[]};
 const mounted=kind==='ride'||kind==='fall'||kind==='mount';
 const rideHip=horseBack+.18;
 if(kind==='ride'){pose.hip=[0,rideHip+.035*wave,horseCenter];pose.lean=.68+.07*swing}
 if(kind==='walk'||kind==='run'){const run=kind==='run';pose.lean=run?.28:.08;pose.hip=[.015*swing,hip0.y-(run?.10:.025)+.024*Math.cos(p*4*Math.PI),0]}
 if(kind==='fall'){
   const a=sample([[0,0,rideHip,horseCenter,0,.69,0],[.22,.32,rideHip+.12,-.1,-.32,.78,-.15],[.52,.87,.63,-.32,-1.20,.38,-.20],[.76,1.10,.29,-.52,-1.65,.35,.10],[1,1.18,.25,-.58,-1.48,.39,0]],p);
   [pose.hip[0],pose.hip[1],pose.hip[2],pose.rootRoll,pose.lean,pose.rootPitch]=a;
 }
 if(kind==='rise'){
   const a=sample([[0,1.18,.25,-.58,-1.48,.39],[.22,1.18,.32,-.55,-1.0,.65],[.43,1.16,.40,-.52,-.35,1.02],[.67,1.10,.49,-.52,0,.78],[1,1.10,hip0.y,-.51,0,.04]],p);
   [pose.hip[0],pose.hip[1],pose.hip[2],pose.rootRoll,pose.lean]=a;
 }
 if(kind==='mount'){
   const a=sample([[0,1.10,hip0.y,-.51,0,.1,0],[.18,.72,.82,-.24,.08,.55,-.72],[.43,.52,rideHip-.13,-.14,.27,.85,-.85],[.66,.30,rideHip+.22,-.19,.12,.67,-.48],[.86,.08,rideHip+.08,horseCenter,0,.65,-.12],[1,0,rideHip,horseCenter,0,.68,0]],p);
   [pose.hip[0],pose.hip[1],pose.hip[2],pose.rootRoll,pose.lean,pose.yaw]=a;
 }
 for(const s of [-1,1]){
  const sx=s*unit, hx=s*handUnit;
  const suffix=s>0?'l':'r';const ankleRest=rest['foot_'+suffix].p.clone().sub(hip0);
  let ankle=[ankleRest.x*.8,ankleRest.y,ankleRest.z],wrist=[.235*hx,-.07*handUnit,.06*handUnit],pitch=0;
  if(kind==='walk'||kind==='run'){
   const run=kind==='run',offset=(p+(s>0?.5:0))%1,stance=run?.43:.59,step=(run?.47:.29)*unit;
   const moving=offset<stance, q=moving?offset/stance:(offset-stance)/(1-stance);
   ankle=[.13*sx,-leg*.92+(moving?0:Math.sin(Math.PI*q)*(run?.22:.12)*unit),step*(moving?.5-q:q-.5)];
   wrist=[.19*hx,(run?.24:.10)*handUnit,(run?.25:.13)*Math.cos(offset*Math.PI*2)*handUnit+.11];pitch=moving?-.12+.24*q:.30*Math.sin(Math.PI*q);
  }
  const rideAnkle=[.36*s,-.44*unit,.065],rideWrist=[.19*s,.15*handUnit,.52*handUnit];
  if(kind==='ride'){ankle=rideAnkle;wrist=rideWrist;wrist[2]+=.025*swing;pitch=.08}
  if(kind==='fall'){
   const w=smooth(p*2.3);
   ankle=rideAnkle.map((v,i)=>v+( [s*.22*unit,-.44*unit,s===1?.23:-.18][i]-v)*w);
   wrist=rideWrist.map((v,i)=>v+([s*.34,.23*handUnit,.29][i]-v)*w);
  }
  if(kind==='rise'){
   ankle=sample([[0,s*.22*unit,-.44*unit,s===1?.23:-.18],[.45,s*.15,-.30*unit,s===1?.19:-.20],[1,.145*sx,-leg*.92,0]],p);
   wrist=sample([[0,s*.34,.23*handUnit,.29],[.36,s*.25,-.25*handUnit,.42],[.62,s*.23,-.10*handUnit,.31],[1,.20*hx,.12*handUnit,.08]],p);
  }
  if(kind==='mount'){
   ankle=s===1?sample([[0,.145*sx,-leg*.92,0],[.24,.30,-.38*unit,.16],[.53,.33,-.44*unit,.07],[1,...rideAnkle]],p):sample([[0,.145*sx,-leg*.92,0],[.32,-.16,-.74*unit,-.12],[.54,.19,-.16,-.56],[.69,-.18,.09,-.45],[.88,-.36,-.30,.03],[1,...rideAnkle]],p);
   wrist=sample([[0,.20*hx,.12*handUnit,.08],[.2,s*.20,.25,.41],[.6,s*.24,.13,.40],[1,...rideWrist]],p);
  }
  pose.feet.push(ankle);pose.hands.push(wrist);pose.footPitch.push(pitch);
  pose.knee.push([s*(mounted?.38:.20),-.20,.48]);pose.elbow.push([s*.44,.08,-.24]);
 }
 return pose;
}
function current(){
 if(mode!=='sequence')return [mode,time/duration[mode]];
 if(time<1)return ['ride',time/duration.ride%1];
 if(time<2.25)return ['fall',(time-1)/1.25];
 if(time<2.45)return ['fall',1];
 if(time<4.35)return ['rise',(time-2.45)/1.90];
 return ['mount',(time-4.35)/2.65];
}
function draw(){
 if(!ready)return;
 const [kind,p]=current();
 if(horse){
  horse.visible=['ride','fall','rise','mount'].includes(kind);
  const moving=kind==='ride';
  for(const [n,a] of Object.entries(horseActions))a.setEffectiveWeight(n===(moving?'Gallop':'Idle')?1:0);
  horseMixer.setTime(moving?p*.76:0);horse.updateMatrixWorld(true);
  if(horseSaddleBone){
   const q=horseSaddleBone.getWorldQuaternion(Q()).multiply(horseRestQ.clone().invert());
   horseSeat=horseSaddleBone.getWorldPosition(V()).add(V(0,.35,-.131).applyQuaternion(q));tack.place(horseSeat,q);
  }else tack.place(horseSeat,Q());
  horseBack=horseSeat.y;horseCenter=horseSeat.z;
 }
 const m=frame(kind,p);
 actor.position.set(0,0,0);actor.quaternion.identity();
 for(const [n,b] of Object.entries(bones)){b.position.copy(rest[n].local);b.quaternion.copy(rest[n].localQ)}
 actor.updateMatrixWorld(true);
 // Bend from the pelvis and distribute spinal lean; the head compensates to keep the gaze roughly level.
 rotate('pelvis',euler(m.lean*.15,0,m.roll*.16));
 rotate('spine_01',euler(m.lean*.35,0,m.roll*.35));
 rotate('spine_02',euler(m.lean*.75,0,m.roll*.70));
 rotate('spine_03',euler(m.lean,0,m.roll));
 rotate('neck_01',euler(m.lean*.72,0,0));rotate('head',euler(m.lean*.43,0,0));
 const hip=world('pelvis');
 for(const [i,s] of ['r','l'].entries()){
  const target=(a)=>hip.clone().add(V(...a));
  limb('thigh_'+s,'calf_'+s,'foot_'+s,target(m.feet[i]),target(m.knee[i]));
  rotate('foot_'+s,euler(m.footPitch[i],s==='l'?.06:-.06,0));
  limb('upperarm_'+s,'lowerarm_'+s,'hand_'+s,target(m.hands[i]),target(m.elbow[i]));
  const fore=world('hand_'+s).sub(world('lowerarm_'+s)).normalize();
  const handRef=rest['hand_'+s].p.clone().sub(rest['lowerarm_'+s].p).normalize();
  rotate('hand_'+s,Q().setFromUnitVectors(handRef,fore));
  // Curl each finger about a palm-relative bend axis, not arbitrary world Z.
  if(['ride','run','mount'].includes(kind)){
   const direction=rest['middle_01_'+s].p.clone().sub(rest['hand_'+s].p);
   const across=rest['index_01_'+s].p.clone().sub(rest['pinky_01_'+s].p);
   const palm=direction.clone().cross(across).normalize().multiplyScalar(s==='l'?1:-1);
   for(const digit of ['index','middle','ring','pinky'])for(let j=1;j<=3;j++){
    const key=digit+'_0'+j+'_'+s,b=bones[key];
    const prev=rest[digit+'_0'+Math.max(1,j-1)+'_'+s],next=rest[digit+'_0'+Math.min(3,j+1)+'_'+s];
    if(!b||!prev||!next)continue;
    const segment=next.p.clone().sub(prev.p).normalize();
    const axis=segment.cross(palm).normalize().applyQuaternion(rest[key].q.clone().invert());
    b.quaternion.multiply(Q().setFromAxisAngle(axis,[.75,1.0,.48][j-1]));
   }
  }
 }
 actor.quaternion.copy(euler(m.rootPitch,m.yaw,m.rootRoll));actor.position.copy(V(...m.hip).sub(hip.clone().applyQuaternion(actor.quaternion)));actor.updateMatrixWorld(true);skeleton.update();
 // Use the feet for walking contact, while fall/rise use sampled skin vertices to stay above the floor.
 if(['idle','walk','run','rise'].includes(kind)||(kind==='fall'&&p>.62)){
  let min=Infinity;const v=V();for(const mesh of meshes){if(!mesh.visible)continue;const n=mesh.geometry.attributes.position.count;const step=kind==='rise'||kind==='fall'?17:29;for(let i=0;i<n;i+=step){mesh.getVertexPosition(i,v);v.applyMatrix4(mesh.matrixWorld);min=Math.min(min,v.y)}}
  if(min<.012||kind==='idle'||kind==='walk'||kind==='run')actor.position.y+=.012-min;
  actor.updateMatrixWorld(true);
 }
 const head=bones.head,headRotation=head.getWorldQuaternion(Q()).multiply(rest.head.q.clone().invert());
 if(hat){hat.visible=$('hat').checked;hat.quaternion.copy(headRotation);hat.position.copy(head.getWorldPosition(V()).add(V(0,headBounds.height+.005,0).applyQuaternion(hat.quaternion)))}
 if(headwear){
  headwear.group.visible=outfitType==='silks';
  headwear.helmet.visible=$('helmet').checked&&!$('hat').checked;
  headwear.goggles.visible=$('goggles').checked;
  headwear.fit(head.getWorldPosition(V()),headRotation,headBounds);
 }
 helper.visible=$('bones').checked;
 if(tack){
  const sideName=s=>s>0?'l':'r';
  const foot=s=>world('foot_'+sideName(s));
  const hand=s=>world('hand_'+sideName(s));
  const footRotation=s=>bones['foot_'+sideName(s)].getWorldQuaternion(Q()).multiply(rest['foot_'+sideName(s)].q.clone().invert());
  const grip=s=>{const n=sideName(s),h=hand(s);return h.addScaledVector(h.clone().sub(world('lowerarm_'+n)).normalize(),.058)};
  const bit=s=>horseHead&&bitRest.length?horseHead.localToWorld(bitRest[s>0?1:0].clone()):V(s*.105,1.696,1.607);
  tack.update({visible:Boolean(horse?.visible),mounted:kind==='ride'||(kind==='fall'&&p<.12)||(kind==='mount'&&p>.91),hand,foot,footRotation,bit,grip});
 }

 $('seek').value=Math.round(time/duration[mode]*1000);$('clock').textContent=time.toFixed(2)+' / '+duration[mode].toFixed(2)+' s';
}
function setSex(value){sex=value;for(const k of ['male','female'])$(k).setAttribute('aria-pressed',String(k===value));applyShape()}
function outfit(value){
 outfitType=value;$('silkControls').hidden=value!=='silks';
 for(const k of ['casual','silks'])$(k).setAttribute('aria-pressed',String(k===value));
 const colors=value==='silks'?['#ac253c','#f1eee5','#22252b']:['#9fb7d4','#3d5f8c','#3b2a1e'];
 ['shirt','pants','boots'].forEach((k,i)=>$(k).value=colors[i]);applyColors();
}
for(const k of ['male','female'])$(k).onclick=()=>setSex(k);
for(const k of ['height','weight','muscle'])$(k).oninput=applyShape;
for(const k of ['skin','shirt','pants','boots','accent','wire','pattern'])$(k).oninput=applyColors;
for(const k of ['casual','silks'])$(k).onclick=()=>outfit(k);
$('random').onclick=()=>{setSex(Math.random()<.5?'male':'female');for(const k of ['height','weight','muscle'])$(k).value=Math.round(Math.random()*110-55);$('skin').value=['#d1a789','#946347','#e6bca0','#85543b','#ba846b'][Math.floor(Math.random()*5)];applyShape();applyColors()};
$('reset').onclick=()=>{for(const k of ['height','weight','muscle'])$(k).value=0;$('skin').value='#c99a80';$('hat').checked=false;$('wire').checked=false;$('bones').checked=false;setSex('male');outfit('silks');$('accent').value='#f8eaca';$('pattern').value='sash';$('helmet').checked=true;$('goggles').checked=true;applyColors();mode='idle';$('motion').value=mode;time=0;fit()};
$('motion').onchange=()=>{mode=$('motion').value;time=0;fit()};
$('play').onclick=()=>{playing=!playing;$('play').textContent=playing?'❚❚':'▶';$('play').setAttribute('aria-label',playing?'Pause':'Play')};
function pause(){if(playing)$('play').click()}
$('seek').oninput=()=>{pause();time=Number($('seek').value)/1000*duration[mode];draw()};
for(const [k,delta] of [['prev',-1],['next',1]])$(k).onclick=()=>{pause();time=clamp(time+delta/60,0,duration[mode]);draw()};
for(const k of ['front','side','fit'])$(k).onclick=()=>fit(k==='fit'?'three-quarter':k);
let last=performance.now(),frames=0,report=last;
renderer.setAnimationLoop(now=>{const dt=Math.min(.05,(now-last)/1000);last=now;if(ready&&playing)time=(time+dt*Number($('speed').value))%duration[mode];draw();controls.update();renderer.render(scene,camera);frames++;if(now-report>1000){$('fps').textContent=Math.round(frames*1000/(now-report))+' FPS';frames=0;report=now}});
load().catch(e=>{console.error(e);$('loading').hidden=false;$('loading').textContent='Unable to load the wardrobe: '+e.message+' — reload to retry.'});
