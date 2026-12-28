// Cosmetic identities are reproducible from the existing saved profile bank.
// No extra draws from the simulation, pricing, or wardrobe streams.
const horseCoats=[
 ['Bay',0x844527],['Dark bay',0x522e20],['Chestnut',0xb16437],['Black',0x29282c],
 ['Grey',0x989793],['White',0xe1dfd6],['Palomino',0xd9a451],['Buckskin',0xba8a55],
 ['Dapple grey',0x87898c],['Piebald',0x2d2927],['Skewbald',0x995130],['Appaloosa',0x885037]
]
const faceNames=['Plain','Star','Stripe','Blaze','Snip','Bald face','Interrupted blaze']
const legNames=['None','Coronet','Pastern','Sock','Stocking']
const hairTones=[0x191619,0x37241c,0x67361e,0xd8bd87,0xe5e1da,0x514e50]
function horseIdentities(profiles){
 let seed=0x316ce989
 for(const name of names){
  const p=profiles['horse:'+name]
  seed=Math.imul(seed^Math.floor(p.stride*1e8),16777619)>>>0
 }
 const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
 const take=deck=>deck.splice(Math.floor(random()*deck.length),1)[0]
 const dark=[0,1,2,3],light=[4,5,6,7],pattern=[8,9,10,11],faces=[0,1,2,3,4,5,6]
 const first=[take(dark),take(dark),take(light),take(light),take(pattern),take(pattern)]
 const rest=[...dark,...light,...pattern]
 return names.map((name,id)=>{
  const coat=take(id<6?first:rest),face=faces.length?take(faces):Math.floor(random()*7)
  const hair=[0,1,7,9].includes(coat)?[0,0,1]:[2,10,11].includes(coat)?[1,2,2,3]:coat===6?[3,4]:[0,4,5]
  const pickHair=()=>hair[Math.floor(random()*hair.length)]
  const legs=Array.from({length:4},()=>random()<.52?0:1+Math.floor(random()*4))
  return {coat,face,legs,mane:pickHair(),tail:pickHair(),seed:random()*60}
 })
}
function dressHorses(roster,profiles){
 const looks=horseIdentities(profiles)
 return roster.map(h=>h.species==='horse'?{...h,markings:looks[h.id]}:h)
}
function markingDescription(m){
 if(!m)return ''
 const legs=m.legs.map((v,i)=>v?['LF','RF','LH','RH'][i]+' '+legNames[v].toLowerCase():'').filter(Boolean)
 return [horseCoats[m.coat][0],faceNames[m.face],...legs].join(' · ')
}
// Coordinates here are normalized rest positions from the meshopt Akhal GLB.
// Passing them through the skinning shader keeps the pattern attached to the
// same skin vertices through facial morphs, flexing joints and replay seeks.
const coatFragment=`
 uniform vec3 coatBase, crestColor;
 uniform float coatKind, faceKind, coatSeed;
 uniform vec3 tailColor;
 uniform vec4 sockHeights;
 varying vec3 coatRest;
 float coatWave(vec3 p){
  return sin(p.x*1.31+p.z*.79+coatSeed)*.46+sin(p.y*1.73-p.z*.64+coatSeed*.61)*.34+sin(p.z*2.7+p.y*.82+p.x*.9)*.20;
 }
 vec3 raceCoat(vec3 src){
  vec3 p=coatRest;
  float lum=dot(src,vec3(.2126,.7152,.0722));
  float grain=coatWave(p*98.0);
  float fine=grain*.0025;
  float hoof=smoothstep(-.713,-.687,p.y+fine);
  float lower=1.0-smoothstep(-.38,-.16,p.y);
  // Suppress original baked white socks, preserving the outline of each hoof.
  float shade=mix(clamp(pow(max(.001,lum)/.155,.64),.10,1.67),.70+.25*smoothstep(.006,.20,lum)+grain*.035,lower);
  vec3 base=coatBase;
  float coatPatch=0.0;
  float barrel=smoothstep(-.30,-.11,p.y)*(1.0-smoothstep(.50,.64,p.y));
  if(coatKind>7.5){
   float wave=coatWave(p*12.0)+.23*coatWave(p*35.0)+.055*grain;
   if(coatKind<8.5){
    float dapples=smoothstep(.25,.76,coatWave(p*51.0)+.16*grain);
    base*=1.0+barrel*(dapples*.65+wave*.19);
   }else if(coatKind<10.5){
    coatPatch=barrel*smoothstep(.03,.09,wave);
   }else{
    float blanket=1.0-smoothstep(-.3,-.10,p.z+wave*.12);
    float spots=smoothstep(.48,.57,coatWave(p*43.0)+.12*grain);
    coatPatch=barrel*blanket*(1.0-spots);
   }
  }
  float top=p.z>0.0?(p.x>0.0?sockHeights.x:sockHeights.y):(p.x>0.0?sockHeights.z:sockHeights.w);
  float sock=1.0-smoothstep(top-.006,top+.006,p.y+.011*coatWave(p*35.0)+fine);
  float dx=p.x-.049+.004*sin(39.0*p.y+coatSeed)+fine;
  float cheek=p.z+1.08*p.y;
  float front=smoothstep(1.506,1.55,cheek)*smoothstep(.61,.72,p.z);
  float face=0.0;
  if(faceKind>.5){
   float star=1.0-smoothstep(.88,1.08,length(vec2(dx/.032,(p.y-.695)/.034))+grain*.07);
   float snip=(1.0-smoothstep(.85,1.06,length(vec2(dx/.027,(p.y-.516)/.029))))*smoothstep(.969,.988,p.z);
   float width=faceKind<2.5?.012:(faceKind>4.5&&faceKind<5.5?.083:.036);
   float stripe=(1.0-smoothstep(width-.003,width+.003,abs(dx)+.005*sin(p.y*65.0+coatSeed)))*smoothstep(.502,.535,p.y)*(1.0-smoothstep(.706,.737,p.y));
   if(faceKind<1.5)face=star*front;
   else if(faceKind<3.5)face=stripe*front;
   else if(faceKind<4.5)face=snip;
   else if(faceKind<5.5)face=max(snip,stripe*smoothstep(1.46,1.525,cheek)*smoothstep(.66,.75,p.z));
   else face=max(snip,stripe*front*smoothstep(.013,.022,abs(p.y-.615)));
  }
  vec3 whiteHair=vec3(.82,.788,.718)*clamp(.65+.34*shade+grain*.027,.42,1.12);
  vec3 dyed=mix(base*shade,whiteHair,max(max(sock,face),coatPatch));
  float crest=smoothstep(.435,.5,p.y)*(1.0-smoothstep(.71,.75,p.y))*(1.0-smoothstep(.0,.057,p.z-(1.12*p.y-.197)))*smoothstep(.16,.27,p.z);
  float tailRoot=(1.0-smoothstep(-.776,-.704,p.z))*smoothstep(.16,.225,p.y);
  dyed=mix(dyed,crestColor*(.55+min(1.0,lum*9.0)),crest);
  dyed=mix(dyed,tailColor*(.52+min(1.0,lum*12.0)),tailRoot);
  return mix(src,dyed,hoof);
 }
`
function configureHorseMarkings(T,model){
 const values={coatBase:{value:new T.Color()},crestColor:{value:new T.Color()},coatKind:{value:0},faceKind:{value:0},coatSeed:{value:0},sockHeights:{value:new T.Vector4()},tailColor:{value:new T.Color()}}
 let current
 model.traverse(o=>{
  if(!o.isMesh)return
  const mat=o.material,body=mat.name==='Akhal_Teke_Baked_Mat',tail=o.name==='Horse_Tail_Hair'
  if(!body&&!tail)return
  mat.metalness=0
  mat.onBeforeCompile=shader=>{
   Object.assign(shader.uniforms,values)
   if(body){
    shader.vertexShader='varying vec3 coatRest;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ncoatRest=position;')
    shader.fragmentShader=coatFragment+'\n'+shader.fragmentShader.replace('#include <map_fragment>','#include <map_fragment>\ndiffuseColor.rgb=raceCoat(diffuseColor.rgb);')
   }else{
    shader.fragmentShader='uniform vec3 tailColor;\n'+shader.fragmentShader.replace('#include <map_fragment>','#include <map_fragment>\ndiffuseColor.rgb=tailColor*(.52+min(1.0,diffuseColor.r*12.0));')
   }
  }
  mat.customProgramCacheKey=()=>body?'akhal-markings-v1':'akhal-tail-v1'
  mat.needsUpdate=true
 })
 return m=>{
  if(!m||current===m)return
  current=m
  values.coatBase.value.setHex(horseCoats[m.coat][1]);values.coatKind.value=m.coat
  values.crestColor.value.setHex(hairTones[m.mane]);values.tailColor.value.setHex(hairTones[m.tail])
  values.faceKind.value=m.face;values.coatSeed.value=m.seed
  values.sockHeights.value.set(...m.legs.map(v=>[-1,-.668,-.621,-.51,-.37][v]))
 }
}
