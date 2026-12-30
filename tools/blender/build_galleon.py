import bpy
import math
import os
import sys
from mathutils import Vector

def arg_value(name, default):
    argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    return argv[argv.index(name) + 1] if name in argv else default

OUT = os.path.abspath(arg_value("--output", "assets/models/pirate_galleon.glb"))
os.makedirs(os.path.dirname(OUT), exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)

def material(name, color, metallic=0.0, roughness=0.55):
    m = bpy.data.materials.new(name)
    m.diffuse_color = (*color, 1)
    m.use_nodes = True
    bs = m.node_tree.nodes.get("Principled BSDF")
    bs.inputs["Base Color"].default_value = (*color, 1)
    bs.inputs["Metallic"].default_value = metallic
    bs.inputs["Roughness"].default_value = roughness
    return m

WOOD = material("Hull | dark aged oak", (0.105,0.045,0.022), 0.0, .72)
PLANK = material("Hull | warm oak planks", (.25,.105,.045), 0.0, .68)
DECK = material("Deck | sun-weathered teak", (.42,.245,.105), 0.0, .78)
TRIM = material("Trim | aged brass", (.56,.34,.095), .68, .32)
IRON = material("Cannons | forged iron", (.075,.09,.10), .78, .34)
SAIL = material("Sails | weathered black canvas", (.055,.067,.072), 0.0, .88)
SAIL_RED = material("Sails | faded crimson panels", (.24,.035,.026), 0.0, .9)
ROPE = material("Rigging | tarred hemp", (.105,.067,.035), 0.0, .9)
GLASS = material("Cabin | dark glass", (.018,.065,.078), .35, .22)
GLOW = material("Lantern | warm amber glass", (.95,.36,.055), .12, .22)

def finish(obj, mat, bevel=0):
    obj.data.materials.append(mat)
    if bevel:
        mod = obj.modifiers.new("Soft worn edges", "BEVEL")
        mod.width = bevel
        mod.segments = 2
        obj.modifiers.new("Weighted corner normals", "WEIGHTED_NORMAL")
    return obj

def cube(name, loc, scale, mat, bevel=.04):
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc)
    o=bpy.context.object; o.name=name; o.dimensions=scale
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    return finish(o,mat,bevel)

def cylinder(name, a, b, radius, mat, vertices=12, radius2=None):
    a,b=Vector(a),Vector(b); d=b-a
    bpy.ops.mesh.primitive_cone_add(vertices=vertices, radius1=radius, radius2=radius if radius2 is None else radius2, depth=d.length, location=(a+b)/2)
    o=bpy.context.object; o.name=name; o.rotation_mode="QUATERNION"; o.rotation_quaternion=d.to_track_quat("Z","Y")
    return finish(o,mat,.008)

def beam(name, a, b, radius, mat):
    return cylinder(name,a,b,radius,mat,8)

def uv_sphere(name, loc, scale, mat):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=12, ring_count=8, location=loc)
    o=bpy.context.object; o.name=name; o.scale=scale
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    return finish(o,mat)

# Deep, tapered wooden hull with a rounded keel and raised bow/stern.
stations=[(-7.9,.12,.40,1.72),(-7.1,.72,.30,1.82),(-5.8,1.12,.24,1.95),(-3.5,1.34,.22,2.00),(0,1.42,.22,2.02),(3.5,1.30,.25,2.10),(5.8,1.02,.36,2.48),(7.0,.70,.58,3.10),(7.45,.38,.88,3.45)]
ring=[]
for x,w,z0,z1 in stations:
    ring.append([(x,-w,z0),(x,w,z0),(x,w*.94,z0+(z1-z0)*.58),(x,w*.78,z1),(x,-w*.78,z1),(x,-w*.94,z0+(z1-z0)*.58)])
verts=[v for r in ring for v in r]
faces=[]
n=6
for i in range(len(ring)-1):
    for j in range(n):
        a=i*n+j; b=i*n+(j+1)%n
        faces.append((a,b,b+n,a+n))
faces.append(tuple(range(n-1,-1,-1)))
faces.append(tuple((len(ring)-1)*n+j for j in range(n)))
mesh=bpy.data.meshes.new("Hand-built tapered hull mesh"); mesh.from_pydata(verts,[],faces); mesh.materials.append(WOOD); mesh.materials.append(PLANK)
hull=bpy.data.objects.new("MAIN HULL | carved oak",mesh); bpy.context.collection.objects.link(hull)
for p in mesh.polygons: p.material_index=0
bev=hull.modifiers.new("Hull edge softness","BEVEL"); bev.width=.045; bev.segments=3
hull.modifiers.new("Hull weighted normals","WEIGHTED_NORMAL")

# Layered planking and brass wale lines on both sides.
for side in (-1,1):
    for row in range(5):
        z=.68+row*.23
        pts=[]
        for x,w,z0,z1 in stations[1:-1]:
            pts.append((x,side*(w*(.96-row*.025)),z))
        for p,q in zip(pts[:-1],pts[1:]): beam("Individual oak strake",p,q,.045,PLANK)
    pts=[(-6.8,side*1.16,1.02),(-4.0,side*1.36,1.08),(0,side*1.43,1.10),(3.8,side*1.31,1.16),(6.2,side*1.0,1.40)]
    for p,q in zip(pts[:-1],pts[1:]): beam("Brass hull wale",p,q,.055,TRIM)

