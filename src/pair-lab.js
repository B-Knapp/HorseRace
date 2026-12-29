// Costume Lab only. No entries in raceOutfits or the race selection stream.
const pairSheets=[
 [1,'Pirates','17141a','edbf57','69172b','Tricorn'],
 [2,'Detective Duo','866448','412e22','997858','Deerstalker'],
 [3,'Pharaohs','fff1cb','eab442','204499','Nemes'],
 [4,'Royal Pair','960e23','f4cb62','880921','Jewelled crown'],
 [5,'Disco Duo','faf7ef','8235a9','cbcbd5','Afro & shades'],
 [7,'Aviators','4a2d21','ffebc5','593729','Flight helmet'],
 [8,'Ringmaster & Lion','ae1126','efbc4a','981528','Circus top hat'],
 [9,'Kitchen Crew','fffaf1','d42524','fffaf1','Chef’s toque'],
 [10,'Wild West','aa6a33','bf2020','995025','Western hat'],
 [11,'Mariachi','17151b','f3bd49','16141b','Sombrero'],
 [15,'Viking Duo','442e26','d6bc93','44322a','Horned helm']
]
const labPairs=new Map()
for(const [n,title,base,trim,cloth,hat] of pairSheets){
 const key='pair'+n,name=String(n).padStart(2,'0')+' · '+title
 riderWardrobeSlots.headwear[key]=hat
 horseWardrobeSlots.horseHead[key]=n===5?'Star sunglasses':n===8?'Lion mane':hat
 riderWardrobeSlots.torso[key]=title
 horseWardrobeSlots.horseBody[key]=title
 const preset={...flatKit,primary:'#'+base,accent:'#'+trim,headwear:key,horseHead:key,torso:key,horseBody:key,
  neck:n===11?'bow':[9,10].includes(n)?'scarf':'none',face:'none',legs:[1,11,15].includes(n)?'charcoal':'white',
  back:[2,4,8,15].includes(n)?'mantle':'none',fabric:n===4?'velvet':[2,7,10,15].includes(n)?'twill':'satin',
  hands:[4,5,8,9].includes(n)?'white':'black',coat:[3,5,7,11,15].includes(n)?'1':'0'}
 labPairs.set(key,{n,cloth:'#'+cloth,name,preset})
 wardrobeExamples.push([name,preset])
}

