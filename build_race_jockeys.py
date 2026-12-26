"""Build two fixed, game-ready jockey bodies from the CC0 Human Lab packs.
Usage: python build_race_jockeys.py
Requires numpy, scipy, Pillow and Blender on PATH. No external downloads.
"""
import argparse, copy, gzip, io, json, shutil, struct, subprocess, tempfile
from pathlib import Path
import numpy as np
from scipy.spatial.transform import Rotation
from PIL import Image
ROOT=Path(__file__).resolve().parent; ASSETS=ROOT/'assets/human-lab'
parser=argparse.ArgumentParser()
parser.add_argument('--equipment',help='Frog Guy jockey equipment ZIP')
parser.add_argument('--body',help='Original Human Wardrobe Evaluation ZIP')
args=parser.parse_args()
equipment=None
if args.equipment:
    from fit_jockey_equipment import Equipment
    assert args.body, '--body required for skin transfer'
    equipment=Equipment(args.equipment,args.body)
OUT=ROOT/('assets/equipped-jockeys' if equipment else 'assets/race-jockeys');OUT.mkdir(exist_ok=True)
DT={5120:'i1',5121:'u1',5122:'<i2',5123:'<u2',5125:'<u4',5126:'<f4'}
NC={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4,'MAT4':16}
def unpack(manifest):
    m=json.loads((ASSETS/manifest).read_text());raw=gzip.decompress(b''.join((ASSETS/n).read_bytes() for n in m['parts']))
    l=struct.unpack_from('<I',raw,12)[0];return m,json.loads(raw[20:20+l]),raw[28+l:]
meta,g0,b0=unpack('wardrobe.json');_,g1,b1=unpack('jockey-kit.json')
assert g0['skins'][0]['joints']==g1['skins'][0]['joints']
def arr(g,b,i):
    a=g['accessors'][i];v=g['bufferViews'][a['bufferView']];dt=np.dtype(DT[a['componentType']]);n=NC[a['type']]
    x=np.ndarray((a['count'],n),dt,buffer=b,offset=v.get('byteOffset',0)+a.get('byteOffset',0),strides=(v.get('byteStride',n*dt.itemsize),dt.itemsize)).copy()
    if a.get('normalized'):x=np.maximum(x.astype(np.float32)/np.iinfo(dt).max,-1)
    return x
