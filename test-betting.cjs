const fs=require('node:fs'),assert=require('node:assert/strict')
const read=name=>fs.readFileSync('src/'+name+'.js','utf8')
new Function('assert',['field','market','hotseat'].map(read).join('\n')+`
const odds={a:8,b:1,label:'8/1'}
for(const m of [0,1,2]){
 const expected=[900,500,300][m]
 assert.equal(ticketReturn(100,odds,m),expected)
 const order=Array.from({length:8},(_,id)=>({id,time:70+id,name:'Runner '+id}))
 for(let id=0;id<8;id++){
  assert.equal(pays(order,id,m),id<=m)
  assert.equal(settle(1000,100,odds,pays(order,id,m),m),900+(id<=m?expected:0))
 }
 const deadHeat=order.map(h=>({...h}))
 deadHeat[m+1].time=deadHeat[m].time
 for(const id of [m,m+1]){
  assert.equal(finishPosition(deadHeat,id),m+1)
  assert(pays(deadHeat,id,m))
 }
 assert(!pays(deadHeat,m+2,m))
 assert(!pays([],0,m))
 assert(!pays([{id:0,state:'Retired'},{id:1,dnf:true}],0,m))
 assert(!pays([{id:0,state:'Retired'},{id:1,dnf:true}],1,m))
 for(const q of winPrices)for(const stake of [1,2,3,7,99,100,251]){
  assert.equal(ticketReturn(stake,q,m),Math.round(stake+stake*q.a/(q.b*2**m)))
 }
}
assert.equal(ticketReturn(3,{a:5,b:2},2),5)
const s=createSession(['A','B','C','D'])
s.players[3].balance=0
const ticket={runner:0,market:1,stake:100,odds},tickets=[ticket,null,{...ticket,runner:2},null]
for(const stake of [-1,0,1.25,NaN,Infinity,10001]){
 const old=JSON.stringify(s)
 assert.throws(()=>settleSession(s,[ticket,null,{...ticket,stake}],[]),RangeError)
 assert.equal(JSON.stringify(s),old)
}
assert.equal(nextPlayer(s,[ticket,null,undefined,undefined]),2)
assert.equal(nextPlayer(s,[ticket,null,ticket,undefined]),-1)
const rank=[{id:1,name:'A',time:71},{id:0,name:'B',time:72}]
const results=settleSession(s,tickets,rank)
assert.deepEqual(results,[{won:true,delta:400},null,{won:false,delta:-100},null])
assert.deepEqual(s.players.map(p=>p.balance),[10400,10000,9900,0])
assert.equal(s.raceNumber,1)
assert(s.history[0].includes('Returned 500')&&s.history[0].includes('Passed'))
for(let i=0;i<24;i++)settleSession(s,[null,null,null,null],rank)
assert.equal(s.history.length,20)
const storage={setItem(k,v){this.data=v},getItem(){return this.data}}
assert(saveSession(storage,s));assert.deepEqual(readSession(storage),s)
const field=createField(()=>.4)
field[1].profile.speed=85;field[2].profile.speed=25
const random=Math.random
try{
 Math.random=()=>{throw Error('Unexpected random draw')}
 assert.equal(price(field),undefined)
 const locked=field.map(h=>h.odds)
 assert(locked[1].a/locked[1].b<locked[2].a/locked[2].b)
 assert.equal(locked[0],locked[7])
 field[1].profile.speed=20
 price(field)
 assert.deepEqual(field.map(h=>h.odds),locked)
}finally{Math.random=random}
console.log('Fixed quotes, all placings, ties, returns, DNFs, balances, passes and saved history passed')
`)(assert)