// Both heads use the same millinery patterns in metres, +X towards the nose.
function fitPairHat(T,parent,horse,scale,keep){
 const {sin,cos,PI}=Math,V=(...v)=>new T.Vector3(...v)
 const cache=new Map(),mats=new Map()
 function mat(color,roughness=.68,metalness=0){
  const key=[color,roughness,metalness].join()
  if(!mats.has(key))mats.set(key,keep(new T.MeshStandardMaterial({color,roughness,metalness,side:T.DoubleSide})))
  return mats.get(key)
 }
 const gold=mat(0xf4bd49,.32,.46),black=mat(0x151319),red=mat(0xb10e20),cream=mat(0xfff3d9),blue=mat(0x183e95)
 const steel=mat(0x969ea3,.38,.55),leather=mat(0x513224),glass=mat(0x263346,.19,.26)
 const sphere=keep(new T.SphereGeometry(1,16,12))
 function build(n){
  const g=new T.Group()
  parent.add(g)
  if(horse)g.position.set(.753,.857,-.064)
  else {g.position.set(0,.074,-.006);g.rotation.y=-PI/2;g.scale.setScalar(scale)}
  const cx=horse?-.026:0,r=horse?.092:.112,zr=horse?.78:.88
  function mesh(geo,m,x=0,y=0,z=0){
   const o=new T.Mesh(keep(geo),m);o.position.set(x,y,z);g.add(o);return o
  }
  function oval(m,x,y,z,a,b,c){const o=mesh(sphere,m,x,y,z);o.scale.set(a,b,c);return o}
  function drum(m,y,h,top=r,bottom=top){
   const o=mesh(new T.CylinderGeometry(top,bottom,h,40),m,cx,y);o.scale.z=zr;return o
  }
  function line(m,pts,w){
   return mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p=>V(...p))),20,w,7,false),m)
  }
  function sheet(m,fn,cols=40,rows=8){
   const d=horseWardrobeGrid(cols,rows,(u,v)=>[V(...fn(u,v))]),geo=new T.BufferGeometry()
   geo.setAttribute('position',new T.Float32BufferAttribute(d.position,3))
   geo.setAttribute('uv',new T.Float32BufferAttribute(d.uv,2));geo.setIndex(d.indices);geo.computeVertexNormals()
   return mesh(geo,m)
  }
  function brim(m,width,bend,edge){
   const f=(u,v)=>{const a=2*PI*u,b=r*.68+(width-r*.68)*v
    return [cx+b*cos(a),v*v*bend(a),.92*b*sin(a)]}
   sheet(m,f,64)
   line(edge,Array.from({length:65},(_,i)=>f(i/64,1)),.005)
  }
  function crown(m,h){
   const dome=mesh(new T.SphereGeometry(1,32,14,0,PI*2,0,PI/2),m,cx,0,0)
   dome.scale.set(r,h,r*zr)
  }
  function gems(y){
   for(let j=0;j<10;j++){
    const a=PI*j/5
    oval(j%2?red:blue,cx+r*cos(a),y,r*zr*sin(a),.011,.014,.011)
   }
  }
  const sides=[-1,1]
  if(n===1){
   crown(black,.113);drum(red,0,.035,r+.002)
   if(horse)for(const y of [-.009,.004])drum(cream,y,.004,r+.003)
   brim(black,.196,a=>.022+.104*(.5+.5*cos(3*a)),gold)
   for(const s of sides)line(red,[[cx,0,s*r*zr],[cx-.06,-.061,s*.108],[cx-.084,-.157,s*.126]],.011)
   oval(cream,cx+.174,.104,0,.009,.023,.023)
   for(const s of sides){
    oval(black,cx+.183,.108,s*.009,.003,.006,.005)
    line(cream,[[cx+.161,.05,s*.029],[cx+.17,.079,-s*.029]],.004)
   }
  }
  if(n===2){
   const tweed=mat(0x977357)
   crown(tweed,.112)
   for(const s of sides){
    oval(tweed,cx+s*r,.001,0,.072,.009,.078).rotation.z=-s*.17
    oval(tweed,cx,.036,s*r*zr,.065,.054,.016)
    oval(leather,cx,.115,s*.022,.015,.012,.027).rotation.x=s*.45
   }
   for(let i=-4;i<=4;i++)for(const axis of [0,1]){
    const q=i*.2,h=Math.sqrt(1-q*q)
    line(i%2?leather:cream,Array.from({length:13},(_,j)=>{
     const t=j*PI/12,a=h*cos(t)
     return [cx+r*1.012*(axis?q:a),.009+.113*h*sin(t),r*zr*1.012*(axis?a:q)]
    }),i%2?.002:.001)
   }
  }
  if(n===3){
   drum(gold,.012,.042);gems(.012);crown(blue,.102)
   for(const s of sides){
    const f=(u,v)=>[cx+.076-u*(horse?.30:.21)-.06*v,.096-.29*v-.045*u,(.052+.105*sin(v*2.16)+.021*u)*s]
    for(let j=0;j<14;j++)sheet(j%2?gold:blue,(u,v)=>f(u,(j+v)/14),10,2)
    line(gold,Array.from({length:12},(_,i)=>f(0,i/11)),.006)
   }
   line(gold,[[cx+r,.02,0],[cx+r+.013,.077,0],[cx+r,.108,0]],.012)
   oval(gold,cx+r,.098,0,.016,.027,.023)
  }
  if(n===4){
   crown(red,.144);drum(gold,.026,.055);gems(.028)
   drum(cream,-.003,.018,r+.007)
   for(let i=0;i<8;i++){
    const a=i*PI/4
    line(gold,Array.from({length:10},(_,j)=>[cx+r*cos(a)*cos(j*PI/18),.048+.111*sin(j*PI/18),r*zr*sin(a)*cos(j*PI/18)]),.007)
    oval(gold,cx+r*cos(a),.074,r*zr*sin(a),.011,.016,.011)
   }
   oval(gold,cx,.173,0,.019,.02,.019)
   line(gold,[[cx,.18,0],[cx,.217,0]],.005);line(gold,[[cx,.203,-.015],[cx,.203,.015]],.005)
  }
  if(n===5&&!horse){
   crown(black,.177)
   for(let j=0;j<84;j++){
    const a=j*2.4,v=j/84,b=Math.sqrt(1-v*v)
    oval(mat(j%2?0x20181b:0x2c2120),.146*b*cos(a)-.023,.024+.157*v,.142*b*sin(a),.035,.036,.035)
   }
  }
  if(n===7){
   crown(leather,.112)
   for(const s of sides){
    oval(leather,cx-.03,-.021,s*r*zr,.061,.094,.019)
    oval(cream,cx-.03,-.032,s*(r*zr+.01),.047,.058,.014)
   }
   drum(leather,.023,.033,r+.004)
  }
  if(n===5||n===7){
   const star=n===5&&horse
   for(const s of sides){
    const lens=new T.Group();g.add(lens)
    lens.position.set(horse?.113:.098,horse?-.092:-.041,s*(horse?.095:.039))
    lens.rotation.y=-s*(horse?1.20:.26)
    const radius=horse?.048:.032
    const mask=sheet(star?steel:n===7?gold:cream,(u,v)=>{
     const a=u*2*PI,b=radius*(star?(Math.round(u*10)%2?1.03:1.85):1.04+.22*v)
     return [.003,b*cos(a)*(star?.49+.51*v:.8),b*sin(a)*(star?.49+.51*v:1)]
    },star?10:32,1)
    lens.add(mask)
    const l=oval(glass,0,0,0,.009,radius*.85,radius);lens.add(l)
    line(n===7?leather:black,[[lens.position.x,lens.position.y,lens.position.z],[0,-.025,s*.091],[-.09,0,s*.051]],.006)
   }
   line(n===7?gold:steel,horse?[[.126,-.071,-.074],[.148,-.054,0],[.126,-.071,.074]]:[[.103,-.041,-.015],[.103,-.036,0],[.103,-.041,.015]],.005)
  }
  if(n===8&&!horse){
   drum(black,.1,.2,.118,.105);drum(gold,.021,.028,.11);brim(black,.163,()=>.005,black)
  }
  if(n===8&&horse){
   for(let j=0;j<72;j++){
    const a=j*2.4,v=j/71,b=.129+.047*sin(v*PI)
    const tuft=oval(mat([0x905027,0xb66b2d,0xd19044,0x9c5724][j%4]),-.085-.155*v+.079*cos(a),.021-.338*v,b*sin(a),.065,.096,.051)
    tuft.rotation.z=-.57+.17*sin(a);tuft.rotation.x=.38*cos(a)
   }
   // Tapered locks follow the ruff, with shorter fibres around the ears.
   for(const s of sides){
    for(let i=0;i<56;i++){
     const v=i/56,q=sin(i*16.1),x=-.046-.159*v+.067*q,y=.041-.323*v
     const tuft=mesh(new T.ConeGeometry(.033,.142+.049*sin(i*11),8),mat([0x945225,0xb56b30,0xe7a94c,0x9c5425][i%4]),
      x,y,s*(.145+.045*sin(v*PI)+.014*cos(i*3)))
     tuft.rotation.z=2.67+.23*q;tuft.rotation.x=-s*.24
    }
    oval(mat(0xcc853b),.018,.106,s*.135,.04,.058,.053)
    oval(leather,.048,.112,s*.139,.021,.036,.035)
   }
  }
  if(horse&&[9,10].includes(n)){
   sheet(red,(u,v)=>{
    const a=(u-.5)*3.6
    return [-.13+.19*cos(a)-v*.068,-.192+.078*cos(a)-v*(.057+.105*(1-Math.abs(2*u-1))),.169*sin(a)*(1+.19*v)]
   })
  }
  if(n===9){
   drum(cream,.058,.123,r*1.15,r);drum(red,.008,.011,r+.002)
   oval(cream,cx,.146,0,.144,.087,.13)
   for(let j=0;j<14;j++){
    const a=j*PI/7
    oval(cream,cx+.112*cos(a),.139,.101*sin(a),.05,.074+.009*cos(5*a),.048)
   }
  }
  if(n===10||n===11){
   const m=n===10?mat(0xb48654):black
   drum(m,.064,.134,r*.74,r);crown(m,.146)
   drum(n===10?leather:gold,.019,.021,r+.002)
   brim(m,n===10?.206:.249,a=>n===10?.085*sin(a)**4-.019:.063,n===10?leather:gold)
   if(n===11)for(let i=0;i<32;i++){
    const a=i*PI/16
    oval(gold,cx+.223*cos(a),.05,.205*sin(a),.007,.006,.007)
   }
  }
  if(n===15){
   crown(steel,.126);drum(leather,.01,.031,r+.003)
   for(let j=0;j<16;j++){
    const a=j*PI/8;oval(gold,cx+(r+.003)*cos(a),.01,(r+.003)*zr*sin(a),.006,.006,.006)
   }
   for(const s of sides){
    sheet(cream,(u,v)=>{
     const a=u*2*PI,t=v*1.76,q=.043*(1-v)+.001
     return [cx+q*cos(a),.06+.152*(1-cos(t))+q*sin(a)*cos(t),s*(r*zr+.139*sin(t)-q*sin(a)*sin(t))]
    },18,20)
    oval(gold,cx,.061,s*r*zr,.051,.05,.029)
   }
  }
  return g
 }
 return key=>{
  const n=labPairs.get(key)?.n
  if(n&&!cache.has(n))cache.set(n,build(n))
  for(const [id,g] of cache)g.visible=id===n
 }
}

