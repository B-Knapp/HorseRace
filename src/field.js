const $=id=>document.getElementById(id),names=['Sir Reginald','Long Geoffrey','Damp Biscuit','Colin','Minor Inconvenience','Office Hours','Velvet Hammer','The Incident'],colors=['#dc3349','#206bea','#edac0c','#1da276','#984cdc','#e65e20','#178ba3','#be478b']
const styles=['Front runner','Stalker','Closer','Rail hugger','Bully','Nervous','Opportunist','Wildcard']
// Costumes are selected once with the field, never by the timed incident director.
const costumeDefinitions=Object.freeze(Object.fromEntries(Object.entries({
 hat:'Black Tie',zorro:'Zorro & Zorro',police:'Mounted Police',
 pair1:'Pirates',
 pair2:'Detective Duo',
 pair3:'Pharaohs',
 pair4:'Royal Pair',
 pair5:'Disco Duo',
 pair7:'Aviators',
 pair8:'Ringmaster & Lion',
 pair9:'Kitchen Crew',
 pair10:'Wild West',
 pair11:'Mariachi',
 pair15:'Viking Duo'
}).map(([id,label])=>[id,{category:'Costumes',label,species:'horse'}])))
const MIN_COSTUMES=2,COSTUME_CHANCE=.20
const costumeLabel=key=>costumeDefinitions[key]?.label||''
function costumePreview(search=typeof location==='undefined'?'':location.search){
 const params=new URLSearchParams(search),key=params.get('costume')
 if(key==='none'||Object.hasOwn(costumeDefinitions,key))return key
 const legacy=params.get('incident')
 return Object.hasOwn(costumeDefinitions,legacy)?legacy:null
}
function assignWardrobe(field,mode=costumePreview()){
 // Hash the already-created roster into its own stream. No extra draws from
 // the field or physics RNG, and the same field always has the same wardrobe.
 let seed=0x6c8e9cf5
 for(const h of field)for(const value of [h.id,h.gate,h.rating,h.corner,h.stride]){
  seed=Math.imul(seed^Math.floor(value*1e6),16777619)>>>0
 }
 const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 const horses=field.filter(h=>h.species==='horse')
 const pool=Object.keys(costumeDefinitions)
 const wardrobe=new Map()
 const draw=list=>list.splice(Math.floor(random()*list.length),1)[0]
 if(mode!=='none'){
  // A preview reserves one of the guaranteed places for the first horse.
  if(horses.length&&pool.includes(mode)){
   const first=horses.reduce((a,b)=>a.gate<b.gate?a:b)
   wardrobe.set(first,mode)
   horses.splice(horses.indexOf(first),1)
   pool.splice(pool.indexOf(mode),1)
  }
  while(horses.length&&pool.length&&wardrobe.size<MIN_COSTUMES){
   wardrobe.set(draw(horses),draw(pool))
  }
  for(const horse of horses){
   if(pool.length&&random()<COSTUME_CHANCE)wardrobe.set(horse,draw(pool))
  }
 }
 return field.map(h=>({...h,costume:wardrobe.get(h)??null}))

}
const exoticNames={cow:'The Incident (Cow)',camel:'Humphrey (Camel)',donkey:'Sir Brayington (Donkey)',reindeer:'Dasher? (Reindeer)',stag:'Antler Management (Stag)',rhino:'Point of Order (Rhino)',buffalo:'The Bureaucrat (Buffalo)',costume:'Definitely A Horse (Costume)'}
// Stats belong to named identities, never to a gate, saddle number or species rating.
const profileStats=Object.freeze({speed:'Speed',acceleration:'Acceleration',stamina:'Stamina',cornering:'Cornering',composure:'Composure',agility:'Agility',aggression:'Aggression',consistency:'Consistency'})
function racerKey(r,id){return r.species==='horse'?'horse:'+names[id]:'animal:'+r.species}
const profileKeys=()=>[...names.map(n=>'horse:'+n),...Object.keys(exoticNames).map(n=>'animal:'+n)]
function shuffleProfileStyles(random){
 const pool=styles.slice()
 for(let i=pool.length-1;i>0;i--){const j=Math.min(i,Math.floor(random()*(i+1)));[pool[i],pool[j]]=[pool[j],pool[i]]}
 return pool
}
function createProfiles(random=Math.random){
 const result={};let deck=[]
 for(const key of profileKeys()){
  if(!deck.length)deck=shuffleProfileStyles(random)
  const stats=Object.fromEntries(Object.keys(profileStats).map(k=>[k,20+Math.min(70,Math.floor(random()*71))]))
  result[key]={style:deck.pop(),...stats,stride:6.5+random()*.9}
 }
 return result
}
function validProfiles(profiles){
 return !!profiles&&profileKeys().every(k=>{const p=profiles[k];return p&&styles.includes(p.style)&&Number.isFinite(p.stride)&&p.stride>=6.5&&p.stride<=7.4&&Object.keys(profileStats).every(s=>Number.isInteger(p[s])&&p[s]>=20&&p[s]<=90)})
}
// Keep eight lanes and all existing ratings. Species is a visual roster assignment,
// chosen once before pricing and never changed during a race or its replay.
function chooseRoster(random=Math.random,available=[
 ...(typeof cowAssetPath==='string'?['cow']:[]),
 ...(typeof camelAssetPath==='string'?['camel']:[]),
 ...(typeof donkeyAssetPath==='string'?['donkey']:[]),
 ...(typeof reindeerAssetPath==='string'?['reindeer']:[]),
 ...(typeof stagAssetPath==='string'?['stag']:[]),
 ...(typeof rhinoAssetPath==='string'?['rhino']:[])
,...(typeof buffaloAssetPath==='string'?['buffalo']:[])
,...(typeof costumeEnabled!=='undefined'&&costumeEnabled?['costume']:[])
],preferred=typeof location!=='undefined'?(new URLSearchParams(location.search).get('incident')==='milk'?'cow':new URLSearchParams(location.search).get('gait')==='desync'?'costume':new URLSearchParams(location.search).get('animal')):null){
 const roster=names.map(name=>({name,species:'horse'}))
 if(available.length===1){const species=available[0];roster[7]={name:exoticNames[species],species}}
 else if(available.length>1){
  const pool=[...available],slots=random()<.5?[6,7]:[7,6]
  const count=random()<.6?2:1
  for(let i=0;i<count;i++){
   const species=pool.splice(i===0&&pool.includes(preferred)?pool.indexOf(preferred):Math.floor(random()*pool.length),1)[0]
   roster[slots[i]]={name:exoticNames[species],species}
  }
  if(roster.some(r=>r.name==='The Incident')&&roster.some(r=>r.name==='The Incident (Cow)'))roster.find(r=>r.name==='The Incident').name='Late Addition'
 }
 return roster
}
function createField(random=Math.random,wardrobeMode=costumePreview(),profiles=null){
 const roster=chooseRoster(random),gates=names.map((_,i)=>i)
 for(let i=7;i;i--){
  const j=Math.floor(random()*(i+1))
  ;[gates[i],gates[j]]=[gates[j],gates[i]]
 }
 const bank=validProfiles(profiles)?profiles:createProfiles(random)
 return assignWardrobe(roster.map((r,id)=>{
  const profileKey=racerKey(r,id),profile={...bank[profileKey]}
  return {...r,id,gate:gates[id],profileKey,profile,style:profile.style,rating:.475+(profile.speed/100-.5)*1.65,corner:profile.cornering/100,stride:profile.stride}
 }),wardrobeMode)
}

