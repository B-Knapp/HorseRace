import {NodeIO} from '@gltf-transform/core';
import {ALL_EXTENSIONS} from '@gltf-transform/extensions';
import {weld, simplifyPrimitive, prune, dedup, resample, sparse, meshopt} from '@gltf-transform/functions';
import {MeshoptSimplifier, MeshoptEncoder, MeshoptDecoder} from 'meshoptimizer';
import sharp from 'sharp';
const input=process.argv[2],output=process.argv[3];
if(!input||!output)throw Error('Usage: node tools/optimize-akhal.mjs SOURCE.glb OUTPUT.glb');
await Promise.all([MeshoptSimplifier.ready,MeshoptEncoder.ready,MeshoptDecoder.ready]);
const encoder={...MeshoptEncoder,encodeGltfBuffer:(s,c,z,m)=>MeshoptEncoder.encodeGltfBuffer(s,c,z,m,0)};
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.encoder':encoder,'meshopt.decoder':MeshoptDecoder});
const doc=await io.read(input);
for(const mesh of doc.getRoot().listMeshes())for(const prim of mesh.listPrimitives()){
 if(mesh.getName().startsWith('Akhal_Teke_Horse')){
  prim.setAttribute('TEXCOORD_0',prim.getAttribute('TEXCOORD_2'));
  for(const semantic of ['TEXCOORD_1','TEXCOORD_2','COLOR_1','COLOR_2','COLOR_3','COLOR_4'])prim.setAttribute(semantic,null);
  const mat=prim.getMaterial();mat.getBaseColorTextureInfo().setTexCoord(0);mat.getNormalTextureInfo().setTexCoord(0);mat.getMetallicRoughnessTextureInfo().setTexCoord(0);
 }
}
await doc.transform(weld({}),dedup());
for(const mesh of doc.getRoot().listMeshes())for(const prim of mesh.listPrimitives()){
 const name=mesh.getName(),before=prim.getIndices().getCount()/3;
 const ratio=name.startsWith('Akhal_Teke_Horse')?.34:name.includes('Eye_')?.035:name.includes('Tongue')?.24:1;
 if(ratio<1)simplifyPrimitive(prim,{simplifier:MeshoptSimplifier,ratio,error:.004,lockBorder:true});
 console.log(name,before,'=>',prim.getIndices().getCount()/3);
}
for(const tex of doc.getRoot().listTextures()){
 const n=tex.getName(),isBody=/Akhal_Teke/.test(n),isNormal=/Normal/.test(n),isHair=/Hair/.test(n),max=isBody?2048:isHair?1024:512;
 const im=sharp(tex.getImage()).resize(max,max,{fit:'inside',withoutEnlargement:true});
 const buf=tex.getMimeType()==='image/png'?await im.png({compressionLevel:9,palette:true,quality:90}).toBuffer():await im.jpeg({quality:isNormal?80:78,chromaSubsampling:isNormal?'4:4:4':'4:2:0',mozjpeg:true}).toBuffer();
 tex.setImage(buf);
 console.log(n,'=>',buf.length);
}
await doc.transform(resample(),dedup(),prune({keepAttributes:true}),sparse({ratio:.25}),
 meshopt({encoder,level:'medium',quantizePosition:15,quantizeNormal:10,quantizeTexcoord:14,quantizeWeight:12}));
await io.write(output,doc);console.log('Written',output);