# Deck, long plank seams and raised forecastle/quarterdeck.
cube("Main deck",(-.25,0,1.86),(13.0,2.35,.22),DECK,.06)
for x in [i*.48-6.3 for i in range(27)]:
    beam("Deck plank seam",(x,-1.08,1.982),(x,1.08,1.982),.012,PLANK)
cube("Forecastle deck",(-6.25,0,2.25),(2.05,1.95,.22),DECK,.05)
cube("Quarterdeck",(5.0,0,2.75),(3.5,2.25,.22),DECK,.05)
cube("Captain cabin",(5.45,0,3.35),(2.45,1.65,1.05),PLANK,.08)
cube("Cabin roof",(5.45,0,3.92),(2.7,1.86,.16),DECK,.04)
for side in (-1,1):
    for i in range(4):
        cube("Cabin dark window",(4.55+i*.55,side*.835,3.48),(.25,.035,.28),GLASS,.025)
        cube("Window brass frame",(4.55+i*.55,side*.86,3.48),(.29,.025,.035),TRIM,.008)

# Bulwarks and brass railings.
for side in (-1,1):
    beam("Bulwark cap rail",(-6.9,side*1.14,2.35),(6.55,side*1.02,2.78),.075,TRIM)
    for i in range(30):
        x=-6.8+i*.45
        y=side*(1.14 if x<0 else 1.08)
        z=2.22+(max(0,x)/7)*.36
        beam("Deck railing stanchion",(x,y,1.98),(x,y,z),.035,PLANK)

# Masts, yards, curved cloth sails, seams, and rigging.
masts=[(-3.8,8.0,3.5),(0.0,10.2,4.4),(3.7,8.4,3.2)]
def sail_panel(name, x, ztop, zbottom, width, mat, y):
    vs=[]; steps=8
    for iz in range(4):
        t=iz/3
        z=ztop+(zbottom-ztop)*t
        half=width*(.46+.04*math.sin(t*math.pi))
        for ix in range(steps+1):
            u=ix/steps*2-1
            vs.append((x+u*half, y-.18*(1-u*u)*math.sin(t*math.pi), z-.16*(1-u*u)*t))
    fs=[]
    for iz in range(3):
        for ix in range(steps):
            a=iz*(steps+1)+ix; fs.append((a,a+1,a+steps+2,a+steps+1))
    me=bpy.data.meshes.new(name); me.from_pydata(vs,[],fs); me.materials.append(mat)
    ob=bpy.data.objects.new(name,me); bpy.context.collection.objects.link(ob)
    sol=ob.modifiers.new("Canvas thickness","SOLIDIFY"); sol.thickness=.018
    ob.modifiers.new("Canvas normals","WEIGHTED_NORMAL")
    return ob

for idx,(x,top,width) in enumerate(masts):
    base=1.95
    cylinder("Mast | solid timber",(x,0,base),(x,0,top),.16 if idx==1 else .13,WOOD,16,.09)
    cylinder("Mast collar",(x,0,base+.35),(x,0,base+.52),.22,TRIM,12,.22)
    # Main square sail
    ztop=top-.45; zbottom=top-(3.7 if idx==1 else 3.0)
    cylinder("Yard spar",(x,-width/2,ztop),(x,width/2,ztop),.075,WOOD,12,.06)
    sail_panel("Black square sail",x,ztop-.08,zbottom,width,SAIL,0)
    for k in range(1,5):
        z=ztop-(ztop-zbottom)*k/5
        beam("Sail stitched seam",(x-width*.45,-.035,z),(x+width*.45,-.035,z),.012,ROPE)
    # Smaller upper topsail
    upper_top=top-.12; upper_bottom=top-1.65
    cylinder("Upper yard",(x,-width*.34,upper_top-0.1),(x,width*.34,upper_top-0.1),.045,WOOD)
    sail_panel("Upper black topsail",x,upper_top-.12,upper_bottom,width*.68,SAIL,0)
    # Faded crimson vertical strips on the main sail
    for side in (-1,1):
        xx=x+side*width*.24
        cube("Faded red sail patch",(xx,-.045,(ztop+zbottom)/2),(.16,.018,(ztop-zbottom)*.70),SAIL_RED,.01)
    # Crow's nest
    bpy.ops.mesh.primitive_cylinder_add(vertices=12,radius=.36,depth=.16,location=(x,0,top-.75))
    finish(bpy.context.object,WOOD,.025).name="Crow's nest"
    # Shrouds and stays
    for side in (-1,1):
        beam("Standing rigging",(x,side*.12,top-.2),(x-1.5,side*1.1,2.25),.025,ROPE)
        beam("Standing rigging",(x,side*.12,top-.2),(x+1.6,side*1.05,2.55),.025,ROPE)
        for r in range(9):
            z=top-1.2-r*.48
            beam("Ratline",(x-1.5+(r*.08),side*(.2+r*.09),z),(x+1.5-(r*.08),side*(.2+r*.09),z),.012,ROPE)
    beam("Fore stay",(x,0,top),(-8.8,0,2.7),.022,ROPE)
    beam("Aft stay",(x,0,top),(7.0,0,3.9),.022,ROPE)

