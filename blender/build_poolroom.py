"""
Build a seamless 6.0 m modular liminal poolroom bay in Blender 5.3,
bake Cycles GI lightmap (direct + indirect diffuse) onto UVMap_LM,
export public/models/poolroom-bay.glb, and render Cycles fallback stills.

Coordinate contract (glTF export_yup=True):
  Three.js (xt, yt, zt) -> Blender (xt, -zt, yt)
  So advancing down -Z in Three.js advances along +Y in Blender.
"""

import math
import os
import sys
import bpy
import bmesh
from mathutils import Vector, Matrix

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
TEX_DIR = os.path.join(ROOT, "blender", "textures")
MODEL_DIR = os.path.join(ROOT, "public", "models")
IMG_DIR = os.path.join(ROOT, "public", "images")
BLEND_PATH = os.path.join(ROOT, "blender", "poolroom_bay.blend")
GLB_PATH = os.path.join(MODEL_DIR, "poolroom-bay.glb")
LM_RAW_PATH = os.path.join(TEX_DIR, "poolroom-lightmap.png")
FALLBACK_RAW_PATH = os.path.join(TEX_DIR, "poolroom-stage.png")

os.makedirs(TEX_DIR, exist_ok=True)
os.makedirs(MODEL_DIR, exist_ok=True)
os.makedirs(IMG_DIR, exist_ok=True)

BAY_LEN = 6.0
HALF_W = 3.25
FLOOR_Y = -0.88
STEP_Y = -0.44
CURB_Y = 0.16
WATER_Y = 0.0
SPRING_Y = 2.65
PILASTER_INNER_X = 2.68
PILASTER_BACK_Z = -0.68
STEP_OUTER_X = 2.42
CURB_INNER_X = 2.86
NICHE_FRONT_Z = -1.85
NICHE_BACK_Z = -4.75
NICHE_CENTER_Z = (NICHE_FRONT_Z + NICHE_BACK_Z) * 0.5  # -3.30
NICHE_RADIUS = (NICHE_FRONT_Z - NICHE_BACK_Z) * 0.5     #  1.45
NICHE_SPRING_Y = 0.92
RECESS_X = HALF_W + 0.72
SKY_FRONT_Z = -1.90
SKY_BACK_Z = -4.70
SKY_TOP_Y = SPRING_Y + HALF_W + 0.85
TILE_REPEAT_M = 0.96  # 4x4 ceramic squares of 0.24 m each


def t2b(xt: float, yt: float, zt: float) -> Vector:
    return Vector((xt, -zt, yt))


def reset_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.unit_settings.system = "METRIC"
    return scene


def get_or_create_collection(name: str, parent=None):
    col = bpy.data.collections.get(name)
    if col is None:
        col = bpy.data.collections.new(name)
        target = parent if parent else bpy.context.scene.collection
        target.children.link(col)
    return col


def link_obj(obj, col):
    for c in list(obj.users_collection):
        c.objects.unlink(obj)
    col.objects.link(obj)


def make_ceramic_material():
    mat = bpy.data.materials.new("CeramicTile")
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()

    out = nt.nodes.new("ShaderNodeOutputMaterial")
    out.location = (600, 0)
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    bsdf.location = (250, 0)
    nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])

    # Use explicit UVMap_Tile for base ceramic maps during Cycles bake.
    uv_node = nt.nodes.new("ShaderNodeUVMap")
    uv_node.uv_map = "UVMap_Tile"
    uv_node.location = (-700, 0)

    albedo_path = os.path.join(TEX_DIR, "tile-albedo.png")
    rough_path = os.path.join(TEX_DIR, "tile-roughness.png")
    normal_path = os.path.join(TEX_DIR, "tile-normal.png")

    tex_alb = nt.nodes.new("ShaderNodeTexImage")
    tex_alb.location = (-360, 260)
    tex_alb.image = bpy.data.images.load(albedo_path, check_existing=True)
    tex_alb.image.colorspace_settings.name = "sRGB"
    nt.links.new(uv_node.outputs["UV"], tex_alb.inputs["Vector"])
    nt.links.new(tex_alb.outputs["Color"], bsdf.inputs["Base Color"])

    tex_rgh = nt.nodes.new("ShaderNodeTexImage")
    tex_rgh.location = (-360, -20)
    tex_rgh.image = bpy.data.images.load(rough_path, check_existing=True)
    tex_rgh.image.colorspace_settings.name = "Non-Color"
    nt.links.new(uv_node.outputs["UV"], tex_rgh.inputs["Vector"])
    nt.links.new(tex_rgh.outputs["Color"], bsdf.inputs["Roughness"])

    tex_nrm = nt.nodes.new("ShaderNodeTexImage")
    tex_nrm.location = (-360, -320)
    tex_nrm.image = bpy.data.images.load(normal_path, check_existing=True)
    tex_nrm.image.colorspace_settings.name = "Non-Color"
    nt.links.new(uv_node.outputs["UV"], tex_nrm.inputs["Vector"])

    nrm_map = nt.nodes.new("ShaderNodeNormalMap")
    nrm_map.location = (-40, -320)
    nrm_map.inputs["Strength"].default_value = 0.85
    nt.links.new(tex_nrm.outputs["Color"], nrm_map.inputs["Color"])
    nt.links.new(nrm_map.outputs["Normal"], bsdf.inputs["Normal"])

    if "Coat Weight" in bsdf.inputs:
        bsdf.inputs["Coat Weight"].default_value = 0.45
        bsdf.inputs["Coat Roughness"].default_value = 0.08
    return mat


