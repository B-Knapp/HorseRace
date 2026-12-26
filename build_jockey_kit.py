"""Make morph-compatible racing garments from the CC0 Human Lab body surface.
Usage: python build_jockey_kit.py path/to/Human-Wardrobe-Evaluation.zip
This generates a separate, skinned wardrobe pack; the existing casual model is unchanged.
"""
import copy, gzip, json, struct, sys, zipfile
from pathlib import Path
import numpy as np
ROOT=Path(__file__).resolve().parent; OUT=ROOT/'assets/human-lab'
MORPHS=['gender_female','gender_male','weight_min','weight_max','muscle_min','muscle_max','height_short','height_tall']
with zipfile.ZipFile(sys.argv[1]) as z:
    raw=z.read('base_body.glb'); offsets=json.loads(z.read('base_body.joints.json'))
length=struct.unpack_from('<I',raw,12)[0]; src=json.loads(raw[20:20+length]); srcbin=raw[28+length:]
DT={5120:'i1',5121:'u1',5122:'<i2',5123:'<u2',5125:'<u4',5126:'<f4'}
NC={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4,'MAT4':16}
def read(i, normalized=True):
    a=src['accessors'][i]; dt=np.dtype(DT[a['componentType']]); n=NC[a['type']]; x=np.zeros((a['count'],n),dt)
    if 'bufferView' in a:
        v=src['bufferViews'][a['bufferView']];x=np.ndarray(x.shape,dt,buffer=srcbin,offset=v.get('byteOffset',0)+a.get('byteOffset',0),strides=(v.get('byteStride',dt.itemsize*n),dt.itemsize)).copy()
    if 'sparse' in a:
        s=a['sparse'];ix=s['indices'];va=s['values'];iv=src['bufferViews'][ix['bufferView']];vv=src['bufferViews'][va['bufferView']]
        ids=np.frombuffer(srcbin,dtype=DT[ix['componentType']],count=s['count'],offset=iv.get('byteOffset',0)+ix.get('byteOffset',0))
        v=np.frombuffer(srcbin,dtype=dt,count=s['count']*n,offset=vv.get('byteOffset',0)+va.get('byteOffset',0)).reshape(-1,n);x[ids]=v
    if normalized and a.get('normalized'): x=np.maximum(x.astype(np.float32)/np.iinfo(dt).max,-1)
    return x
out={'asset':{'version':'2.0','generator':'HorseRace 0.13.1 racing wardrobe builder'},
     'scene':0,'scenes':[{'nodes':[53]}], 'nodes':copy.deepcopy(src['nodes'][:53])+[{'name':'JockeyKit','children':[52]}],
     'skins':[], 'meshes':[], 'materials':[], 'accessors':[], 'bufferViews':[], 'buffers':[]}
buf=bytearray()
def write(x,type_,comp,target=34962):
    x=np.asarray(x,dtype=DT[comp]).reshape(-1,NC[type_]);buf.extend(b'\0'*((-len(buf))%4));v={'buffer':0,'byteOffset':len(buf),'byteLength':x.nbytes}
    if target:v['target']=target
    vi=len(out['bufferViews']);out['bufferViews'].append(v);buf.extend(x.tobytes());a={'bufferView':vi,'componentType':comp,'count':len(x),'type':type_}
    if type_ in ('VEC3','SCALAR'):a['min']=x.min(axis=0).tolist();a['max']=x.max(axis=0).tolist()
    i=len(out['accessors']);out['accessors'].append(a);return i
skin=copy.deepcopy(src['skins'][0]);skin['inverseBindMatrices']=write(read(skin['inverseBindMatrices']),'MAT4',5126,None);out['skins'].append(skin)
body=src['meshes'][0];p=body['primitives'][0];attr=p['attributes']; pos=read(attr['POSITION']);normal=read(attr['NORMAL']);joints=read(attr['JOINTS_0'],False);weights=read(attr['WEIGHTS_0']);tri=read(p['indices'],False).reshape(-1,3)
names=body['extras']['targetNames'];morph_pos=np.stack([read(p['targets'][names.index(n)]['POSITION']) for n in MORPHS]);morph_norm=np.stack([read(p['targets'][names.index(n)]['NORMAL']) for n in MORPHS])
# Smooth the underlying anatomical mesh without pulling apart coincident UV seams.
# Retain the body's original skinning and all eight shape deltas.
unique, inv=np.unique(np.round(pos,5),axis=0,return_inverse=True)
neighbors=[set() for _ in unique]
for a,b,c in inv[tri]:
    neighbors[a].update((b,c));neighbors[b].update((a,c));neighbors[c].update((a,b))
