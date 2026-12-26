"""Bake lightweight animated crowd meshes from the existing CC0 Human Lab wardrobe.
Requires NumPy, SciPy, Pillow and Blender. No external downloads.
Standing and seated poses share reduced topology with their cheering poses.
"""
import copy, gzip, io, json, struct, subprocess, tempfile
from pathlib import Path
import numpy as np
from scipy.spatial.transform import Rotation
from scipy.spatial import cKDTree
from PIL import Image

ROOT=Path(__file__).resolve().parent
ASSETS=ROOT/'assets/human-lab'; OUT=ROOT/'assets/spectators'; OUT.mkdir(exist_ok=True)
meta=json.loads((ASSETS/'wardrobe.json').read_text())
raw=gzip.decompress(b''.join((ASSETS/p).read_bytes() for p in meta['parts']))
length=struct.unpack_from('<I',raw,12)[0]; g=json.loads(raw[20:20+length]); b=raw[28+length:]
D={5120:'i1',5121:'u1',5122:'<i2',5123:'<u2',5125:'<u4',5126:'<f4'}
N={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4}
def get(i):
 a=g['accessors'][i];v=g['bufferViews'][a['bufferView']];dt=np.dtype(D[a['componentType']]);n=N[a['type']]
 x=np.ndarray((a['count'],n),dt,buffer=b,offset=v.get('byteOffset',0)+a.get('byteOffset',0),strides=(v.get('byteStride',dt.itemsize*n),dt.itemsize)).copy()
 if a.get('normalized'): x=np.maximum(x.astype(float)/np.iinfo(dt).max,-1)
 return x
def norm(x): return x/np.maximum(np.linalg.norm(x,axis=-1,keepdims=True),1e-10)
def color_texture(mat,uv):
 p=mat.get('pbrMetallicRoughness',{});a=np.tile([1.,1.,1.,1.],(len(uv),1))
 if 'baseColorTexture' in p:
  img=g['images'][g['textures'][p['baseColorTexture']['index']]['source']];v=g['bufferViews'][img['bufferView']]
  image=np.asarray(Image.open(io.BytesIO(b[v.get('byteOffset',0):v.get('byteOffset',0)+v['byteLength']])).convert('RGBA'))/255.
  h,w=image.shape[:2]; a=image[np.clip((uv[:,1]*h).astype(int),0,h-1),np.clip((uv[:,0]*w).astype(int),0,w-1)]
 return a
def collect(sex):
 w={'gender_'+sex:1.,'weight_max':.10 if sex=='male' else .06}
 parts=[]
 head_i=next(i for i,n in enumerate(g['nodes']) if n['name']=='head')
 order=g['skins'][0]['joints']; head_index=order.index(head_i)
 for mesh in g['meshes']:
  name=mesh['name']
  for prim in mesh['primitives']:
   mat=g['materials'][prim['material']]; m=mat['name']
   if m in ('Cornea','Eyelash'):continue
   a=prim['attributes']; pos=get(a['POSITION']).astype(float); base=pos.copy(); nor=get(a['NORMAL']).astype(float); uv=get(a['TEXCOORD_0'])
   ids=get(prim['indices']).reshape(-1,3); joints=get(a['JOINTS_0']).astype(int); weights=get(a['WEIGHTS_0']).astype(float)
   for morph,value in w.items():
    t=prim['targets'][mesh['extras']['targetNames'].index(morph)]
    pos+=value*get(t['POSITION'])
    if 'NORMAL' in t:nor+=value*get(t['NORMAL'])
   colors=color_texture(mat,uv)
   if m=='Skin':
    # Remove remaining hidden torso/leg skin: keep face, neck, forearms and hands.
    exposed=(base[:,1]>1.35)|((np.abs(base[:,0])>.33)&(base[:,1]>.87))
    ids=ids[exposed[ids].all(1)]
    region=0;rgb=colors[:,:3]
   elif m=='Cloth_shirt':region=1;rgb=np.clip(colors[:,:3]*1.40,.28,1)
   elif m=='Cloth_jeans':region=2;rgb=np.clip(colors[:,:3]*1.21,.18,1)
   elif m=='Cloth_boots':region=3;rgb=np.clip(colors[:,:3]*1.65,.23,1)
   else:
    region=5;rgb=colors[:,:3]
    if m=='Eyebrow':
     ids=ids[colors[ids,3].mean(1)>.30];rgb*=np.array([.25,.20,.16])
    if m=='Iris':rgb*=np.array([.56,.40,.29])
   if not len(ids):continue
   def pack(name,region,p,n,c,j,w,faces):
    rows,ix=np.unique(faces.reshape(-1),return_inverse=True)
    return {'name':name,'region':region,'pos':p[rows],'nor':norm(n[rows]),'rgb':c[rows],'joint':j[rows],'weight':w[rows],'faces':ix.reshape(-1,3)}
   parts.append(pack(name+str(prim['material']),region,pos,nor,rgb,joints,weights,ids))
   if m=='Skin':
    # Conforming sculpted scalp surface rather than a sphere on the head.
    # Front hairline sits above the eyebrows; back/side hair extends lower.
    head=base[:,1]>1.43
    zmin,zmax=base[head,2].min(),base[head,2].max()
    q=np.clip((base[:,2]-zmin)/(zmax-zmin),0,1); top=base[:,1].max()
    line=top-(.115 if sex=='male' else .174)+(.074 if sex=='male' else .115)*q**1.5
    scalp=(base[:,1]>line)&head
    f=ids[scalp[ids].all(1)]
    if len(f):
     thick=.009 if sex=='male' else .017
     puff=pos+norm(nor)*(thick*(.82+.18*np.sin(base[:,0]*81+base[:,2]*44)))[:,None]
     shade=np.clip(.70+.19*np.sin(base[:,0]*128+base[:,2]*65)**2+.10*np.sin(base[:,1]*59),.44,1)
     c=np.repeat(shade[:,None],3,axis=1);j=np.tile([head_index,0,0,0],(len(pos),1));wt=np.tile([1.,0,0,0],(len(pos),1))
     parts.append(pack('Hair',4,puff,nor,c,j,wt,f))
 return w,parts

