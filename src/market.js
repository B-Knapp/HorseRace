// Fractional profit odds. All three tickets reference the same immutable quote.
const markets=['Win','Place','Show']
const betRules=['First · full odds','Top two · half odds','Top three · quarter odds']
const winPrices=Object.freeze([[1,2],[4,5],[1,1],[5,4],[3,2],[2,1],[5,2],[3,1],[7,2],[4,1],[9,2],[5,1],[6,1],[7,1],[8,1],[9,1],[10,1],[12,1]]
 .map(([a,b])=>Object.freeze({a,b,label:a+'/'+b})))
function price(field){
 // Relative strengths fitted on seeded races. Gate and tactics remain
 // information players can use beyond the four ability ratings.
 const weights=field.map(({profile:p})=>Math.exp(
  .035*(p.speed-55)+.0115*(p.cornering-55)+.008*(p.stamina-55)+.001*(p.acceleration-55)))
 const total=weights.reduce((a,b)=>a+b,0)
 field.forEach((runner,i)=>{
  if(runner.odds)return
  const target=.94*total/weights[i]-1
  const distance=q=>Math.abs(q.a/q.b-target)
  const odds=winPrices.reduce((a,b)=>distance(a)<=distance(b)?a:b)
  Object.defineProperty(runner,'odds',{value:odds,enumerable:true})
 })
}
function validStake(stake,balance){
 return Number.isSafeInteger(stake)&&stake>0&&stake<=balance
}
function ticketReturn(stake,odds,market){
 const divisor=odds.b*[1,2,4][market]
 return Math.round(stake*(divisor+odds.a)/divisor)
}
function settle(cash,stake,odds,won,market){
 if(!validStake(stake,cash))throw new RangeError('Invalid stake')
 return cash-stake+(won?ticketReturn(stake,odds,market):0)
}
// A dead heat shares the position, including at a Place or Show cutoff.
function finishPosition(rank,id){
 const finishers=rank.filter(h=>!h.dnf&&h.state!=='Retired')
 const i=finishers.findIndex(h=>h.id===id)
 if(i<0)return Infinity
 const time=finishers[i].time
 return Number.isFinite(time)?1+finishers.filter(h=>h.time<time).length:i+1
}
function pays(rank,id,market){return finishPosition(rank,id)<=market+1}