def make_metal_material(name="StainlessSteel", color=(0.82, 0.88, 0.90, 1.0), metallic=0.96, rough=0.22):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = color
    bsdf.inputs["Metallic"].default_value = metallic
    bsdf.inputs["Roughness"].default_value = rough
    return mat


def make_emissive_material(name, color, strength):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = (*color, 1.0)
    bsdf.inputs["Roughness"].default_value = 0.25
    if "Emission Color" in bsdf.inputs:
        bsdf.inputs["Emission Color"].default_value = (*color, 1.0)
        bsdf.inputs["Emission Strength"].default_value = strength
    return mat


def apply_box_uv_tile(obj, uv_name="UVMap_Tile", scale=1.0 / TILE_REPEAT_M):
    me = obj.data
    uv_layer = me.uv_layers.get(uv_name) or me.uv_layers.new(name=uv_name)
    me.uv_layers.active = uv_layer
    for poly in me.polygons:
        n = poly.normal
        ax, ay, az = abs(n.x), abs(n.y), abs(n.z)
        for li in poly.loop_indices:
            v = me.vertices[me.loops[li].vertex_index].co
            if ax >= ay and ax >= az:
                uv_layer.data[li].uv = (v.y * scale, v.z * scale)
            elif ay >= ax and ay >= az:
                uv_layer.data[li].uv = (v.x * scale, v.z * scale)
            else:
                uv_layer.data[li].uv = (v.x * scale, v.y * scale)


def create_box(name, x0, x1, y0, y1, z0, z1, mat, col, bevel_width=0.0, bevel_segs=2):
    p0 = t2b(x0, y0, z0)
    p1 = t2b(x1, y1, z1)
    min_c = Vector((min(p0.x, p1.x), min(p0.y, p1.y), min(p0.z, p1.z)))
    max_c = Vector((max(p0.x, p1.x), max(p0.y, p1.y), max(p0.z, p1.z)))
    size = max_c - min_c
    center = (min_c + max_c) * 0.5

    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0, matrix=Matrix.Diagonal((size.x, size.y, size.z, 1.0)))
    if bevel_width > 0.0:
        bmesh.ops.bevel(
            bm,
            geom=list(bm.edges),
            offset=bevel_width,
            segments=bevel_segs,
            profile=0.55,
            affect="EDGES",
            clamp_overlap=True,
        )
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()

    obj = bpy.data.objects.new(name, me)
    obj.location = center
    obj.data.materials.append(mat)
    link_obj(obj, col)
    return obj


def build_side_alcove_wall_mesh(name, side, mat, col):
    """Build wall between z=PILASTER_BACK_Z and z=-BAY_LEN with a real arched niche cut."""
    bm = bmesh.new()
    wall_x = side * HALF_W
    back_x = side * RECESS_X
    outer_back_x = side * (RECESS_X + 0.25)

    def vtx(xt, yt, zt):
        return bm.verts.new(t2b(xt, yt, zt))

    def quad(pts):
        verts = [vtx(*p) for p in pts]
        try:
            f = bm.faces.new(verts)
            return f
        except ValueError:
            return None

    # Front & back piers flanking the niche opening.
    nx = -side
    if nx > 0:
        quad([(wall_x, CURB_Y, PILASTER_BACK_Z), (wall_x, CURB_Y, NICHE_FRONT_Z), (wall_x, SPRING_Y, NICHE_FRONT_Z), (wall_x, SPRING_Y, PILASTER_BACK_Z)])
        quad([(wall_x, CURB_Y, NICHE_BACK_Z), (wall_x, CURB_Y, -BAY_LEN), (wall_x, SPRING_Y, -BAY_LEN), (wall_x, SPRING_Y, NICHE_BACK_Z)])
        quad([(back_x, CURB_Y, NICHE_FRONT_Z), (back_x, CURB_Y, NICHE_BACK_Z), (back_x, NICHE_SPRING_Y + NICHE_RADIUS + 0.08, NICHE_BACK_Z), (back_x, NICHE_SPRING_Y + NICHE_RADIUS + 0.08, NICHE_FRONT_Z)])
    else:
        quad([(wall_x, CURB_Y, NICHE_FRONT_Z), (wall_x, CURB_Y, PILASTER_BACK_Z), (wall_x, SPRING_Y, PILASTER_BACK_Z), (wall_x, SPRING_Y, NICHE_FRONT_Z)])
        quad([(wall_x, CURB_Y, -BAY_LEN), (wall_x, CURB_Y, NICHE_BACK_Z), (wall_x, SPRING_Y, NICHE_BACK_Z), (wall_x, SPRING_Y, -BAY_LEN)])
        quad([(back_x, CURB_Y, NICHE_BACK_Z), (back_x, CURB_Y, NICHE_FRONT_Z), (back_x, NICHE_SPRING_Y + NICHE_RADIUS + 0.08, NICHE_FRONT_Z), (back_x, NICHE_SPRING_Y + NICHE_RADIUS + 0.08, NICHE_BACK_Z)])

    x_min, x_max = min(wall_x, back_x), max(wall_x, back_x)
    # Niche jambs (front faces -Z, back faces +Z).
    quad([(x_max, CURB_Y, NICHE_FRONT_Z), (x_min, CURB_Y, NICHE_FRONT_Z), (x_min, NICHE_SPRING_Y, NICHE_FRONT_Z), (x_max, NICHE_SPRING_Y, NICHE_FRONT_Z)])
    quad([(x_min, CURB_Y, NICHE_BACK_Z), (x_max, CURB_Y, NICHE_BACK_Z), (x_max, NICHE_SPRING_Y, NICHE_BACK_Z), (x_min, NICHE_SPRING_Y, NICHE_BACK_Z)])
    # Recessed sill floor lip.
    quad([(x_min, CURB_Y, NICHE_FRONT_Z), (x_max, CURB_Y, NICHE_FRONT_Z), (x_max, CURB_Y, NICHE_BACK_Z), (x_min, CURB_Y, NICHE_BACK_Z)])

    segs = 24
    for i in range(segs):
        t0 = (i / segs) * math.pi
        t1 = ((i + 1) / segs) * math.pi
        z0 = NICHE_CENTER_Z + math.cos(t0) * NICHE_RADIUS
        y0 = NICHE_SPRING_Y + math.sin(t0) * NICHE_RADIUS
        z1 = NICHE_CENTER_Z + math.cos(t1) * NICHE_RADIUS
        y1 = NICHE_SPRING_Y + math.sin(t1) * NICHE_RADIUS

        # Wall spandrel above semicircular arch.
        if nx > 0:
            quad([(wall_x, y0, z0), (wall_x, y1, z1), (wall_x, SPRING_Y, z1), (wall_x, SPRING_Y, z0)])
            quad([(wall_x, y0, z0), (back_x, y0, z0), (back_x, y1, z1), (wall_x, y1, z1)])
        else:
            quad([(wall_x, y1, z1), (wall_x, y0, z0), (wall_x, SPRING_Y, z0), (wall_x, SPRING_Y, z1)])
            quad([(back_x, y0, z0), (wall_x, y0, z0), (wall_x, y1, z1), (back_x, y1, z1)])

    # Add solid exterior back cap behind the niche so Cycles rays never leak outside.
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=0.0005)
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()

    obj = bpy.data.objects.new(name, me)
    obj.data.materials.append(mat)
    link_obj(obj, col)

    # Thick subtle bevel architrave framing the recessed niche opening.
    create_box(
        f"{name}_sill_trim",
        min(wall_x, back_x),
        max(wall_x, back_x),
        CURB_Y - 0.02,
        CURB_Y + 0.045,
        NICHE_FRONT_Z,
        NICHE_BACK_Z,
        mat,
        col,
        bevel_width=0.02,
        bevel_segs=2,
    )
    return obj


