// Hand-authored incident poses. Values are in a canonical right-fall / right-mount coordinate system.
// Normal riding and running are left untouched. Mirroring reuses the staged motion on either side.
const incidentFrame=(t,lean,roll,head,nearHand,farHand,nearFoot,farFoot,hip=[0,0,0])=>
 [t,lean,roll,head,...nearHand,...farHand,...nearFoot,...farFoot,...hip]
const grounded=incidentFrame(1,.39,.10,.15,[.28,.20,.26],[.10,.34,-.17],[.22,-.46,.18],[-.13,-.57,-.19])
const fallClip=[
 incidentFrame(0,.72,.12,-.07,[.47,.19,.17],[.49,.20,-.17],[.09,-.37,.37],[.09,-.37,-.37]),
 incidentFrame(.20,.70,.18,-.12,[.33,.39,.46],[.31,.52,-.29],[-.34,-.55,.25],[.17,-.35,-.29]),
 incidentFrame(.43,.53,.34,-.20,[.25,.28,.47],[.42,.54,-.17],[-.20,-.43,.24],[.39,-.33,-.20]),
 incidentFrame(.66,.83,.16,.14,[.35,.13,.31],[.23,.43,-.12],[.30,-.35,.21],[-.15,-.47,-.19]),
 incidentFrame(.81,.50,.20,.10,[.23,.22,.30],[.14,.38,-.16],[.31,-.44,.19],[-.18,-.49,-.20]),
 grounded
]
const getUpClip=[
 [0,...grounded.slice(1)],
 incidentFrame(.16,.55,.12,.11,[.34,-.05,.30],[.35,.19,-.18],[.22,-.31,.25],[-.17,-.45,-.19]),
 incidentFrame(.34,1.02,.14,.20,[.35,-.26,.26],[.36,-.29,-.19],[-.27,-.25,.18],[-.18,-.25,-.17]),
 incidentFrame(.51,1.06,.06,.17,[.43,-.31,.24],[.35,-.30,-.22],[.17,-.35,.16],[-.26,-.32,-.18]),
 incidentFrame(.68,.69,.03,.07,[.33,-.12,.24],[.19,-.09,-.25],[.22,-.53,.13],[-.20,-.48,-.15]),
 incidentFrame(.85,.28,0,.01,[.12,.10,.23],[.02,.12,-.23],[.03,-.63,.124],[-.09,-.62,-.124]),
 incidentFrame(1,.09,0,0,[0,.12,.23],[0,.12,-.23],[0,-.692,.123],[0,-.692,-.123],[.01,.01,0])
]
function jockeyIncidentPose(m){
 const state=m.riderState,p=clamp(m.riderProgress??0,0,1),side=m.hangSide||1
 if(!['Falling off','On ground','Getting up'].includes(state))return null
 const v=state==='On ground'?grounded.slice(1):riderKeys(state==='Falling off'?fallClip:getUpClip,p)
 const reflect=a=>[a[0],a[1],a[2]*side]
 const weight=state==='Falling off'?motionEase(0,.15,p):1
 const hands=[reflect(v.slice(3,6)),reflect(v.slice(6,9))]
 const feet=[reflect(v.slice(9,12)),reflect(v.slice(12,15))]
 return {weight,lean:v[0],roll:v[1]*side,headPitch:v[2],hip:reflect(v.slice(15,18)),target:s=>{
  const i=s===side?0:1,foot=feet[i],hand=hands[i]
  return {ankle:foot,wrist:hand,kneePole:[.48,-.02,.32*s],elbowPole:[-.20,-.12,.37*s],roll:.15,rein:false,stirrup:false}
 }}
}
function jockeyGroundContact(state,p){
 return state==='Falling off'?motionEase(.60,.71,p):state==='On ground'?1:state==='Getting up'?1-motionEase(.93,1,p):0
}
// Mounting is authored in saddle space, with the planted foot and hands held against the actual saddle.
// The second leg moves behind the saddle, up over the horse, then down to the opposite stirrup.
function jockeyMountProfile(p,side,height,width=.365,bootFit=null){
 const g=-height,H=g+.08
 const root=riderKeys([[0,-.38,g+.78,.89,.48,0,.09],[.16,-.23,g+.70,.81,.80,-.07,.34],[.32,-.18,g+.78,.73,.78,-.14,.52],[.53,-.17,-.15,.62,.49,-.28,.79],[.67,-.20,.18,.35,.20,-.24,.95],[.81,-.14,.22,.14,.03,-.10,.79],[.93,-.02,.045,.015,0,0,.32],[1,0,0,0,0,0,.09]],p)
 const nearFoot=riderKeys([[0,-.14,H,.90],[.14,-.12,H,.90],[.32,.09,-.40,.365],[.93,.09,-.40,.365],[1,.09,-.40,.365]],p)
 const farFoot=riderKeys([[0,-.34,H,1.01],[.32,-.34,H,1.01],[.49,-.37,-.46,.96],[.62,-.58,.04,.66],[.74,-.57,.26,.22],[.83,-.47,.24,-.25],[.93,.09,-.40,-.365],[1,.09,-.40,-.365]],p)
 const farKnee=riderKeys([[0,.42,g+.40,1.04],[.32,.37,g+.49,.88],[.54,-.14,.31,.84],[.71,-.40,.48,.22],[.84,-.10,.34,-.55],[1,.43,.11,-.36]],p)
 const reflect=v=>[v[0],v[1],v[2]*side*(width/.365)]
 const planted=(v,sign,t)=>{
  const a=reflect(v)
  if(bootFit){a[1]=motionMix(a[1],bootFit.y,t);a[2]=motionMix(a[2],bootFit.width*side*sign,t)}
  return a
 }
 return {root:reflect(root.slice(0,3)),yaw:root[3]*side,roll:root[4]*side,lean:root[5],weight:motionEase(0,.20,p)*(1-motionEase(.84,1,p)),
  target:s=>s===side?
   {ankle:planted(nearFoot,1,motionEase(.14,.32,p)),wrist:reflect([-.12,.105,.24]),kneePole:reflect([.44,.03,.60]),elbowPole:reflect([-.34,-.09,.70]),roll:.08,rein:false,stirrup:false}:
   {ankle:planted(farFoot,-1,motionEase(.83,.93,p)),wrist:reflect([.31,.08,.18]),kneePole:reflect(farKnee),elbowPole:reflect([.05,-.10,.76]),roll:-.09,rein:false,stirrup:false}
 }
}
