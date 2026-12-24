const $=id=>document.getElementById(id),names=['Sir Reginald','Long Geoffrey','Damp Biscuit','Colin','Minor Inconvenience','Office Hours','Velvet Hammer',(typeof cowAssetPath==='string'?'The Incident (Cow)':'The Incident')],colors=['#dc3349','#206bea','#edac0c','#1da276','#984cdc','#e65e20','#178ba3','#be478b']
const styles=['Front runner','Stalker','Closer','Rail hugger','Bully','Nervous','Opportunist','Wildcard']
function createField(random=Math.random){
 const gates=names.map((_,i)=>i)
 for(let i=7;i;i--){
  const j=Math.floor(random()*(i+1))
  ;[gates[i],gates[j]]=[gates[j],gates[i]]
 }
 return names.map((name,id)=>({name,id,gate:gates[id],style:styles[id],
  rating:random()*.95,corner:random(),stride:6.5+random()*.9}))
}