# The Blender collapse modifier provides aggressive geometry reduction, separated
# by garment so elbows, eyes and garment edges cannot weld to unrelated surfaces.
DECIMATE=r"""
import bpy, bmesh, sys, numpy as np
from pathlib import Path
source,target=sys.argv[sys.argv.index('--')+1:]
a=np.load(source); result={}
bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
for k in a['keys']:
 k=str(k);p=a[k+'p'];f=a[k+'f']
 for lod,ratio in [('near',float(a[k+'near'])),('far',float(a[k+'far']))]:
  mesh=bpy.data.meshes.new(k);mesh.from_pydata(p.tolist(),[],f.tolist());mesh.update()
  bm=bmesh.new();bm.from_mesh(mesh);bmesh.ops.remove_doubles(bm,verts=list(bm.verts),dist=.000008);bm.to_mesh(mesh);bm.free()
  obj=bpy.data.objects.new(k,mesh);bpy.context.collection.objects.link(obj);bpy.context.view_layer.objects.active=obj;obj.select_set(True)
  if ratio<1:
   mod=obj.modifiers.new('Crowd LOD','DECIMATE');mod.ratio=ratio;mod.use_collapse_triangulate=True
   bpy.ops.object.modifier_apply(modifier=mod.name)
  m=obj.data;m.calc_loop_triangles()
  result[k+lod+'p']=np.array([tuple(v.co) for v in m.vertices],dtype=np.float32)
  result[k+lod+'f']=np.array([tuple(t.vertices) for t in m.loop_triangles],dtype=np.int32).reshape(-1,3)
  bpy.data.objects.remove(obj,do_unlink=True)
np.savez(target,**result)
"""
def reduce(parts,dir):
 f={};keys=[]
 for i,p in enumerate(parts):
  k=str(i);keys.append(k);f[k+'p']=p['pos'];f[k+'f']=p['faces']
  # Preserve face and hand anatomy, especially on the camera-facing spectators.
  ratio={0:(.15,.019),1:(.28,.048),2:(.25,.043),3:(.15,.029),4:(.26,.12),5:(.32,.06)}[p['region']]
  for name,x in zip(('near','far'),ratio):f[k+name]=x
 f['keys']=keys;inp=dir/'in.npz';out=dir/'out.npz';np.savez(inp,**f)
 script=dir/'decimate.py';script.write_text(DECIMATE)
 subprocess.run(['blender','-b','-t','2','--python',str(script),'--',str(inp),str(out)],check=True,stdout=subprocess.DEVNULL)
 data=np.load(out);merged={}
 for lod in ('near','far'):
  verts=[];colors=[];regs=[];normals=[];weights=[];faces=[];count=0
  for i,p in enumerate(parts):
   pos=data[str(i)+lod+'p'];ids=data[str(i)+lod+'f']
   if not len(ids):continue
   # Nearest rest vertices transfer source normals, colors and joint weights.
   _,ix=cKDTree(p['pos']).query(pos,k=min(3,len(p['pos'])))
   if ix.ndim==1:ix=ix[:,None]
   d=np.linalg.norm(p['pos'][ix]-pos[:,None,:],axis=2);ww=1/np.maximum(d,.00003)**2;ww/=ww.sum(1,keepdims=True)
   n=norm(np.sum(p['nor'][ix]*ww[:,:,None],axis=1));c=np.sum(p['rgb'][ix]*ww[:,:,None],axis=1)
   weight=np.zeros((len(pos),len(g['skins'][0]['joints'])))
   for j in range(ix.shape[1]):
    for v in range(4):
     np.add.at(weight,(np.arange(len(pos)),p['joint'][ix[:,j],v]),ww[:,j]*p['weight'][ix[:,j],v])
   weight/=np.maximum(weight.sum(1,keepdims=True),1e-8)
   verts.append(pos);normals.append(n);colors.append(c);regs.append(np.full(len(pos),p['region'],np.uint8));weights.append(weight);faces.append(ids+count);count+=len(pos)
  merged[lod]={'pos':np.concatenate(verts),'nor':np.concatenate(normals),'rgb':np.concatenate(colors),'region':np.concatenate(regs),'weights':np.concatenate(weights),'faces':np.concatenate(faces)}
 return merged

