// Bellweather Park, 0.55–0.56. Static architecture is batched independently of
// the runners. The only dynamic surfaces are the infield board, hands and cloth.
function addParkBuildings(T,s,part,assets){
 const {PI,sin,cos}=Math,ivy=0x163f35,sage=0x366052,gold=0xd8ad53,cream=0xf6e8c8,
  slate=0x374348,oak=0x594335,stone=0xc8ad86
 const rand=sceneryRandom(580721),staticGroup=new T.Group(),cupola=new T.Group()
 staticGroup.name='Bellweather architecture';cupola.name='ParkCupola'
 s.add(staticGroup,cupola)
 const dummy=new T.Object3D(),colour=new T.Color(),groups=new Map()
 function solid(x,y,z,w,h,d,c,rx=0,ry=0,rz=0,shape='box',group=staticGroup){
  const key=group.name+shape
  if(!groups.has(key))groups.set(key,{shape,group,items:[]})
  dummy.position.set(x,y,z);dummy.rotation.set(rx,ry,rz);dummy.scale.set(w,h,d);dummy.updateMatrix()
  groups.get(key).items.push({m:dummy.matrix.clone(),c})
 }
 const leaf=(x,y,z,w,h,d,c)=>solid(x,y,z,w,h,d,c,0,0,0,'leaf')
 const cylinder=(x,y,z,w,h,d,c)=>solid(x,y,z,w,h,d,c,0,0,0,'drum')
 const canvas=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c}
 function texture(c){
  const map=new T.CanvasTexture(c)
  map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
  return map
 }
 // Atlas fragments have a gutter to avoid edge bleeding at oblique angles.
 const sheet=canvas(2048,2048),ctx=sheet.getContext('2d')
 const pv=[],uv=[]
 function face(rect,x,y,z,w,h,side=1){
  const [u,v,a,b]=rect
  for(const [i,j] of [[0,0],[1,0],[1,1],[0,0],[1,1],[0,1]]){
   pv.push(x+side*(i-.5)*w,y+(j-.5)*h,z)
   uv.push((u+2+i*(a-4))/2048,1-(v+2+(1-j)*(b-4))/2048)
  }
 }
 function paint(rect,draw){
  const [x,y,w,h]=rect
  ctx.save();ctx.translate(x,y);ctx.beginPath();ctx.rect(0,0,w,h);ctx.clip()
  draw(ctx,w,h);ctx.restore()
 }
 function lettering(c,word,x,y,max,size,color,style='bold Georgia, serif'){
  c.font=style.replace(' ', ' '+size+'px ')
  c.fillStyle=color;c.textAlign='center';c.textBaseline='middle';c.fillText(word,x,y,max)
 }
 const green='#123c33',linen='#f9edd4',foil='#e7c57c'
 function brickwork(c,w,h){
  c.fillStyle='#b08d74';c.fillRect(0,0,w,h)
  const bricks=['#9e4c30','#9a503b','#913f29','#ad5b3d','#803d2d','#a34e38','#8d4939']
  for(let j=0;j<h/16;j++)for(let i=-1;i<w/40;i++){
   const x=i*40+20*(j%2),y=j*16
   c.fillStyle=bricks[Math.floor(rand()*bricks.length)]
   c.fillRect(x,y,39,15);c.fillStyle='#602c2199';c.fillRect(x,y+13,39,2)
   c.fillStyle='#e1ad8555';c.fillRect(x,y,39,1)
  }
 }
 const wall=[0,0,512,512],stall=[520,0,512,512],windowPane=[1040,0,496,512],clock=[1544,0,496,496]
 paint(wall,brickwork)
 paint(stall,(c,w,h)=>{
  brickwork(c,w,h)
  c.fillStyle='#392925';c.fillRect(102,169,308,380)
  for(let i=0;i<23;i++){
   c.beginPath()
   c.arc(256,184,178,PI*(1+i/23),PI*(1+(i+1)/23)-.011)
   c.arc(256,184,147,PI*(1+(i+1)/23)-.011,PI*(1+i/23),true)
   c.closePath();c.fillStyle=i===11?'#f7d59e':i%2?'#a95e3f':'#7e392a';c.fill()
  }
  c.beginPath();c.arc(256,184,147,PI,2*PI);c.fillStyle='#202628';c.fill()
  c.strokeStyle='#c6b69b';c.lineWidth=5
  for(let i=1;i<8;i++){
   c.beginPath();c.moveTo(256,184);c.lineTo(256+145*cos(PI*i/8),184-145*sin(PI*i/8));c.stroke()
  }
  for(let i=0;i<19;i++){
   c.fillStyle=i%2?'#192c2a':'#4b5149';c.fillRect(112+15*i,184,5,125)
   c.fillStyle=i%2?'#1c443c':'#204a40';c.fillRect(108+15.55*i,305,14,218)
  }
  c.strokeStyle=linen;c.lineWidth=14;c.strokeRect(114,310,283,193)
  c.beginPath();c.moveTo(115,318);c.lineTo(398,500);c.moveTo(398,318);c.lineTo(115,500);c.stroke()
  c.fillStyle='#efd9b4';c.fillRect(101,176,308,12)
  c.fillStyle='#b47f44';c.fillRect(228,346,56,22)
  c.fillStyle='#4d3528';c.fillRect(108,333,51,8);c.fillRect(108,465,51,8)
  const shadow=c.createLinearGradient(0,0,0,h)
  shadow.addColorStop(0,'#130e08af');shadow.addColorStop(.18,'#241c1600');shadow.addColorStop(.8,'#241c1600');shadow.addColorStop(1,'#1f180e8c')
  c.fillStyle=shadow;c.fillRect(0,0,w,h)
 })
 paint(windowPane,(c,w,h)=>{
  const sky=c.createLinearGradient(0,0,0,h)
  for(const [u,v] of [[0,'#263d43'],[.43,'#849c9a'],[.6,'#82958a'],[.63,'#364942'],[1,'#203539']])sky.addColorStop(u,v)
  c.fillStyle=sky;c.fillRect(0,0,w,h)
  for(let i=0;i<120;i++){
   c.fillStyle='rgba(30,49,46,'+(.2+rand()*.24)+')'
   c.fillRect(i*w/120,287+rand()*45,8,113)
  }
  c.fillStyle='#fff8bd';c.fillRect(132,68,206,7)
  c.fillStyle='#eef7ec2e';c.beginPath();c.moveTo(280,0);c.lineTo(444,0);c.lineTo(186,h);c.lineTo(22,h);c.fill()
 })
 paint(clock,(c,w,h)=>{
  c.translate(w/2,h/2)
  for(const [r,color] of [[360,green],[239,foil],[225,'#1f2926'],[217,linen]]){
   c.fillStyle=color;c.beginPath();c.arc(0,0,r,0,2*PI);c.fill()
  }
  for(let i=0;i<60;i++){
   c.fillStyle=green;c.fillRect(i%5?-2:-4,-209,i%5?4:8,i%5?9:18);c.rotate(PI/30)
  }
  const numerals='XII I II III IV V VI VII VIII IX X XI'.split(' ')
  numerals.forEach((n,i)=>lettering(c,n,159*sin(i*PI/6),-159*cos(i*PI/6),79,38,green))
  lettering(c,'BELLWEATHER',0,-67,201,22,green)
 })
 const fascia=[0,522,2048,140]
 paint(fascia,(c,w,h)=>{
  c.fillStyle=green;c.fillRect(0,0,w,h)
  c.strokeStyle=foil;c.lineWidth=3;c.strokeRect(7,8,w-14,h-16)
  lettering(c,'B E L L W E A T H E R    P A R K',w/2,h/2+6,w-150,102,foil)
  for(const x of [58,w-58]){c.beginPath();c.arc(x,h/2,21,0,2*PI);c.stroke()}
 })
 const sponsors=[
  ['HARTLEY & SONS','S A D D L E R S','#f3dfb5','#582d22'],
  ['WESTMOOR','S T U D   F A R M','#692e36',linen],
  ['THE SPORTING GAZETTE','E S T.   1 8 8 7','#1c3946','#f7ebc9'],
  ['BRAMBLE & CO.','T A I L O R S','#f5e7c6',green],
  ['CHESTNUT GOLD','H O R S E   F E E D','#812a1f','#ffdb82'],
  ['BELLWEATHER','T U R F   C L U B',green,foil]
 ]
 sponsors.forEach(([label,sub,bg,fg],i)=>{
  const rect=[i%2*1024,676+Math.floor(i/2)*148,1016,140]
  paint(rect,(c,w,h)=>{
   c.fillStyle=bg;c.fillRect(0,0,w,h);c.strokeStyle=fg;c.lineWidth=3;c.strokeRect(8,8,w-16,h-16)
   lettering(c,label,w/2,57,w-105,79,fg);lettering(c,sub,w/2,109,w-80,21,fg)
  })
  const center=courseStandSections[i]
  for(const side of [-1,1])for(const dx of [-5,5])face(rect,center+dx,.65,R+18.9+.091*side,9.94,1.09,side)
 })
 // Deep green, gold-edged cantilever and stepped hospitality galleries.
 const front=R+35.55
 solid(0,12.64,front,147.6,1.43,.24,ivy)
 for(const y of [11.97,13.29])solid(0,y,front-.144,147.65,.073,.10,gold)
 face(fascia,0,12.64,front-.15,21,1.26,-1)
 for(const x of courseStandSections){
  if(Math.abs(x)>15)face(fascia,x,12.64,front-.15,20,1.19,-1)
  for(let i=-11;i<=11;i+=2){
   solid(x+i,11.64,front,.09,.58,.19,sage,0,0,.56)
   solid(x+i+.68,11.64,front,.09,.58,.19,sage,0,0,-.56)
  }
  for(let i=-3;i<=3;i++){
   const xx=x+i*3.36
   face(windowPane,xx,10.88,R+53.75,3.29,2.66,-1)
   solid(xx+1.65,10.89,R+53.68,.099,2.82,.15,cream)
   solid(xx,9.52,R+53.25,3.37,.21,1.57,sage)
   solid(xx,10.27,R+52.55,3.37,.07,.09,gold)
   for(const dx of [-1.61,-.83,0,.83])solid(xx+dx,9.91,R+52.55,.041,.72,.045,cream)
  }
 }
 for(const side of [-1,1]){
  const tx=76.85*side,tz=R+44
  solid(tx,1.1,tz,5.94,2.2,13,ivy)
  solid(tx,2.22,tz,6.21,.19,13.4,stone)
  for(const off of [-3,3]){
   solid(tx+off,3.15,tz,.11,.11,13.28,cream)
   for(let j=-6;j<=6;j++)solid(tx+off,2.73,tz+j,.065,.9,.07,cream)
  }
  for(const z of [tz-4,tz,tz+4]){
   cylinder(tx,2.72,z,.32,.86,.32,oak);cylinder(tx,3.16,z,1.85,.1,1.85,cream)
   cylinder(tx,4.11,z,.069,2.11,.069,oak)
   solid(tx,5.05,z,3.47,.78,3.47,side<0?cream:sage,0,0,0,'cone')
   leaf(tx,5.5,z,.18,.21,.18,gold)
   for(let j=0;j<6;j++){
    const ang=PI*j/3,cx=tx+sin(ang)*1.14,cz=z+cos(ang)*1.14
    solid(cx,2.75,cz,.53,.11,.53,stone,0,ang)
    solid(cx+.22*sin(ang),3.03,cz+.22*cos(ang),.53,.54,.09,oak,0,ang)
    for(const dx of [-.18,.18])solid(cx+dx*cos(ang),2.52,cz-dx*sin(ang),.068,.43,.08,oak)
   }
  }
 }
 // Both running-rail posts keep the existing finish axis. Finials and a
 // clock on the inside face leave the starter's service opening untouched.
 for(const side of [-1,1]){
  const z=R+7*side
  cylinder(55,4.2,z,.42,.14,.42,gold)
  leaf(55,4.44,z,.33,.42,.33,gold)
 }
 // A flared cup, rolled rim and two open handles read in the enclosure close-up.
 const prize=new T.Group()
 prize.position.set(ENCLOSURE_X+3.1,1.015,ENCLOSURE_Z-1.55)
 staticGroup.add(prize)
 const brass=new T.MeshPhongMaterial({color:0xe6b447,specular:0xffecc3,shininess:23,side:T.DoubleSide})
 const profile=[[0,0],[.18,0],[.18,.035],[.115,.06],[.063,.08],[.042,.135],[.042,.221],[.079,.245],[.078,.28],[.132,.29],[.201,.36],[.234,.47],[.251,.615],[.275,.66],[.275,.684],[.248,.687],[.226,.614],[.209,.47],[.16,.384],[0,.317]]
 prize.add(new T.Mesh(new T.LatheGeometry(profile.map(([r,y])=>new T.Vector2(r,y)),32),brass))
 for(const side of [-1,1]){
  const arc=new T.CatmullRomCurve3([[.245,.608],[.38,.645],[.406,.538],[.306,.412],[.188,.367]].map(([x,y])=>new T.Vector3(x*side,y,0)))
  prize.add(new T.Mesh(new T.TubeGeometry(arc,20,.022,8,false),brass))
 }
 const badge=[0,1280,756,188]
 paint(badge,(c,w,h)=>{
  c.fillStyle=green;c.fillRect(0,0,w,h)
  c.strokeStyle=foil;c.lineWidth=6;c.strokeRect(8,8,w-16,h-16)
  lettering(c,'BELLWEATHER',w/2,61,w-66,72,foil);lettering(c,"WINNER'S ENCLOSURE",w/2,135,w-65,47,linen)
 })
 face(badge,ENCLOSURE_X+3.1,.66,ENCLOSURE_Z-1.10,.79,.201)
 const stableX=-33.6
 solid(stableX,1.61,3.35,50.4,3.22,7.5,0x8b4734)
 solid(stableX,.18,3.35,50.68,.36,7.66,0x76675d)
 for(const dir of [-1,1]){
  for(let j=0;j<12;j++){
   const x=-56.7+4.2*j,z=3.35+dir*3.75
   face(dir===1?stall:wall,x,1.79,z+.025*dir,4.2,2.89,dir)
   solid(x-2.06,1.76,z+.06*dir,.24,2.965,.23,0x80412f)
   solid(x-2.06,2.89,z+.07*dir,.39,.21,.31,stone)
   if(dir>0){
    const plate=[j*156,1156,144,92]
    paint(plate,(c,w,h)=>{
     c.fillStyle=green;c.fillRect(0,0,w,h)
     c.strokeStyle=foil;c.lineWidth=5;c.strokeRect(5,5,w-10,h-10)
     lettering(c,String(j+1).padStart(2,'0'),72,49,122,74,linen)
    })
    face(plate,x-1.674,1.87,z+.045,.52,.34)
    solid(x,2.184,z+.098,2.63,.067,.18,oak)
    for(const dx of [-1.245,1.245])solid(x+dx,1.12,z+.06,.125,2.02,.13,cream)
    solid(x,.23,z+.08,2.55,.46,.11,ivy)
    solid(x,.09,z+.29,2.71,.18,.55,stone)
    solid(x,1.48,z+.11,2.48,.096,.145,cream)
    if(j%3===0)solid(x-1.91,1.62,z+.22,.1,3.24,.1,slate)
   }
  }
  solid(stableX,3.72,3.35+dir*2.05,51.38,.20,4.35,slate,.24*dir)
  solid(stableX,3.13,3.35+dir*4.14,51.47,.18,.17,cream)
  solid(stableX,3.24,3.35+dir*4.20,51.44,.13,.135,ivy)
  for(let j=1;j<12;j++)solid(stableX,4.313-j*.089,3.35+dir*j*.364,51.33,.037,.05,0x263538)
 }
 solid(stableX,4.25,3.35,51.48,.19,.19,0x65534a)
 const towerX=-27.3,towerZ=5.18
 solid(towerX,2.16,towerZ,4.34,4.32,4.55,0x964b31)
 face(stall,towerX,1.99,7.48,4.31,3.98)
 for(const dx of [-2.1,2.1])solid(towerX+dx,2.02,7.49,.37,4.04,.42,stone)
 solid(towerX,4.09,towerZ,4.87,.32,5,cream)
 const cap=(x,y,z,w,h,d,c,shape='box')=>solid(x,y,z,w,h,d,c,0,shape==='spire'?PI/4:0,0,shape,cupola)
 cap(towerX,4.41,towerZ,4.36,.38,4.48,slate)
 cap(towerX,5.65,towerZ,3.15,2.58,3.15,ivy)
 for(const dx of [-1.51,1.51])for(const dz of [-1.51,1.51])cap(towerX+dx,5.68,towerZ+dz,.24,2.69,.24,cream)
 cap(towerX,7.01,towerZ,3.88,.32,3.88,cream)
 cap(towerX,8.09,towerZ,5.52,2.1,5.52,sage,'spire')
 cap(towerX,9.55,towerZ,.09,1.62,.09,gold)
 cap(towerX,9.95,towerZ,2.14,.066,.076,gold)
 cap(towerX,9.26,towerZ,.29,.34,.29,gold,'leaf')
 // A cast brass horse silhouette cut out of the weathervane.
 const horse=new T.Shape()
 const outline=[[0,24],[5,25],[15,18],[27,18],[37,17],[44,11],[46,3],[48,7],[56,12],[55,15],[49,13],[44,21],[53,21],[57,25],[56,29],[52,24],[41,25],[47,33],[52,34],[52,36],[46,36],[38,26],[26,24],[19,31],[25,34],[26,36],[16,33],[20,26],[10,30],[6,36],[3,36],[7,28],[15,24],[15,21],[6,27],[0,27]]
 outline.forEach(([x,y],i)=>horse[i?'lineTo':'moveTo']((x-28)*.037,(36-y)*.037))
 const vane=new T.Mesh(new T.ShapeGeometry(horse),new T.MeshStandardMaterial({color:gold,roughness:.42,metalness:.24,side:T.DoubleSide}))
 vane.position.set(towerX,9.99,towerZ);cupola.add(vane)
 // Near florals, dark clipped foliage and small splashes of blossom.
 function border(x,z,n,base=0){
  solid(x,base+.17,z,n*.45,.34,.77,ivy)
  solid(x,base+.315,z,n*.45+.04,.075,.84,stone)
  for(let j=0;j<n;j++){
   const xx=x+.45*(j-(n-1)/2),t=.42+rand()*.13
   leaf(xx,base+t,z,.69,.55,.74,[0x294a27,0x446333,0x365b27][j%3])
   for(let k=0;k<4;k++)leaf(xx+rand()*.42-.21,base+t+.16+rand()*.14,z+rand()*.61-.3,.19,.155,.19,[0xc72439,0xf0dbbd,0xe89831,0x9d2030][Math.floor(rand()*4)])
  }
 }
 for(const x of [-48,-38,-29,-21,-11,0,12,23,32])border(x,20.15,13)
 for(const x of courseStandSections)border(x,R+34.52,34,.28)
 for(const x of [-46,-39,-16,-10,2,24.5,35]){
  cylinder(x,.26,19.4,1.1,.52,1.1,stone)
  cylinder(x,1.02,19.4,.19,1.34,.19,oak)
  leaf(x,1.56,19.4,1.15,1.29,1.15,0x315529)
  leaf(x,2.34,19.4,.84,.94,.84,0x426535)
 }
 addPaddockPlanting(T,staticGroup)
 const page=new T.BufferGeometry()
 page.setAttribute('position',new T.Float32BufferAttribute(pv,3))
 page.setAttribute('uv',new T.Float32BufferAttribute(uv,2));page.computeVertexNormals()
 const map=texture(sheet)
 staticGroup.add(new T.Mesh(page,new T.MeshLambertMaterial({map})))
 // Crop the shared dial out of the atlas once. Hands move independently.
 const dial=canvas(496,496)
 dial.getContext('2d').drawImage(sheet,clock[0],clock[1],496,496,0,0,496,496)
 const dialMat=new T.MeshBasicMaterial({map:texture(dial)}),handMat=new T.MeshBasicMaterial({color:0x19342f})
 const hands=[]
 function timepiece(parent,x,y,z,size){
  const frame=new T.Group()
  parent.add(frame);frame.position.set(x,y,z);frame.scale.setScalar(size)
  frame.add(new T.Mesh(new T.PlaneGeometry(),dialMat))
  for(const [length,period] of [[.257,43200],[.384,3600]]){
   const pivot=new T.Group(),hand=new T.Mesh(new T.BoxGeometry(.029,length,.022),handMat)
   hand.position.set(0,length*.4,.028);pivot.add(hand);frame.add(pivot)
   hands.push({pivot,period})
  }
 }
 timepiece(cupola,towerX,5.68,towerZ+1.606,2.48)
 solid(55,4.86,R-7,1.42,1.42,.33,gold)
 timepiece(staticGroup,55,4.86,R-6.81,1.35)
 // Double-sided previous result, written only once per race.
 const board=canvas(1280,384),resultMap=texture(board),boardMat=new T.MeshBasicMaterial({map:resultMap})
 const bx=15.6,bz=12,by=2.64
 for(const dx of [-3.84,3.84])solid(bx+dx,.81,bz,.28,1.62,.32,ivy)
 solid(bx,by,bz,9.36,2.94,.59,ivy)
 for(const dy of [-1.438,1.438])solid(bx,by+dy,bz,9.45,.075,.69,gold)
 for(const side of [-1,1]){
  const sign=new T.Mesh(new T.PlaneGeometry(9.08,2.724),boardMat)
  sign.position.set(bx,by,bz+.31*side);sign.rotation.y=side>0?0:PI
  staticGroup.add(sign)
 }
 function result(race){
  const c=board.getContext('2d')
  c.fillStyle='#102623';c.fillRect(0,0,1280,384)
  c.fillStyle=green;c.fillRect(0,0,1280,88)
  const rows=race?.rows||[]
  lettering(c,rows.length?'BELLWEATHER    •    RACE '+race.number+'    •    OFFICIAL RESULT':'B E L L W E A T H E R    P A R K',640,47,1180,51,foil)
  if(!rows.length){
   lettering(c,'T U R F    C L U B',640,208,1180,89,linen)
   lettering(c,'1500 m     •     TWO LAPS',640,317,1190,45,foil)
  }
  rows.slice(0,3).forEach(({place,name,gate,time},i)=>{
   const y=141+96*i
   if(i===1){c.fillStyle='#1b3730';c.fillRect(0,y-50,1280,96)}
   for(const [word,x,width,size,color] of [[String(place),65,90,72,foil],['G'+gate,220,145,59,linen],[String(name).toUpperCase(),628,640,64,linen],[time,1114,297,59,foil]])
    lettering(c,word,x,y,width,size,color,'bold monospace')
  })
  resultMap.needsUpdate=true
 }
 result(null)
 const shapes={box:new T.BoxGeometry(),drum:new T.CylinderGeometry(.5,.5,1,12),leaf:new T.SphereGeometry(.5,6,4),cone:new T.ConeGeometry(.5,1,12),spire:new T.ConeGeometry(.5,1,4)}
 const material=new T.MeshLambertMaterial()
 for(const {shape,group,items} of groups.values()){
  const batch=new T.InstancedMesh(shapes[shape],material,items.length)
  items.forEach(({m,c},i)=>{batch.setMatrixAt(i,m);batch.setColorAt(i,colour.setHex(c))})
  group.add(batch)
 }
 const cloth=s.getObjectByName('BellweatherFlagCloth')?.geometry.attributes.position
 const rest=cloth?.array.slice()
 if(cloth)cloth.setUsage(T.DynamicDrawUsage)
 let lastRace=null,lastTick=-Infinity
 return (time,previousRace=null,infield=false,preview=false)=>{
  staticGroup.visible=!preview;cupola.visible=!preview&&!infield
  if(preview)return
  if(lastRace!==previousRace?.number){result(previousRace);lastRace=previousRace?.number}
  const tick=Math.floor(time*24)
  if(tick===lastTick)return
  lastTick=tick
  for(const {pivot,period} of hands)pivot.rotation.z=-2*PI*(time+15*3600+38*60)/period
  if(!cloth)return
  for(let i=0;i<rest.length;i+=3){
   const x=rest[i],u=(x-23*Math.round(x/23))/3.1,phase=u*7-time*4.05+x*.13
   cloth.array[i+1]=rest[i+1]+u*.13*sin(phase*1.15)
   cloth.array[i+2]=rest[i+2]+u*(.28*sin(phase)+.15*cos(phase*.83))
  }
  cloth.needsUpdate=true
 }
}