smooth=unique.astype(np.float32)
for _ in range(3):
    prev=smooth.copy()
    for i,adj in enumerate(neighbors):
        if adj:smooth[i]=.65*prev[i]+.35*prev[list(adj)].mean(0)
soft=smooth[inv]
# The wrist plane follows the actual rest forearm direction and remains attached
# to the same vertex topology as all body morphs.
wrist=np.array(offsets['bones']['hand_l']);elbow=np.array(offsets['bones']['lowerarm_l']);axis=(wrist-elbow)/np.linalg.norm(wrist-elbow)
mirror=pos.copy();mirror[:,0]=abs(mirror[:,0]);wrist_t=(mirror-wrist)@axis
x,y,z=pos.T
shirt=np.minimum.reduce([y-.857,1.421-y,np.where(abs(x)>.28,.005-wrist_t,1)])
pants=np.minimum.reduce([y-.282,.916-y,.31-abs(x)])
boots=np.minimum.reduce([y-.105,.440-y,.32-abs(x)])
gloves=np.minimum.reduce([wrist_t+.005,abs(x)-.30])
# Material indices must be stable for the lab controls.
def mat(name,roughness,metal=0):
    i=len(out['materials']);out['materials'].append({'name':name,'doubleSided':True,'pbrMetallicRoughness':{'baseColorFactor':[1,1,1,1],'roughnessFactor':roughness,'metallicFactor':metal}});return i