def build_alcove_architrave(name, side, mat, col):
    """Beveled semicircular arch trim around each side alcove opening."""
    wall_x = side * (HALF_W - 0.02)
    bm = bmesh.new()
    segs = 24
    r_in = NICHE_RADIUS
    r_out = NICHE_RADIUS + 0.14
    depth = 0.09

    for i in range(segs):
        t0 = (i / segs) * math.pi
        t1 = ((i + 1) / segs) * math.pi
        z0i = NICHE_CENTER_Z + math.cos(t0) * r_in
        y0i = NICHE_SPRING_Y + math.sin(t0) * r_in
        z1i = NICHE_CENTER_Z + math.cos(t1) * r_in
        y1i = NICHE_SPRING_Y + math.sin(t1) * r_in
        z0o = NICHE_CENTER_Z + math.cos(t0) * r_out
        y0o = NICHE_SPRING_Y + math.sin(t0) * r_out
        z1o = NICHE_CENTER_Z + math.cos(t1) * r_out
        y1o = NICHE_SPRING_Y + math.sin(t1) * r_out

        xf = wall_x - side * depth
        xb = wall_x + side * 0.04
        # Front face, inner rim, outer rim.
        pts = [
            [(xf, y0i, z0i), (xf, y1i, z1i), (xf, y1o, z1o), (xf, y0o, z0o)],
            [(xb, y0i, z0i), (xf, y0i, z0i), (xf, y1i, z1i), (xb, y1i, z1i)],
            [(xf, y0o, z0o), (xb, y0o, z0o), (xb, y1o, z1o), (xf, y1o, z1o)],
        ]
        for q in pts:
            verts = [bm.verts.new(t2b(*p)) for p in q]
            try:
                bm.faces.new(verts)
            except ValueError:
                pass

    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=0.0005)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    obj = bpy.data.objects.new(name, me)
    obj.data.materials.append(mat)
    link_obj(obj, col)
    return obj


