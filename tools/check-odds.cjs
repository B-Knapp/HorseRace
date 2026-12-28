// Run from the repo root. Even seed blocks were used for fitting, odd for validation.
// node tools/check-odds.cjs 1600 [validation|fit]
const fs=require('node:fs'),assert=require('node:assert/strict')
const config=fs.readFileSync('index.html','utf8').match(/<script>(const cowAssetPath=.*?)<\/script>/s)[1]
const src=['field','race','chaos','jockey','runner-motion','shuffle-curves','shuffle','market'].map(n=>fs.readFileSync('src/'+n+'.js','utf8')).join('\n')
const {race,quote,payout,labels}=new Function(config+'\n'+src+`
return {race(seed){
 const rng=chaosRng(Math.imul(seed+1,0x9e3779b1)),field=createField(rng)
 price(field)
 const result=simulate(field,rng,false)
 return field.map(h=>[h.odds,h.species,finishPosition(result.rank,h.id)])
},quote:price,payout:ticketReturn,labels:winPrices.map(q=>q.label)}
`)()
function report(entries){
 const rows=new Map()
 function add(group,odds,pos){
  if(!rows.has(group))rows.set(group,{n:0,hits:[0,0,0],returns:[0,0,0]})
  const row=rows.get(group)
  row.n++
  for(let m=0;m<3;m++)if(pos<=m+1){
   row.hits[m]++
   row.returns[m]+=payout(100,odds,m)
  }
 }
 for(const runners of entries){
  const values=runners.map(([q])=>q.a/q.b)
  for(const [q,species,pos] of runners){
   add('Overall',q,pos);add(q.label,q,pos);add(species,q,pos)
   if(q.a/q.b===Math.min(...values))add('Favourites',q,pos)
   if(q.a/q.b===Math.max(...values))add('Outsiders',q,pos)
  }
 }
 const keys=['Overall','Favourites','Outsiders',...labels,...[...rows.keys()].filter(k=>/^[a-z]+$/.test(k))]
 const data={}
 for(const key of keys){
  const r=rows.get(key)
  if(!r)continue
  const [win,place,show]=r.hits.map(n=>+(100*n/r.n).toFixed(2))
  const [W,P,S]=r.returns.map(n=>+(n/r.n).toFixed(2))
  data[key]={starts:r.n,wins:r.hits[0],win,place,show,W,P,S}
 }
 console.log('Finish frequencies (%) and average credits returned per 100 staked')
 console.table(data)
 assert(data.Favourites.win>data.Outsiders.win)
 if(data.Overall.starts>=40000){
  for(const key of keys.filter(k=>/^[a-z]+$/.test(k)))assert(data[key].win>5,key)
  for(const key of ['W','P','S'])assert(data.Overall[key]>=80&&data.Overall[key]<=110,key)
 }
}
if(require.main===module){
 const n=Number(process.argv[2]||1600),first=process.argv[3]==='fit'?0:1
 const entries=[]
 for(let block=first;block<8;block+=2)for(let i=0;i<n;i++)entries.push(race(block*100000+i))
 report(entries)
}
module.exports={report,quote,race}
