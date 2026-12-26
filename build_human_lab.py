"""Build the dressed, shared-skeleton Human Lab sample from Frog Guy's CC0 ZIP.
Usage: python build_human_lab.py path/to/Human-Wardrobe-Evaluation.zip
Requires numpy and Pillow; source files remain unmodified.
"""
import io, json, struct, sys, zipfile, copy, gzip
from pathlib import Path
import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parent
OUT = ROOT / 'assets/human-lab'
OUT.mkdir(parents=True, exist_ok=True)
archive = zipfile.ZipFile(sys.argv[1])
MORPHS = ['gender_female','gender_male','weight_min','weight_max','muscle_min','muscle_max','height_short','height_tall']
FILES = ['base_body.glb','clothing_shirt.glb','clothing_jeans.glb','clothing_boots.glb']
def read_glb(name):
    raw = archive.read(name)
    js = struct.unpack_from('<I', raw, 12)[0]
    return json.loads(raw[20:20+js]), raw[28+js:]
sources = [read_glb(n) for n in FILES]
base = sources[0][0]
# All garments must have identical bone order and transforms.
for g, buf in sources[1:]:
    assert g['skins'][0]['joints'] == base['skins'][0]['joints']
    for i in base['skins'][0]['joints']:
        assert g['nodes'][i] == base['nodes'][i]
out = {'asset':{'version':'2.0','generator':'HorseRace Human Lab CC0 wardrobe builder'},
       'scene':0,'scenes':[{'nodes':[53]}],
       'nodes':copy.deepcopy(base['nodes'][:53])+[{'name':'Wardrobe','children':[52]}],
       'skins':[], 'meshes':[], 'materials':[], 'textures':[], 'images':[],
       'samplers':[{'magFilter':9729,'minFilter':9987,'wrapS':10497,'wrapT':10497}],
       'accessors':[], 'bufferViews':[], 'buffers':[]}
binary = bytearray()
def view(raw, target=None):
    binary.extend(b'\0'*((-len(binary))%4))
    v={'buffer':0,'byteOffset':len(binary),'byteLength':len(raw)}
    if target: v['target']=target
    i=len(out['bufferViews']);out['bufferViews'].append(v);binary.extend(raw);return i
types={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4,'MAT4':16}
dtypes={5120:'i1',5121:'u1',5122:'<i2',5123:'<u2',5125:'<u4',5126:'<f4'}
def data(g,b,i):
    a=g['accessors'][i]
    dt=np.dtype(dtypes[a['componentType']]);n=types[a['type']]
    x=np.zeros((a['count'],n),dt)
    if 'bufferView' in a:
        v=g['bufferViews'][a['bufferView']];off=v.get('byteOffset',0)+a.get('byteOffset',0)
        x=np.ndarray((a['count'],n),dt,buffer=b,offset=off,strides=(v.get('byteStride',dt.itemsize*n),dt.itemsize)).copy()
    if 'sparse' in a:
        sp=a['sparse']; ix=sp['indices']; va=sp['values']
        iv=g['bufferViews'][ix['bufferView']];vv=g['bufferViews'][va['bufferView']]
        ids=np.frombuffer(b,dtype=dtypes[ix['componentType']],count=sp['count'],offset=iv.get('byteOffset',0)+ix.get('byteOffset',0))
        vals=np.frombuffer(b,dtype=dt,count=sp['count']*n,offset=vv.get('byteOffset',0)+va.get('byteOffset',0)).reshape(-1,n)
        x[ids]=vals
    return x

