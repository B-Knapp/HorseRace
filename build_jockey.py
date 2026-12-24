"""Original lightweight ITRF jockey. Run: blender -b -t 2 -P build_jockey.py
Coordinates in this source are Three.js (X forward, Y up, Z side). Blender conversion preserves them on glTF export.
"""
import bpy, math, os
from mathutils import Vector
from math import sin, cos, pi
bpy.ops.wm.read_factory_settings(use_empty=True)
dirpath=os.path.dirname(os.path.abspath(__file__))
def B(v): return Vector((v[0],-v[2],v[1]))
def V(v): return Vector(v)
def plus(a,b): return V(a)+V(b)
def lerp(a,b,t): return V(a).lerp(V(b),t)
mat_specs={'Silk':(.12,.32,.73,1),'SilkAccent':(.95,.87,.68,1),'Breeches':(.86,.85,.78,1),'Boots':(.055,.066,.077,1),'Skin':(.63,.34,.19,1),'Goggles':(.18,.36,.43,1),'Leather':(.115,.086,.068,1),'Collar':(.93,.90,.82,1)}
mats=[]
for name,color in mat_specs.items():
    m=bpy.data.materials.new(name);m.diffuse_color=color;m.use_nodes=True
    bs=m.node_tree.nodes.get('Principled BSDF');bs.inputs['Base Color'].default_value=color;bs.inputs['Roughness'].default_value=.68 if name!='Goggles' else .27
    mats.append(m)
mi={m.name:i for i,m in enumerate(mats)}
bones={}
def bone(name,head,tail,parent=None):
    bones[name]=(V(head),V(tail),parent)
bone('Pelvis',(0,0,0),(0,.08,0))
bone('Spine',(0,.08,0),(0,.405,0),'Pelvis')
bone('Neck',(0,.405,0),(0,.49,0),'Spine')
bone('Head',(0,.49,0),(0,.69,0),'Neck')
for label,side in [('L',1),('R',-1)]:
    hip=(0,.0,.109*side); knee=(.015,-.347,.124*side); ankle=(0,-.692,.126*side)
    sh=(0,.355,.169*side);el=(0,.111,.265*side);wr=(0,-.117,.283*side)
    bone('Thigh_'+label,hip,knee,'Pelvis');bone('Shin_'+label,knee,ankle,'Thigh_'+label)
    bone('Foot_'+label,ankle,(.13,-.723,.126*side),'Shin_'+label)
    bone('UpperArm_'+label,sh,el,'Spine');bone('Forearm_'+label,el,wr,'UpperArm_'+label)
    bone('Hand_'+label,wr,(.035,-.204,.283*side),'Forearm_'+label)
verts=[];faces=[];face_mats=[];weights=[]
def vertex(v,w):
    verts.append(B(v));weights.append(w);return len(verts)-1
def face(ids,mat):faces.append(tuple(ids));face_mats.append(mi[mat])
def rigid(n): return {n:1.0}
def blend(a,b,t):return {a:1-t,b:t}
def loft(rings,n=12,split=None):
    """Rings: center, X radius, transverse radius, material, vertex weights."""
    row=[]
    for i,(c,rx,rz,mat,w) in enumerate(rings):
        c=V(c)
        axis=(V(rings[min(i+1,len(rings)-1)][0])-V(rings[max(i-1,0)][0])).normalized()
        u=V((1,0,0));u=(u-axis*u.dot(axis)).normalized()
        if u.length<.001:u=V((0,0,1))
        v=axis.cross(u).normalized()
        row.append([vertex(c+rx*cos(2*pi*j/n)*u+rz*sin(2*pi*j/n)*v,w) for j in range(n)])
    for i in range(len(row)-1):
        for j in range(n):
            mat=rings[i][3] if split is None else split(i,j,rings[i][3])
            face([row[i][j],row[i+1][j],row[i+1][(j+1)%n],row[i][(j+1)%n]],mat)
    face(row[0][::-1],rings[0][3]);face(row[-1],rings[-1][3])