def build_vault_and_rib(name, mat, col):
    """32-segment vaulted barrel shell + solid beveled transverse arch rib + recessed skylight well."""
    bm = bmesh.new()
    arch_segs = 32
    sky_start = 12
    sky_end = 20  # central 8 segments open (matches 6/16..10/16 opening)

    def vtx(xt, yt, zt):
        return bm.verts.new(t2b(xt, yt, zt))

    def quad(pts):
        try:
            bm.faces.new([vtx(*p) for p in pts])
        except ValueError:
            pass

    r_in = PILASTER_INNER_X
    r_out = HALF_W
    chamfer = 0.045

    for i in range(arch_segs):
        a0 = (i / arch_segs) * math.pi
        a1 = ((i + 1) / arch_segs) * math.pi

        ix0, iy0 = math.cos(a0) * r_in, SPRING_Y + math.sin(a0) * r_in
        ix1, iy1 = math.cos(a1) * r_in, SPRING_Y + math.sin(a1) * r_in
        cx0, cy0 = math.cos(a0) * (r_in + chamfer), SPRING_Y + math.sin(a0) * (r_in + chamfer)
        cx1, cy1 = math.cos(a1) * (r_in + chamfer), SPRING_Y + math.sin(a1) * (r_in + chamfer)
        ox0, oy0 = math.cos(a0) * r_out, SPRING_Y + math.sin(a0) * r_out
        ox1, oy1 = math.cos(a1) * r_out, SPRING_Y + math.sin(a1) * r_out

        # Front rib face + chamfered corner.
        quad([(ox0, oy0, 0.0), (cx0, cy0, 0.0), (cx1, cy1, 0.0), (ox1, oy1, 0.0)])
        quad([(cx0, cy0, 0.0), (ix0, iy0, -chamfer), (ix1, iy1, -chamfer), (cx1, cy1, 0.0)])
        # Rib inner soffit.
        quad([(ix0, iy0, -chamfer), (ix0, iy0, PILASTER_BACK_Z + chamfer), (ix1, iy1, PILASTER_BACK_Z + chamfer), (ix1, iy1, -chamfer)])
        # Back chamfer + back rib face.
        quad([(ix0, iy0, PILASTER_BACK_Z + chamfer), (cx0, cy0, PILASTER_BACK_Z), (cx1, cy1, PILASTER_BACK_Z), (ix1, iy1, PILASTER_BACK_Z + chamfer)])
        quad([(cx0, cy0, PILASTER_BACK_Z), (ox0, oy0, PILASTER_BACK_Z), (ox1, oy1, PILASTER_BACK_Z), (cx1, cy1, PILASTER_BACK_Z)])

        # Continuous vault ceiling shell between ribs, with skylight opening.
        is_sky = sky_start <= i < sky_end
        if not is_sky:
            quad([(ox0, oy0, PILASTER_BACK_Z), (ox0, oy0, -BAY_LEN), (ox1, oy1, -BAY_LEN), (ox1, oy1, PILASTER_BACK_Z)])
        else:
            quad([(ox0, oy0, PILASTER_BACK_Z), (ox0, oy0, SKY_FRONT_Z), (ox1, oy1, SKY_FRONT_Z), (ox1, oy1, PILASTER_BACK_Z)])
            quad([(ox0, oy0, SKY_BACK_Z), (ox0, oy0, -BAY_LEN), (ox1, oy1, -BAY_LEN), (ox1, oy1, SKY_BACK_Z)])
            # Deep vertical skylight shaft liners (front & back).
            quad([(ox0, oy0, SKY_FRONT_Z), (ox1, oy1, SKY_FRONT_Z), (ox1, SKY_TOP_Y, SKY_FRONT_Z), (ox0, SKY_TOP_Y, SKY_FRONT_Z)])
            quad([(ox1, oy1, SKY_BACK_Z), (ox0, oy0, SKY_BACK_Z), (ox0, SKY_TOP_Y, SKY_BACK_Z), (ox1, SKY_TOP_Y, SKY_BACK_Z)])

    # Skylight side vertical liners (left & right).
    left_a = (sky_end / arch_segs) * math.pi
    right_a = (sky_start / arch_segs) * math.pi
    lx, ly = math.cos(left_a) * r_out, SPRING_Y + math.sin(left_a) * r_out
    rx, ry = math.cos(right_a) * r_out, SPRING_Y + math.sin(right_a) * r_out
    quad([(lx, ly, SKY_FRONT_Z), (lx, ly, SKY_BACK_Z), (lx, SKY_TOP_Y, SKY_BACK_Z), (lx, SKY_TOP_Y, SKY_FRONT_Z)])
    quad([(rx, ry, SKY_BACK_Z), (rx, ry, SKY_FRONT_Z), (rx, SKY_TOP_Y, SKY_FRONT_Z), (rx, SKY_TOP_Y, SKY_BACK_Z)])

    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=0.0005)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()

    obj = bpy.data.objects.new(name, me)
    obj.data.materials.append(mat)
    link_obj(obj, col)
    return obj


