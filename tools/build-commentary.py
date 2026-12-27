"""Pack the user's original voice clips into small, indexed MP3 banks.
Usage: python tools/build-commentary.py /path/to/upload
Requires ffmpeg. Original zips are not modified.
"""
import pathlib, zipfile, sys, re, subprocess, json, math, array, concurrent.futures
root=pathlib.Path(sys.argv[1])
out=pathlib.Path('assets/commentary');out.mkdir(exist_ok=True,parents=True)
phrases="""The runners are coming forward now
Coming up to the starting stalls
Going into the stalls one by one
And they look just about ready
They're under starter's orders
And they're off
Away they go
That's a very level break from the stalls
A couple of them have got away smartly
One of them was rather slowly away
The runners are sorting themselves out now
They're going a fair old gallop here
Still very well bunched together
Not much pace on at the moment
They're beginning to get a little strung out
Almost in single file at this stage
A little gap has opened up behind the leaders
There's very little between them at the front
A number of them are very well placed
Still a long way to go in this race
Coming with a run on the outside
Making ground along the inside rail
One or two are taking closer order now
Here comes a challenge for the lead
We've got a new leader now
And the leader's beginning to pull clear
Absolutely nothing to choose between the two leaders
The leader is coming under pressure
Still looking for a little bit of racing room
One of them is dropping away quite quickly
And into the first bend they go
They're making their way down the back straight
As they make their way round the bend
They're turning for home now
And into the home straight
There's still a fair way to go from here
We're into the closing stages now
They're inside the final furlong
Just a hundred metres to go
Fifty metres left to run
They're matching each other stride for stride
We're in for a very tight finish here
I don't think they're going to catch the leader
And they're going right to the line
And across the line they go
Oh that's very close indeed
A photograph will be needed for that one
Oh dear Something has gone wrong there
Oh And a jockey has come off
And one of the runners has gone down
Back on their feet again remarkably
We've got a loose horse on the course
Causing a little bit of trouble for the others
Well that is an extraordinary state of affairs
I don't think I've ever seen that before
And somehow they're still going
That has not gone entirely according to plan
Well what a remarkable race that was
We'll have the official result in a moment
We're just waiting for the judge's verdict""".splitlines()
def norm(s):return re.sub('[^a-z0-9]','',s.lower())
def entries(zipname):
 with zipfile.ZipFile(root/zipname) as z:
  for name in sorted(z.namelist()):
   if name.lower().endswith('.mp3') and not name.startswith('__MACOSX/'):
    stem=pathlib.Path(name).stem
    label=re.sub(r'^.*?F1-\d{4}-\d{2}-\d{2}-\d{2}-\d{2}-','',stem)
    yield name,re.sub(r'-2$','',label),z.read(name)
groups={}
for name,label,data in entries('FrogGuyCommentaryAudio.zip'):
 key=norm(label)
 matches=[str(i) for i,p in enumerate(phrases,1) if norm(p)==key or (len(key)>25 and norm(p).startswith(key))]
 if len(matches)!=1:raise ValueError((name,matches))
 groups.setdefault(matches[0],[]).append((name,data))
pgroup={}
for name,label,data in entries('PARADE INTROS.zip'):
 pgroup.setdefault(norm(label),[]).append((name,data))
for i,(_,items) in enumerate(sorted(pgroup.items()),1):groups['intro'+str(i)]=items
groups['carrot']=[(n,d) for n,_,d in entries('EventCarrot.zip')]
assert len(groups)==65,sorted(groups)
assert all(len(v)==2 for v in groups.values()),[(k,len(v)) for k,v in groups.items() if len(v)!=2]
def decode(item):
 key,idx,name,data=item
 raw=subprocess.check_output(['ffmpeg','-v','error','-threads','1','-i','pipe:0','-ac','1','-ar','24000','-f','s16le','pipe:1'],input=data)
 pcm=array.array('h',raw)
 # Trim excess silence only at boundaries, with breathing head/tail room.
 threshold=220; hits=[i for i,x in enumerate(pcm) if abs(x)>threshold]
 if not hits:raise ValueError(name)
 pcm=pcm[max(0,hits[0]-1200):min(len(pcm),hits[-1]+2400)]
 rms=math.sqrt(sum(x*x for x in pcm)/len(pcm)); peak=max(abs(x) for x in pcm)
 gain=min(3500/max(1,rms),26000/max(1,peak))
 pcm=array.array('h',(max(-32768,min(32767,round(x*gain))) for x in pcm))
 return key,idx,name,pcm
jobs=[(k,i,n,d) for k,items in groups.items() for i,(n,d) in enumerate(items)]
with concurrent.futures.ThreadPoolExecutor(max_workers=6) as pool: decoded={(k,i):(n,pcm) for k,i,n,pcm in pool.map(decode,jobs)}
banks={'parade':['intro'+str(i) for i in range(1,5)],'gate':[str(i) for i in range(1,11)],'packA':[str(i) for i in range(11,21)],'packB':[str(i) for i in range(21,31)],'course':[str(i) for i in range(31,45)],'incidents':[str(i) for i in range(48,58)]+['carrot'],'finish':[str(i) for i in [45,46,47,58,59,60]]}
manifest={}
for bank,keys in banks.items():
 pcm=array.array('h',[0]*4800)
 for k in keys:
  manifest[k]=[]
  for i in range(len(groups[k])):
   name,clip=decoded[(k,i)]
   start=len(pcm)/24000;duration=len(clip)/24000
   manifest[k].append({'bank':bank,'start':round(start,5),'duration':round(duration,5)})
   pcm.extend(clip);pcm.extend([0]*4800)
 subprocess.run(['ffmpeg','-y','-v','error','-f','s16le','-ar','24000','-ac','1','-i','pipe:0','-codec:a','libmp3lame','-b:a','48k',str(out/(bank+'.mp3'))],input=pcm.tobytes(),check=True)
 print(bank,round(len(pcm)/24000,1),'seconds', (out/(bank+'.mp3')).stat().st_size,'bytes')
pathlib.Path('src/commentary-assets.js').write_text('// Generated by tools/build-commentary.py from user-supplied recordings.\nconst COMMENTARY_ASSETS='+json.dumps(manifest,separators=(',',':'))+';\n')
print('Mapped',len(groups),'phrases,',len(jobs),'clips')
