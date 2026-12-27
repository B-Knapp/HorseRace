const assert=require('node:assert/strict'),fs=require('node:fs'),cp=require('node:child_process')
const read=n=>fs.readFileSync('src/'+n+'.js','utf8')
eval(['race','commentary-assets','event-commentary','commentary'].map(read).join('\n')+`
;(async()=>{
 assert.equal(Object.keys(COMMENTARY_ASSETS).length,112)
 const all=Object.entries(COMMENTARY_ASSETS).flatMap(([id,clips])=>clips.map(c=>({...c,id})))
 assert.equal(all.length,224)
 for(const bank of new Set(all.map(c=>c.bank))){
  const length=Number(cp.execFileSync('ffprobe',['-v','error','-show_entries','format=duration','-of','csv=p=0','assets/commentary/'+bank+'.mp3'],{encoding:'utf8'}))
  const clips=all.filter(c=>c.bank===bank).sort((a,b)=>a.start-b.start)
  for(let i=0;i<clips.length;i++){const c=clips[i];assert(c.duration>0&&c.start+c.duration<=length+.01);if(i)assert(c.start-clips[i-1].start-clips[i-1].duration>.19)}
 }
 const frames=Array.from({length:30*Hz+1},(_,k)=>Array.from({length:8},(_,id)=>({id,x:k*40/Hz-id*.2,y:id-3.5,speed:40,state:k>=30*Hz?'Finished':'Cruising',fallPose:0})))
 for(let k=Math.ceil(10.8*Hz);k<17.5*Hz;k++)frames[k][4].state='Carrot acquired'
 const race={frames,rank:[{time:30,id:0},{time:30.1,id:1}],endTime:30.5,events:[{time:10,id:4,chaosKey:'carrot',chaosUid:1},{time:18,id:3,kind:'Jockey falls'},{time:20,id:3,kind:'Riderless'}],incidents:[{uid:1,key:'carrot',category:'Singular',target:4,focusId:4,start:10,impact:10.8,end:17.5,outcome:'Carrot acquired',contacts:{}}]}
 const original=JSON.stringify(race),cues=commentaryCues(race)
 assert.equal(JSON.stringify(race),original)
 assert.deepEqual(cues,commentaryCues(race))
 assert(!COMMENTARY_ASSETS.carrot);assert(cues.some(c=>c.at>=10&&c.ids.includes('event33')))
 assert(cues.some(c=>c.at>12.8&&c.ids.includes('event36')))
 assert(!cues.some(c=>c.ids.includes('event35')||c.ids.includes('54')))
 assert(!cues.some(c=>c.ids.includes('carrot')))
 assert.equal(cues.find(c=>c.ids.includes('49')).at,18)
 assert(cues.find(c=>c.ids.includes('45')).at>=30)
 assert(cues.find(c=>c.ids.includes('47')).at>=30.1)
 // Mock Web Audio, check recorded clip IDs, no overlap and ducking.
 let current=null,calls=[],ducking=false
 const ac={currentTime:0,decodeAudioData:async a=>({duration:999,bank:a}),createBufferSource(){return {
  connect(){},start(now,offset,duration){assert(!current);const clip=all.find(c=>c.bank===this.buffer.bank&&Math.abs(c.start-offset)<.00001);assert(clip);calls.push({id:clip.id,now,duration});current={node:this,end:now+duration}},
  stop(){if(current?.node===this)current=null}
 }}}
 const oldFetch=global.fetch;global.fetch=async url=>({ok:true,arrayBuffer:async()=>url.match(/commentary\\/(.+)\\.mp3/)[1]})
 const voice=createCommentary(ac,{},v=>{ducking=v})
 voice.preload();await new Promise(r=>setImmediate(r))
 function step(now,args){ac.currentTime=now;if(current&&current.end<=now){const s=current.node;current=null;s.onended?.()}voice.tick(args)}
 step(0,{phase:0,t:0,remaining:0,race:null,presentation:{kind:'parade'},betting:false})
 assert.equal(calls.length,0)
 step(.1,{phase:0,t:0,remaining:0,race:null,presentation:{kind:'parade'},betting:true})
 assert(calls.at(-1).id.startsWith('intro'));assert(ducking)
 for(let n=1;n<20;n++)step(n,{phase:0,t:0,remaining:0,race:null,presentation:{kind:'parade'},betting:true})
 assert.equal(calls.length,1)
 for(let n=0;n<110;n++){
  const seconds=n/10,loaded=Math.max(0,Math.min(8,Math.floor((seconds-5.15)/.16)+1))
  step(20+seconds,{phase:1,t:0,remaining:11000-n*100,race,presentation:{kind:'gate',seconds,loaded,positions:Array(8),secured:seconds>=6.92}})
 }
 assert(calls.some(c=>['1','2'].includes(c.id)));assert(!calls.some(c=>c.id==='3'));assert(calls.some(c=>c.id==='4'||c.id==='5'))
 step(31,{phase:1,t:0,remaining:0,race})
 assert(['6','7'].includes(calls.at(-1).id))
 const has=(id)=>calls.some(c=>c.id===id)
 for(let n=1;n<=200;n++){const t=n*.15;step(31+n/10,{phase:1,t,remaining:0,race});if(t<10)assert(!has('event33')&&!has('event36'));if(t<=12.8)assert(!has('event36'));if(t<18)assert(!has('49'));if(t<30)assert(!has('45')&&!has('46')&&!has('47'))}
 assert(['event33','event36'].some(has));assert(!has('carrot')&&!has('event35'))
 for(let n=1;n<70;n++)step(51+n/10,{phase:2,t:race.endTime,remaining:0,race})
 const before=calls.length
 for(let n=0;n<100;n++)step(59+n/10,{phase:3,t:n*.15,remaining:0,race})
 assert.equal(calls.length,before)
 voice.stop();assert(!ducking)
 global.fetch=oldFetch
 console.log('224 audio segments, observed-event cues, introductions, launch, replacement carrot timing, no early finish spoilers, no overlapping voice, manual replay silence passed')
})().catch(e=>{console.error(e);process.exitCode=1})
`)
