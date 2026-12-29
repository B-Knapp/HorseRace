const fs=require('node:fs'),assert=require('node:assert/strict'),cp=require('node:child_process')
const read=n=>fs.readFileSync('src/'+n+'.js','utf8')
eval(['race','broadcast','commentary-assets','gait-commentary-assets','event-commentary','commentary'].map(read).join('\n')+`
;(async()=>{
 const keys=Object.keys(gaitReactionDelay)
 assert.equal(keys.length,7)
 let count=0
 for(const key of keys){
  const bank='gait-'+key
  const pcm=cp.execFileSync('ffmpeg',['-v','error','-i','assets/commentary/'+bank+'.mp3','-f','s16le','-ar','24000','-ac','1','pipe:1'],{maxBuffer:3e6})
  let last=0
  for(let n=1;n<=4;n++)for(const c of COMMENTARY_ASSETS[bank+n]){
   assert.equal(c.bank,bank)
   assert(c.start-last>.19&&c.duration>1)
   last=c.start+c.duration
   assert(last*48000<=pcm.length)
   assert(pcm.subarray(c.start*48000,last*48000).some(v=>v>0))
   count++
  }
 }
 assert.equal(count,51)
 const frames=Array.from({length:80*Hz+1},(_,k)=>Array.from({length:8},(_,id)=>({x:15*k/Hz-id,y:id,speed:15,state:'Cruising'})))
 const race={frames,rank:[{time:80,id:0}],endTime:80}
 const gaits=new Map(keys.map((key,id)=>[id,{id,key,start:27+id*5.8,finish:80}]))
 const cues=commentaryCues(race,gaits).filter(c=>c.gaitId!=null)
 assert.equal(cues.length,7)
 assert(!commentaryCues(race).some(c=>c.gaitId!=null))
 global.fetch=async url=>({ok:true,arrayBuffer:async()=>url.split('/').pop().split('.')[0]})
 let current=null,calls=[]
 const ac={currentTime:0,decodeAudioData:async bank=>({duration:999,bank}),createBufferSource(){return {connect(){},start(now,offset,duration){
  assert(!current);calls.push({bank:this.buffer.bank,t:now*(LIVE_RATE*1000)});current={node:this,end:now+duration}
 },stop(){current=null}}}}
 const voice=createCommentary(ac,{},()=>{})
 voice.preload();await new Promise(r=>setImmediate(r))
 function tick(t,phase=1){
  ac.currentTime=t/(LIVE_RATE*1000)
  if(current&&current.end<=ac.currentTime){current.node.onended?.();current=null}
  voice.tick({phase,t,race,gaits,remaining:0})
 }
 for(let i=0;i<=1700;i++)tick(i/20)
 const heard=calls.filter(c=>c.bank.startsWith('gait-'))
 assert(heard.length>=4)
 assert.equal(new Set(heard.map(c=>c.bank)).size,heard.length)
 for(const call of heard){
  const cue=cues.find(c=>call.bank==='gait-'+keys[c.gaitId])
  assert(call.t>=cue.at-1e-6&&call.t<=cue.until+.001)
 }
 assert(calls.some(c=>c.bank==='finish'))
 for(const h of [{state:'Retired'},{fallPose:1},{sinkDepth:1},{state:'Abducted'},{riderBlend:1}])assert(!gaitVisible(h))
 console.log(count,'clips validated. Closely spaced reveals heard:',heard.length)
})().catch(e=>{console.error(e);process.exitCode=1})
`)
