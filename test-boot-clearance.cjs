const fs=require('node:fs'),assert=require('node:assert/strict')
const read=n=>fs.readFileSync('src/'+n+'.js','utf8')
eval(['race','jockey','runner-motion','jockey-incidents','jockey-model'].map(read).join('\n')+`
// Conservative body/tack envelopes in the mounted boot zone, measured from
// the provided rest meshes and their fitted saddlecloth cross sections.
// Higher stirrups on the widest mounts avoid the widest lower belly.
const envelopes={horse:.393,akhal:.36,cow:.444,camel:.381,donkey:.414,reindeer:.414,stag:.381,rhino:.53,buffalo:.55,costume:.53}
let count=0,smallest=Infinity
for(const [species,fit] of Object.entries(jockeyBootFits)){
 assert(fit.width-envelopes[species]>=.075,species+' ankle: boot/iron radius + clearance')
 for(const index of [0,1,2,3,4,5,6,7,8,9,10,11,12]){
  for(let t=0;t<4;t+=.13){
   const h=motionPreview(index,t,7),m={...runnerMotion(h,3,t),bootFit:fit}
   for(const side of [-1,1]){
    const p=jockeyTargets(m,side,{x:1.1,y:.2,z:0})
    // Measured fitted male/female leg lengths and hip-side offsets.
    for(const [a,b,off] of [[.334,.361,.090],[.333,.354,.088]]){
     const hip=[m.hipX-.007,.145+.038*m.run+.64*m.bounce-.008,side*off+m.sway*.5]
     const end=jockeyClearMountedReach(hip,p.ankle,a,b),ik=jockeyIK(hip,end,p.kneePole,a,b)
     assert(!ik.clamped,species+' unreachable mounted target')
     assert(ik.end[2]*side>=fit.width-.00001,species+' boot inward clamp')
     assert(ik.joint[2]*side>off,species+' knee collapsed inward')
     smallest=Math.min(smallest,ik.end[2]*side-envelopes[species])
     count++
    }
    const ground=jockeyTargets({...m,free:1},side,{x:1.1,y:.2,z:0})
    assert.deepEqual(ground.ankle,jockeyTargets({...m,bootFit:null,free:1},side,{x:1.1,y:.2,z:0}).ankle)
   }
  }
 }
 for(const side of [-1,1]){
  const start=jockeyMountProfile(.32,side,1.6,undefined,fit).target(side)
  assert.equal(start.ankle[2],fit.width*side)
  assert.equal(start.ankle[1],fit.y)
  const end=jockeyMountProfile(.93,side,1.6,undefined,fit).target(-side)
  assert.equal(end.ankle[2],fit.width*-side)
  assert.equal(end.ankle[1],fit.y)
 }
}
console.log(count+' mounted IK poses retain their fitted lateral targets; minimum envelope margin '+smallest.toFixed(3)+' m; detached gait unchanged; planted remount feet match.')
`)