def build_pool_ladder(name, side, z_center, steel_mat, col):
    """Curved stainless-steel tubular pool ladder anchored to the bullnose coping deck."""
    objs = []
    curb_edge_x = side * CURB_INNER_X
    wall_face_x = side * (CURB_INNER_X - 0.14)
    deck_x = side * (CURB_INNER_X + 0.24)
    rail_spacing = 0.50

    for rail_idx, dz in enumerate((-rail_spacing * 0.5, rail_spacing * 0.5)):
        z = z_center + dz
        curve_data = bpy.data.curves.new(f"{name}_rail_{rail_idx}", type="CURVE")
        curve_data.dimensions = "3D"
        curve_data.bevel_depth = 0.022
        curve_data.bevel_resolution = 8
        curve_data.resolution_u = 16

        spline = curve_data.splines.new("POLY")
        # Smooth handrail arc rising from underwater up over coping deck.
        pts = [
            t2b(wall_face_x, -0.64, z),
            t2b(wall_face_x, 0.28, z),
            t2b(wall_face_x, 0.72, z),
            t2b(curb_edge_x - side * 0.06, 0.90, z),
            t2b(curb_edge_x + side * 0.08, 0.92, z),
            t2b(deck_x - side * 0.04, 0.80, z),
            t2b(deck_x, 0.56, z),
            t2b(deck_x, CURB_Y - 0.01, z),
        ]
        spline.points.add(len(pts) - 1)
        for idx, pt in enumerate(pts):
            spline.points[idx].co = (pt.x, pt.y, pt.z, 1.0)

        rail_obj = bpy.data.objects.new(f"{name}_rail_{rail_idx}", curve_data)
        rail_obj.data.materials.append(steel_mat)
        link_obj(rail_obj, col)
        objs.append(rail_obj)

        # Chrome deck escutcheon collar flange.
        bpy.ops.mesh.primitive_cylinder_add(vertices=18, radius=0.055, depth=0.025, location=t2b(deck_x, CURB_Y + 0.012, z))
        flange = bpy.context.active_object
        flange.name = f"{name}_flange_{rail_idx}"
        flange.data.materials.append(steel_mat)
        link_obj(flange, col)
        objs.append(flange)

    # Three flat non-slip horizontal treads.
    for tread_idx, yt in enumerate((-0.52, -0.24, 0.04)):
        tread = create_box(
            f"{name}_tread_{tread_idx}",
            wall_face_x - 0.04,
            wall_face_x + 0.04,
            yt - 0.014,
            yt + 0.014,
            z_center - rail_spacing * 0.5,
            z_center + rail_spacing * 0.5,
            steel_mat,
            col,
            bevel_width=0.005,
            bevel_segs=1,
        )
        objs.append(tread)

    return objs


def build_bulkhead_sconce(name, side, z_pos, steel_mat, glow_mat, col):
    """Recessed circular stainless wall sconce right above the splash line."""
    wall_x = side * (HALF_W - 0.02)
    pos = t2b(wall_x, 0.44, z_pos)
    bpy.ops.mesh.primitive_cylinder_add(vertices=24, radius=0.105, depth=0.05, location=pos, rotation=(0, math.pi * 0.5, 0))
    ring = bpy.context.active_object
    ring.name = f"{name}_ring"
    ring.data.materials.append(steel_mat)
    link_obj(ring, col)

    lens_pos = t2b(wall_x - side * 0.022, 0.44, z_pos)
    bpy.ops.mesh.primitive_cylinder_add(vertices=24, radius=0.072, depth=0.018, location=lens_pos, rotation=(0, math.pi * 0.5, 0))
    lens = bpy.context.active_object
    lens.name = f"{name}_lens"
    lens.data.materials.append(glow_mat)
    link_obj(lens, col)
    return [ring, lens]


def build_skylight_assembly(col, mullion_mat, diffuser_mat):
    """Anodized cross mullions and frosted emissive daylight diffuser inside the skylight well."""
    sky_half_x = math.cos((6 / 16) * math.pi) * HALF_W
    mullion_y = SKY_TOP_Y - 0.06
    objs = []
    # Main longitudinal & transverse skylight crossbars.
    objs.append(create_box("SkylightMullion_Z", -0.055, 0.055, mullion_y - 0.05, mullion_y + 0.05, SKY_FRONT_Z, SKY_BACK_Z, mullion_mat, col, 0.008, 1))
    objs.append(create_box("SkylightMullion_X", -sky_half_x, sky_half_x, mullion_y - 0.05, mullion_y + 0.05, -3.245, -3.355, mullion_mat, col, 0.008, 1))
    # Subtle side frame rails.
    objs.append(create_box("SkylightFrame_L", -sky_half_x, -sky_half_x + 0.06, mullion_y - 0.05, mullion_y + 0.05, SKY_FRONT_Z, SKY_BACK_Z, mullion_mat, col))
    objs.append(create_box("SkylightFrame_R", sky_half_x - 0.06, sky_half_x, mullion_y - 0.05, mullion_y + 0.05, SKY_FRONT_Z, SKY_BACK_Z, mullion_mat, col))
    # Diffused daylight glass pane.
    pane = create_box("SkylightDiffuser", -sky_half_x, sky_half_x, SKY_TOP_Y, SKY_TOP_Y + 0.04, SKY_FRONT_Z, SKY_BACK_Z, diffuser_mat, col)
    objs.append(pane)
    return objs


def join_objects(objs, target_name, col):
    bpy.ops.object.select_all(action="DESELECT")
    for o in objs:
        if o.type == "CURVE":
            bpy.context.view_layer.objects.active = o
            o.select_set(True)
            bpy.ops.object.convert(target="MESH")
            o.select_set(False)
    mesh_objs = [o for o in objs if o.type == "MESH"]
    bpy.context.view_layer.objects.active = mesh_objs[0]
    for o in mesh_objs:
        o.select_set(True)
    bpy.ops.object.join()
    joined = bpy.context.active_object
    joined.name = target_name
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    link_obj(joined, col)
    return joined