def ellipsoid(center,radii,mat,w,nu=12,nv=8,angle=0):
    cx,cy,cz=center;rx,ry,rz=radii
    def point(x,y,z):
        return (cx+x*cos(angle)-y*sin(angle),cy+x*sin(angle)+y*cos(angle),cz+z)
    rows=[]
    for i in range(1,nv):
        p=pi*i/nv
        rows.append([vertex(point(rx*sin(p)*cos(2*pi*j/nu),ry*cos(p),rz*sin(p)*sin(2*pi*j/nu)),w) for j in range(nu)])
    top=vertex(point(0,ry,0),w);bottom=vertex(point(0,-ry,0),w)
    for j in range(nu):
        k=(j+1)%nu;face([top,rows[0][j],rows[0][k]],mat);face([bottom,rows[-1][k],rows[-1][j]],mat)
        for i in range(len(rows)-1):face([rows[i][j],rows[i+1][j],rows[i+1][k],rows[i][k]],mat)
# Jacket silhouette, tapered breeches/waist, contrasting centre stripe and shoulder accents.
loft([
 ((-.012,-.106,0),.098,.13,'Breeches',rigid('Pelvis')),
 ((-.012,-.065,0),.121,.163,'Breeches',rigid('Pelvis')),
 ((0,.02,0),.121,.167,'Silk',rigid('Pelvis')),
 ((.006,.075,0),.101,.143,'Silk',blend('Pelvis','Spine',.45)),
 ((.014,.15,0),.112,.152,'Silk',rigid('Spine')),
 ((.018,.236,0),.119,.166,'Silk',rigid('Spine')),
 ((.006,.329,0),.108,.182,'Silk',rigid('Spine')),
 ((0,.376,0),.082,.144,'Silk',rigid('Spine')),
 ((0,.404,0),.071,.080,'Collar',blend('Spine','Neck',.35)),
 ((0,.431,0),.064,.069,'Collar',rigid('Neck')),
],16,lambda i,j,m:'SilkAccent' if 2<=i<=6 and j in (0,15) else m)
ellipsoid((0,.458,0),(.055,.075,.055),'Skin',rigid('Neck'))
# Face: a compact stylised jockey, defined chin, nose, ears and helmet with dark visor and goggles.
loft([
 ((.014,.493,0),.069,.068,'Skin',rigid('Head')),
 ((.021,.525,0),.087,.090,'Skin',rigid('Head')),
 ((.003,.574,0),.096,.104,'Skin',rigid('Head')),
 ((-.006,.623,0),.099,.102,'Skin',rigid('Head')),
 ((-.015,.658,0),.073,.078,'Skin',rigid('Head')),
],14)
ellipsoid((.101,.557,0),(.026,.035,.027),'Skin',rigid('Head'),10,6)
for side in [-1,1]:
    ellipsoid((-.006,.555,.099*side),(.030,.042,.021),'Skin',rigid('Head'),10,6)
# helmet shell, seam, peak, and lenses
loft([((-.01,.603,0),.116,.122,'Boots',rigid('Head')),((-.015,.625,0),.121,.127,'Silk',rigid('Head')),
      ((-.023,.675,0),.112,.115,'Silk',rigid('Head')),((-.026,.716,0),.080,.081,'Silk',rigid('Head')),
      ((-.026,.739,0),.018,.018,'SilkAccent',rigid('Head'))],16,lambda i,j,m:'SilkAccent' if i>0 and j in (0,7,8,15) else m)
ellipsoid((.106,.608,0),(.096,.014,.115),'Boots',rigid('Head'),14,6,-.10)
ellipsoid((.064,.581,0),(.052,.036,.111),'Boots',rigid('Head'),14,6)
for side in [-1,1]:
    ellipsoid((.100,.581,.053*side),(.019,.027,.043),'Goggles',rigid('Head'),12,6)
    ellipsoid((-.002,.537,.094*side),(.021,.047,.012),'Leather',rigid('Head'),8,6)
