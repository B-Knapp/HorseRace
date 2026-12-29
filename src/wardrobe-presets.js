// JSON stores choices only. Do not persist meshes or share race save keys.
const wardrobeStorageKey='itrf.costumeLab.outfits.v1'
const wardrobePalette=[
 ['Deep sea','#254354','#d6ad6c'],['Mulberry','#7e213d','#ffe3b3'],
 ['Emerald','#106051','#f3eac8'],['Cobalt','#2454af','#d7ecff'],
 ['Saffron','#f2aa27','#35203a'],['Pearl','#efe9da','#952f48'],
 ['Midnight','#1d1d27','#b8c8e9']
]
const wardrobeChoices={
 ...riderWardrobeSlots,...horseWardrobeSlots,
 shape:{male:'Male',female:'Female'},
 coat:Object.fromEntries(horseCoats.map(([title],i)=>[i,title]))
}
const wardrobeBase=Object.freeze({
 ...riderWardrobeDefaults,...horseWardrobeDefaults,shape:'male',coat:'0'
})
const flatKit={...wardrobeBase,face:'clear',neck:'collar',torso:'silks',hands:'black',legs:'white',
 feet:'black',waist:'none',accessory:'none',fabric:'satin',pattern:'chevron',sleeves:'contrast',
 primary:'#1442b5',accent:'#ffdf44',cover:'panels',...Object.fromEntries(Object.keys(horseWardrobeSlots).map(k=>[k,'none']))}
const wardrobeExamples=[
 ['Flat racing · 1990s',flatKit],
 ['Scarlet hoops',{...flatKit,shape:'female',pattern:'hoops',sleeves:'hoops',primary:'#c51127',accent:'#fffaf2',cover:'plain',hands:'white'}],
 ['Emerald star',{...flatKit,pattern:'stars',primary:'#007447',accent:'#ffffff',sleeves:'bands',cover:'contrast'}],
 ['Black Tie',{...flatKit,headwear:'top',face:'none',neck:'bow',torso:'dinner',hands:'white',legs:'charcoal',waist:'sash',
  primary:'#19191e',accent:'#89172c',horseHead:'top',horseNeck:'bib'}],
 ['Zorro & Zorro',{...flatKit,headwear:'cordobes',face:'mask',neck:'none',torso:'base',legs:'charcoal',waist:'sash',back:'mantle',
  primary:'#16141b',accent:'#be182e',horseHead:'cordobes',horseEyes:'mask',horseBody:'monogram',coat:'1'}],
 ['Mounted Police',{...flatKit,headwear:'peaked',face:'none',neck:'none',torso:'uniform',hands:'white',legs:'charcoal',waist:'belt',
  primary:'#142540',accent:'#f3c464',horseHead:'peaked',horseNeck:'checks',horseSaddle:'lights',coat:'1'}],
 ['Parade uniform',wardrobeBase],
 ['Base layers',{...wardrobeBase,headwear:'none',face:'none',neck:'none',torso:'base',back:'none',
  waist:'none',accessory:'none',hands:'black',feet:'black',primary:'#e4e6dc',accent:'#394454',
  ...Object.fromEntries(Object.keys(horseWardrobeSlots).map(k=>[k,'none']))}],
 ['Field test',{...wardrobeBase,shape:'female',headwear:'beret',face:'none',neck:'collar',back:'cape',
  hands:'ivory',feet:'black',waist:'sash',legs:'charcoal',primary:'#7e213d',accent:'#ffe3b3',
  horseSaddle:'none',horseEyes:'none',coat:'8',fabric:'satin'}]
]
// Stable race IDs are also used in saved replays and preview URLs.
const raceOutfits=new Map([['hat','Black Tie'],['zorro','Zorro & Zorro'],['police','Mounted Police']]
 .map(([key,title])=>[key,wardrobeExamples.find(([name])=>name===title)[1]]))
function normalizeWardrobe(input){
 const outfit={...wardrobeBase}
 for(const [key,choices] of Object.entries(wardrobeChoices)){
  const v=input?.[key]
  if(typeof v==='string'&&Object.hasOwn(choices,v))outfit[key]=v
 }
 for(const key of ['primary','accent']){
  const v=input?.[key]
  if(typeof v==='string'&&/^#[a-f0-9]{6}$/i.test(v))outfit[key]=v.toLowerCase()
 }
 return outfit
}
function readWardrobe(storage){
 const outfits=new Map()
 try{
  const data=JSON.parse(storage.getItem(wardrobeStorageKey))
  if(Array.isArray(data))for(const item of data){
   if(typeof item?.name==='string'&&item.name.trim()&&item.name.length<=36&&item.outfit){
    outfits.set(item.name,normalizeWardrobe(item.outfit))
   }
  }
 }catch{} // Preserve the built-in options if storage is disabled.
 return outfits
}
function writeWardrobe(storage,outfits){
 storage.setItem(wardrobeStorageKey,JSON.stringify(Array.from(outfits,([name,outfit])=>({name,outfit:normalizeWardrobe(outfit)}))))
}
function wardrobeLink(url,outfit){
 const link=new URL(url)
 link.hash=new URLSearchParams(normalizeWardrobe(outfit)).toString()
 return link.href
}
