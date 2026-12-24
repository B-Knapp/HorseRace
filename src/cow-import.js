// Accept only the converted embedded GLB, never execute a selected HTML file.
async function readCowAsset(file){
 const limit=30*1024*1024
 if(file.size>limit)throw Error('The file is too large (maximum 30 MB).')
 let bytes
 if(/\.html?$/i.test(file.name)){
  const source=await file.text()
  const match=source.match(/const cowAssetPath=URL\.createObjectURL\(new Blob\(\[Uint8Array\.from\(atob\("([A-Za-z0-9+/=]+)"\)/)
  if(!match)throw Error('Select ITRF-0.9.0-Cow-Test.html or the converted cow.glb.')
  bytes=Uint8Array.from(atob(match[1]),c=>c.charCodeAt(0))
 }else if(/\.glb$/i.test(file.name))bytes=new Uint8Array(await file.arrayBuffer())
 else throw Error('Please select the test HTML or a GLB file.')
 if(bytes.byteLength<24||bytes.byteLength>limit)throw Error('Invalid GLB size.')
 const view=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength)
 if(view.getUint32(0,true)!==0x46546c67||view.getUint32(4,true)!==2||view.getUint32(8,true)!==bytes.byteLength||view.getUint32(16,true)!==0x4e4f534a)throw Error('Invalid GLB 2.0 header.')
 const jsonLength=view.getUint32(12,true)
 if(jsonLength<4||jsonLength+20>bytes.byteLength)throw Error('Invalid GLB manifest.')
 const manifest=JSON.parse(new TextDecoder().decode(bytes.subarray(20,20+jsonLength)))
 const bones=new Set((manifest.nodes||[]).map(n=>n.name))
 const clips=new Set((manifest.animations||[]).map(a=>a.name.split('|').pop()))
 if(!bones.has('DEF-spine.007')||!bones.has('DEF-jaw.002')||!['Idle','Walk','Gallop'].every(c=>clips.has(c)))throw Error('This is not the converted cow rig expected by the test.')
 if(!manifest.skins?.length||(manifest.buffers||[]).some(b=>b.uri)||(manifest.images||[]).some(i=>i.uri||!Number.isInteger(i.bufferView)))throw Error('The model must be a self-contained GLB with embedded textures.')
 return bytes
}
if(typeof document!=='undefined'){
 const input=document.getElementById('asset'),status=document.getElementById('status'),picker=document.getElementById('picker'),frame=document.getElementById('raceFrame')
 input.addEventListener('change',async()=>{
  if(!input.files.length)return
  input.disabled=true;status.textContent='Checking your model…'
  try{
   const bytes=await readCowAsset(input.files[0])
   window.itrfCowAssetURL=URL.createObjectURL(new Blob([bytes],{type:'model/gltf-binary'}))
   frame.src='./cow-race.html?v=0.9.0';frame.hidden=false;picker.hidden=true
  }catch(error){status.textContent=error.message;input.value='';input.disabled=false}
 })
 window.addEventListener('pagehide',event=>{if(!event.persisted&&window.itrfCowAssetURL)URL.revokeObjectURL(window.itrfCowAssetURL)})
}
if(typeof module!=='undefined')module.exports={readCowAsset}