// Presentation-only nationalities. A separate seeded shuffle avoids consuming
// any draws from the race, roster or pricing random streams.
const racerCountries=Object.freeze({
 GB:'United Kingdom',IE:'Ireland',NL:'Netherlands',JP:'Japan',AU:'Australia',ZA:'South Africa',
 US:'United States',NO:'Norway',FR:'France',DE:'Germany',IT:'Italy',SE:'Sweden',
 FI:'Finland',DK:'Denmark',CH:'Switzerland',PL:'Poland'
})
function createCountries(profiles){
 let seed=0x375bd4a9
 for(const key of profileKeys()){
  const p=profiles[key]
  for(const value of [p.stride,...Object.keys(profileStats).map(s=>p[s])])seed=Math.imul(seed^Math.floor(value*1e6),16777619)>>>0
 }
 const deck=Object.keys(racerCountries),result={}
 for(const key of profileKeys()){
  if(!deck.length)deck.push(...Object.keys(racerCountries))
  seed=(Math.imul(seed,1664525)+1013904223)>>>0
  result[key]=deck.splice(Math.floor(seed/4294967296*deck.length),1)[0]
 }
 return result
}
function validCountries(countries){
 return !!countries&&profileKeys().every(key=>Object.hasOwn(racerCountries,countries[key]))
}
function assignCountries(field,countries){
 return field.map(h=>({...h,country:countries[h.profileKey]}))
}
