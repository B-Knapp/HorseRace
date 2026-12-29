const fs=require('node:fs'),assert=require('node:assert/strict')
const read=n=>fs.readFileSync('src/'+n+'.js','utf8')
eval(['race','broadcast','commentary-assets','event-commentary','commentary'].map(read).join('\n')+`
;(async()=>{
 const all=Object.entries(COMMENTARY_ASSETS).flatMap(([id,clips])=>clips.map(c=>({...c,id})))
 const oldFetch=global.fetch
 global.fetch=async url=>({ok:true,arrayBuffer:async()=>url.match(/commentary\\/(.+)\\.mp3/)[1]})
 for(const [outcome,hold] of [['Rejected specimen',2.9],['Alien turbo charge',4.2],['Abducted and returned',5.6]]){
  for(const start of [10.17,14.8,21.3,31.1]){
   const impact=start+1.6,end=start+9,frames=Array.from({length:80*Hz+1},(_,k)=>Array.from({length:8},(_,id)=>{
    const t=k/Hz,age=t-impact,abducted=id===4&&age>=0&&age<hold
    return {id,x:t*14-id*.3,y:id-3.5,speed:abducted?0:14,state:abducted?'Abducted':id===4&&age>=hold&&age<hold+1.7?outcome:'Cruising',air:abducted?8*Math.min(1,age/1.15,(hold-age)/1.3):0,fallPose:0}
   }))
   const race={frames,rank:[{time:80,id:0}],endTime:80,events:[{time:start,id:4,chaosKey:'ufo',chaosUid:0}],incidents:[{key:'ufo',uid:0,target:4,focusId:4,start,impact,end,outcome,contacts:{}}]}
   const cues=commentaryCues(race),sighting=cues.find(c=>c.ids.includes('event17'))
   assert.equal(sighting.at,start);assert(sighting.at<impact)
   let current=null,calls=[]
   const ac={currentTime:0,decodeAudioData:async bank=>({duration:999,bank}),createBufferSource(){return {connect(){},start(now,offset,duration){
    assert(!current,'Overlapping voice');const clip=all.find(c=>c.bank===this.buffer.bank&&Math.abs(c.start-offset)<.00001);assert(clip)
    calls.push({id:clip.id,t:now*(LIVE_RATE*1000)});current={node:this,end:now+duration}
   },stop(){if(current?.node===this)current=null}}}}
   const voice=createCommentary(ac,{},()=>{});voice.preload();await new Promise(r=>setImmediate(r))
   for(let t=0;t<=end+5;t+=.05){
    ac.currentTime=t/(LIVE_RATE*1000)
    if(current&&current.end<=ac.currentTime){const source=current.node;current=null;source.onended?.()}
    voice.tick({phase:1,t,remaining:0,race})
   }
   const first=calls.find(c=>c.id==='event17')
   assert(first,'UFO announcement was skipped');assert(first.t>=start&&first.t<start+.1,JSON.stringify({start,first}))
   assert(!calls.some(c=>c.id.startsWith('event')&&c.t<start),'Premature announcement')
   voice.stop()
  }
 }
 global.fetch=oldFetch
 console.log('12 UFO timing cases: sighting announced on appearance, before lift, no early spoilers or overlapping voice')
})().catch(e=>{console.error(e);process.exitCode=1})
`)
