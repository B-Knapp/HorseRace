// Focused, deterministic broadcast tests: the editorial layer must not disclose a result early.
const fs=require('node:fs'),assert=require('node:assert/strict'),read=n=>fs.readFileSync('src/'+n+'.js','utf8')
eval(['field','race','chaos','jockey','standings','camera','broadcast','runner-motion','presentation','photo-finish','jockey-model','venue'].map(read).join('\n')+`
const field=createField(()=>.4),frame=initial(field)
assert.equal(raceClock(69.81),'1:09.8');assert.equal(raceClock(-1),'0:00.0')
assert.equal(firstCrossing([[{x:0}],[{x:10}],[{x:20}]],15),1.5/Hz)
const race={frames:[frame],rank:[{id:0,time:72},{id:1,time:72.105},{id:2,time:76}],endTime:80,events:[{id:3,time:22,kind:'Falling'},{id:4,time:44,kind:'Rearing'}]}
let input={phase:1,t:0,race,field,frame,number:1,remaining:GATE_PRESENTATION_MS,split:36,shot:{kind:'Start'}}
let x=broadcastInfo(input);assert.equal(x.status,'AT THE GATE');assert.equal(x.rows.length,4)
const gates=x.rows.map(r=>field[r.id].gate)
x=broadcastInfo({...input,remaining:1});assert.deepEqual([...gates,...x.rows.map(r=>field[r.id].gate)],[0,1,2,3,4,5,6,7])
x=broadcastInfo({...input,t:1,remaining:0});assert.equal(x.status,'LIVE');assert(!x.rows.some(r=>r.value==='FIN'))
x=broadcastInfo({...input,t:22-.01,remaining:0});assert(!x.detail.includes('Falling'))
x=broadcastInfo({...input,t:22.01,remaining:0});assert.equal(x.detail,'Falling')
x=broadcastInfo({...input,t:36.1,remaining:0});assert(x.detail.startsWith('600 m split'))
const clip=finishReplayClip(race);assert(clip.close);assert(clip.from<72&&clip.to>72.105)
assert(!finishReplayClip({...race,rank:[race.rank[0],{id:1,time:73}]}).close)
assert.equal(finishReplayClip({...race,rank:[]}),null)
x=broadcastInfo({...input,phase:3,t:71.99,clip});assert.equal(x.status,'REPLAY');assert.equal(x.rows.length,0)
x=broadcastInfo({...input,phase:3,t:72.05,clip});assert.equal(x.rows.length,1);assert(!x.detail.includes('Margin'))
x=broadcastInfo({...input,phase:3,t:72.2,clip});assert.equal(x.rows.length,2);assert(x.detail.includes('0.105'))
x=broadcastInfo({...input,phase:2,t:80,remaining:0});assert.equal(x.status,'RESULT');assert.equal(x.rows.length,3);assert.equal(x.rows[1].value,'+0.105 s')
const incident=incidentReplayClip(race);assert.equal(incident.kind,'Incident');assert.equal(incident.id,3);assert(incident.from<22&&incident.to>22)
x=broadcastInfo({...input,phase:3,t:incident.from,clip:incident});assert(!x.detail.includes('Falling'))
// Eight independent nine-second introductions; optics track exactly the named runner.
const ordered=field.slice().sort((a,b)=>a.gate-b.gate)
assert.equal(PARADE_SLOT_MS,9000);assert.equal(PARADE_MS,72000);assert(PARADE_SPACING>8&&PARADE_SPEED>1)
for(let i=0;i<8;i++){
 const p=paradeAt(field,(i+.5)*PARADE_SLOT_MS)
 assert.equal(p.id,ordered[i].id);assert(p.positions.every(h=>h.speed>0&&Number.isFinite(h.x+h.z+h.cycle)))
 assert.equal(p.x,p.positions[p.id].x)
 const first=paradeAt(field,i*PARADE_SLOT_MS),last=paradeAt(field,(i+1)*PARADE_SLOT_MS-1),after=paradeAt(field,(i+1)*PARADE_SLOT_MS)
 assert.equal(first.id,p.id);assert.equal(last.id,p.id);assert.equal(after.id,ordered[(i+1)%8].id)
 assert(Math.abs(last.x-first.x-PARADE_SPACING)<.002);assert(Math.abs(last.x-after.x-PARADE_SPACING)<.002)
 for(let t=0;t<PARADE_SLOT_MS;t+=47){
  const q=paradeAt(field,i*PARADE_SLOT_MS+t),r=paradeAt(field,i*PARADE_SLOT_MS+Math.min(t+1,PARADE_SLOT_MS-1))
  assert.equal(p.id,q.id);assert.equal(q.x,q.positions[q.id].x);assert(Math.abs(q.x-r.x)<.002)
  assert(q.positions.every(h=>h.x>PARADE_MIN_X+3&&h.x<PARADE_MAX_X-3))
  for(const aspect of [.72,1,1.5,2.25,3]){
   const a=paradeCameraSpec(q,aspect),b=paradeCameraSpec(r,aspect)
   assert([a.cx,a.cy,a.cz,a.tx,a.ty,a.tz,a.fov].every(Number.isFinite));assert(a.fov>=13&&a.fov<=72)
   assert.equal(a.cx,b.cx);assert.equal(a.cy,b.cy);assert.equal(a.cz,b.cz);assert(Math.abs(a.tx-q.x)<.25);assert(Math.abs(a.fov-b.fov)<.05)
  }
 }
 x=broadcastInfo({...input,phase:0,race:null,parade:p});assert.equal(x.status,'BETTING OPEN');assert.equal(x.headline,field[p.id].name);assert.equal(x.profile.id,p.id);assert.equal(x.variant,'parade');assert.equal(x.clock,(i+1)+' / 8')
 const loop=paradeAt(field,(i+.5)*PARADE_SLOT_MS+5*PARADE_MS)
 assert.equal(p.id,loop.id);assert.equal(p.x,loop.x)
 assert(loop.positions.every((h,j)=>Math.abs(h.x-p.positions[j].x)<1e-7&&h.cycle>p.positions[j].cycle))
 const stride=runnerMotion({...motionPreview(1,p.seconds,field[p.id].stride),speed:p.positions[p.id].speed,cycle:p.positions[p.id].cycle,parade:true},p.id,p.seconds)
 assert.equal(stride.weights.Walk,1);assert.equal(stride.weights.Gallop,0)
}
// Gate loading is strictly presentational and ends exactly on recorded start.
const unloaded=gateLoadingAt(field,0),loaded=gateLoadingAt(field,GATE_PRESENTATION_MS-GATE_STARTER_PAUSE_MS)
assert.equal(unloaded.loaded,0);assert(unloaded.stalls.every(p=>p.rearOpen===1))
assert.equal(loaded.loaded,8);assert(loaded.secured)
for(const h of field){
 const p=loaded.positions[h.id], [x,z,yaw]=track(-1.85,(h.gate-3.5)*STALL_WIDTH)
 assert(Math.abs(p.x-x)<1e-9&&p.z===z&&p.yaw===yaw&&p.speed===0)
}
let prev=unloaded
for(let ms=20;ms<=GATE_PRESENTATION_MS;ms+=20){
 const q=gateLoadingAt(field,ms)
 assert(q.loaded>=prev.loaded)
 for(const p of q.stalls){
  const old=prev.stalls[p.gate]
  assert(p.x>=old.x-1e-8&&p.x-old.x<.04&&p.z===old.z)
  assert(p.rearOpen<=old.rearOpen&&p.speed>=0)
  if(p.rearOpen<1)assert(p.loaded)
 }
 for(const aspect of [.72,1.5,2.2]){
  const a=gateCameraSpec(q,aspect);assert(Object.values(a).every(Number.isFinite))
  if(ms!==GATE_CAMERA_CUT*1000)assert.equal(a.cx,gateCameraSpec(prev,aspect).cx)
 }
 prev=q
}
assert.equal(broadcastInfo({...input,loading:unloaded}).headline,'Loading stalls · 0 / 8')
assert.equal(broadcastInfo({...input,loading:loaded}).headline,'Under starter’s orders')
const sample=paradeAt(field,4000),baseLens=paradeCameraSpec({...sample,species:'horse',tallWardrobe:false},2.2)
assert(paradeCameraSpec({...sample,species:'camel',tallWardrobe:true},2.2).fov>baseLens.fov)
assert(paradeCameraSpec({...sample,species:'horse',tallWardrobe:true},2.2).fov>baseLens.fov)
const spec=photoWindow(race);assert(spec.from<72&&spec.to>72.105);assert.equal(spec.marks.length,2);assert(spec.width>=90&&spec.width<=220)
assert(photoSampleTime(spec,0)>spec.from&&photoSampleTime(spec,spec.width-1)<spec.to)
const pixels=Uint8Array.from([20,40,60,255,40,60,80,255,100,120,140,255,120,140,160,255]),image=new Uint8ClampedArray(8)
copySlitColumn(image,pixels,0,1,2);assert.deepEqual(Array.from(image),[110,130,150,255,30,50,70,255])
const atlas=Uint8Array.from([20,40,60,255,40,60,80,255,200,100,0,255,220,120,20,255,100,120,140,255,120,140,160,255,10,20,30,255,30,40,50,255]), strip=new Uint8ClampedArray(16)
copySlitColumn(strip,atlas,0,2,2,0,2);copySlitColumn(strip,atlas,1,2,2,1,2)
assert.deepEqual(Array.from(strip),[110,130,150,255,20,30,40,255,30,50,70,255,210,110,10,255])
assert.equal(photoWindow({...race,rank:[]}),null)
const away=photoWindow({...race,rank:[race.rank[0],{id:1,time:75}]});assert.equal(away.marks.length,1)
const winners={...race,frames:[frame]};const w=enclosureAt(winners,field,1.5);assert.equal(w.id,0);assert(w.celebrate>.8)
const riderless={...winners,frames:[frame.map((h,i)=>i? h:{...h,riderBlend:1,riderState:'Left behind'})]};assert(!enclosureAt(riderless,field,1.5).mounted)
const layout=crowdLayout();assert(layout.length>=70);assert(layout.every(p=>p.z>R+12||p.z<R-12))
assert.deepEqual(layout,crowdLayout())
const m={...runnerMotion(frame[0],0,0),celebrate:1}
const up=jockeyTargets(m,1,{x:.8,y:.2,z:0}),down=jockeyTargets(m,-1,{x:.8,y:.2,z:0})
assert(up.wrist[1]>.9&&!up.rein&&down.rein)
console.log('Nine-second parade portraits, fixed camera tracking, walking cycles, winner celebration and riderless handling, crowd placement, and fixed-time photo slit sampling passed')
console.log('Gate introductions, live clock, split time, no future-event spoilers, close finishes, replay margins and incident selection passed')
`)