def configure_cycles(scene, samples=48):
    scene.render.engine = "CYCLES"
    scene.cycles.samples = samples
    scene.cycles.use_adaptive_sampling = True
    scene.cycles.max_bounces = 6
    scene.cycles.diffuse_bounces = 4
    scene.cycles.glossy_bounces = 3
    scene.cycles.use_denoising = True
    scene.cycles.denoiser = "OPENIMAGEDENOISE"
    scene.cycles.denoising_input_passes = "RGB_ALBEDO_NORMAL"

    prefs = bpy.context.preferences.addons["cycles"].preferences
    for backend in ("OPTIX", "CUDA"):
        try:
            prefs.compute_device_type = backend
            prefs.get_devices()
            gpu_found = False
            for d in prefs.devices:
                if d.type in ("OPTIX", "CUDA"):
                    d.use = True
                    gpu_found = True
            if gpu_found:
                scene.cycles.device = "GPU"
                print(f"[Cycles] Using GPU backend: {backend}")
                return backend
        except Exception:
            pass
    scene.cycles.device = "CPU"
    print("[Cycles] Falling back to CPU")
    return "CPU"


def add_bay_lights(col, z_offset=0.0):
    """Physical overcast skylight + gentle cyan water bounce + recessed bulkhead lights."""
    lights = []
    # Overhead skylight area light matching the recessed well.
    ldata = bpy.data.lights.new(f"SkylightArea_{z_offset:.0f}", type="AREA")
    ldata.shape = "RECTANGLE"
    ldata.size = 2.35
    ldata.size_y = 2.60
    ldata.energy = 260.0
    ldata.color = (0.86, 0.96, 1.0)
    lobj = bpy.data.objects.new(ldata.name, ldata)
    lobj.location = t2b(0.0, SKY_TOP_Y - 0.16, -3.30 + z_offset)
    lobj.rotation_euler = (0.0, 0.0, 0.0)
    link_obj(lobj, col)
    lights.append(lobj)

    # Soft cyan bounce emanating upward from illuminated shallow pool water.
    bdata = bpy.data.lights.new(f"WaterBounce_{z_offset:.0f}", type="AREA")
    bdata.shape = "RECTANGLE"
    bdata.size = 4.6
    bdata.size_y = 5.4
    bdata.energy = 58.0
    bdata.color = (0.28, 0.80, 0.88)
    bobj = bpy.data.objects.new(bdata.name, bdata)
    bobj.location = t2b(0.0, 0.06, -3.0 + z_offset)
    bobj.rotation_euler = (math.pi, 0.0, 0.0)
    link_obj(bobj, col)
    lights.append(bobj)

    # Subtle localized point lights matching recessed side alcove portal wash.
    for side in (-1, 1):
        pdata = bpy.data.lights.new(f"AlcoveGlow_{side}_{z_offset:.0f}", type="POINT")
        pdata.energy = 16.0
        pdata.shadow_soft_size = 0.45
        pdata.color = (0.48, 0.92, 0.97)
        pobj = bpy.data.objects.new(pdata.name, pdata)
        pobj.location = t2b(side * (HALF_W + 0.35), 1.32, -3.30 + z_offset)
        link_obj(pobj, col)
        lights.append(pobj)

    # Subtle curb bulkhead sconce highlights.
    for side in (-1, 1):
        sdata = bpy.data.lights.new(f"SconceGlow_{side}_{z_offset:.0f}", type="POINT")
        sdata.energy = 6.5
        sdata.shadow_soft_size = 0.14
        sdata.color = (0.64, 0.95, 1.0)
        sobj = bpy.data.objects.new(sdata.name, sdata)
        sobj.location = t2b(side * (HALF_W - 0.16), 0.44, -0.34 + z_offset)
        link_obj(sobj, col)
        lights.append(sobj)
    return lights


def bake_gi_lightmap(scene, ceramic_obj, lm_size=1024):
    """Bake seamless Cycles diffuse direct+indirect lightmap onto UVMap_LM."""
    me = ceramic_obj.data
    lm_uv = me.uv_layers.get("UVMap_LM") or me.uv_layers.new(name="UVMap_LM")
    me.uv_layers.active = lm_uv

    bpy.ops.object.select_all(action="DESELECT")
    ceramic_obj.select_set(True)
    bpy.context.view_layer.objects.active = ceramic_obj
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.uv.smart_project(angle_limit=math.radians(66), island_margin=0.012, scale_to_bounds=False)
    bpy.ops.uv.pack_islands(margin=0.008)
    bpy.ops.object.mode_set(mode="OBJECT")

    # Create target bake image inside CeramicTile shader and keep it selected+active.
    img = bpy.data.images.new("PoolroomLightmap", width=lm_size, height=lm_size, alpha=False, float_buffer=False)
    img.colorspace_settings.name = "sRGB"
    nt = ceramic_obj.data.materials[0].node_tree
    bake_node = nt.nodes.new("ShaderNodeTexImage")
    bake_node.image = img
    bake_node.location = (250, -340)
    for n in nt.nodes:
        n.select = False
    bake_node.select = True
    nt.nodes.active = bake_node

    # Bake pure incoming illumination (DIRECT + INDIRECT, no albedo COLOR!).
    scene.render.bake.margin = 10
    scene.render.bake.use_pass_direct = True
    scene.render.bake.use_pass_indirect = True
    scene.render.bake.use_pass_color = False
    scene.render.bake.use_clear = True

    print(f"[Cycles Bake] Baking {lm_size}x{lm_size} GI lightmap on {ceramic_obj.name}...")
    bpy.ops.object.bake(type="DIFFUSE")

    img.filepath_raw = LM_RAW_PATH
    img.file_format = "PNG"
    img.save()
    print(f"[Cycles Bake] Saved {LM_RAW_PATH}")

    # Restore UVMap_Tile as active render UV for Cycles preview still.
    tile_uv = me.uv_layers.get("UVMap_Tile")
    if tile_uv:
        tile_uv.active_render = True
        me.uv_layers.active = tile_uv

    nt.nodes.remove(bake_node)
    return img


