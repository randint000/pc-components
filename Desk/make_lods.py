"""Derive public RTX 5090 LOD files from the editable inspection scene."""
import argparse
from pathlib import Path
import sys

import bpy

INTERNAL = ("Main PCB and power stages",)
ROTORS = ("Fan 1 / rotation pivot", "Fan 2 / rotation pivot")
CONNECTOR = ("12V-2x6","Latch keeper")
REALTIME_DROP = ("Cast frame screw","Fan 1 / hub seam","Fan 2 / hub seam",
                 "Inlet lip cut bevel","Diamond-cut outer rim","Side relief",
                 "centre cap","Power stage thermal pad","Compliant VRAM thermal pad",
                 "Mezzanine","Display flex","Ancillary","Shielded display flex",
                 "GPU contact boss","Tension mount","Spring bracket screw",
                 "Rear shield fastener","Bracket screw","terminal spring",
                 "sense terminal","spring","shell fold")


def geometry(scene):
    studio = set(bpy.data.collections["Studio"].all_objects)
    return [obj for obj in scene.objects if obj.type in {"MESH","FONT","CURVE"} and obj not in studio]


def triangles(objects):
    graph = bpy.context.evaluated_depsgraph_get()
    count = 0
    for obj in objects:
        evaluated = obj.evaluated_get(graph)
        mesh = evaluated.to_mesh()
        if mesh:
            mesh.calc_loop_triangles()
            count += len(mesh.loop_triangles)
            evaluated.to_mesh_clear()
    return count


def save(path):
    bpy.context.preferences.filepaths.save_version = 0
    bpy.ops.wm.save_as_mainfile(filepath=str(path),compress=True)


def exterior(scene):
    scene.frame_set(1)
    for obj in list(scene.objects):
        if obj.animation_data:
            obj.animation_data_clear()
        if obj.type == "CAMERA" and not obj.name.startswith("01 /"):
            bpy.data.objects.remove(obj,do_unlink=True)
    scene.timeline_markers.clear()
    for group in INTERNAL:
        for obj in list(bpy.data.collections[group].objects):
            if obj.type != "EMPTY" and not obj.name.startswith(CONNECTOR):
                bpy.data.objects.remove(obj,do_unlink=True)
    for obj in list(scene.objects):
        if obj.name.startswith(("Compliant VRAM thermal pad","Power stage thermal pad","GPU contact boss",
                                "Display flex","Mezzanine","Shielded display flex connector")):
            bpy.data.objects.remove(obj,do_unlink=True)


def select_only(objects):
    bpy.ops.object.select_all(action="DESELECT")
    for obj in objects:
        obj.select_set(True)
    bpy.context.view_layer.objects.active = objects[0]


def consolidate(objects, name, ratio, rotor=None):
    select_only(objects)
    bpy.ops.object.convert(target="MESH")
    objects = list(bpy.context.selected_objects)
    for obj in objects:
        if obj.parent is not None:
            world = obj.matrix_world.copy()
            obj.parent = None
            obj.matrix_world = world
    bpy.context.view_layer.objects.active = objects[0]
    if objects[0].data.users > 1:
        objects[0].data = objects[0].data.copy()
    bpy.ops.object.join()
    result = bpy.context.view_layer.objects.active
    result.name = name
    if rotor:
        world = result.matrix_world.copy()
        result.parent = rotor
        result.matrix_world = world
    if result.data.users > 1:
        result.data = result.data.copy()
    decimate = result.modifiers.new("Real-time simplification", "DECIMATE")
    decimate.ratio = ratio
    bpy.ops.object.modifier_apply(modifier=decimate.name)
    return result


def realtime(scene):
    # Retain the outside face of the radiators and alternate fins for the real-time mesh.
    for obj in list(geometry(scene)):
        label = obj.name.lower()
        fine = any(word.lower() in label for word in REALTIME_DROP)
        fin = "/ folded fin " in label and int(label.rsplit(" ",1)[1]) % 2 == 0
        if fine or fin:
            bpy.data.objects.remove(obj,do_unlink=True)
    rotors = [scene.objects[label] for label in ROTORS]
    for index, rotor in enumerate(rotors,1):
        world = rotor.matrix_world.copy()
        rotor.parent = None
        rotor.matrix_world = world
        consolidate(list(rotor.children),f"Impeller {index}",.30,rotor)
    statics = [obj for obj in geometry(scene) if obj.parent not in rotors]
    consolidate(statics,"Card housing, cooling and connectors",.24)
    for obj in list(scene.objects):
        if obj.type == "EMPTY" and obj not in rotors and not obj.children:
            bpy.data.objects.remove(obj,do_unlink=True)


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("source",type=Path)
    parser.add_argument("destination",type=Path)
    args = parser.parse_args(sys.argv[sys.argv.index("--")+1:])
    destination = args.destination.resolve()
    destination.mkdir(parents=True,exist_ok=True)
    bpy.ops.wm.open_mainfile(filepath=str(args.source.resolve()))
    scene = bpy.context.scene
    prefix = "0001 RTX 5090 Founders Edition"
    counts = []
    for level in range(3):
        label = f"LOD{level}"
        if level == 1:
            exterior(scene)
        elif level == 2:
            realtime(scene)
        scene["Level of detail"] = level
        notes = bpy.data.texts["About this graphics card"]
        if level == 1:
            notes.clear()
            notes.write("LOD 1: detailed external geometry for close-up rendering. The fan pivots rotate around local Z in the source asset. See the catalogue for reference links.")
        if level == 2:
            notes.clear()
            notes.write("LOD 2: simplified exterior for real-time use. The two independent fan pivots are preserved. See the catalogue for reference links.")
        objects = geometry(scene)
        count = triangles(objects)
        counts.append(count)
        print(label,len(objects),"geometry objects,",count,"triangles",flush=True)
        save(destination/f"{prefix} - {label}.blend")
        if level == 2:
            select_only(objects + [scene.objects[name] for name in ROTORS])
            bpy.ops.export_scene.gltf(filepath=str(destination/f"{prefix} - {label}.glb"),
                                      use_selection=True,export_animations=False)
    assert counts[0] > counts[1] > counts[2] > 0, counts


if __name__ == "__main__":
    main()
