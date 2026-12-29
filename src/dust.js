// Gallop contact times and hoof centers sampled from the Quaternius GLB in Blender.
// [fraction of stride, forward offset, lateral offset], in game metres.
const HOOF_CONTACTS=[[0,.866,-.191],[.50,-.101,.205],[.78,-.530,-.205],[.86,.859,.191]]
const DUST_AGE=1.08,DUST_CAPACITY=640
// Reconstruct the last second of hoof strikes from recorded frames, even during replay.
function hoofDustEvents(frames,time,emit,gaits){
 if(!frames||frames.length<2||time<=0)return
 const end=Math.min(frames.length-1,Math.ceil(time*Hz))
 const start=Math.max(1,Math.floor((time-DUST_AGE)*Hz))
 const tau=2*Math.PI
 for(let k=start;k<=end;k++){
  const before=frames[k-1],after=frames[k]
  for(let id=0;id<after.length;id++){
   const a=before[id],b=after[id]
   if(b.state==='Retired'||b.state==='Down'||b.rearPose>.22||b.fallPose>.2||(b.air||0)>.12||b.speed<3.5||b.cycle<=a.cycle)continue
   const plan=gaits?.get(id),elapsed=k/Hz-(plan?.start??Infinity)
   if(plan?.key==='jack'&&elapsed>1.5&&k/Hz<plan.finish+.9&&!b.riderBlend){
    const age=time-k/Hz
    if(age>=0&&age<DUST_AGE&&k%3===0){
     const [x,z,yaw]=track(b.x-2.88,b.y)
     emit({x,z,yaw,age,speed:b.speed*.56,seed:k*83+id,impact:false})
    }
    continue
   }
   // The skirt has its own wake. Suppress phantom gallop strikes.
   if(['airboat','unicycle','stilts','skipping','sack','hopper','rowing','disco','leapfrog','mower','tandem','piggyback','skate','cartwheel','carpet','cart','helium','zorb','vault'].includes(plan?.key)&&elapsed>1.4&&k/Hz<plan.finish+.9&&!b.riderBlend)continue
   if(plan?.key==='helicopter'&&elapsed>.48&&k/Hz<plan.finish+1.55&&!b.riderBlend&&!b.fallPose){
    const age=time-k/Hz
    if(age>=0&&age<DUST_AGE&&k%2===0){
     const [x,z,yaw]=track(b.x-1.85,b.y)
     for(const side of [-1,1])emit({x,z,yaw,age,speed:b.speed,seed:k*127+id*19+side,wash:side,impact:false})
    }
    continue
   }
   if(plan?.key==='tumbleweed'&&elapsed>.85&&k/Hz<plan.finish+.5&&!b.riderBlend&&!b.fallPose){
    const t=roll=>tumbleweedPreview(roll,7,plan.finish-plan.start).tumbleweed.turns
    const prev=t(elapsed-dt),now=t(elapsed)
    if(Math.floor(now)>Math.floor(prev)){
     const f=(Math.floor(now)-prev)/(now-prev),age=time-(k-1+f)/Hz
     if(age>=0&&age<DUST_AGE){
      const [x,z,yaw]=track(a.x+(b.x-a.x)*f-1.85,a.y+(b.y-a.y)*f)
      emit({x,z,yaw,age,speed:b.speed,seed:k*127+id*19,impact:true})
     }
    }
    continue
   }
   const costume=b.species==='costume'&&typeof costumePhase==='function'
   const p=(costume?costumePhase(a.cycle+id*.73,(k-1)/Hz):a.cycle+id*.73)/tau,q=(costume?costumePhase(b.cycle+id*.73,k/Hz):b.cycle+id*.73)/tau
   const contacts=costume?COSTUME_PHASES.map((phase,i)=>[(1-phase)%1,(i<2?.56:-.72)+.53,(i%2?1:-1)*.175]):HOOF_CONTACTS
   for(let foot=0;foot<contacts.length;foot++){
    const [phase,forward,lateral]=contacts[foot],hit=Math.floor(q-phase)+phase
    if(hit<=p||hit>q)continue
    const f=(hit-p)/(q-p),age=time-(k-1+f)/Hz
    if(age<0||age>DUST_AGE)continue
    const x=a.x+(b.x-a.x)*f,y=a.y+(b.y-a.y)*f
    let [cx,cz,yaw]=track(x-1.85,y)
    yaw-=clamp(Math.atan2(b.lateralSpeed||0,Math.max(4,b.v)),-.43,.43)
    const c=Math.cos(yaw),s=Math.sin(yaw)
    // Reconstruct the extension at hoof contact, not at the current replay frame.
    const rear=plan?.key==='elastic'&&forward<0&&elapsed>0&&!b.riderBlend&&!b.fallPose
    const offset=rear?forward-elasticPreview((k-1+f)/Hz-plan.start,7,plan.finish-plan.start).elastic.stretch:forward
    emit({x:cx+offset*c+lateral*s,z:cz-offset*s+lateral*c,yaw,age,speed:b.speed,seed:k*127+id*19+foot*5,impact:false})
   }
  }
 }
 // A fallen horse raises a slightly larger burst on contacting the surface.
 for(let k=start;k<=end;k++)for(let id=0;id<frames[k].length;id++){
  const a=frames[k-1][id],b=frames[k][id]
  if(a.fallPose<.45&&b.fallPose>=.45){
   const f=clamp((.45-a.fallPose)/(b.fallPose-a.fallPose),0,1),age=time-(k-1+f)/Hz
   if(age<0||age>DUST_AGE)continue
   const [x,z,yaw]=track(a.x+(b.x-a.x)*f-1.85,a.y+(b.y-a.y)*f-.45)
   emit({x,z,yaw,age,speed:Math.max(6,b.speed),seed:k*127+id*19+3151,impact:true})
  }
 }
}
function makeHoofDust(T,scene){
 const canvas=document.createElement('canvas');canvas.width=canvas.height=64
 const c=canvas.getContext('2d'),texData=c.createImageData(64,64)
 for(let y=0;y<64;y++)for(let x=0;x<64;x++){
  const d=Math.hypot((x-31.5)/31.5,(y-31.5)/31.5),i=(y*64+x)*4
  const noise=.76+.24*venueHash(x,y,43)
  texData.data[i]=texData.data[i+1]=texData.data[i+2]=255
  texData.data[i+3]=Math.round(255*clamp(1-d,0,1)**1.55*noise)
 }
 c.putImageData(texData,0,0)
 const sprite=new T.CanvasTexture(canvas)
 const pos=new Float32Array(DUST_CAPACITY*3),tint=new Float32Array(DUST_CAPACITY*3)
 const sizes=new Float32Array(DUST_CAPACITY),alpha=new Float32Array(DUST_CAPACITY)
 const geometry=new T.BufferGeometry()
 function dynamic(name,arr,n){const a=new T.BufferAttribute(arr,n);a.setUsage(T.DynamicDrawUsage);geometry.setAttribute(name,a);return a}
 const attributes=[dynamic('position',pos,3),dynamic('dustTint',tint,3),dynamic('dustSize',sizes,1),dynamic('dustAlpha',alpha,1)]
 const material=new T.ShaderMaterial({
  uniforms:{dustSprite:{value:sprite},pointScale:{value:1}},
  transparent:true,depthWrite:false,depthTest:true,
  vertexShader:`
   attribute vec3 dustTint;
   attribute float dustSize;
   attribute float dustAlpha;
   uniform float pointScale;
   varying vec3 vTint;
   varying float vAlpha;
   void main(){
    vec4 p=modelViewMatrix*vec4(position,1.);
    gl_Position=projectionMatrix*p;
    gl_PointSize=clamp(dustSize*pointScale/max(1.,-p.z),1.,130.);
    vTint=dustTint;
    vAlpha=dustAlpha*(1.-smoothstep(100.,280.,-p.z));
   }`,
  fragmentShader:`
   uniform sampler2D dustSprite;
   varying vec3 vTint;
   varying float vAlpha;
   void main(){
    float mask=texture2D(dustSprite,gl_PointCoord).a;
    gl_FragColor=vec4(vTint,mask*vAlpha);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
   }`
 })
 const points=new T.Points(geometry,material);points.frustumCulled=false;points.renderOrder=1
 scene.add(points);geometry.setDrawRange(0,0)
 function draw(frames,time,camera,pixelHeight,enabled,gaits){
  let count=0
  if(enabled)hoofDustEvents(frames,time,e=>{
   const n=e.impact?12:4
   for(let i=0;i<n&&count<DUST_CAPACITY;i++){
    const hash=(q)=>venueHash(e.seed,i,q)
    const clod=!e.impact&&i===3,life=clod?.56:.72+.36*hash(9)
    if(e.age>=life)continue
    const age=e.age,u=age/life,fade=(1-u)**1.6
    const back=(e.impact?-.45:-1.05-e.speed*.028)*age+(hash(20)-.5)*.30
    const across=(e.wash||0)*(.6+2.8*age)+(hash(5)-.5)*(e.impact?1.0:.52)*(age+.4)
    const c=Math.cos(e.yaw),s=Math.sin(e.yaw),j=count*3
    pos[j]=e.x+back*c+across*s;pos[j+2]=e.z-back*s+across*c
    pos[j+1]=clod?Math.max(.033,.04+(1.25+hash(3)*.8)*age-4.0*age*age):.05+(e.impact?.62:.34+hash(2)*.22)*age
    sizes[count]=clod?.075+hash(4)*.075:(e.impact?.54:.26+hash(4)*.18)+age*(e.impact?1.25:.81)
    alpha[count]=(e.wash?.72:1)*fade*(clod?.82:(e.impact?.50:.43)*clamp(e.speed/13,.40,1.15))
    const shade=.85+hash(8)*.32
    tint[j]=e.wash&&clod?.23: (clod?.25:.48)*shade;tint[j+1]=e.wash&&clod?.34:(clod?.20:.39)*shade;tint[j+2]=(clod?.12:.245)*shade
    count++
   }
  },gaits)
  geometry.setDrawRange(0,count)
  for(const a of attributes)a.needsUpdate=true
  material.uniforms.pointScale.value=pixelHeight/(2*Math.tan(camera.fov*Math.PI/360))
  points.visible=count>0
 }
 return {draw,points}
}