def bake(sex,path):
    w={'gender_'+sex:1.,'weight_min':.14,'height_short':.10}
    # Compute the new world-space rest positions, preserving the source local bone rotations.
    nodes=copy.deepcopy(g0['nodes'][:53]); order=g0['skins'][0]['joints']; parents={c:i for i,n in enumerate(nodes) for c in n.get('children',[])};world={}
    for i in order:
        n=nodes[i];parent=world.get(parents.get(i),np.eye(4));p=np.array(meta['bones'][n['name']],float)
        for m,v in w.items():p+=np.array(meta['offsets'][m].get(n['name'],[0,0,0]))*v
        pos=np.linalg.inv(parent)@np.append(p,1);n['translation']=pos[:3].tolist()
        local=np.eye(4);local[:3,:3]=Rotation.from_quat(n.get('rotation',[0,0,0,1])).as_matrix()@np.diag(n.get('scale',[1,1,1]));local[:3,3]=pos[:3];world[i]=parent@local
    out={'asset':{'version':'2.0','generator':'HorseRace fitted race jockey'},'scene':0,'scenes':[{'nodes':[53]}],
         'nodes':nodes+[{'name':'RaceJockey','children':[52]}],'skins':[],'meshes':[],'materials':[],'textures':[],'images':[],'samplers':[{'magFilter':9729,'minFilter':9987}], 'accessors':[],'bufferViews':[],'buffers':[]}
    buf=bytearray()
    def view(raw,target=None):
        buf.extend(b'\0'*((-len(buf))%4));v={'buffer':0,'byteOffset':len(buf),'byteLength':len(raw)}
        if target:v['target']=target
        i=len(out['bufferViews']);out['bufferViews'].append(v);buf.extend(raw);return i
    def write(x,kind,comp,target=34962):
        x=np.array(x,dtype=DT[comp]).reshape(-1,NC[kind]);a={'bufferView':view(x.tobytes(),target),'componentType':comp,'type':kind,'count':len(x)}
        if kind in ('VEC3','SCALAR'):a['min']=x.min(0).tolist();a['max']=x.max(0).tolist()
        i=len(out['accessors']);out['accessors'].append(a);return i
    inverse=np.array([np.linalg.inv(world[i]).T.flatten() for i in order],np.float32)
    out['skins']=[{'name':'Race_jockey_rig','joints':order,'inverseBindMatrices':write(inverse,'MAT4',5126,None)}]
    skinmesh=None
    for group,(g,b) in enumerate([(g0,b0),(g1,b1)]):
        cache={}
        def material(mid):
            if mid in cache:return cache[mid]
            m=copy.deepcopy(g['materials'][mid])
            for entry in (m,m.get('pbrMetallicRoughness',{})):
                for k,t in entry.items():
                    if not k.endswith('Texture') or not isinstance(t,dict):continue
                    tex=g['textures'][t['index']];img=g['images'][tex['source']];v=g['bufferViews'][img['bufferView']];raw=b[v['byteOffset']:v['byteOffset']+v['byteLength']]
                    im=Image.open(io.BytesIO(raw));im.thumbnail((512,512),Image.Resampling.LANCZOS);handle=io.BytesIO()
                    if m.get('alphaMode')=='MASK' or 'A' in im.getbands():im.save(handle,'PNG',optimize=True);mime='image/png'
                    else:im.convert('RGB').save(handle,'JPEG',quality=84);mime='image/jpeg'
                    imid=len(out['images']);out['images'].append({'bufferView':view(handle.getvalue()),'mimeType':mime,'name':img.get('name','image')});t['index']=len(out['textures']);out['textures'].append({'source':imid,'sampler':0})
            cache[mid]=len(out['materials']);out['materials'].append(m);return cache[mid]
        for mesh in g['meshes']:
            name=mesh['name']
            if group==0 and name not in ['Body','Eyebrows','Eyelashes','Eyes','Cloth_boots']:continue
            if equipment and name in ['Cloth_boots','JockeyBreeches','JockeyBootShaft']:continue
            prims=[]
            for p in mesh['primitives']:
                a=p['attributes'];base=arr(g,b,a['POSITION']);ids=arr(g,b,p['indices']).reshape(-1,3)
                if name=='Body':ids=ids[((base[ids,1]>1.378)&(np.abs(base[ids,0])<.23)).all(1)]
                if len(ids)==0:continue
                rows,index=np.unique(ids.reshape(-1),return_inverse=True)
                pos=base[rows].copy();n=arr(g,b,a['NORMAL'])[rows].copy()
                for morph,weight in w.items():
                    target=p['targets'][mesh['extras']['targetNames'].index(morph)]
                    pos+=weight*arr(g,b,target['POSITION'])[rows]
                    if 'NORMAL' in target:n+=weight*arr(g,b,target['NORMAL'])[rows]
                n/=np.maximum(np.linalg.norm(n,axis=1)[:,None],1e-8)
                joint=arr(g,b,a['JOINTS_0'])[rows];weight=arr(g,b,a['WEIGHTS_0'])[rows];weight/=np.maximum(weight.sum(1)[:,None],1e-8)
                attrs={'POSITION':write(pos,'VEC3',5126),'NORMAL':write(n,'VEC3',5126),'TEXCOORD_0':write(arr(g,b,a['TEXCOORD_0'])[rows],'VEC2',5126),'JOINTS_0':write(joint,'VEC4',5123),'WEIGHTS_0':write(weight,'VEC4',5126)}
                prims.append({'attributes':attrs,'indices':write(index,'SCALAR',5123,34963),'material':material(p['material'])})
                if name=='Body':skinmesh=pos
            if prims:
                i=len(out['meshes']);out['meshes'].append({'name':name,'primitives':prims});out['nodes'][53]['children'].append(len(out['nodes']));out['nodes'].append({'mesh':i,'skin':0,'name':name})
    if equipment:equipment.append(out,w,write,view)
    buf.extend(b'\0'*((-len(buf))%4));out['buffers']=[{'byteLength':len(buf)}]
    js=json.dumps(out,separators=(',',':')).encode();js+=b' '*((-len(js))%4)
    path.write_bytes(struct.pack('<4sII',b'glTF',2,28+len(js)+len(buf))+struct.pack('<I4s',len(js),b'JSON')+js+struct.pack('<I4s',len(buf),b'BIN\0')+buf)
    head=world[next(i for i in order if nodes[i]['name']=='head')][:3,3]
    v=skinmesh[skinmesh[:,1]>head[1]+.025]
    return {'width':float(np.ptp(v[:,0])),'height':float(v[:,1].max()-head[1]),'depth':float(np.ptp(v[:,2]))}
