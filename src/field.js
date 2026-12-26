const $=id=>document.getElementById(id),names=['Sir Reginald','Long Geoffrey','Damp Biscuit','Colin','Minor Inconvenience','Office Hours','Velvet Hammer','The Incident'],colors=['#dc3349','#206bea','#edac0c','#1da276','#984cdc','#e65e20','#178ba3','#be478b']
const styles=['Front runner','Stalker','Closer','Rail hugger','Bully','Nervous','Opportunist','Wildcard']
// Costumes are selected once with the field, never by the timed incident director.
const costumeDefinitions=Object.freeze({hat:{category:'Costumes',label:'Enormous top hat'},zorro:{category:'Costumes',label:'Zorro & Zorro',species:'horse'},police:{category:'Costumes',label:'Mounted Police',species:'horse'}})
const COSTUME_CHANCE=.20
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
 const eligible=key=>field.filter(h=>!costumeDefinitions[key].species||h.species===costumeDefinitions[key].species)
 const keys=Object.keys(costumeDefinitions).filter(key=>eligible(key).length),forced=keys.includes(mode)
 const wardrobe=field.map(()=>null)
 if(field.length&&mode!=='none'&&(forced||random()<COSTUME_CHANCE)){
  const key=forced?mode:keys[Math.floor(random()*keys.length)]
  const candidates=eligible(key);if(candidates.length){const target=forced&&key!=='hat'?candidates.slice().sort((a,b)=>a.gate-b.gate)[0]:candidates[Math.floor(random()*candidates.length)];wardrobe[target.id]=key}
 }
 return field.map((h,i)=>({...h,costume:wardrobe[i]}))
}
const exoticNames={cow:'The Incident (Cow)',camel:'Humphrey (Camel)',donkey:'Sir Brayington (Donkey)',reindeer:'Dasher? (Reindeer)',stag:'Antler Management (Stag)',rhino:'Point of Order (Rhino)',buffalo:'The Bureaucrat (Buffalo)',costume:'Definitely A Horse (Costume)'}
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
],preferred=typeof location!=='undefined'?(new URLSearchParams(location.search).get('incident')==='milk'?'cow':new URLSearchParams(location.search).get('animal')):null){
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
function createField(random=Math.random,wardrobeMode=costumePreview()){
 const roster=chooseRoster(random),gates=names.map((_,i)=>i)
 for(let i=7;i;i--){
  const j=Math.floor(random()*(i+1))
  ;[gates[i],gates[j]]=[gates[j],gates[i]]
 }
 return assignWardrobe(roster.map((r,id)=>({...r,id,gate:gates[id],style:styles[id],
  rating:random()*.95,corner:random(),stride:6.5+random()*.9})),wardrobeMode)
}
