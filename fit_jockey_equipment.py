"""Fit supplied CC-licensed equestrian OBJ donors to the existing race skeleton.

The MHCLO descriptors use hm08 source vertex IDs. CharacterCreator's exported
GLB is triangulated/UV-split and does not preserve these IDs. Rather than assume
an invalid index correspondence, use their offset vectors as source anchors,
then transfer nearest body-surface morph deltas and normalized skin weights in
the female reference pose. Headwear uses rigid head weighting and shape bounds.
"""
import io, json, struct, zipfile
from pathlib import Path
import numpy as np
from scipy.spatial import cKDTree
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
from scipy.ndimage import gaussian_filter
from PIL import Image

DT={5120:'i1',5121:'u1',5122:'<i2',5123:'<u2',5125:'<u4',5126:'<f4'}
NC={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4,'MAT4':16}
def read_accessor(g,b,i):
    a=g['accessors'][i];dt=np.dtype(DT[a['componentType']]);n=NC[a['type']]
    x=np.zeros((a['count'],n),dt)
    if 'bufferView' in a:
        v=g['bufferViews'][a['bufferView']]
        x=np.ndarray(x.shape,dt,buffer=b,offset=v.get('byteOffset',0)+a.get('byteOffset',0),strides=(v.get('byteStride',dt.itemsize*n),dt.itemsize)).copy()
    if 'sparse' in a:
        s=a['sparse'];ix=s['indices'];vv=s['values'];iv=g['bufferViews'][ix['bufferView']];bv=g['bufferViews'][vv['bufferView']]
        ind=np.frombuffer(b,dtype=DT[ix['componentType']],count=s['count'],offset=iv.get('byteOffset',0)+ix.get('byteOffset',0))
        x[ind]=np.frombuffer(b,dtype=dt,count=s['count']*n,offset=bv.get('byteOffset',0)+vv.get('byteOffset',0)).reshape(-1,n)
    return np.maximum(x.astype(np.float32)/np.iinfo(dt).max,-1) if a.get('normalized') else x