def rest_pose(morphs):
 nodes=copy.deepcopy(g['nodes'][:53]);order=g['skins'][0]['joints'];parents={c:i for i,n in enumerate(nodes) for c in n.get('children',[])};world={};local={}
 names={n['name']:i for i,n in enumerate(nodes)}
 for i in order:
  n=nodes[i];parent=world.get(parents.get(i),np.eye(4));p=np.array(meta['bones'][n['name']],float)
  for m,v in morphs.items():p+=np.array(meta['offsets'][m].get(n['name'],[0,0,0]))*v
  mat=np.eye(4);mat[:3,3]=(np.linalg.inv(parent)@np.append(p,1))[:3];mat[:3,:3]=Rotation.from_quat(n.get('rotation',[0,0,0,1])).as_matrix()
  local[i]=mat;world[i]=parent@mat
 return names,order,parents,local,world
def between(a,b):
 a=norm(a);b=norm(b);cross=np.cross(a,b);dot=np.clip(a@b,-1,1);length=np.linalg.norm(cross)
 if length<1e-7:
  if dot>0:return np.eye(3)
  cross=norm(np.cross(a,[1,0,0] if abs(a[0])<.9 else [0,1,0]));return Rotation.from_rotvec(cross*np.pi).as_matrix()
 return Rotation.from_rotvec(cross/length*np.arctan2(length,dot)).as_matrix()
def pose(rest, seated, cheer, sex):
 names,order,parents,local,world=rest
 loc={i:l.copy() for i,l in local.items()}; posed={}
 def update():
  for i in order:posed[i]=posed.get(parents.get(i),np.eye(4))@loc[i]
 def point(n):return posed[names[n]][:3,3]
 def orig(n):return world[names[n]][:3,3]
 def rotate(n,d):
  i=names[n];pr=posed.get(parents.get(i),np.eye(4))[:3,:3]
  loc[i][:3,:3]=pr.T@d@world[i][:3,:3];update()
 def aim(a,b,goal):rotate(a,between(orig(b)-orig(a),goal-point(a)))
 def ik(a,b,c,target,pole):
  start=point(a);l1=np.linalg.norm(orig(b)-orig(a));l2=np.linalg.norm(orig(c)-orig(b))
  delta=target-start;distance=np.linalg.norm(delta);d=norm(delta);length=np.clip(distance,abs(l1-l2)+.0002,l1+l2-.0002)
  v=pole-start;v=norm(v-d*(v@d));along=(l1*l1-l2*l2+length*length)/(2*length)
  mid=start+along*d+v*np.sqrt(max(0,l1*l1-along*along));end=start+d*length
  aim(a,b,mid);aim(b,c,end)
 update()
 # Rotate the torso slightly forward when seated. Keep the gaze at the race.
 angle=.11 if seated else .025
 for n,f in [('pelvis',.15),('spine_01',.4),('spine_02',.7),('spine_03',1),('neck_01',.55),('head',.15)]:
  rotate(n,Rotation.from_euler('x',angle*f).as_matrix())
 hip=point('pelvis').copy()
 if seated:
  # The terrace seats are 0.325m high. The hip sits over the seat, with legs extending forwards.
  i=names['pelvis'];pr=posed[parents[i]]
  desired=np.array([0,.48,0]);loc[i][:3,3]=(np.linalg.inv(pr)@np.append(desired,1))[:3];update();hip=point('pelvis').copy()
 for suffix,side in [('l',1),('r',-1)]:
  if seated:
   ankle=np.array([side*.137,.085,.43])
   knee=np.array([side*.16,.45,.55])
  else:
   orig_ank=orig('foot_'+suffix);ankle=np.array([side*.143,orig_ank[1],orig_ank[2]+side*.021]);knee=hip+np.array([side*.23,-.39,.45])
  ik('thigh_'+suffix,'calf_'+suffix,'foot_'+suffix,ankle,knee)
  rotate('foot_'+suffix,Rotation.from_euler('y',side*.045).as_matrix())
  # Two genuinely articulated arm poses, with varied gestures between the sexes.
  if seated:
   wrist=hip+np.array([side*.15,.16,.41])
   if cheer:wrist=hip+np.array([side*(.29 if side==1 else .20),.62 if side==1 else .47,.36])
  else:
   wrist=hip+np.array([side*(.205 if side==1 else .235),.17 if side==1 else .01,.205 if side==1 else .055])
   if cheer:
    wrist=hip+np.array([side*(.29 if side==1 else .22),.75 if side==1 else (.47 if sex=='female' else .25),.33])
  pole=hip+np.array([side*.43,.29,-.08])
  ik('upperarm_'+suffix,'lowerarm_'+suffix,'hand_'+suffix,wrist,pole)
  ref=orig('hand_'+suffix)-orig('lowerarm_'+suffix)
  direction=point('hand_'+suffix)-point('lowerarm_'+suffix)
  rotate('hand_'+suffix,between(ref,direction))
  # An easy, partially curled hand, not splayed T-pose fingers.
  for digit in ['index','middle','ring','pinky']:
   for j in range(1,4):
    key=digit+'_0'+str(j)+'_'+suffix;i=names[key]
    loc[i][:3,:3]=loc[i][:3,:3]@Rotation.from_euler('x',-.12*side).as_matrix()
  update()
 matrices=np.array([posed[i]@np.linalg.inv(world[i]) for i in order])
 return matrices