# Bowsprit and figurehead.
beam("Bowsprit",(-7.1,0,2.15),(-11.2,0,3.0),.13,WOOD)
beam("Bowsprit brass tip",(-11.0,0,2.96),(-11.65,0,3.12),.07,TRIM)
uv_sphere("Carved golden figurehead",(-8.0,0,1.55),(.48,.22,.34),TRIM)

# Fourteen detailed side cannons, carriages, muzzles and port frames.
for side in (-1,1):
    for i in range(7):
        x=-5.1+i*1.62
        y=side*1.34
        cube("Cannon port shadow",(x,y,1.48),(.62,.07,.42),IRON,.035)
        cube("Cannon carriage",(x,y-side*.12,1.52),(.58,.38,.22),WOOD,.045)
        cylinder("Cannon barrel",(x,y,1.58),(x,y+side*.62,1.58),.115,IRON,16,.085)
        cylinder("Cannon muzzle ring",(x,y+side*.57,1.58),(x,y+side*.65,1.58),.125,TRIM,16,.125)
        for wheel_side in (-1,1):
            bpy.ops.mesh.primitive_torus_add(major_radius=.105,minor_radius=.025,major_segments=12,minor_segments=6,location=(x,y+wheel_side*.15,1.42),rotation=(math.pi/2,0,0))
            finish(bpy.context.object,IRON).name="Cannon carriage wheel"

# Two deck guns, capstan, wheel, anchors, lifeboats and lanterns.
for x in (-4.7,4.3):
    cube("Deck swivel gun base",(x,0,2.02),(.62,.62,.18),WOOD,.05)
    cylinder("Deck swivel cannon",(x,0,2.1),(x-.55,0,2.1),.09,IRON,12,.065)
cylinder("Capstan",(2.8,0,2.0), (2.8,0,2.65),.22,WOOD,12)
for k in range(8):
    a=k*math.tau/8
    beam("Capstan handle",(2.8,0,2.45),(2.8+math.cos(a)*.55,math.sin(a)*.55,2.45),.035,TRIM)
for side in (-1,1):
    # Lifeboat hulls
    bpy.ops.mesh.primitive_uv_sphere_add(segments=16,ring_count=8,location=(1.0,side*.65,2.25))
    boat=bpy.context.object; boat.name="Lifeboat"; boat.scale=(.95,.30,.22)
    bpy.ops.object.transform_apply(location=False,rotation=False,scale=True); finish(boat,PLANK)
    cylinder("Anchor shank",(-6.3,side*1.5,1.8),(-6.3,side*2.0,.8),.055,IRON)
    beam("Anchor arm",(-6.3,side*2.0,.8),(-6.65,side*2.0,.65),.07,IRON)
    beam("Anchor arm",(-6.3,side*2.0,.8),(-5.95,side*2.0,.65),.07,IRON)
    # Lanterns at the stern
    cube("Lantern housing",(6.75,side*.76,3.65),(.28,.28,.42),IRON,.035)
    uv_sphere("Lantern amber glass",(6.75,side*.76,3.65),(.11,.11,.16),GLOW)

# Stern gallery ornament, decorative brass scrollwork and flags.
for side in (-1,1):
    beam("Stern gallery rail",(4.0,side*1.16,3.05),(6.9,side*.92,3.55),.055,TRIM)
    for i in range(7):
        x=4.1+i*.42
        beam("Gallery baluster",(x,side*1.12,2.78),(x,side*(1.15-i*.025),3.12+i*.055),.028,TRIM)
# Pirate flag on main mast
beam("Flag staff",(0,0,10.0),(0,0,11.2),.035,WOOD)
cube("Black pirate ensign",(0,-.06,10.92),(1.05,.035,.62),SAIL,.025)
# Skull-like insignia from simple ivory forms
ivory=material("Flag emblem | bone",(.82,.79,.68),0,.6)
uv_sphere("Flag skull",(0,-.09,11.0),(.13,.035,.13),ivory)
for x in (-.055,.055): uv_sphere("Flag eye",(x,-.125,11.02),(.025,.012,.03),IRON)
beam("Flag crossbone A",(-.18,-.10,10.82),(.18,-.10,10.82),.025,ivory)

# Apply transforms, set origin to vessel center, export one GLB with materials.
bpy.ops.object.select_all(action="SELECT")
for obj in bpy.context.selected_objects:
    if obj.type=="MESH":
        bpy.context.view_layer.objects.active=obj
        bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
bpy.ops.object.select_all(action="SELECT")
bpy.context.scene.unit_settings.system="METRIC"
bpy.ops.export_scene.gltf(filepath=OUT, export_format="GLB", use_selection=True, export_apply=True)
print("BLENDER_EXPORT_OK", OUT, os.path.getsize(OUT))