# Smoothly weighted arms and shins; joins bend with the skeleton rather than growing/shrinking.
for name,side in [('L',1),('R',-1)]:
    th,sh,fo=('Thigh_'+name,'Shin_'+name,'Foot_'+name)
    hip,knee,_=bones[th];_,ankle,_=bones[sh]
    rings=[]
    for t,rx,rz,w in [(-.06,.09,.093,blend('Pelvis',th,.50)),(.14,.094,.090,rigid(th)),(.45,.083,.075,rigid(th)),(.82,.068,.061,rigid(th)),(.96,.063,.056,blend(th,sh,.40)),(1,.062,.056,blend(th,sh,.55))]:
        rings.append((lerp(hip,knee,t),rx,rz,'Breeches',w))
    for t,rx,rz,mat,w in [(.10,.061,.054,'Breeches',blend(th,sh,.80)),(.22,.061,.057,'Boots',rigid(sh)),(.45,.068,.058,'Boots',rigid(sh)),(.80,.050,.047,'Boots',rigid(sh)),(1,.048,.047,'Boots',blend(sh,fo,.6))]:
        rings.append((lerp(knee,ankle,t),rx,rz,mat,w))
    loft(rings,12)
    ellipsoid(plus(ankle,(.052,-.035,0)),(.113,.053,.061),'Boots',rigid(fo),12,7)
    ellipsoid(plus(ankle,(.064,-.070,0)),(.113,.014,.063),'Leather',rigid(fo),12,6)
    ua,fa,ha='UpperArm_'+name,'Forearm_'+name,'Hand_'+name
    shoulder,elbow,_=bones[ua];_,wrist,_=bones[fa]
    rings=[]
    for t,rx,rz,w in [(-.10,.066,.071,blend('Spine',ua,.55)),(.13,.072,.070,rigid(ua)),(.45,.064,.061,rigid(ua)),(.84,.047,.048,rigid(ua)),(1,.046,.046,blend(ua,fa,.55))]:
        rings.append((lerp(shoulder,elbow,t),rx,rz,'Silk',w))
    for t,rx,rz,mat,w in [(.14,.047,.047,'SilkAccent',blend(ua,fa,.8)),(.36,.050,.048,'Silk',rigid(fa)),(.72,.039,.037,'Silk',rigid(fa)),(.90,.033,.033,'Boots',rigid(fa)),(1,.033,.033,'Boots',blend(fa,ha,.5))]:
        rings.append((lerp(elbow,wrist,t),rx,rz,mat,w))
    loft(rings,10)
    ellipsoid(plus(wrist,(.015,-.048,0)),(.042,.064,.038),'Boots',rigid(ha),10,7,-.20)
    ellipsoid(plus(wrist,(.034,-.018,-.028*side)),(.025,.034,.024),'Boots',rigid(ha),8,6)
# Skin mesh + rig
mesh=bpy.data.meshes.new('JockeySkin');mesh.from_pydata(verts,[],faces);mesh.update()
obj=bpy.data.objects.new('JockeySkin',mesh);bpy.context.collection.objects.link(obj)
for m in mats:obj.data.materials.append(m)
for p,mat in zip(obj.data.polygons,face_mats):p.material_index=mat;p.use_smooth=True
# Fix winding for all components for glTF backface culling.
bpy.context.view_layer.objects.active=obj;obj.select_set(True)
bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.select_all(action='SELECT');bpy.ops.mesh.normals_make_consistent(inside=False);bpy.ops.object.mode_set(mode='OBJECT')
rigdata=bpy.data.armatures.new('ITRF Jockey Skeleton');rig=bpy.data.objects.new('JockeyRig',rigdata);bpy.context.collection.objects.link(rig)
bpy.context.view_layer.objects.active=rig;obj.select_set(False);rig.select_set(True);bpy.ops.object.mode_set(mode='EDIT')
for name,(head,tail,parent) in bones.items():
    eb=rigdata.edit_bones.new(name);eb.head=B(head);eb.tail=B(tail)
    if parent:eb.parent=rigdata.edit_bones[parent]
bpy.ops.object.mode_set(mode='OBJECT')
obj.parent=rig;mod=obj.modifiers.new('Skin','ARMATURE');mod.object=rig
groups={name:obj.vertex_groups.new(name=name) for name in bones}
for i,w in enumerate(weights):
    for name,val in w.items():
        if val>0:groups[name].add([i],val,'REPLACE')
# No external assets. Keep editable source via this script, and export compact web asset.
bpy.ops.object.select_all(action='DESELECT');rig.select_set(True);obj.select_set(True);bpy.context.view_layer.objects.active=rig
os.makedirs(os.path.join(dirpath,'work'),exist_ok=True)
out=os.path.join(dirpath,'work','jockey-rig.glb')
bpy.ops.export_scene.gltf(filepath=out,export_format='GLB',use_selection=True,export_animations=False,export_yup=True,export_materials='EXPORT')
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(dirpath,'work','jockey-rig.blend'))
print('JOCKEY',len(verts),'vertices',len(faces),'faces',len(bones),'bones',os.path.getsize(out),'bytes')
