const fs=require('fs'),file='outputs/ITRF-Oval.html'
let h=fs.readFileSync(file,'utf8').replace('<main>','<main><button hidden id="angle" style="position:absolute;right:10px;top:56px;z-index:2;background:#071d20dc">Oval view</button>')
.replace('let canvas=r.domElement;view.replaceWith(canvas)',`let canvas=r.domElement;view.replaceWith(canvas)
 let wide=false
 $('angle').hidden=false
 $('angle').onclick=()=>{wide=!wide;$('angle').textContent=wide?'Broadcast':'Oval view'}`)
.replace('cam.lookAt(x,1.15,z);',`cam.lookAt(x,1.15,z);
 if(wide){
 let radius=Math.max(125,215/cam.aspect)
 cam.position.set(0,radius*1.38,radius*.75);cam.lookAt(0,0,0)
 s.fog=null;cam.far=Math.max(650,radius*3);cam.updateProjectionMatrix()
 }else if(!s.fog)s.fog=new T.Fog(0xcce5e3,90,390)
 `)
.replace('front<570','front<580').replace('front-545','front-545')
.replace('let xs=phase?',`if(phase===2)f=race.rank[0].time*20
 let xs=phase?`)
.replace('let lead=Math.max(...xs)','let lead=Math.max(...xs)')
.replace('let [x,z,yaw]=track(xs[i],','let [x,z,yaw]=track(xs[i]-1.6,')
.replace('let w=canvas.clientWidth','let w=canvas.clientWidth')
.replace("openRace();requestAnimationFrame(tick)","openRace();requestAnimationFrame(tick)")
h=h.replace('frames=[]','frames=[field.map(()=>0)]').replace("if(phase===1&&f===race.frames.length-1)finish()", "if(phase===1&&f>=race.rank[0].time*20)finish()")
fs.writeFileSync(file,h)
const src=h.split('<script>').slice(1).map(x=>x.split('</script>')[0])
src.forEach(s=>new Function(s))
const els={},document={getElementById:id=>els[id]??={getContext:()=>({})}},requestAnimationFrame=()=>{}
eval(src[0]+ `
let count=0
draw3=(xs,lead,t)=>{if(!xs.every(Number.isFinite))throw Error('position')}
for(let i=0;i<20;i++){
 select(i%8);$('go').onclick()
 for(let j=0;j<=30000;j+=150)tick(start+j)
 if(phase!==2||race.rank.some(r=>!r.time))throw Error('finish')
 let win=race.rank[0],idx=win.time*20
 let x=race.frames[Math.floor(idx)][win.id]*(1-idx%1)+race.frames[Math.ceil(idx)][win.id]*(idx%1)
 if(Math.abs(x-600)>.001)throw Error('timing')
 $('go').onclick();count++
}
console.log(count,track(0),track(600),cash)
`)