# Blender applies topology reduction after morphs and inverse binds have been baked.
DECIMATE=r"""
import bpy,sys
from pathlib import Path
source,target=sys.argv[sys.argv.index('--')+1:]
bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
bpy.ops.import_scene.gltf(filepath=source)
ratios={'Body':.39,'Eyebrows':.7,'Eyelashes':.55,'Eyes':.46,'Cloth_boots':.49,'JockeyTunic':.40,'JockeyBreeches':.48,'JockeyBootShaft':.68,'JockeyGloves':.31,'FittedBreeches':.66,'FittedBoots':.58,'RaceHelmet':.46,'RaceGoggles':.50}
for obj in list(bpy.context.scene.objects):
 if obj.type!='MESH':continue
 ratio=ratios.get(obj.name,1)
 if ratio>=1:continue
 bpy.context.view_layer.objects.active=obj;obj.select_set(True)
 mod=obj.modifiers.new('Race topology reduction','DECIMATE');mod.ratio=ratio;mod.use_collapse_triangulate=True
 # Armature is not evaluated into the mesh: decimation acts on the rest mesh and its weights.
 while list(obj.modifiers).index(mod)>0:bpy.ops.object.modifier_move_up(modifier=mod.name)
 bpy.ops.object.modifier_apply(modifier=mod.name);obj.select_set(False)
bpy.ops.export_scene.gltf(filepath=target,export_format='GLB',export_yup=True,export_animations=False,export_skins=True,export_all_influences=False,export_apply=False)
"""
manifest={'version':2 if equipment else 1,'models':{}}
for p in OUT.glob('*.gzpart'):p.unlink()
with tempfile.TemporaryDirectory() as directory:
    path=Path(directory);script=path/'decimate.py';script.write_text(DECIMATE)
    for sex in ['male','female']:
        raw=path/f'{sex}-original.glb';reduced=path/f'{sex}.glb';head=bake(sex,raw)
        subprocess.run(['blender','-b','-t','2','--python',str(script),'--',str(raw),str(reduced)],check=True,stdout=subprocess.DEVNULL)
        packed=reduced.read_bytes();l=struct.unpack_from('<I',packed,12)[0];g=json.loads(packed[20:20+l]);tri=sum(g['accessors'][p['indices']]['count']//3 for m in g['meshes'] for p in m['primitives'])
        assert len(g['skins'][0]['joints'])>=53, len(g['skins'][0]['joints'])
        assert tri<(17000 if equipment else 15000),tri
        assert not any('targets' in p for m in g['meshes'] for p in m['primitives'])
        compressed=gzip.compress(packed,compresslevel=9,mtime=0);parts=[]
        for i,start in enumerate(range(0,len(compressed),192*1024)):
            n=f'{sex}-{i:02d}.gzpart';(OUT/n).write_bytes(compressed[start:start+192*1024]);parts.append(n)
        manifest['models'][sex]={'parts':parts,'bytes':len(packed),'compressedBytes':len(compressed),'triangles':tri,'headBounds':head}
        print(sex,tri,'triangles',len(compressed),'compressed bytes',flush=True)
(OUT/'manifest.json').write_text(json.dumps(manifest,separators=(',',':')))
(OUT/'README.md').write_text('Fitted and reduced wardrobe from Punkduck Horse Riding Set (CC BY 4.0) and Goggles (CC BY 3.0). See CREDITS.md. Regenerate using build_race_jockeys.py --equipment ZIP --body ZIP. Existing CC0 body and racing silk assets retained.\n' if equipment else 'Baked and reduced derivatives of the Human Lab CC0 body and fitted racing kit. See ../human-lab/asset_licenses.json and CC0-1.0.txt for supplied provenance. Regenerate with build_race_jockeys.py. No morph targets or upstream program code are shipped in the race asset.\n')
