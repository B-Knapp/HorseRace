function settle(cash,bet,odds,won){return cash-bet+(won?Math.round(bet*odds):0)}
async function price(field,random=Math.random){
 const wins=field.map(()=>1)
 for(let i=0;i<300;i++){
  wins[simulate(field,random,false).rank[0].id]++
  if(i%15===14){
   $('mode').textContent='Pricing • '+(i+1)+' / 300'
   await new Promise(resolve=>setTimeout(resolve,0))
  }
 }
 field.forEach(h=>h.odds=+(308/wins[h.id]).toFixed(2))
}