silk=mat('JockeySilk',.48);trim=mat('JockeyTrim',.52);breeches=mat('JockeyBreeches',.77);leather=mat('JockeyLeather',.38);rim=mat('JockeyBootRim',.47);glove=mat('JockeyGloves',.55)
def build(name,field,clearance,material,accent=None,uv_kind='body'):
    # Clip at exact interpolated boundaries, preserving interpolated skin weights
    # and morphs at new vertices. Triangles use the source winding.
    vertices=[]; keys={}; faces=[]; face_material=[]
    def attach(a,b=None,t=0.):
        if b is None:k=(int(a),int(a))
        else:
            k=tuple(sorted((int(a),int(b))))
            if t<1e-7:return attach(a)
            if t>1-1e-7:return attach(b)
        if k in keys:return keys[k]
        i=len(vertices);keys[k]=i;vertices.append((a,a if b is None else b,t));return i
    for inds in tri:
        poly=[]
        for ai,bi in zip(inds,np.roll(inds,-1)):
            fa=field[ai];fb=field[bi]
            if fa>=0:poly.append(attach(ai))
            if (fa>=0)!=(fb>=0):poly.append(attach(ai,bi,float(fa/(fa-fb))))
        if len(poly)<3:continue
        for j in range(1,len(poly)-1):
            face=[poly[0],poly[j],poly[j+1]]
            if len(set(face))<3:continue
            faces.append(face)
            ctr=np.mean([pos[vertices[v][0]]*(1-vertices[v][2])+pos[vertices[v][1]]*vertices[v][2] for v in face],axis=0)
            face_material.append(accent[0] if accent and accent[1](ctr) else material)
    a=np.array([v[0] for v in vertices]);b=np.array([v[1] for v in vertices]);t=np.array([v[2] for v in vertices],dtype=np.float32)[:,None]
    blend=lambda v:v[a]*(1-t)+v[b]*t
    n=blend(normal);n/=np.maximum(np.linalg.norm(n,axis=1)[:,None],1e-8)
    # Use softened skin surface plus fabric/leather clearance. Smooth contour,
    # not the rig. Additional lift at the bust/hips keeps the clothing modest.
    local=blend(soft)+n*clearance
    if name=='JockeyTunic':
        chest=np.exp(-((local[:,1]-1.23)/.17)**2)*np.exp(-(local[:,0]/.22)**4)
        local[:,2]+=chest*np.maximum(n[:,2],0)*.010
    if name=='JockeyBreeches':
        groin=np.exp(-((local[:,1]-.82)/.10)**2)*np.exp(-(local[:,0]/.13)**2)
        local[:,2]+=groin*np.maximum(n[:,2],0)*.012
    ji=np.zeros((len(vertices),4),np.uint16);we=np.zeros((len(vertices),4),np.float32)
    for i,(ai,bi,ti) in enumerate(vertices):
        w={}
        for idx,factor in [(ai,1-ti),(bi,ti)]:
            for j,wgt in zip(joints[idx],weights[idx]):w[int(j)]=w.get(int(j),0)+float(wgt)*factor
        best=sorted(w.items(),key=lambda kv:kv[1],reverse=True)[:4]
        for j,(bone,weight) in enumerate(best):ji[i,j]=bone;we[i,j]=weight
        we[i]/=max(we[i].sum(),1e-8)
    v=blend(pos);uv=np.column_stack(((v[:,0]+.55)/1.10,(v[:,1]-.84)/.60)).astype(np.float32)
    if uv_kind!='body':uv=np.column_stack(((v[:,0]+.34)/.68,(v[:,1]-.10)/.85)).astype(np.float32)
    attrs={'POSITION':write(local,'VEC3',5126),'NORMAL':write(n,'VEC3',5126),'TEXCOORD_0':write(uv,'VEC2',5126),'JOINTS_0':write(ji,'VEC4',5123),'WEIGHTS_0':write(we,'VEC4',5126)}
    targets=[{'POSITION':write(blend(mp),'VEC3',5126),'NORMAL':write(blend(mn),'VEC3',5126)} for mp,mn in zip(morph_pos,morph_norm)]
    faces=np.asarray(faces);face_material=np.asarray(face_material);prims=[]
    for m in np.unique(face_material):
        inds=faces[face_material==m].reshape(-1);assert len(vertices)<65536
        prims.append({'attributes':attrs,'indices':write(inds,'SCALAR',5123,34963),'material':int(m),'targets':targets})
    idx=len(out['meshes']);out['meshes'].append({'name':name,'primitives':prims,'weights':[0]*len(MORPHS),'extras':{'targetNames':MORPHS}})
    out['nodes'][53]['children'].append(len(out['nodes']));out['nodes'].append({'name':name,'mesh':idx,'skin':0})
    print(name,len(vertices),'vertices',len(faces),'triangles')
build('JockeyTunic',shirt,.011,silk,(trim,lambda p: (p[1]>1.394 and abs(p[0])<.16) or (abs(p[0])>.30 and ((np.array([abs(p[0]),p[1],p[2]])-wrist)@axis)>-.026)))
build('JockeyBreeches',pants,.013,breeches,uv_kind='leg')
build('JockeyBootShaft',boots,.019,leather,(rim,lambda p:p[1]>.414),uv_kind='leg')
build('JockeyGloves',gloves,.0045,glove)
buf.extend(b'\0'*((-len(buf))%4));out['buffers']=[{'byteLength':len(buf)}]
js=json.dumps(out,separators=(',',':')).encode();js+=b' '*((-len(js))%4)
glb=struct.pack('<4sII',b'glTF',2,28+len(js)+len(buf))+struct.pack('<I4s',len(js),b'JSON')+js+struct.pack('<I4s',len(buf),b'BIN\0')+buf
packed=gzip.compress(glb,compresslevel=9,mtime=0)
parts=[]
for p in OUT.glob('jockey-kit-*.gzpart'):p.unlink()
for i,start in enumerate(range(0,len(packed),192*1024)):
    n=f'jockey-kit-{i:02d}.gzpart';(OUT/n).write_bytes(packed[start:start+192*1024]);parts.append(n)
(OUT/'jockey-kit.json').write_text(json.dumps({'parts':parts,'bytes':len(glb),'compressedBytes':len(packed),'morphs':MORPHS},separators=(',',':')))
print('Kit compressed:',len(packed),'bytes')
