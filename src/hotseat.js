const SESSION_KEY=typeof cowAssetPath==='string'&&cowAssetPath.startsWith('blob:')?'itrf.hotseat.cow-test.v1':'itrf.hotseat.v1', START_CREDITS=10000, MAX_PLAYERS=8
function createSession(names,random=Math.random,profiles=null,countries=null){
 const cleaned=names.map(n=>String(n).trim())
 if(cleaned.length<1||cleaned.length>MAX_PLAYERS||cleaned.some(n=>!n||n.length>24))throw new Error('Enter 1–8 names, up to 24 characters each.')
 if(new Set(cleaned.map(n=>n.toLocaleLowerCase())).size!==cleaned.length)throw new Error('Each player needs a different name.')
 const bank=validProfiles(profiles)?profiles:createProfiles(random)
 return {raceNumber:0,players:cleaned.map(name=>({name,balance:START_CREDITS})),profiles:bank,countries:validCountries(countries)?countries:createCountries(bank)}
}
function readSession(storage){
 try{
  const s=JSON.parse(storage.getItem(SESSION_KEY))
  if(!s||!Number.isSafeInteger(s.raceNumber)||s.raceNumber<0)return null
  const hadProfiles=validProfiles(s.profiles),base=createSession(s.players.map(p=>p.name),Math.random,hadProfiles?s.profiles:null,s.countries)
  if(!s.players.every(p=>Number.isSafeInteger(p.balance)&&p.balance>=0))return null
  base.players.forEach((p,i)=>p.balance=s.players[i].balance);base.raceNumber=s.raceNumber
  if(!hadProfiles||!validCountries(s.countries))saveSession(storage,base) // Migrate old games without resetting credits or names.
  return base
 }catch{return null}
}
function saveSession(storage,s){try{storage.setItem(SESSION_KEY,JSON.stringify(s));return true}catch{return false}}
function nextPlayer(s,tickets){return s.players.findIndex((p,i)=>p.balance>0&&tickets[i]===undefined)}
function settleSession(s,tickets,rank){
 const outcomes=s.players.map((p,i)=>{
  const b=tickets[i];if(!b)return null
  const won=pays(rank,b.runner,b.market),old=p.balance
  p.balance=settle(old,b.stake,b.odds,won)
  return {won,delta:p.balance-old}
 })
 s.raceNumber++;return outcomes
}
