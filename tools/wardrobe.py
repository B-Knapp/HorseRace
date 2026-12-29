"""Create fitted Blender masters and export single-slot glTF wardrobe pieces.
Run with Python and Blender 4.3+ on PATH. See WARDROBE-ASSETS.md.
"""
import argparse
import gzip
import json
import shutil
import struct
import subprocess
import sys
import tempfile
from pathlib import Path

SOURCE = Path(__file__).resolve().parents[1] / "assets/equipped-jockeys"
DONORS = dict(torso="JockeyTunic", legs="FittedBreeches", feet="FittedBoots", hands="JockeyGloves")
SOCKETS = dict(headwear="head", face="head", neck="neck_01", back="neck_01",
               waist="spine_01", accessory="spine_03")


def equipped(shape):
    model = json.loads((SOURCE / "manifest.json").read_text())["models"][shape]
    raw = gzip.decompress(b"".join((SOURCE / part).read_bytes() for part in model["parts"]))
    if len(raw) != model["bytes"]:
        raise ValueError("Incomplete equipped jockey")
    return raw


def neutral(name, color):
    mat = bpy.data.materials.new(name)
    mat.diffuse_color = (*color, 1)
    mat.roughness = .64
    return mat


def template(shape, folder):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    with tempfile.TemporaryDirectory() as tmp:
        src = Path(tmp) / f"{shape}.glb"
        src.write_bytes(equipped(shape))
        bpy.ops.import_scene.gltf(filepath=str(src), bone_heuristic="BLENDER")
    scene = bpy.context.scene
    scene["wardrobeShape"] = shape
    rig = scene.objects["RaceJockey"]
    rig.data.display_type = "STICK"
    rig.show_in_front = False
    # The race body has no hidden torso/leg skin. Keep its fitted layers as
    # independent, poseable proxies so every replacement has a weight donor.
    jersey = neutral("Base jersey", (.27, .30, .34))
    piping = neutral("Base piping", (.66, .68, .7))
    leather = neutral("Base leather", (.045, .052, .061))
    for slot, name in DONORS.items():
        obj = scene.objects[name]
        obj["wardrobeRegion"] = slot
        obj.data.materials[0] = leather if slot in ("feet", "hands") else jersey
        if slot == "torso":
            obj.data.materials[1] = piping
    for name in ("RaceHelmet", "RaceGoggles"):
        scene.objects[name].hide_set(True)
        scene.objects[name].hide_render = True
    # Hidden editable sample. Keeping its mesh independent protects the donor.
    sample = scene.objects["JockeyTunic"].copy()
    sample.data = sample.data.copy()
    sample.name = sample.data.name = "SampleTop"
    sample.data.materials[0] = neutral("WardrobePrimary", (.22, .29, .36))
    sample.data.materials[1] = neutral("WardrobeAccent", (.87, .79, .58))
    scene.collection.objects.link(sample)
    bpy.ops.object.select_all(action="DESELECT")
    sample.hide_set(True)
    sample.hide_render = True
    for area in bpy.context.screen.areas:
        if area.type == "VIEW_3D":
            view = area.spaces.active
            view.region_3d.view_location = (0, 0, .85)
            view.region_3d.view_distance = 2.8
            view.shading.color_type = "MATERIAL"
    bpy.ops.file.pack_all()
    bpy.ops.wm.save_as_mainfile(filepath=str(folder / f"{shape}.blend"), compress=True)


def transfer(obj, donor, rig):
    """Interpolate source weights on the closest triangle of the matching layer."""
    from mathutils.bvhtree import BVHTree
    from mathutils.interpolate import poly_3d_calc
    mesh = donor.data
    mesh.calc_loop_triangles()
    points = [donor.matrix_world @ v.co for v in mesh.vertices]
    triangles = [tuple(t.vertices) for t in mesh.loop_triangles]
    tree = BVHTree.FromPolygons(points, triangles, all_triangles=True)
    obj.vertex_groups.clear()
    groups = {b.name: obj.vertex_groups.new(name=b.name) for b in rig.data.bones}
    for vertex in obj.data.vertices:
        point, _, index, _ = tree.find_nearest(vertex.co)
        tri = triangles[index]
        weights = {}
        for i, amount in zip(tri, poly_3d_calc([points[i] for i in tri], point)):
            for assignment in mesh.vertices[i].groups:
                name = donor.vertex_groups[assignment.group].name
                if name in groups:
                    weights[name] = weights.get(name, 0) + amount * assignment.weight
        best = sorted(((w, n) for n, w in weights.items() if w > 0), reverse=True)[:4]
        total = sum(w for w, n in best)
        if not total:
            raise ValueError(f"Missing donor weights at vertex {vertex.index}")
        for w, name in best:
            groups[name].add([vertex.index], w / total, "REPLACE")


def unpack(glb):
    size, = struct.unpack_from("<I", glb, 12)
    return json.loads(glb[20:20 + size]), glb[20 + size:]


def bindings(doc, chunk):
    skin, = doc["skins"]
    a = doc["accessors"][skin["inverseBindMatrices"]]
    view = doc["bufferViews"][a["bufferView"]]
    offset = 8 + view.get("byteOffset", 0) + a.get("byteOffset", 0)
    return [(doc["nodes"][joint]["name"], struct.unpack_from("<16f", chunk, offset + i * 64))
            for i, joint in enumerate(skin["joints"])]