def deform(mesh,mats):
 p=np.concatenate([mesh['pos'],np.ones((len(mesh['pos']),1))],axis=1)
 blend=np.einsum('vj,jab->vab',mesh['weights'],mats)
 pos=np.einsum('vab,vb->va',blend,p)[:,:3]
 nor=norm(np.einsum('vab,vb->va',blend[:,:3,:3],mesh['nor']))
 return pos,nor

manifest={'version':1,'models':{},'parts':[]}
binary=bytearray()
def put(x):
 binary.extend(b'\0'*((-len(binary))%4));offset=len(binary);binary.extend(x.tobytes());return offset
with tempfile.TemporaryDirectory() as tmp:
 for sex in ('male','female'):
  shape,parts=collect(sex);rest=rest_pose(shape);reduced=reduce(parts,Path(tmp))
  for seated,lod in [(False,'near'),(True,'far'),(False,'far')]:
   mesh=reduced[lod];p,n=deform(mesh,pose(rest,seated,False,sex));q,m=deform(mesh,pose(rest,seated,True,sex))
   # Grounded boots, no floating crowd. Same origin for both action endpoints.
   floor=p[:,1].min();p[:,1]-=floor;q[:,1]-=floor
   count=len(p);faces=mesh['faces'];assert count<65536
   pos=lambda a:np.round(a*10000).astype('<i2')
   normal=lambda a:np.round(a*127).astype('i1')
   name=sex+('-seated' if seated else '-standing-low' if lod=='far' else '-standing')
   manifest['models'][name]={'vertices':count,'indices':int(faces.size),'triangles':len(faces),'position':put(pos(p)),'cheerPosition':put(pos(q)),'normal':put(normal(n)),'cheerNormal':put(normal(m)),'color':put(np.round(np.clip(mesh['rgb'],0,1)*255).astype('u1')),'region':put(mesh['region']),'index':put(faces.astype('<u2')),'height':float(p[:,1].max()),'headZ':float(p[p[:,1]>p[:,1].max()-.07,2].mean())}
   print(name,len(faces),'triangles',count,'vertices height',round(p[:,1].max(),3),'ground',round(floor,3),flush=True)
manifest['bytes']=len(binary)
compressed=gzip.compress(binary,compresslevel=9,mtime=0)
for old in OUT.glob('crowd-*.gzpart'):old.unlink()
for i,n in enumerate(range(0,len(compressed),120*1024)):
 name=f'crowd-{i:02d}.gzpart';(OUT/name).write_bytes(compressed[n:n+120*1024]);manifest['parts'].append(name)
manifest['compressedBytes']=len(compressed)
(OUT/'manifest.json').write_text(json.dumps(manifest,separators=(',',':')))
print('Crowd pack:',len(compressed),'compressed bytes; ',len(manifest['parts']),'parts')
