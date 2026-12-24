function settle(cash,bet,odds,won){return cash-bet+(won?Math.round(bet*odds):0)}
const markets=['Win','Place','Show']
function pays(rank,id,market){return rank.slice(0,market+1).some(h=>h.id===id)}
async function price(field,random=Math.random){
 const wins=field.map(()=>[1,2,3])
 for(let i=0;i<300;i++){
  const {rank}=simulate(field,random,false)
  for(let j=0;j<Math.min(3,rank.length);j++)for(let m=j;m<3;m++)wins[rank[j].id][m]++
  if(i%15===14){
   $('mode').textContent='Pricing • '+(i+1)+' / 300'
   await new Promise(resolve=>setTimeout(resolve,0))
  }
 }
 field.forEach(h=>h.odds=wins[h.id].map(n=>+(308/n).toFixed(2)))
}

