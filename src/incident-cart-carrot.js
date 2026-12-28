// Local CC0 donor geometry, fitted to the existing incident coordinates. No
// asset-specific timing enters the simulator. Three.js uses the usual loader:
// the cart/churn were decoded offline, so only native glTF quantization remains.
const INCIDENT_CART_VERSION='1';
async function loadIncidentCartCarrot(T){
 const root='./assets/incident/cart-carrot/',suffix='?v='+INCIDENT_CART_VERSION;
 let Loader;
 try{Loader=(await import('three/addons/loaders/GLTFLoader.js')).GLTFLoader}
 catch(error){console.warn('Dairy cart/Carrot model loader unavailable',error);return null}
 const loader=new Loader();
 const load=async name=>{try{return await loader.loadAsync(root+name+'.glb'+suffix)}catch(error){console.warn(name+' incident model unavailable',error);return null}};
 const sign=async()=>{try{const texture=await new T.TextureLoader().loadAsync(root+'dairy-sign.png'+suffix);texture.colorSpace=T.SRGBColorSpace;return texture}catch(error){console.warn('Dairy livery unavailable',error);return null}};
 const [cart,churn,carrot,livery]=await Promise.all([load('cart'),load('churn'),load('carrot'),sign()]);
 return {cart,churn,carrot,livery};
}
function makeIncidentDairyCart(T,pack){
 if(!pack?.cart?.scene)return null;
 const group=new T.Group(),vehicle=pack.cart.scene.clone(true);
 vehicle.rotation.y=Math.PI/2;vehicle.scale.set(.88,1.02,.88);
 // tevy +Z front -> game +X. Shift sideways so the near side clears the
 // cow's body and the existing farmer reaches across the open passenger side.
 vehicle.position.set(.02,0,1.42);group.add(vehicle);
 const wheels=[];
 vehicle.traverse(o=>{if(/^wheel_(FL|FR|RL|RR)$/.test(o.name))wheels.push(o)});
 function box(name,xyz,size,material){
  const o=new T.Mesh(new T.BoxGeometry(...size),material);o.name=name;o.position.set(...xyz);group.add(o);return o;
 }
 const green=new T.MeshStandardMaterial({color:0x435a41,roughness:.68,metalness:.12});
 const metal=new T.MeshStandardMaterial({color:0x92968a,roughness:.58,metalness:.46});
 // Shallow cargo extension and a milk-pail shelf. Both fitted outside the
 // cart side, below the farmer's upper-body reach and existing pail pivot.
 box('rear dairy cargo tray',[-.94,.78,1.42],[.56,.075,.91],green);
 box('milk-pail side shelf',[.41,.413,.80],[.49,.075,.42],metal);
 box('side shelf bracket',[.41,.30,1.00],[.12,.22,.10],metal);
 if(pack.livery){
  for(const side of [-1,1]){
   const sign=new T.Mesh(new T.PlaneGeometry(.65,.203),new T.MeshStandardMaterial({map:pack.livery,roughness:.75,side:T.DoubleSide}));
   sign.name='Bellweather Dairy livery';sign.position.set(.14,.49,1.42+side*.56);sign.rotation.y=side===1?0:Math.PI;group.add(sign);
  }
 }
 let churn=null,churnMixer=null,churnAction=null;
 if(pack.churn?.scene){
  churn=pack.churn.scene.clone(true);churn.scale.setScalar(.63);churn.position.set(-.94,.818,1.42);group.add(churn);
  const open=pack.churn.animations?.find(a=>a.name==='open');
  if(open){
   churnMixer=new T.AnimationMixer(churn);
   churnAction=churnMixer.clipAction(open);churnAction.setLoop(T.LoopOnce,1);churnAction.clampWhenFinished=true;churnAction.play();churnAction.paused=true;
  }
 }
 return {group,wheels,vehicle,churn,churnMixer,churnAction};
}
function poseIncidentDairyCart(cart,distance,speed=1){
 if(!cart)return;
 const travel=Number.isFinite(distance)?distance:0;
 // Wheel axes in source are +X; the parent quarter-turn maps that axis
 // across the vehicle width. A deterministic position-based spin also works
 // on replay seeks; no accumulators or incident-side physics.
 for(const wheel of cart.wheels)wheel.rotation.x=travel/(.23*.88);
 if(cart.churnMixer&&cart.churnAction){
  // Keep lids mostly shut, with a small rhythmic jostle as the cart rolls.
  // Evaluate the original donor open clip at an absolute normalized time.
  const u=.03+.075*Math.min(1,Math.abs(speed))*(.5+.5*Math.sin(travel*3.2));
  cart.churnAction.time=u*cart.churnAction.getClip().duration;
  cart.churnMixer.update(0);
 }
}
function makeIncidentCarrot(T,pack){
 if(!pack?.carrot?.scene)return null;
 const group=new T.Group(),model=pack.carrot.scene.clone(true);
 // Root tip points -X, leaves extend +X. Turn +90 degrees so root hangs
 // downward. The measured crown is at X=.008, Y=.015, Z=.006m, so the
 // existing swinging group now pivots at the crown, not through the carrot.
 model.rotation.z=Math.PI/2;model.scale.setScalar(3.65);
 model.position.set(.015*3.65,-.008*3.65,-.006*3.65);
 group.add(model);
 return group;
}