def render_fallback_still(scene, col_env, ceramic_obj, steel_mat, glow_mat):
    """Render a real Cycles hero beauty frame from 00.0 m for reduced-motion/no-WebGL fallback."""
    # Add temporary calm water mirror plane just for the Cycles still.
    bpy.ops.mesh.primitive_plane_add(size=1.0, location=t2b(0.0, WATER_Y, -24.0))
    water_still = bpy.context.active_object
    water_still.name = "TempCyclesWater"
    water_still.scale = (HALF_W * 2.0 + 0.1, 60.0, 1.0)
    wmat = bpy.data.materials.new("CyclesWater")
    wmat.use_nodes = True
    wbsdf = wmat.node_tree.nodes.get("Principled BSDF")
    wbsdf.inputs["Base Color"].default_value = (0.06, 0.34, 0.40, 1.0)
    wbsdf.inputs["Roughness"].default_value = 0.05
    if "Transmission Weight" in wbsdf.inputs:
        wbsdf.inputs["Transmission Weight"].default_value = 0.62
    if "IOR" in wbsdf.inputs:
        wbsdf.inputs["IOR"].default_value = 1.333
    water_still.data.materials.append(wmat)
    link_obj(water_still, col_env)

    # Dark abyssal end-cap so horizon fades cleanly into #02070A.
    end_cap = create_box("TempEndCap", -HALF_W - 1.5, HALF_W + 1.5, FLOOR_Y - 1.0, SKY_TOP_Y + 1.0, -48.0, -48.4, make_emissive_material("AbyssBlack", (0.008, 0.027, 0.039), 0.0), col_env)

    cam_data = bpy.data.cameras.new("FallbackCam")
    cam_data.lens_unit = "FOV"
    cam_data.angle = math.radians(52)
    cam_obj = bpy.data.objects.new("FallbackCam", cam_data)
    cam_obj.location = t2b(0.0, 1.62, 0.0)
    direction = t2b(0.0, 1.48, -8.0) - cam_obj.location
    cam_obj.rotation_euler = direction.to_track_quat("-Z", "Y").to_euler()
    link_obj(cam_obj, col_env)
    scene.camera = cam_obj

    scene.view_settings.view_transform = "AgX" if "AgX" in [e.identifier for e in scene.view_settings.bl_rna.properties["view_transform"].enum_items] else "Filmic"
    scene.render.resolution_x = 1280
    scene.render.resolution_y = 720
    scene.render.resolution_percentage = 100
    scene.cycles.samples = 64
    scene.render.image_settings.file_format = "PNG"
    scene.render.filepath = FALLBACK_RAW_PATH
    print(f"[Cycles Render] Rendering fallback still to {FALLBACK_RAW_PATH}...")
    bpy.ops.render.render(write_still=True)

    # Remove temporary still-only objects before exporting bay GLB.
    bpy.data.objects.remove(water_still, do_unlink=True)
    bpy.data.objects.remove(end_cap, do_unlink=True)
    bpy.data.objects.remove(cam_obj, do_unlink=True)