def validate(glb, shape, slot):
    doc, chunk = unpack(glb)
    expected = bindings(*unpack(equipped(shape)))
    actual = bindings(doc, chunk)
    if len(actual) != len(expected) or any(
        a != b or max(abs(x-y) for x, y in zip(m, n)) > .0001
        for (a, m), (b, n) in zip(actual, expected)
    ):
        raise ValueError("Joint order or bind pose differs from equipped jockey")
    mesh, = doc["meshes"]
    for part in mesh["primitives"]:
        if not {"JOINTS_0", "WEIGHTS_0"} <= part["attributes"].keys():
            raise ValueError("Missing skin weights")
    # Store a single file-level tag even when glTF splits a garment by material.
    doc["extras"] = {"wardrobeShape": shape, "wardrobeSlot": slot}
    text = json.dumps(doc, separators=(",", ":")).encode()
    text += b" " * (-len(text) % 4)
    return struct.pack("<4sIII4s", b"glTF", 2, 20 + len(text) + len(chunk),
                       len(text), b"JSON") + text + chunk


def export(args):
    from mathutils import Matrix
    bpy.ops.wm.open_mainfile(filepath=str(args.master), use_scripts=False)
    scene = bpy.context.scene
    shape = scene["wardrobeShape"]
    rig, obj = scene.objects["RaceJockey"], scene.objects[args.object]
    if obj.type != "MESH" or obj.name in DONORS.values():
        raise ValueError("Use a new mesh or duplicate the donor garment first")
    if obj.data.shape_keys or any(m.type != "ARMATURE" for m in obj.modifiers):
        raise ValueError("Bake shape keys and apply non-armature modifiers before export")
    if bpy.context.object and bpy.context.object.mode != "OBJECT":
        bpy.ops.object.mode_set(mode="OBJECT")
    rig.data.pose_position = "REST"
    bpy.context.view_layer.update()
    obj.data = obj.data.copy()
    obj.data.transform(obj.matrix_world)
    obj.parent = rig
    obj.parent_type = "OBJECT"
    obj.matrix_parent_inverse = obj.matrix_basis = Matrix.Identity(4)
    obj.modifiers.clear()
    obj.modifiers.new("Race skin", "ARMATURE").object = rig
    if args.keep_weights:
        bone_ids = {v.index for v in obj.vertex_groups if v.name in rig.data.bones}
        if any(not any(a.group in bone_ids and a.weight > 0 for a in v.groups)
               for v in obj.data.vertices):
            raise ValueError("Unweighted vertex. Paint weights or omit --keep-weights")
    elif args.bone or args.slot in SOCKETS:
        bone = args.bone or SOCKETS[args.slot]
        if bone not in rig.data.bones:
            raise ValueError(f"Unknown joint {bone}")
        obj.vertex_groups.clear()
        obj.vertex_groups.new(name=bone).add(list(range(len(obj.data.vertices))), 1, "REPLACE")
    else:
        transfer(obj, scene.objects[DONORS[args.slot]], rig)
    obj["wardrobeShape"], obj["wardrobeSlot"] = shape, args.slot
    bpy.ops.object.select_all(action="DESELECT")
    for item in (rig, obj):
        item.hide_set(False)
        item.hide_render = False
        item.select_set(True)
    with tempfile.TemporaryDirectory() as tmp:
        dest = Path(tmp) / "out.glb"
        bpy.ops.export_scene.gltf(filepath=str(dest), export_format="GLB", use_selection=True,
                                  export_animations=False, export_extras=True, export_skins=True,
                                  export_all_influences=False, export_apply=False)
        raw = validate(dest.read_bytes(), shape, args.slot)
    args.out.parent.mkdir(parents=True, exist_ok=True)
    args.out.write_bytes(raw)
    print(f"{shape}/{args.slot} {args.out} ({len(raw)} bytes)")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    modes = parser.add_subparsers(dest="mode", required=True)
    create = modes.add_parser("templates")
    create.add_argument("folder", type=Path)
    fit = modes.add_parser("export")
    fit.add_argument("master", type=Path)
    fit.add_argument("out", type=Path)
    fit.add_argument("--object", default="SampleTop")
    fit.add_argument("--slot", choices=[*DONORS, *SOCKETS], default="torso")
    weights = fit.add_mutually_exclusive_group()
    weights.add_argument("--keep-weights", action="store_true")
    weights.add_argument("--bone")
    args = parser.parse_args(sys.argv[sys.argv.index("--")+1:] if "bpy" in sys.modules else None)
    if "bpy" not in sys.modules:
        blender = shutil.which("blender")
        if not blender:
            parser.error("Blender required on PATH")
        return subprocess.call([blender, "-b", "--factory-startup", "--disable-autoexec", "-t", "2",
                                "--python-exit-code", "1", "--python", str(Path(__file__).resolve()),
                                "--", *sys.argv[1:]])
    if args.mode == "templates":
        folder = args.folder.resolve()
        folder.mkdir(exist_ok=True, parents=True)
        if any((folder / f"{shape}.blend").exists() for shape in ("male", "female")):
            raise FileExistsError("Choose a fresh folder to protect existing masters")
        for shape in ("male", "female"):
            template(shape, folder)
    else:
        if args.out.suffix.lower() != ".glb":
            parser.error("Use a .glb destination")
        args.master, args.out = args.master.resolve(), args.out.resolve()
        export(args)


if __name__ == "__main__":
    if "bpy" in sys.modules:
        import bpy
        main()
    else:
        sys.exit(main())