// Paint into the existing skinned tunic atlas. Keep all the baked creases.
function pairTailoring(n,x,y,front,sleeve){
 const u=Math.abs(x),{abs,sin,cos}=Math
 const braid=abs(cos(32*y))>.88,stud=cos(32*y)>.66
 if(sleeve){
  if(n===10)return 5
  if(n===2)return abs(sin(45*x))<.14||abs(sin(51*y))<.15?1:0
  if([4,7,15].includes(n)&&y>.79)return n===4?2:1
  return y>.76&&braid?1:0
 }
 if(n===2)return abs(sin(45*x))<.14||abs(sin(51*y))<.15?1:0
 if(n===3)return y>.68+.85*u*u||y<.29?sin(88*y-52*u*u)>0?4:5:0
 if(n===4&&u<.044)return abs(sin(65*y))<.35?3:2
 if(n===15&&y>.68+.45*u)return 1
 if(!front)return y<.23?1:0
 if(n===5)return u<.39*(y-.38)?1:abs(u-.44*(y-.38))<.022?2:0
 if(n===7)return u<.012?4:abs(u-.56*(y-.56))<.049?2:0
 if(n===9)return abs(u-.079)<.013&&stud?3:abs(x-.1)<.005?1:0
 if(n===10)return u<.19*(y-.18)?5:abs(u-.19*(y-.18))<.017?3:0
 if(n===1&&u<.14*(y-.28))return 2
 if([1,4,8,11,15].includes(n)){
  if(abs(u-.135)<.018&&stud)return 4
  if(y>.29&&y<.83&&u<.139&&abs(sin(32*y-4*u))<.22)return 4
  if(abs(u-.174)<.011||y<.24)return 1
 }
 return 0
}
function pairFabric(c,w,h,kind,{n,cloth},trim){
 const edging=n===4||n===7||n===15?'#f7e7cd':trim
 c.fillStyle=cloth;c.fillRect(0,0,w,h)
 if(n===2||n===9){
  const d=n===9?16:24
  c.fillStyle=n===9?'#d62c32':'#382019';c.globalAlpha=.45
  for(let i=0;i<h+w;i+=d){
   c.fillRect(i,0,d*.42,h);c.fillRect(0,i,w,d*.42)
   if(n===2){c.fillRect(i+15,0,2,h);c.fillRect(0,i+15,w,2)}
  }
  c.globalAlpha=1
  if(n===9){c.fillStyle=cloth;c.fillRect(21,21,w-42,h-42)}
 }
 if(n===5){
  for(let y=0;y<h;y+=6)for(let x=0;x<w;x+=6){
   c.fillStyle=['#9187a3','#dadceb','#fff','#b9c7d9','#817e91'][Math.floor(2.49+2.48*Math.sin(x*15+y*21+x*y))]
   c.fillRect(x,y,5,5)
  }
 }
 if(n===3){
  c.fillStyle=trim
  for(let x=0;x<w;x+=28)c.fillRect(x,0,12,h)
 }
 c.lineWidth=[4,7,15].includes(n)?24:8;c.strokeStyle=edging;c.strokeRect(6,6,w-12,h-12)
 c.strokeStyle=n===2?'#37251d':'#eab852';c.lineWidth=3;c.strokeRect(22,22,w-44,h-44)
 if(n===4||n===15||n===11||n===1||n===8){
  for(let i=0;i<h;i+=18)for(const x of [11,w-11]){
   c.fillStyle=n===4?'#372023':'#efc968';c.beginPath();c.arc(x,i,3,0,7);c.fill()
  }
 }
 if(kind==='apron'&&[9,10,11].includes(n)){
  c.fillStyle='#b41626'
  c.beginPath();c.moveTo(0,0);c.lineTo(w,0);c.lineTo(w/2,n===10?h*.85:h*.35);c.fill()
 }
 if(kind==='collar'||kind==='apron'&&[3,4,9,10,11].includes(n))return
 for(const y of kind==='apron'?[h*.48]:[80,h-80]){
  c.save();c.translate(w/2,y);if(y<h/2)c.rotate(Math.PI)
  c.fillStyle=c.strokeStyle='#ffdd89';c.lineWidth=6
  if(n===1){
   for(const s of [-1,1]){
    c.beginPath();c.moveTo(-48,-22*s);c.lineTo(48,22*s);c.stroke()
    for(const a of [-1,1])for(const b of [-1,1]){c.beginPath();c.arc(48*a,22*s*a+4*b,6,0,7);c.fill()}
   }
   c.beginPath();c.arc(0,-8,29,0,7);c.fill();c.fillRect(-16,5,32,24)
   c.fillStyle=cloth
   for(const a of [-1,1]){c.beginPath();c.arc(a*11,-8,7,0,7);c.fill()}
  }
  if(n===7){
   for(const s of [-1,1])for(let i=0;i<4;i++)c.fillRect(18*s,-17+10*i,s*(64-10*i),7)
   c.beginPath();c.arc(0,0,18,0,7);c.stroke()
  }
  if(n===15||n===11||n===8){
   for(const s of [-1,1]){
    c.beginPath()
    for(let j=0;j<=80;j++){const x=j*2-80;c.lineTo(x,s*19*Math.sin(x*.079))}
    c.stroke()
   }
  }
  if(n===4||n===3){
   c.font='bold 82px serif';c.textAlign='center';c.fillText(n===4?'♛':'☥',0,27)
  }
  c.restore()
 }
}

