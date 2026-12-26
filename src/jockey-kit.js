import * as T from 'three';
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z), Y=V(0,1,0);
const mat=(color,roughness=.55,metalness=0)=>new T.MeshStandardMaterial({color,roughness,metalness});
function mesh(parent,geometry,material,position=V(),scale=V(1,1,1)){
 const o=new T.Mesh(geometry,material);o.position.copy(position);o.scale.copy(scale);o.castShadow=true;o.receiveShadow=true;parent.add(o);return o
}
const sphere=new T.SphereGeometry(1,32,20);
function rounded(parent,material,p,s){return mesh(parent,sphere,material,V(...p),V(...s))}
function tube(parent,points,radius,material,segments=24){
 return mesh(parent,new T.TubeGeometry(new T.CatmullRomCurve3(points.map(p=>V(...p))),segments,radius,8,false),material)
}
function surface(parent,rows,cols,fn,material){
 const vertices=[],uv=[],indices=[];
 for(let r=0;r<=rows;r++)for(let c=0;c<=cols;c++){vertices.push(...fn(r/rows,c/cols));uv.push(c/cols,r/rows)}
 for(let r=0;r<rows;r++)for(let c=0;c<cols;c++){
  const a=r*(cols+1)+c,b=a+cols+1;indices.push(a,b,a+1,a+1,b,b+1)
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(vertices,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(indices);g.computeVertexNormals();return mesh(parent,g,material)
}
/** Headwear is built in rest-world axes relative to the head bone, then fitted to each morphed head. */
export function makeJockeyHeadwear({lowDetail=false}={}){
 const headSphere=lowDetail?new T.SphereGeometry(1,12,8):sphere;
 const headRounded=(parent,material,p,s)=>mesh(parent,headSphere,material,V(...p),V(...s));
 const headTube=(parent,points,radius,material,segments=24)=>mesh(parent,new T.TubeGeometry(new T.CatmullRomCurve3(points.map(p=>V(...p))),lowDetail?Math.min(segments,8):segments,radius,lowDetail?5:8,false),material);
 const group=new T.Group(),helmet=new T.Group(),goggles=new T.Group();group.add(helmet,goggles);
 const shell=mat(0x962c3d,.32),trim=mat(0xeee4d6,.53),black=mat(0x242327,.48),strap=mat(0x2e2d32,.8);
 shell.side=T.DoubleSide;trim.side=T.DoubleSide;black.side=T.DoubleSide;
 // A fitted, smooth skullcap with a short curved peak.
 surface(helmet,lowDetail?10:24,lowDetail?28:64,(v,u)=>{
  const theta=u*Math.PI*2,phi=v*Math.PI/2;
  const x=.083*Math.cos(theta)*Math.cos(phi),z=.008+.106*Math.sin(theta)*Math.cos(phi);
  const rim=.062+.007*Math.sin(theta);
  return [x,rim+.113*Math.sin(phi),z]
 },shell);
 const piping=mesh(helmet,new T.TorusGeometry(1,.035,lowDetail?5:8,lowDetail?28:64),trim,V(0,.063,.008),V(.083,.106,.083));piping.rotation.x=Math.PI/2;
 surface(helmet,lowDetail?3:5,lowDetail?16:40,(v,u)=>{
  const a=(u-.5)*Math.PI*.93;
  const q=.091+v*(.044*Math.cos(a)+.009);
  return [Math.sin(a)*q*.90,.055-.012*v+.006*Math.cos(a),.012+Math.cos(a)*q]
 },black);
 // The cap's small silk-covered central button and two straps.
 headRounded(helmet,shell,[0,.174,.008],[.012,.006,.012]);
 for(const side of [-1,1]){
  headTube(helmet,[[side*.076,.066,.012],[side*.077,.028,.005],[side*.059,-.018,.027],[side*.042,-.063,.063],[side*.010,-.078,.075]],.0048,strap);
  headRounded(helmet,trim,[side*.048,-.025,.047],[.007,.012,.007]);
 }
 headTube(helmet,[[-.014,-.077,.075],[0,-.080,.075],[.014,-.077,.075]],.0048,strap,8);
 const lensMat=new T.MeshStandardMaterial({color:0x849cab,roughness:.19,metalness:.17,transparent:true,opacity:.78});
 for(const side of [-1,1]){
  const lensGroup=new T.Group();lensGroup.position.set(side*.032,.039,.097);lensGroup.rotation.y=side*.12;goggles.add(lensGroup);
  headRounded(lensGroup,black,[0,0,0],[.0315,.019,.009]);
  headRounded(lensGroup,lensMat,[0,0,.007],[.0275,.0158,.007]);
  headTube(goggles,[[side*.060,.039,.099],[side*.077,.041,.047],[side*.080,.048,-.006],[side*.067,.055,-.071]],.0045,strap);
 }
 headTube(goggles,[[-.007,.039,.103],[0,.042,.104],[.007,.039,.103]],.004,black,6);
 headTube(goggles,[[-.067,.055,-.071],[0,.057,-.091],[.067,.055,-.071]],.0045,strap,20);
 function updateColors(primary,accent){shell.color.set(primary);trim.color.set(accent)}
 function fit(headPosition,headRotation,headBounds){
  group.position.copy(headPosition);group.quaternion.copy(headRotation);
  // The cap, lenses and straps all resize together with the shaped head.
  group.scale.set(headBounds.width/.167,headBounds.height/.145,headBounds.depth/.194);
 }
 return {group,helmet,goggles,fit,updateColors}
}
/** Hand-painted canvas artwork, projected in rest-space so it follows the fabric through motion. */
export function makeSilkTexture(){
 const c=document.createElement('canvas');c.width=c.height=512;const ctx=c.getContext('2d');
 const texture=new T.CanvasTexture(c);texture.colorSpace=T.SRGBColorSpace;texture.flipY=false;texture.anisotropy=4;
 function paint(primary,accent,pattern){
  const w=512,h=512;ctx.fillStyle=primary;ctx.fillRect(0,0,w,h);
  ctx.fillStyle=accent;
  if(pattern==='sash'){
   ctx.beginPath();ctx.moveTo(0,h*.80);ctx.lineTo(0,h*.60);ctx.lineTo(w*.83,0);ctx.lineTo(w,0);ctx.lineTo(w,h*.12);ctx.closePath();ctx.fill();
  }else if(pattern==='hoops'){
   for(const y of [.23,.68])ctx.fillRect(0,h*y,w,h*.15);
  }else if(pattern==='quarters'){
   ctx.fillRect(0,0,w/2,h/2);ctx.fillRect(w/2,h/2,w/2,h/2);
  }else if(pattern==='diamonds'){
   for(let r=-1;r<6;r++)for(let col=-1;col<6;col++){
    const x=col*130+(r%2)*65,y=r*115;ctx.beginPath();ctx.moveTo(x,y-43);ctx.lineTo(x+44,y);ctx.lineTo(x,y+43);ctx.lineTo(x-44,y);ctx.closePath();ctx.fill();
   }
  }else if(pattern==='star'){
   const x=w*.5,y=h*.49;ctx.beginPath();for(let i=0;i<10;i++){const a=i*Math.PI/5-Math.PI/2,r=i%2?39:91;const p=[x+Math.cos(a)*r,y+Math.sin(a)*r];i?ctx.lineTo(...p):ctx.moveTo(...p)}ctx.closePath();ctx.fill()
  }
  // Contrast sleeve panels and cuffs. UV x is the original body's lateral position.
  ctx.fillStyle=accent;ctx.fillRect(0,0,w*.13,h);ctx.fillRect(w*.87,0,w*.13,h);
  ctx.save();ctx.globalAlpha=.18;ctx.strokeStyle='#fff';ctx.lineWidth=2;for(const x of [w*.13,w*.87]){ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,h);ctx.stroke()}ctx.restore();
  // Thin center seam and subtle woven variation, rather than flat unshaded blocks.
  ctx.save();ctx.globalAlpha=.10;ctx.strokeStyle='#292329';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(w/2,0);ctx.lineTo(w/2,h);ctx.stroke();ctx.restore();
  ctx.save();ctx.globalAlpha=.028;for(let i=0;i<h;i+=3){ctx.fillStyle=i%2?'#fff':'#000';ctx.fillRect(0,i,w,1)}ctx.restore();
  texture.needsUpdate=true
 }
 return {texture,paint}
}
export function makeLabTack(scene){
 const root=new T.Group();scene.add(root);
 const leather=mat(0x382720,.48),dark=mat(0x211d1b,.63),metal=mat(0xa2a6a8,.27,.7),cloth=mat(0xf4f0e5,.85);
 rounded(root,leather,[0,.042,0],[.265,.095,.31]);
 rounded(root,leather,[0,.090,-.23],[.235,.07,.10]);
 rounded(root,leather,[0,.080,.26],[.20,.07,.075]);
 // Saddlecloth and slim curved side flaps flank the saddle.
 for(const side of [-1,1]){
  const panel=mesh(root,new T.BoxGeometry(.026,.38,.52,1,1,1),cloth,V(side*.237,-.15,-.04));panel.rotation.z=side*.12;
  const flap=rounded(root,leather,[side*.249,-.03,.01],[.051,.19,.23]);flap.rotation.z=side*.13;
  const girth=rounded(root,dark,[side*.242,-.20,.13],[.022,.24,.041]);girth.rotation.z=side*.13;
 }
 const lines=[];
 function line(material,r){
  const o=mesh(scene,new T.CylinderGeometry(r,r,1,10),material);o.visible=false;lines.push(o);
  return (a,b,visible=true)=>{o.visible=visible;if(!visible)return;const delta=b.clone().sub(a);o.position.lerpVectors(a,b,.5);o.scale.y=Math.max(.0001,delta.length());o.quaternion.setFromUnitVectors(Y,delta.normalize())}
 }
 const sides=[-1,1].map(s=>{
  const reins=Array.from({length:3},()=>line(dark,.0085));
  const strap=line(leather,.013),bit=line(metal,.008);
  const stirrup=new T.Group();scene.add(stirrup);
  // A small real stirrup frame approximated by a rounded arch and tread bar.
  tube(stirrup,[[-.049,0,0],[-.052,.048,0],[-.036,.107,0],[0,.125,0],[.036,.107,0],[.052,.048,0],[.049,0,0]],.0074,metal,24);
  mesh(stirrup,new T.BoxGeometry(.112,.016,.045),metal,V(0,0,0));stirrup.visible=false;
  return {s,reins,strap,bit,stirrup}
 });
 function place(position,rotation){root.position.copy(position);root.quaternion.copy(rotation)}
 function update({visible,mounted,hand,foot,footRotation,bit,grip}){
  root.visible=visible;
  for(const item of sides){
   const s=item.s,b=bit(s),f=foot(s),w=hand(s),q=footRotation(s),gr=grip(s);
   const show=visible&&mounted;
   const p1=b.clone().lerp(gr,.30);p1.x+=s*.045;p1.y-=.020;
   const p2=b.clone().lerp(gr,.70);p2.y-=.021;
   const nodes=[b,p1,p2,gr];
   item.reins.forEach((r,i)=>r(nodes[i],nodes[i+1],show));
   item.bit(b.clone().add(V(-.028,0,0)),b.clone().add(V(.028,0,0)),visible);
   const anchor=root.localToWorld(V(s*.227,.04,.045));const tread=show?f.clone().add(V(0,-.044,.086).applyQuaternion(q)):root.localToWorld(V(s*.315,-.43,.03));
   item.stirrup.visible=visible;item.stirrup.position.copy(tread);item.stirrup.quaternion.copy(show?q:root.quaternion);
   item.strap(anchor,tread.clone().add(V(0,.118,0).applyQuaternion(item.stirrup.quaternion)),visible);
  }
 }
 return {root,place,update}
}