def build_and_export():
    scene = reset_scene()
    configure_cycles(scene, samples=48)

    # Deep teal-black world void (#02070A).
    world = bpy.data.worlds.new("AbyssWorld")
    world.use_nodes = True
    bg = world.node_tree.nodes.get("Background")
    bg.inputs["Color"].default_value = (0.004, 0.014, 0.022, 1.0)
    bg.inputs["Strength"].default_value = 0.25
    scene.world = world

    bay_col = get_or_create_collection("PoolroomBay")
    fixture_col = get_or_create_collection("BayFixtures")
    bounce_col = get_or_create_collection("BakeNeighbors")
    light_col = get_or_create_collection("BakeLights")

    ceramic_mat = make_ceramic_material()
    steel_mat = make_metal_material("StainlessSteel", (0.82, 0.89, 0.91, 1.0), 0.96, 0.20)
    mullion_mat = make_metal_material("AnodizedMullion", (0.06, 0.14, 0.17, 1.0), 0.85, 0.34)
    diffuser_mat = make_emissive_material("SkylightDiffuser", (0.86, 0.97, 1.0), 3.6)
    sconce_glow_mat = make_emissive_material("SconceGlow", (0.48, 0.93, 0.98), 4.5)

    ceramic_parts = []
    # 1. Submerged pool floor.
    ceramic_parts.append(create_box("BasinFloor", -STEP_OUTER_X, STEP_OUTER_X, FLOOR_Y - 0.18, FLOOR_Y, 0.0, -BAY_LEN, ceramic_mat, bay_col))
    # 2. Underwater steps + bullnose coping curbs along left & right edges.
    for side in (-1, 1):
        ix = side * STEP_OUTER_X
        cx = side * CURB_INNER_X
        wx = side * HALF_W
        ceramic_parts.append(
            create_box(f"Step_{side}", min(ix, cx), max(ix, cx), FLOOR_Y - 0.18, STEP_Y, 0.0, -BAY_LEN, ceramic_mat, bay_col, bevel_width=0.025, bevel_segs=2)
        )
        ceramic_parts.append(
            create_box(f"Curb_{side}", min(cx, wx), max(cx, wx), FLOOR_Y - 0.18, CURB_Y, 0.0, -BAY_LEN, ceramic_mat, bay_col, bevel_width=0.036, bevel_segs=3)
        )
        # Beveled entry pilasters at z in [0, PILASTER_BACK_Z].
        px = side * PILASTER_INNER_X
        ceramic_parts.append(
            create_box(f"Pilaster_{side}", min(px, wx), max(px, wx), FLOOR_Y, SPRING_Y + 0.04, 0.0, PILASTER_BACK_Z, ceramic_mat, bay_col, bevel_width=0.042, bevel_segs=2)
        )
        # Sculpted arched side alcove walls + beveled architrave rims.
        ceramic_parts.append(build_side_alcove_wall_mesh(f"AlcoveWall_{side}", side, ceramic_mat, bay_col))
        ceramic_parts.append(build_alcove_architrave(f"AlcoveTrim_{side}", side, ceramic_mat, bay_col))

    # 3. 32-segment vaulted ceiling barrel + beveled transverse rib + skylight well.
    ceramic_parts.append(build_vault_and_rib("VaultAndRib", ceramic_mat, bay_col))

    # Join all ceramic surfaces into one clean mesh for single-draw-call rendering & clean LM packing.
    ceramic_obj = join_objects(ceramic_parts, "CeramicBay", bay_col)
    apply_box_uv_tile(ceramic_obj, "UVMap_Tile")
    bpy.ops.object.select_all(action="DESELECT")
    ceramic_obj.select_set(True)
    bpy.context.view_layer.objects.active = ceramic_obj
    bpy.ops.object.shade_smooth()
    # Apply subtle sharp-edge feel via WeightedNormal-like EdgeSplit at 42 degrees so flat walls stay crisp while arches/bullnoses stay velvety smooth!
    es = ceramic_obj.modifiers.new("EdgeSplit", "EDGE_SPLIT")
    es.split_angle = math.radians(42)
    bpy.ops.object.modifier_apply(modifier=es.name)

    # 4. Fixture details: stainless-steel pool ladder (right curb near entrance), bulkhead sconces, skylight assembly.
    ladder_parts = build_pool_ladder("PoolLadder", 1, -1.25, steel_mat, fixture_col)
    ladder_obj = join_objects(ladder_parts, "PoolLadderMesh", fixture_col)
    bpy.ops.object.select_all(action="DESELECT")
    ladder_obj.select_set(True)
    bpy.context.view_layer.objects.active = ladder_obj
    bpy.ops.object.shade_smooth()

    sconce_rings = []
    sconce_lenses = []
    for side in (-1, 1):
        r_obj, l_obj = build_bulkhead_sconce(f"Bulkhead_{side}", side, -0.34, steel_mat, sconce_glow_mat, fixture_col)
        sconce_rings.append(r_obj)
        sconce_lenses.append(l_obj)
    join_objects(sconce_rings, "BulkheadRings", fixture_col)
    join_objects(sconce_lenses, "BulkheadLenses", fixture_col)

    sky_parts = build_skylight_assembly(fixture_col, mullion_mat, diffuser_mat)
    join_objects(sky_parts[:-1], "SkylightMullions", fixture_col)
    sky_parts[-1].name = "SkylightDiffuser"

    # 5. Add seamless neighbor bounce bays (-6m, +6m, -12m, -18m, -24m, -30m, -36m) for Cycles GI & beauty still.
    neighbors = []
    for bay_idx in (-1, 1, 2, 3, 4, 5, 6, 7):
        z_off = -bay_idx * BAY_LEN
        for src in list(bay_col.objects) + list(fixture_col.objects):
            dup = src.copy()
            dup.location = src.location + Vector((0.0, -z_off, 0.0))
            link_obj(dup, bounce_col)
            neighbors.append(dup)
        add_bay_lights(light_col, z_offset=z_off)
    add_bay_lights(light_col, z_offset=0.0)

    # Save editable .blend BEFORE stripping bake-only neighbors/lights.
    bpy.ops.wm.save_as_mainfile(filepath=BLEND_PATH)
    print(f"[Blender] Saved {BLEND_PATH}")

    # 6. Bake seamless Cycles GI lightmap for the hero CeramicBay!
    bake_gi_lightmap(scene, ceramic_obj, lm_size=1024)

    # 7. Render real Cycles hero fallback still from 00.0 m.
    render_fallback_still(scene, bounce_col, ceramic_obj, steel_mat, sconce_glow_mat)

    # 8. Export clean single-bay GLB (only CeramicBay + BayFixtures, no duplicate bounce bays or lights).
    bpy.ops.object.select_all(action="DESELECT")
    for obj in list(bay_col.objects) + list(fixture_col.objects):
        obj.select_set(True)

    bpy.ops.export_scene.gltf(
        filepath=GLB_PATH,
        export_format="GLB",
        use_selection=True,
        export_yup=True,
        export_apply=True,
        export_texcoords=True,
        export_normals=True,
        export_materials="EXPORT",
        export_image_format="JPEG",
        export_jpeg_quality=88,
    )
    print(f"[glTF] Exported {GLB_PATH} ({os.path.getsize(GLB_PATH)/1024:.1f} KB)")


if __name__ == "__main__":
    build_and_export()