class Equipment:
    def __init__(self,equipment_zip,body_zip):
        self.equip=zipfile.ZipFile(equipment_zip)
        with zipfile.ZipFile(body_zip) as z:
            raw=z.read('base_body.glb');self.bones=json.loads(z.read('base_body.joints.json'))
        l=struct.unpack_from('<I',raw,12)[0];g=json.loads(raw[20:20+l]);b=raw[28+l:]
        p=g['meshes'][0]['primitives'][0];a=p['attributes'];names=g['meshes'][0]['extras']['targetNames']
        self.base=read_accessor(g,b,a['POSITION']);self.joints=read_accessor(g,b,a['JOINTS_0']);self.weights=read_accessor(g,b,a['WEIGHTS_0'])
        self.delta={n:read_accessor(g,b,p['targets'][names.index(n)]['POSITION']) for n in ['gender_male','gender_female','weight_min','height_short']}
        self.ref=self.base+self.delta['gender_female']
        # Remove duplicate UV seam positions from the spatial search.
        _,self.unique=np.unique(np.round(self.ref,6),axis=0,return_index=True)
        self.joint_order=g['skins'][0]['joints'];self.head_index=next(i for i,j in enumerate(self.joint_order) if g['nodes'][j]['name']=='head')
    def shape(self,w):
        return self.base+sum(self.delta[n]*v for n,v in w.items())
    def head(self,w):
        return np.array(self.bones['bones']['head'])+sum(np.array(self.bones['morphs'][n].get('head',[0,0,0]))*v for n,v in w.items())
    def obj(self,prefix,base,descriptor=None):
        v=[];uv=[];polys=[]
        for line in self.equip.read(prefix+base+'.obj').decode().splitlines():
            s=line.split()
            if not s:continue
            if s[0]=='v':v.append(list(map(float,s[1:4])))
            elif s[0]=='vt':uv.append([float(s[1]),1-float(s[2])])
            elif s[0]=='f':
                pairs=[tuple(int(x)-1 for x in a.split('/')[:2]) for a in s[1:]]
                for i in range(1,len(pairs)-1):polys.append([pairs[0],pairs[i],pairs[i+1]])
        pos=np.array(v)*.1+[0,.84407,0];texture=np.array(uv);polys=np.array(polys)
        offsets=np.zeros_like(pos)
        if descriptor:
            source=self.equip.read(prefix+descriptor+'.mhclo').decode().splitlines()
            start=next(i for i,l in enumerate(source) if l.strip()=='verts 0')+1
            for i,l in enumerate(source[start:start+len(v)]):
                fields=l.split()
                if len(fields)==9:offsets[i]=np.array(fields[6:9],float)*.1
        faces=polys[:,:,0];a=faces.flatten();b=np.roll(faces,1,axis=1).flatten()
        _,component=connected_components(coo_matrix((np.ones(len(a)),(a,b)),shape=(len(pos),len(pos))),directed=False)
        return pos,texture,polys,offsets,component
    def transfer(self,pos,offsets,target):
        # Restrict the nearest-surface search to legs and hips, preventing a
        # nearby hand from influencing the waist in the relaxed A-pose.
        available=self.unique[(self.ref[self.unique,1]<1.02)&(abs(self.ref[self.unique,0])<.28)]
        dist,indices=cKDTree(self.ref[available]).query(pos-offsets,k=8)
        indices=available[indices];w=1/(dist+.008)**2;w/=w.sum(1)[:,None]
        result=pos+np.einsum('ij,ijk->ik',w,(target-self.ref)[indices])
        j=np.zeros((len(pos),4),np.uint16);q=np.zeros((len(pos),4),np.float32)
        for i,(neighbors,factors) in enumerate(zip(indices,w)):
            skin=np.bincount(self.joints[neighbors].ravel(),weights=(self.weights[neighbors]*factors[:,None]).ravel(),minlength=len(self.joint_order))
            best=np.argsort(skin)[-4:][::-1];j[i]=best;q[i]=skin[best]/max(skin[best].sum(),1e-8)
        return result,j,q
    def texture(self,prefix,filename,kind):
        im=Image.open(io.BytesIO(self.equip.read(prefix+filename))).convert('RGBA')
        im.thumbnail((512,512),Image.Resampling.LANCZOS)
        a=np.asarray(im).copy()
        if kind in ['white','helmet']:
            # Repaint, not multiply the original dark fabric. Keep fine seam
            # and fold variation without reproducing the black leather panels.
            lum=np.asarray(im.convert('L'),dtype=float)
            if kind=='white':
                mid=gaussian_filter(lum,2)
                v=np.clip(229+(lum-mid)*.65+(mid-60)*.14,178,254)
            else:
                mid=gaussian_filter(lum,3)
                v=np.clip(230+(lum-mid)*.8+(mid-45)*.28,154,255)
            a[:,:,:3]=v[:,:,None].astype(np.uint8)
        im=Image.fromarray(a)
        f=io.BytesIO()
        if kind=='alpha':im.save(f,'PNG',optimize=True);return f.getvalue(),'image/png'
        im.convert('RGB').save(f,'JPEG',quality=88,subsampling=0);return f.getvalue(),'image/jpeg'
    def append(self,out,w,write,view):
        target=self.shape(w)
        def texture(prefix,name,kind='plain'):
            raw,mime=self.texture(prefix,name,kind)
            i=len(out['images']);out['images'].append({'bufferView':view(raw),'mimeType':mime,'name':name})
            t=len(out['textures']);out['textures'].append({'source':i,'sampler':0});return t
        def mat(name,prefix,base,kind,roughness,normal=False,metal=0):
            m={'name':name,'doubleSided':True,'pbrMetallicRoughness':{'baseColorFactor':[1,1,1,1],'metallicFactor':metal,'roughnessFactor':roughness,'baseColorTexture':{'index':texture(prefix,base+'.png',kind)}}}
            if normal:m['normalTexture']={'index':texture(prefix,base+'_norm.png'),'scale':.7}
            if kind=='alpha':m['alphaMode']='MASK';m['alphaCutoff']=.25
            i=len(out['materials']);out['materials'].append(m);return i
        def mesh(name,pos,uv,faces,skin_j,skin_w,material_ids):
            # Smooth normals across UV seams, then split each distinct UV.
            f=faces[:,:,0];n=np.zeros_like(pos)
            cross=np.cross(pos[f[:,1]]-pos[f[:,0]],pos[f[:,2]]-pos[f[:,0]])
            for col in range(3):np.add.at(n,f[:,col],cross)
            n/=np.maximum(np.linalg.norm(n,axis=1)[:,None],1e-8)
            prim=[]
            for m in np.unique(material_ids):
                lookup,ids=np.unique(faces[material_ids==m].reshape(-1,2),axis=0,return_inverse=True)
                rows,tex=lookup.T
                attrs={'POSITION':write(pos[rows],'VEC3',5126),'NORMAL':write(n[rows],'VEC3',5126),'TEXCOORD_0':write(uv[tex],'VEC2',5126),'JOINTS_0':write(skin_j[rows],'VEC4',5123),'WEIGHTS_0':write(skin_w[rows],'VEC4',5126)}
                prim.append({'attributes':attrs,'indices':write(ids,'SCALAR',5123,34963),'material':int(m)})
            i=len(out['meshes']);out['meshes'].append({'name':name,'primitives':prim})
            out['nodes'][53]['children'].append(len(out['nodes']));out['nodes'].append({'name':name,'mesh':i,'skin':0})
            print(name,len(faces),'triangles',flush=True)
        for name,base,kind,rough in [('FittedBreeches','riding_breeches','white',.81),('FittedBoots','riding_boots','plain',.40)]:
            prefix='02-riding-set/'+base+'/'
            pos,uv,faces,offsets,component=self.obj(prefix,base,base)
            # Trim covered leg/waist geometry, preserving a broad overlap
            # under the tunic and boot shafts. Remove belt loops/buckle.
            if base=='riding_breeches':
                y=pos[faces[:,:,0],1]
                faces=faces[(y.mean(1)>.39)&(y.mean(1)<.905)&(component[faces[:,0,0]]==0)]
            v,j,q=self.transfer(pos,offsets,target)
            if base=='riding_breeches':
                # Compress the hidden lower cuff so it stays under tall boots.
                u=np.clip((.565-pos[:,1])/.075,0,1)
                side=np.sign(v[:,0]);center=np.column_stack((side*.151,v[:,1],np.full(len(v),.025)))
                v+=(center-v)*(.38*u[:,None])
                # The top of the breeches is hidden by the existing tunic.
                # Tuck its side panels inward to avoid z-fighting or white
                # triangles protruding through the silk at hip flexion.
                tuck=np.clip((pos[:,1]-.77)/.105,0,1)
                v[:,0]*=1-.18*tuck
                v[:,2]=.025+(v[:,2]-.025)*(1-.20*tuck)
            m=mat('JockeyBreeches' if kind=='white' else 'JockeyLeather',prefix,base,kind,rough,True)
            mesh(name,v,uv,faces,j,q,np.full(len(faces),m))
        ref_head=self.head({'gender_female':1})
        head=self.head(w)
        # The donor and CC reference heads have closely matched coordinate
        # conventions. Resize about the head joint, retaining chin straps and
        # cap thickness rather than using nearby neck/face skin influences.
        # Use crown-only bounds to avoid unrelated influence from shoulders.
        def extent(points,h):
            r=points[(points[:,1]>h[1]+.025)&(abs(points[:,0])<.20)]
            return np.array([np.ptp(r[:,0]),r[:,1].max()-h[1],np.ptp(r[:,2])])
        scale=np.clip(extent(target,head)/extent(self.ref,ref_head),.85,1.18)
        for helmet in [True,False]:
            base='riding_helmet' if helmet else 'goggles';prefix='02-riding-set/riding_helmet/' if helmet else '03-goggles/punkduck_goggles/'
            pos,uv,faces,offsets,component=self.obj(prefix,base,base if helmet else 'punkduck_goggles')
            v=head+(pos-ref_head)*scale
            # Existing reference and donor eye heights differ slightly; keep
            # lenses ahead of the eyelids rather than buried against the face.
            if not helmet:
                v[:,1]-=.017*scale[1]
                v[:,2]+=.009
            j=np.full((len(v),4),self.head_index,np.uint16);q=np.zeros((len(v),4),np.float32);q[:,0]=1
            if helmet:
                shell=mat('JockeyHelmetSilk',prefix,base,'helmet',.48,True)
                strap=mat('JockeyHelmetLeather',prefix,base,'plain',.47,True)
                center=pos[faces[:,:,0]].mean(1)
                cap=(component[faces[:,0,0]]==0)&~((center[:,2]>.125)&(center[:,1]<1.576))
                material_ids=np.where(cap,shell,strap)
            else:material_ids=np.full(len(faces),mat('JockeyGoggles',prefix,base,'alpha',.37,False))
            mesh('RaceHelmet' if helmet else 'RaceGoggles',v,uv,faces,j,q,material_ids)
