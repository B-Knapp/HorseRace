// Animal Animator, CC BY 4.0. Experimental race-only visual rig.
// Source + processing and licensing: assets/akhal/CREDITS.md
const AKHAL_ASSET='./assets/akhal/akhal-race.glb?v=0.15.0'
const AKHAL_SCALE=1.10
const AKHAL_BONES={back:'DEF-spine_03',head:'DEF-jaw',skull:'DEF-head',muzzle:'DEF-muzzle'}
// Anchor immediately behind the withers rather than over the hindquarters.
const AKHAL_SEAT=[-.06,.255,0], AKHAL_SEAT_PITCH=.24
const AKHAL_GAIT={Chewing:'Idle',Trot:'Walk',Run_Gallop:'Gallop'}
async function loadAkhalHorse(T,GLTFLoader){
 if(new URLSearchParams(location.search).get('horse')==='classic')return null
 const {MeshoptDecoder}=await import('three/addons/libs/meshopt_decoder.module.js')
 const data=await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(AKHAL_ASSET)
 for(const name of Object.values(AKHAL_BONES))if(!data.scene.getObjectByName(T.PropertyBinding.sanitizeNodeName(name)))throw Error('Missing Akhal bone '+name)
 for(const name of Object.keys(AKHAL_GAIT))if(!data.animations.some(a=>a.name===name))throw Error('Missing Akhal clip '+name)
 return data
}
// Four strides in each of the source locomotion clips. The original 2s gallop
// is four 0.5s strides, not a single long stride; use one period per race cycle.
function akhalGaitSample(name,duration,m,time,id){
 const phase=((m.phase/(2*Math.PI))%1+1)%1
 if(name==='Idle')return {time:((time+id*1.173)%duration+duration)%duration,weight:(m.weights.Idle||0)+(m.weights.Death||0)+(m.weights.Idle_HitReact_Left||0)}
 return {time:Math.min(duration-.00001,duration*.25*phase),weight:m.weights[name]||0}
}
// The material keeps the original PBR maps. Only the horse's coat is tinted;
// its separate eye, hair and tongue materials are unchanged.
const AKHAL_COATS=[
 [1.00,.66,.38,0.50], // chestnut
 [.44,.29,.23,0.76], // dark bay
 [1.17,.80,.45,0.42], // golden buckskin
 [1.30,1.23,1.10,.88], // warm grey
 [.74,.43,.24,.62], // bay
 [.31,.30,.29,.88], // near black
 [.96,.56,.31,.68], // copper
 [.63,.48,.38,.58] // seal brown
]
function applyAkhalCoat(T,material,id){
 if(material.name!=='Akhal_Teke_Baked_Mat')return
 const [r,g,b,mix]=AKHAL_COATS[id%AKHAL_COATS.length]
 // Hair is dielectric: tame metallic highlights while preserving texture roughness.
 material.metalness=.23;material.roughness=1
 material.onBeforeCompile=shader=>{
  shader.uniforms.akhalTint={value:new T.Vector3(r,g,b)}
  shader.uniforms.akhalMix={value:mix}
  shader.fragmentShader='uniform vec3 akhalTint;\nuniform float akhalMix;\n'+shader.fragmentShader
  shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`
   #include <map_fragment>
   float horseLum=dot(diffuseColor.rgb,vec3(0.2126,0.7152,0.0722));
   // Preserve light and dark markings and baked details; bias only the coat hue.
   vec3 tinted=horseLum*akhalTint;
   diffuseColor.rgb=mix(diffuseColor.rgb,tinted,akhalMix);
  `)
 }
 material.customProgramCacheKey=()=> 'akhal-coat-v1'
}