// One cut-out atlas for the close flower boxes and clipped bay trees.
// Overlapping leaf sprays break up the hard edge of the solid inner canopy.
function addPaddockPlanting(T,parent){
 const rnd=sceneryRandom(8214),sheet=document.createElement('canvas')
 sheet.width=1024;sheet.height=256
 const ctx=sheet.getContext('2d')
 for(let tile=0;tile<4;tile++){
  ctx.save();ctx.translate(128+tile*256,128)
  for(let j=0;j<910;j++){
   const r=111*Math.sqrt(rnd()),a=rnd()*Math.PI*2
   const x=r*Math.cos(a),y=r*Math.sin(a)
   ctx.fillStyle='hsl('+(79+rnd()*39)+',45%,'+(17+rnd()*21-y*.068)+'%)'
   ctx.beginPath();ctx.ellipse(x,y,3+rnd()*4,6+rnd()*9,a+rnd(),0,Math.PI*2);ctx.fill()
  }
  if(tile)for(let j=0;j<10;j++){
   const x=rnd()*156-78,y=rnd()*96-75
   for(let i=0;i<15;i++){
    const a=rnd()*2*Math.PI,d=rnd()*23
    ctx.fillStyle=[['#c22948','#821c32','#ee4861'],['#f6d9aa','#fff6e1','#c49665'],['#ffae22','#e4780d','#ffd064']][tile-1][i%3]
    ctx.beginPath();ctx.arc(x+d*Math.cos(a),y+d*Math.sin(a),4+4*rnd(),0,2*Math.PI);ctx.fill()
   }
  }
  ctx.restore()
 }
 const map=new T.CanvasTexture(sheet);map.colorSpace=T.SRGBColorSpace
 const pts=[],uv=[]
 const spray=(x,y,z,w,h,tile,yaw)=>{
  for(const [i,j] of [[0,0],[1,0],[1,1],[0,0],[1,1],[0,1]]){
   pts.push(x+(i-.5)*w*Math.cos(yaw),y+(j-.5)*h,z-(i-.5)*w*Math.sin(yaw))
   uv.push((tile+.01+.98*i)*.25,.01+.98*j)
  }
 }
 for(const x of [-43,-34,-25,-16,-7,2,11,23,33]){
  for(let i=0;i<27;i++){
   const xx=x-1.98+i*.15,colour=1+Math.floor(rnd()*3)
   spray(xx,.54+rnd()*.14,R-24.46,.57,.52+rnd()*.14,colour,(rnd()-.5)*1.3)
   spray(xx,.52+rnd()*.1,R-24.31,.47,.46,i%4?0:colour,(rnd()-.5)*1.2)
  }
 }
 for(const x of [-46,-39,-16,-10,2,24.5,35]){
  for(let j=0;j<95;j++){
   const upper=j>60,u=rnd()*2-1,r=(upper?.38:.55)*Math.sqrt(1-u*u),a=rnd()*Math.PI*2
   spray(x+r*Math.cos(a),(upper?2.34:1.56)+u*(upper?.44:.6),19.4+r*Math.sin(a),.28,.29,0,a)
  }
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(pts,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.computeVertexNormals()
 parent.add(new T.Mesh(g,new T.MeshLambertMaterial({side:T.DoubleSide,map,alphaTest:.49})))
}
