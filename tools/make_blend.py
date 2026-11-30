"""Builds Zharkent_Mosque_3D.blend from the exported GLB: imports the model, adds sun, sky, ground and a
9:16 camera (1080x1920, 30 fps) so it can be re-rendered in Cycles/Eevee."""
import bpy, math, sys
glb, out = sys.argv[-2], sys.argv[-1]
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=glb)
sc = bpy.context.scene
# roof underside shares the cover's surface in three.js (back-face material); offset it below the cover for Cycles
for o in list(bpy.data.objects):
    if o.type == 'MESH' and any(ms.material and ms.material.name.startswith('RoofUnderside') for ms in o.material_slots):
        o.location.z -= 0.06
sc.render.resolution_x, sc.render.resolution_y, sc.render.fps = 1080, 1920, 30
sc.render.engine = 'CYCLES'; sc.cycles.samples = 128; sc.cycles.use_denoising = True
sc.frame_start, sc.frame_end = 1, 1800
# ground
bpy.ops.mesh.primitive_plane_add(size=600, location=(0, 0, 0)); g = bpy.context.object; g.name = 'Ground'
m = bpy.data.materials.new('GroundMat'); m.use_nodes = True
m.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (0.32, 0.30, 0.22, 1); g.data.materials.append(m)
# sun + sky
bpy.ops.object.light_add(type='SUN', location=(0, 0, 50)); sun = bpy.context.object; sun.name = 'Sun'
sun.data.energy = 4.0; sun.rotation_euler = (math.radians(52), 0, math.radians(143)); sun.data.angle = math.radians(1.5)
w = bpy.data.worlds.new('Sky'); sc.world = w; w.use_nodes = True
nt = w.node_tree; sky = nt.nodes.new('ShaderNodeTexSky')
nt.links.new(sky.outputs[0], nt.nodes['Background'].inputs[0]); nt.nodes['Background'].inputs[1].default_value = 0.6
# camera (glTF is Y-up; importer converts to Blender Z-up: three (x,y,z) -> blender (x,-z,y))
bpy.ops.object.camera_add(location=(62, -70, 30)); cam = bpy.context.object; cam.name = 'Camera_9x16'
cam.data.lens = 35; sc.camera = cam
tgt = bpy.data.objects.new('CamTarget', None); tgt.location = (2, 0, 7); sc.collection.objects.link(tgt)
c = cam.constraints.new('TRACK_TO'); c.target = tgt; c.track_axis = 'TRACK_NEGATIVE_Z'; c.up_axis = 'UP_Y'
bpy.ops.wm.save_as_mainfile(filepath=out, compress=True)
print('saved', out, len(bpy.data.objects), 'objects')
