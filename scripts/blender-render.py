"""Render a SEFA packet to a transparent RGBA PNG with Blender Cycles CPU."""
import bpy, json, math, sys, time
from mathutils import Matrix, Vector
from pathlib import Path
def build_material(name,m,textures,physical=None):
    mat=bpy.data.materials.new(name); mat.use_nodes=True
    tree=mat.node_tree; bs=tree.nodes.get('Principled BSDF')
    bs.inputs['Base Color'].default_value=(*m['linear'],1)
    bs.inputs['Metallic'].default_value=m['metallic']; bs.inputs['Roughness'].default_value=m['roughness']
    bs.inputs['Emission Color'].default_value=(*m['linear'],1); bs.inputs['Emission Strength'].default_value=m['emissive']
    if physical:
        bs.inputs['Coat Weight'].default_value=physical['coat']
        bs.inputs['Coat Roughness'].default_value=physical['coatRoughness']
        bs.inputs['IOR'].default_value=physical['ior']
        anisotropic=bs.inputs.get('Anisotropic') or bs.inputs.get('Anisotropic IOR Level')
        if anisotropic is None:raise ValueError('Missing anisotropy socket: '+str([x.name for x in bs.inputs]))
        anisotropic.default_value=physical['anisotropy']
        bs.inputs['Anisotropic Rotation'].default_value=(physical['anisotropyRotation']/(2*math.pi))%1
    if m['texture']:
        t=textures[m['texture']]; size=128; im=bpy.data.images.new(name+'_texture',width=size,height=size,float_buffer=True)
        pixels=[]
        for y in range(size):
            for x in range(size):
                k=(x*t['cells']//size+(y*t['cells']//size if t['kind']=='checker' else 0))%2
                pixels.extend((*t['linear'][k],1))
        im.pixels.foreach_set(pixels);im.update()
        tex=tree.nodes.new('ShaderNodeTexImage');tex.image=im;tex.interpolation='Closest';tex.extension='REPEAT'
        uv=tree.nodes.new('ShaderNodeTexCoord');tree.links.new(uv.outputs['UV'],tex.inputs['Vector']);tree.links.new(tex.outputs['Color'],bs.inputs['Base Color'])
    return mat

def build_mesh(name,g):
    a=g['args'];kind=g['kind']
    if kind=='sphere':
        r,lon,lat=(a+[1,24,12])[:3] if len(a)==3 else (a[0] if a else 1,a[1] if len(a)>1 else 24, a[2] if len(a)>2 else 12)
        bpy.ops.mesh.primitive_uv_sphere_add(segments=lon,ring_count=lat,radius=r)
        obj=bpy.context.object
        for poly in obj.data.polygons:poly.use_smooth=True
        mesh=obj.data; bpy.data.objects.remove(obj,do_unlink=True)
    elif kind=='cylinder':
        r=a[0] if a else 1; h=a[1] if len(a)>1 else 1; n=a[2] if len(a)>2 else 24
        bpy.ops.mesh.primitive_cylinder_add(vertices=n,radius=r,depth=h)
        obj=bpy.context.object;mesh=obj.data;mesh.transform(Matrix.Rotation(-math.pi/2,4,'X'))
        for poly in mesh.polygons:poly.use_smooth=len(poly.vertices)==4
        bpy.data.objects.remove(obj,do_unlink=True)
    else:
        mesh=bpy.data.meshes.new(name);mesh.from_pydata(g['vertices'],[],g['triangles']);mesh.update()
        if g.get('uvs'):
            uv=mesh.uv_layers.new(name='UVMap')
            for poly in mesh.polygons:
                for li in poly.loop_indices:uv.data[li].uv=g['uvs'][mesh.loops[li].vertex_index]
    if g.get('normals'):
        for poly in mesh.polygons:poly.use_smooth=True
        mesh.normals_split_custom_set_from_vertices(g['normals'])
    mesh.name=name;return mesh

def make_world(scene,p):
    world=bpy.data.worlds.new('SEFA environment');scene.world=world;world.use_nodes=True
    bg=world.node_tree.nodes.get('Background')
    ambient=[sum(l['color'][i]*l['intensity'] for l in p['lights'] if l['type']=='ambient') for i in range(3)]
    # Procedural studio environment. Bright broad strips supply physically reflected highlights.
    w,h=256,128;im=bpy.data.images.new('SEFA studio environment',width=w,height=h,float_buffer=True)
    pixels=[]
    for y in range(h):
        v=(y+.5)/h*math.pi
        for x in range(w):
            u=(x+.5)/w*2*math.pi
            a=math.cos(u-.65)*math.sin(v);b=math.cos(u-4.0)*math.sin(v)
            strip=3.5*max(0,a)**26+2.2*max(0,b)**15
            up=.10+.14*max(0,math.cos(v))
            pixels.extend([ambient[i]+p['environmentStrength']*(up*[.65,.8,1][i]+strip*[1,.94,.82][i]) for i in range(3)]+[1])
    im.pixels.foreach_set(pixels);im.update()
    tex=world.node_tree.nodes.new('ShaderNodeTexEnvironment');tex.image=im
    world.node_tree.links.new(tex.outputs['Color'],bg.inputs['Color']);bg.inputs['Strength'].default_value=1

def make_camera(scene,p):
    c=p['camera'];data=bpy.data.cameras.new('SEFA camera');obj=bpy.data.objects.new('SEFA camera',data);scene.collection.objects.link(obj);scene.camera=obj
    r,u,f=map(Vector,(c['right'],c['up'],c['forward']))
    obj.matrix_world=Matrix((r,u,-f)).transposed().to_4x4();obj.location=c['position']
    data.clip_start=c['near'];data.clip_end=c['far'];data.sensor_fit='VERTICAL';data.sensor_height=24
    if c['type']=='orthographic':
        data.type='ORTHO';data.ortho_scale=c['orthoHeight']/c['zoom']
    else:
        data.type='PERSP';data.lens=12*c['zoom']/math.tan(math.radians(c['fov'])/2)
    if c['aperture']>0 and c['type']=='perspective':
        data.dof.use_dof=True;data.dof.focus_distance=c['focusDistance'];data.dof.aperture_fstop=max(.1,2.8/c['aperture'])

def render(p,path):
    if p['schemaVersion']!=1 or tuple(bpy.app.version)!=tuple(map(int,p['blenderVersion'].split('.'))):raise ValueError('Packet/Blender version mismatch')
    bpy.ops.wm.read_factory_settings(use_empty=True);scene=bpy.context.scene
    scene.render.engine='CYCLES';scene.cycles.device='CPU';scene.cycles.samples=p['samples'];scene.cycles.use_denoising=True;scene.cycles.seed=17
    scene.cycles.max_bounces=6;scene.cycles.diffuse_bounces=3;scene.cycles.glossy_bounces=4
    scene.render.resolution_x=p['width'];scene.render.resolution_y=p['height'];scene.render.resolution_percentage=100
    scene.render.film_transparent=True;scene.render.image_settings.file_format='PNG';scene.render.image_settings.color_mode='RGBA';scene.render.image_settings.color_depth='8'
    scene.view_settings.view_transform='AgX';scene.view_settings.exposure=math.log2(p['exposure'])
    look=p.get('studioLook',{})
    mats={k:build_material(k,v,p['textures'],look.get('materials',{}).get(k)) for k,v in p['materials'].items()}
    geo={k:build_mesh(k,v) for k,v in p['geometry'].items()}
    # Mesh copies avoid changing material slots on shared mesh instances.
    for n in p['nodes']:
        mesh=geo[n['geometry']].copy();mesh.materials.append(mats[n['material']]);obj=bpy.data.objects.new(n['id'],mesh);scene.collection.objects.link(obj)
        m=n['world'];obj.matrix_world=Matrix([m[i:i+4] for i in range(0,16,4)])
    make_world(scene,p);make_camera(scene,p)
    for i,l in enumerate(p['lights']):
        if l['type']=='ambient':continue
        sun=l['type']=='directional';d=bpy.data.lights.new('SEFA light '+str(i),'SUN' if sun else 'POINT')
        d.color=l['color'];d.energy=l['intensity'] if sun else l['intensity']*100
        if hasattr(d,'use_shadow'):d.use_shadow=l['castsShadow']
        if hasattr(d,'cycles') and hasattr(d.cycles,'cast_shadow'):d.cycles.cast_shadow=l['castsShadow']
        if sun:d.angle=look.get('sunAngle',.14)
        else:d.shadow_soft_size=look.get('pointRadius',.2)
        obj=bpy.data.objects.new(d.name,d);scene.collection.objects.link(obj)
        if sun:obj.rotation_euler=(-Vector(l['direction'])).to_track_quat('-Z','Y').to_euler()
        else:obj.location=l['position']
    for i,a in enumerate(p.get('areaLights',[])):
        d=bpy.data.lights.new('SEFA area '+str(i),'AREA');d.shape='RECTANGLE';d.size=a['width'];d.size_y=a['height'];d.color=a['linear'];d.energy=a['intensity']*100
        o=bpy.data.objects.new(d.name,d);scene.collection.objects.link(o);o.location=a['position'];o.rotation_euler=(Vector(a['target'])-o.location).to_track_quat('-Z','Y').to_euler()
    scene.render.filepath=str(path);start=time.monotonic()
    bpy.ops.render.render(write_still=True)
    print('SEFA_CYCLES_RESULT '+json.dumps({'engine':scene.render.engine,'device':scene.cycles.device,'version':bpy.app.version_string,'seconds':round(time.monotonic()-start,3),'samples':scene.cycles.samples,'width':p['width'],'height':p['height'],'objects':len(p['nodes'])}),flush=True)

if __name__=='__main__':
    args=sys.argv[sys.argv.index('--')+1:]
    if len(args)!=2:raise ValueError('Expected packet JSON and output PNG')
    render(json.loads(Path(args[0]).read_text()),Path(args[1]).resolve())