// Carry the hem's original bone weights down each tassel. One draw per sheet.
function pairFringe(source){
 const data={position:[],skinIndex:[],skinWeight:[],indices:[],uv:[]}
 for(const row of [0,36])for(let i=0;i<36;i++){
  const k=data.position.length/3
  for(const end of [0,1])for(const side of [0,1]){
   const q=(i+side*.78)/2,j=row*19+Math.floor(q),t=q%1
   for(let axis=0;axis<3;axis++){
    const a=3*j+axis,offset=[row?-.019:.019,-.079-.01*Math.sin(i*7),-.008][axis]
    data.position.push(source.position[a]*(1-t)+source.position[a+3]*t+end*offset)
   }
   for(const key of ['skinIndex','skinWeight'])data[key].push(...source[key].slice(4*j,4*j+4))
   data.uv.push(side,end)
  }
  data.indices.push(k,k+1,k+2,k+1,k+2,k+3)
 }
 return data
}
function pairMantle(T,geo,keep){
 const c=document.createElement('canvas');c.width=c.height=256
 const map=keep(new T.CanvasTexture(c));map.colorSpace=T.SRGBColorSpace
 const fabric=keep(new T.MeshStandardMaterial({map,roughness:.85,side:T.DoubleSide}))
 const mantle=new T.Mesh(geo,fabric)
 mantle.frustumCulled=false
 let last
 return {mantle,apply(key){
  const theme=labPairs.get(key)
  mantle.visible=!!theme&&[2,4,15].includes(theme.n)
  if(!mantle.visible||last===key)return
  last=key;pairFabric(c.getContext('2d'),256,256,'cape',theme,theme.preset.accent);map.needsUpdate=true
 }}
}
