"""Convert the supplied CC BY 4.0 Race Horse tack extract to race-space modules.
Usage: python build_race_tack.py /path/to/racehorse-tack-extract.glb
Requires numpy, scipy, Pillow. No network downloads.
"""
import sys, json, struct, gzip, copy, io
from pathlib import Path
import numpy as np
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
from PIL import Image, ImageOps

src=Path(sys.argv[1]).read_bytes()
n=struct.unpack_from('<I',src,12)[0]
g=json.loads(src[20:20+n]); raw=src[28+n:]
out={'asset':{'version':'2.0','copyright':'Race Horse tack by vinish.dev, CC BY 4.0. Modified for ITRF.'},'scene':0,'scenes':[{'nodes':[]}],'nodes':[],'meshes':[],'accessors':[],'bufferViews':[],'buffers':[{}],'materials':[],'images':[],'textures':[],'samplers':copy.deepcopy(g.get('samplers',[]))}
buf=bytearray()
def view(data,target=None):
    while len(buf)%4:buf.append(0)
    i=len(out['bufferViews']);v={'buffer':0,'byteOffset':len(buf),'byteLength':len(data)}
    if target:v['target']=target
    out['bufferViews'].append(v);buf.extend(data);return i
def accessor(x,typ,component,target):
    x=np.ascontiguousarray(x);i=len(out['accessors'])
    a={'bufferView':view(x.tobytes(),target),'componentType':component,'count':len(x),'type':typ}
    if typ=='VEC3' and component==5126:a.update(min=x.min(0).tolist(),max=x.max(0).tolist())
    out['accessors'].append(a);return i
def read(i):
    a=g['accessors'][i];v=g['bufferViews'][a['bufferView']];dt=np.dtype({5126:'<f4',5123:'<u2',5125:'<u4',5121:'u1'}[a['componentType']]);d={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4}[a['type']]
    return np.ndarray((a['count'],d),dt,buffer=raw,offset=v.get('byteOffset',0)+a.get('byteOffset',0),strides=(v.get('byteStride',d*dt.itemsize),dt.itemsize)).copy()
texmap={}
def texture(index,neutral=False):
    k=(index,neutral)
    if k in texmap:return texmap[k]
    t=copy.deepcopy(g['textures'][index]);im=copy.deepcopy(g['images'][t['source']]);v=g['bufferViews'][im['bufferView']]
    pic=Image.open(io.BytesIO(raw[v.get('byteOffset',0):v.get('byteOffset',0)+v['byteLength']])).convert('RGB')
    pic.thumbnail((512,512),Image.Resampling.LANCZOS)
    if neutral:pic=ImageOps.grayscale(pic).point(lambda v:round(183+v*0.28)).convert('RGB')
    data=io.BytesIO();pic.save(data,'JPEG',quality=88)
    im['bufferView']=view(data.getvalue());im['mimeType']='image/jpeg';t['source']=len(out['images']);out['images'].append(im)
    texmap[k]=len(out['textures']);out['textures'].append(t);return texmap[k]
# preserve textured hide and woven cloth; white-neutral dye texture for lane colors.
mats={}
for i in [0,1,4]:
    m=copy.deepcopy(g['materials'][i]);p=m['pbrMetallicRoughness']
    if 'normalTexture'in m:m['normalTexture']['index']=texture(m['normalTexture']['index'])
    if 'baseColorTexture'in p:p['baseColorTexture']['index']=texture(p['baseColorTexture']['index'],i==4)
    if i==0:p['baseColorFactor']=[.065,.045,.032,1]
    if i==1:p['metallicFactor']=.65
    if i==4:p['baseColorFactor']=[1,1,1,1];m['name']='RaceClothDye';m['doubleSided']=True
    mats[i]=len(out['materials']);out['materials'].append(m)
parts={k:[] for k in ['RaceSaddle','RaceCloth','RaceBridle','RaceStirrup']}
selection={0:{'RaceSaddle':[1,5],'RaceBridle':[3,4,6,7,9]},1:{'RaceBridle':[2,3,4,5],'RaceStirrup':[0,1,6,7]},4:{'RaceCloth':None}}
for p in g['meshes'][0]['primitives']:
    i=p['material']
    if i not in selection:continue
    a=p['attributes'];v=read(a['POSITION']);norm=read(a['NORMAL']);uv=read(a['TEXCOORD_0']);faces=read(p['indices']).reshape(-1,3)
    # Welding only for component discovery, retaining original UV seams and normals.
    u,inv=np.unique(v.round(5),axis=0,return_inverse=True);edges=inv[faces][:,[[0,1],[1,2],[2,0]]].reshape(-1,2)
    _,labels=connected_components(coo_matrix((np.ones(len(edges)),(edges[:,0],edges[:,1])),shape=(len(u),len(u))),directed=False)
    comp=labels[inv[faces[:,0]]]
    for name,ids in selection[i].items():
        f=faces if ids is None else faces[np.isin(comp,ids)]
        if name=='RaceStirrup':f=f[v[f].mean(1)[:,0]>0]
        indices,idx=np.unique(f,return_inverse=True);points=v[indices].copy();ns=norm[indices].copy()
        if name=='RaceStirrup':
            points-=np.array([.331,1.139,.107]);scale=np.array([1,1,.85])
        else:
            points-=np.array([0,1.615,1.615] if name=='RaceBridle' else [0,1.66,-.01])
            points=points[:,[2,1,0]]*np.array([1,1,-1]);ns=ns[:,[2,1,0]]*np.array([1,1,-1])
            scale=np.array([1,1,1] if name=='RaceBridle' else [1.55,1.13,1.22])
        points*=scale;ns/=scale;ns/=np.maximum(1e-8,np.linalg.norm(ns,axis=1)[:,None])
        prim={'attributes':{'POSITION':accessor(points.astype('<f4'),'VEC3',5126,34962),'NORMAL':accessor(ns.astype('<f4'),'VEC3',5126,34962),'TEXCOORD_0':accessor(uv[indices].astype('<f4'),'VEC2',5126,34962)},'indices':accessor(idx.reshape(-1).astype('<u2'),'SCALAR',5123,34963),'material':mats[i]}
        parts[name].append(prim)
for name,prims in parts.items():
    assert prims,name
    out['scenes'][0]['nodes'].append(len(out['nodes']));out['nodes'].append({'name':name,'mesh':len(out['meshes'])});out['meshes'].append({'name':name,'primitives':prims})
while len(buf)%4:buf.append(0)
out['buffers'][0]['byteLength']=len(buf)
j=json.dumps(out,separators=(',',':')).encode();j+=b' '*((-len(j))%4)
glb=struct.pack('<4sII',b'glTF',2,28+len(j)+len(buf))+struct.pack('<I4s',len(j),b'JSON')+j+struct.pack('<I4s',len(buf),b'BIN\0')+buf
z=gzip.compress(glb,mtime=0);dest=Path(__file__).parent/'assets/race-tack';dest.mkdir(exist_ok=True)
chunks=[]
for i in range(0,len(z),196608):
    name=f'tack-{i//196608:02d}.gzpart';(dest/name).write_bytes(z[i:i+196608]);chunks.append(name)
triangles=sum(out['accessors'][p['indices']]['count']//3 for ps in parts.values() for p in ps)
(dest/'manifest.json').write_text(json.dumps({'version':1,'parts':chunks,'bytes':len(glb),'compressedBytes':len(z),'triangles':triangles},indent=2)+'\n')
print(len(glb),len(z),triangles,chunks)
