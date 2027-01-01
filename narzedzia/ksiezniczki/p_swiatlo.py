# ---- swiatlo, kamera
def area(p,t,e,s,c):
    l=bpy.data.lights.new('a','AREA'); l.energy=e; l.size=s; l.color=c; o=bpy.data.objects.new('a',l); o.location=p; o.rotation_euler=(Vector(t)-Vector(p)).to_track_quat('-Z','Y').to_euler(); col.objects.link(o)
area((-9.5,-7,4.5),(0,0,-2.2),1900,2.6,(1,.95,.88)); area((8,-9,1),(0,0,-3),380,6,(.8,.88,1)); area((5,7,5),(0,0,-1.5),1500,3,(.75,.86,1)); area((-6,6,3),(0,0,-2),900,3,(.8,.9,1)); area((0,-12,-7),(0,0,-5),70,6,(.8,.9,1))
w=bpy.data.worlds.new('w'); sc.world=w; w.use_nodes=True; w.node_tree.nodes['Background'].inputs[0].default_value=(.35,.42,.55,1); w.node_tree.nodes['Background'].inputs[1].default_value=.35
ca=bpy.data.cameras.new('c'); ca.lens=110; ca.sensor_width=36; ca.sensor_fit='VERTICAL'; ca.sensor_height=36; co=bpy.data.objects.new('c',ca); H=9.3; D=H/36*110; co.location=(0,-D,-2.3); co.rotation_euler=(Vector((0,0,-2.65))-co.location).to_track_quat('-Z','Y').to_euler(); col.objects.link(co); sc.camera=co
sc.render.engine='CYCLES'; sc.cycles.samples=SP; sc.cycles.use_denoising=True; sc.cycles.max_bounces=8; sc.cycles.transparent_max_bounces=16
sc.render.resolution_x=1080; sc.render.resolution_y=1440; sc.render.resolution_percentage=int(S*100); sc.render.film_transparent=True; sc.render.image_settings.color_mode='RGBA'
sc.view_settings.view_transform='AgX'; sc.view_settings.look='AgX - Medium High Contrast'; sc.view_settings.exposure=.6
sc.render.filepath='/home/claude/suknie/'+OUT; bpy.ops.render.render(write_still=True)
