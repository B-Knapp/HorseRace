const fs=require('node:fs'),assert=require('node:assert/strict')
const read=n=>fs.readFileSync('src/'+n+'.js','utf8')
for(const n of ['racecourse','render','scenery'])new Function(read(n))
eval(['field','race','venue','scenery','racecourse'].map(read).join('\n')+String.raw`
assert(courseModern('?v=0.14.0'));assert(!courseModern('?venue=classic'))
assert.equal(LAP,750);assert.equal(DISTANCE,1500)
assert.deepEqual(track(0),[55,R,0])
for(const m of [LAP,DISTANCE])assert.deepEqual(track(m),track(0))
for(const m of [TURN_IN,BACK_START,FINAL_TURN,HOME_START]){
 assert.notEqual(curve(m-.01),curve(m+.01))
 assert.equal(curve(m),curve(m+LAP))
 const [x,z]=track(m-.01),[X,Z]=track(m+.01)
 assert(Math.abs(Math.hypot(x-X,z-Z)-.02)<1e-6)
}
const turf=courseStripData(-8,8,.012),gravel=courseStripData(13.9,16.4,.022)
const lane=(x,z)=>Math.hypot(Math.max(0,Math.abs(x)-HALF_STRAIGHT),z)-R
for(const [mesh,min,max] of [[turf,-8,8],[gravel,13.9,16.4], [courseStripData(-11.8,-9.8,.022),-11.8,-9.8]]){
 assert.equal(mesh.positions.length/3,mesh.uv.length/2)
 assert.equal(mesh.positions.length,mesh.colors.length)
 assert(mesh.positions.every(Number.isFinite))
 for(let i=0;i<mesh.positions.length;i+=3){
  const l=lane(mesh.positions[i],mesh.positions[i+2])
  assert(l>=min-1e-7&&l<=max+1e-7)
 }
}
for(const u of [-8,-6,-3,0,5,8]){
 assert.deepEqual(courseTurfTint(0,u),courseTurfTint(LAP,u))
 for(let m=0;m<LAP;m++)assert(courseTurfTint(m,u).every(c=>c>.35&&c<1.3))
}
for(let row=0;row<3;row++)assert.equal(parkRidge(row,0),parkRidge(row,1))
const beds=parkBorders()
assert.deepEqual(beds,parkBorders())
assert(beds.length>500&&beds.length<650)
for(const bed of beds){
 assert(Math.abs(lane(bed.x,bed.z))>13.25)
 assert(bed.length>1&&bed.length<3&&Number.isFinite(bed.yaw))
 assert(bed.lane>0||Math.abs(bed.x-53)>6||bed.z<R-30)
}
const seats=courseSeatLayout();assert.equal(seats.length,6*9*24)
assert.deepEqual(seats,courseSeatLayout())
assert(seats.every(s=>s.z>R+34&&lane(s.x,s.z)>34))
assert(seats.filter(s=>s.occupied).length>800)
const trees=woodlandLayout(true)
assert(trees.length>150)
assert(trees.every(t=>!(t.z>R+30&&t.z<R+64&&Math.abs(t.x)<111)))
for(const path of Object.values(courseTextureFiles)){
 const b=fs.readFileSync('assets/racecourse/'+path)
 assert(b.toString('ascii',0,4)==='RIFF'&&b.toString('ascii',8,12)==='WEBP')
 assert(b.length<128*1024)
}
const index=fs.readFileSync('index.html','utf8')
assert(/src\/racecourse\.js\?v=0\.\d+\.\d+/.test(index))
assert(/ITRF [0-9]+[.][0-9]+[.][0-9]+-dev/.test(index))
assert(index.includes('assets/racecourse/credits.html'))
console.log('Racecourse: deterministic seating, track boundaries, tree clearance, texture budgets, cache version OK')
`)