def accessor(g,b,i,rows=None,idx=False,morph=False):
    a=g['accessors'][i]; x=data(g,b,i)
    if rows is not None:x=x[rows]
    component=a['componentType']
    # Float morphs are portable across glTF importers and WebGL morph textures.
    if morph and a.get('normalized'):
        info=np.iinfo(x.dtype); x=np.maximum(x.astype(np.float32)/info.max,-1).astype('<f4'); component=5126
    if idx:x=x.reshape(-1,1).astype('<u2');component=5123
    # Use padded 4-byte vertex records when necessary.
    rowbytes=x.dtype.itemsize*x.shape[1]
    raw=x.tobytes();stride=None
    if not idx and rowbytes%4:
        padded=np.zeros((len(x),(rowbytes+3)//4*4),np.uint8);padded[:,:rowbytes]=x.view(np.uint8).reshape(-1,rowbytes);raw=padded.tobytes();stride=padded.shape[1]
    vi=view(raw,34963 if idx else (None if a['type']=='MAT4' else 34962))
    if stride:out['bufferViews'][vi]['byteStride']=stride
    item={'bufferView':vi,'componentType':component,'count':len(x),'type':a['type']}
    if a.get('normalized') and component!=5126:item['normalized']=True
    if 'min' in a or morph or idx:item['min']=x.min(axis=0).tolist();item['max']=x.max(axis=0).tolist()
    n=len(out['accessors']);out['accessors'].append(item);return n
def make_index(x):
    x=np.asarray(x,dtype='<u2').reshape(-1)
    a={'bufferView':view(x.tobytes(),34963),'componentType':5123,'count':len(x),'type':'SCALAR','min':[int(x.min())],'max':[int(x.max())]}
    n=len(out['accessors']);out['accessors'].append(a);return n
skin=copy.deepcopy(base['skins'][0]);skin['inverseBindMatrices']=accessor(*sources[0],skin['inverseBindMatrices']);out['skins'].append(skin)
# Only carry referenced textures and materials. Downscale large source textures.
def material(g,b,midx,cache):
    if midx in cache:return cache[midx]
    mat=copy.deepcopy(g['materials'][midx]);mat.pop('extras',None)
    def replace(t):
        old=g['textures'][t['index']]; image=g['images'][old['source']]; v=g['bufferViews'][image['bufferView']];raw=b[v.get('byteOffset',0):v.get('byteOffset',0)+v['byteLength']]
        im=Image.open(io.BytesIO(raw));im.thumbnail((1024,1024),Image.Resampling.LANCZOS)
        target=io.BytesIO()
        if mat.get('alphaMode')=='MASK' or 'A' in im.getbands():
            im.save(target,format='PNG',optimize=True);mime='image/png'
        else:
            im.convert('RGB').save(target,format='JPEG',quality=85);mime='image/jpeg'
        k=len(out['images']);out['images'].append({'name':image.get('name','image'),'bufferView':view(target.getvalue()),'mimeType':mime})
        t['index']=len(out['textures']);out['textures'].append({'source':k,'sampler':0})
    for x in [mat, mat.get('pbrMetallicRoughness',{})]:
        for key in list(x):
            if key.endswith('Texture') and isinstance(x[key],dict):replace(x[key])
    cache[midx]=len(out['materials']);out['materials'].append(mat);return cache[midx]
for si,(g,b) in enumerate(sources):
    cache={}
    nodes=[n for n in g['nodes'] if 'mesh' in n and n['name'] not in ('Teeth','Tongue')]
    for node in nodes:
        mesh=g['meshes'][node['mesh']]; names=mesh['extras']['targetNames']
        prims=[]
        for p in mesh['primitives']:
            ids=data(g,b,p['indices']).reshape(-1,3)
            if node['name']=='Body':
                zones=data(g,b,p['attributes']['_CCZONE']).reshape(-1).astype(int)
                # Keep any triangle touching exposed skin; the wardrobe always stays dressed.
                covered=(zones & (512|2|8192))!=0
                ids=ids[~covered[ids].all(axis=1)]
            rows, mapped=np.unique(ids.reshape(-1),return_inverse=True)
            attrs={k:accessor(g,b,v,rows) for k,v in p['attributes'].items() if k!='_CCZONE'}
            targets=[{k:accessor(g,b,v,rows,morph=True) for k,v in p['targets'][names.index(name)].items()} for name in MORPHS]
            prims.append({'attributes':attrs,'indices':make_index(mapped),'material':material(g,b,p['material'],cache),'targets':targets})
        mesh_index=len(out['meshes'])
        out['meshes'].append({'name':node['name'],'primitives':prims,'weights':[0]*len(MORPHS),'extras':{'targetNames':MORPHS}})
        new={'name':node['name'],'mesh':mesh_index,'skin':0}
        out['nodes'][53]['children'].append(len(out['nodes']));out['nodes'].append(new)
binary.extend(b'\0'*((-len(binary))%4));out['buffers']=[{'byteLength':len(binary)}]
js=json.dumps(out,separators=(',',':')).encode();js+=b' '*((-len(js))%4)
glb=struct.pack('<4sII',b'glTF',2,28+len(js)+len(binary))+struct.pack('<I4s',len(js),b'JSON')+js+struct.pack('<I4s',len(binary),b'BIN\0')+binary
# Static gzip parts keep upload sizes small; the browser concatenates and inflates.
compressed=gzip.compress(glb,compresslevel=9,mtime=0)
for p in OUT.glob('wardrobe-*.gzpart'):p.unlink()
parts=[]
for i,start in enumerate(range(0,len(compressed),192*1024)):
    name=f'wardrobe-{i:02d}.gzpart'; (OUT/name).write_bytes(compressed[start:start+192*1024]);parts.append(name)
sidecar=json.loads(archive.read('base_body.joints.json'))
(OUT/'wardrobe.json').write_text(json.dumps({'parts':parts,'bytes':len(glb),'compressedBytes':len(compressed),'morphs':MORPHS,'bones':sidecar['bones'],'offsets':{n:sidecar['morphs'][n] for n in MORPHS}},separators=(',',':')))
for n in ['asset_licenses.json','charactercreator-LICENSE-NOTES.md','CC0-1.0.txt']:
    (OUT/n).write_bytes(archive.read(n))
triangles=sum(out['accessors'][p['indices']]['count']//3 for m in out['meshes'] for p in m['primitives'])
print(f'{triangles:,} triangles, {len(glb):,} GLB bytes, {len(compressed):,} compressed bytes, {len(parts)} parts')
