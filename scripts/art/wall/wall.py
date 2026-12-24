"""The night wall on the home page: a neon peacock holding a hand of cards, over a street wall of posters, path-traced in Blender.

    pip install bpy svgpathtools
    node scripts/art/wall/posters.cjs          # prints every poster to a texture, from the built site
    python scripts/art/wall/sign.py            # only after changing the sign itself
    python scripts/art/wall/wall.py home vi    # also: home en

Each picture takes a few minutes on a four-core machine. Save it as WebP in src/assets/art: wall-<lang>.webp at 1920x1200,
then run tall.py, which recuts it into the phone picture, wall-tall-<lang>.webp.
"""
import sys, os, json as _j, re as _re, cmath as _c, math, random, time
import bpy
from mathutils import Vector
from svgpathtools import parse_path

HERE = os.path.dirname(os.path.abspath(__file__)) + '/'
which, LG = sys.argv[1], sys.argv[2]
spp, k = (int(sys.argv[3]), float(sys.argv[4])) if len(sys.argv) > 4 else (72, 1.3334)  # a quick look: wall.py home vi 16 .5

GAS={'T':(0.05,.92,.74),'B':(.12,.38,1.0),'A':(1.0,.42,.06),'R':(1.0,.07,.035),'P':(1.0,.13,.28),'W':(1.0,.72,.42),'V':(.5,.16,1.0)}
def reset(engine='CYCLES',w=1440,h=900,spp=96):
    bpy.ops.wm.read_factory_settings(use_empty=True); s=bpy.context.scene; s.render.engine='CYCLES'
    s.cycles.samples=spp; s.cycles.use_adaptive_sampling=True; s.cycles.adaptive_threshold=.02; s.render.threads_mode='AUTO'
    s.render.resolution_x=w; s.render.resolution_y=h; s.render.resolution_percentage=100; s.view_settings.view_transform='AgX'; s.view_settings.look='AgX - Medium High Contrast'
    try: s.cycles.use_denoising=True; s.cycles.denoiser='OPENIMAGEDENOISE'
    except Exception as e: print('no denoiser',e)
    s.cycles.max_bounces=8; s.cycles.caustics_reflective=False; s.cycles.caustics_refractive=False; s.cycles.sample_clamp_indirect=6
    w0=bpy.data.worlds.new('w'); s.world=w0; w0.use_nodes=True; w0.node_tree.nodes['Background'].inputs[0].default_value=(.012,.010,.022,1); w0.node_tree.nodes['Background'].inputs[1].default_value=1
    return s

def mat(name,f):
    m=bpy.data.materials.get(name)
    if m: return m
    m=bpy.data.materials.new(name); m.use_nodes=True; nt=m.node_tree; f(m,nt,nt.nodes,nt.links); return m

def principled(name,color,rough=.5,metal=0,**k):
    def f(m,nt,N,L):
        b=N['Principled BSDF']; b.inputs['Base Color'].default_value=(*color,1); b.inputs['Roughness'].default_value=rough; b.inputs['Metallic'].default_value=metal
        for a,v in k.items(): b.inputs[a.replace('_',' ')].default_value=v
    return mat(name,f)

def gas_mat(g,strength=14):
    def f(m,nt,N,L):
        N.remove(N['Principled BSDF']); out=N['Material Output']; c=GAS[g]
        lw=N.new('ShaderNodeLayerWeight'); lw.inputs[0].default_value=.35
        mix=N.new('ShaderNodeMix'); mix.data_type='RGBA'; mix.inputs[6].default_value=(*[min(1,x*.8+.3) for x in c],1); mix.inputs[7].default_value=(*c,1)
        L.new(lw.outputs['Facing'],mix.inputs[0]); e=N.new('ShaderNodeEmission'); L.new(mix.outputs[2],e.inputs[0]); lp=N.new('ShaderNodeLightPath'); st=N.new('ShaderNodeMix'); st.inputs[2].default_value=strength; st.inputs[3].default_value=2.3
        L.new(lp.outputs['Is Camera Ray'],st.inputs[0]); L.new(st.outputs[0],e.inputs[1])
        # light thrown on the wall keeps the pure colour
        e2=N.new('ShaderNodeEmission'); e2.inputs[0].default_value=(*c,1); e2.inputs[1].default_value=strength; ms=N.new('ShaderNodeMixShader'); L.new(lp.outputs['Is Camera Ray'],ms.inputs[0]); L.new(e2.outputs[0],ms.inputs[1]); L.new(e.outputs[0],ms.inputs[2]); L.new(ms.outputs[0],out.inputs[0])
    return mat(f'gas{g}{strength}',f)

def curve(points,closed,r,m,res=4,name='c'):
    cu=bpy.data.curves.new(name,'CURVE'); cu.dimensions='3D'; cu.bevel_depth=r; cu.bevel_resolution=res; cu.use_fill_caps=True
    sp=cu.splines.new('POLY'); sp.points.add(len(points)-1)
    for i,p in enumerate(points): sp.points[i].co=(*p,1)
    sp.use_cyclic_u=closed; o=bpy.data.objects.new(name,cu); bpy.context.collection.objects.link(o); cu.materials.append(m)
    for sp in cu.splines: sp.use_smooth=True
    return o

def sample(d,step=1.0):
    out=[]
    for sub in parse_path(d).continuous_subpaths():
        n=max(2,int(sub.length()/step)); closed=sub.isclosed()
        pts=[]
        for seg in sub:
            k=max(2,int(seg.length()/step)); pts+=[seg.point(i/k) for i in range(k)]
        if not closed: pts.append(sub[-1].end)
        clean=[pts[0]]
        for p in pts[1:]:
            if abs(p-clean[-1])>.05: clean.append(p)
        out.append((clean,closed))
    return out

def soften(pts,closed,k=2):
    for _ in range(k):
        n=len(pts); q=pts[:]
        for i in range(n):
            if not closed and i in(0,n-1): continue
            q[i]=(pts[i-1]+2*pts[i]+pts[(i+1)%n])/4
        pts=q
    return pts

def plane(name,sx,sz,loc,rot,m):
    me=bpy.data.meshes.new(name); me.from_pydata([(-sx/2,-sz/2,0),(sx/2,-sz/2,0),(sx/2,sz/2,0),(-sx/2,sz/2,0)],[],[(0,1,2,3)]); uv=me.uv_layers.new(); 
    for i,c in enumerate([(0,0),(1,0),(1,1),(0,1)]): uv.data[i].uv=c
    o=bpy.data.objects.new(name,me); o.location=loc; o.rotation_euler=rot; bpy.context.collection.objects.link(o); me.materials.append(m); return o

def brick_mat(col=(.17,.085,.10),wet=.35,scale=1.0):
    def f(m,nt,N,L):
        b=N['Principled BSDF']; tc=N.new('ShaderNodeTexCoord'); br=N.new('ShaderNodeTexBrick'); br.inputs['Scale'].default_value=1; br.offset=.5
        br.inputs['Color1'].default_value=(*col,1); br.inputs['Color2'].default_value=(col[0]*1.7,col[1]*1.55,col[2]*1.4,1); br.inputs['Mortar'].default_value=(.02,.017,.022,1)
        br.inputs['Mortar Size'].default_value=.007; br.inputs['Mortar Smooth'].default_value=.35; br.inputs['Brick Width'].default_value=.215*scale; br.inputs['Row Height'].default_value=.075*scale; br.inputs['Bias'].default_value=-.2
        L.new(tc.outputs['Object'],br.inputs['Vector'])
        n1=N.new('ShaderNodeTexNoise'); n1.inputs['Scale'].default_value=26; n1.inputs['Detail'].default_value=9; n1.inputs['Roughness'].default_value=.62; L.new(tc.outputs['Object'],n1.inputs['Vector'])
        n2=N.new('ShaderNodeTexNoise'); n2.inputs['Scale'].default_value=2.1; n2.inputs['Detail'].default_value=5; L.new(tc.outputs['Object'],n2.inputs['Vector'])
        mx=N.new('ShaderNodeMix'); mx.data_type='RGBA'; mx.blend_type='MULTIPLY'; mx.inputs[0].default_value=.75; L.new(br.outputs['Color'],mx.inputs[6]); cr=N.new('ShaderNodeValToRGB'); cr.color_ramp.elements[0].position=.3; cr.color_ramp.elements[0].color=(.35,.33,.36,1); cr.color_ramp.elements[1].position=.72; cr.color_ramp.elements[1].color=(1.5,1.4,1.4,1); L.new(n2.outputs[0],cr.inputs[0]); L.new(cr.outputs[0],mx.inputs[7]); L.new(mx.outputs[2],b.inputs['Base Color'])
        r=N.new('ShaderNodeMapRange'); r.inputs[1].default_value=.35; r.inputs[2].default_value=.7; r.inputs[3].default_value=wet; r.inputs[4].default_value=.78; L.new(n2.outputs[0],r.inputs[0]); L.new(r.outputs[0],b.inputs['Roughness'])
        b1=N.new('ShaderNodeBump'); b1.inputs['Strength'].default_value=.55; b1.inputs['Distance'].default_value=.004; L.new(n1.outputs[0],b1.inputs['Height']); b2=N.new('ShaderNodeBump'); b2.invert=True; b2.inputs['Strength'].default_value=1; b2.inputs['Distance'].default_value=.012; L.new(br.outputs['Fac'],b2.inputs['Height']); L.new(b1.outputs[0],b2.inputs['Normal']); L.new(b2.outputs[0],b.inputs['Normal'])
    return mat('brick',f)

def cam(loc,target,lens,s,fstop=None,focus=None):
    c=bpy.data.cameras.new('c'); c.lens=lens; o=bpy.data.objects.new('c',c); o.location=loc; d=Vector(target)-Vector(loc); o.rotation_euler=d.to_track_quat('-Z','Y').to_euler(); bpy.context.collection.objects.link(o); s.camera=o
    if fstop: c.dof.use_dof=True; c.dof.aperture_fstop=fstop; c.dof.focus_distance=(Vector(focus or target)-Vector(loc)).length
    return o

def area(loc,target,size,power,color,sy=None,gl=True):
    l=bpy.data.lights.new('a','AREA'); l.energy=power; l.color=color; l.size=size
    if sy: l.shape='RECTANGLE'; l.size_y=sy
    o=bpy.data.objects.new('a',l); o.location=loc; o.rotation_euler=(Vector(target)-Vector(loc)).to_track_quat('-Z','Y').to_euler(); o.visible_camera=False; o.visible_glossy=gl; bpy.context.collection.objects.link(o); return o

def render(s,path): s.render.filepath=path; s.render.image_settings.file_format='PNG'; bpy.ops.render.render(write_still=True)

def rrect(cx,cz,w,h,r,y,d,m):
    pts=[]
    for (x,z,a0) in((cx+w/2-r,cz+h/2-r,0),(cx-w/2+r,cz+h/2-r,90),(cx-w/2+r,cz-h/2+r,180),(cx+w/2-r,cz-h/2+r,270)):
        for i in range(9): a=math.radians(a0+i*90/8); pts.append((x+r*math.cos(a),z+r*math.sin(a)))
    n=len(pts); v=[(x,y,z) for x,z in pts]+[(x,y+d,z) for x,z in pts]; f=[tuple(range(n))]+[(i,(i+1)%n,n+(i+1)%n,n+i) for i in range(n)]
    me=bpy.data.meshes.new('r'); me.from_pydata(v,[],f); me.materials.append(m); o=bpy.data.objects.new('r',me); bpy.context.collection.objects.link(o)
    b=o.modifiers.new('b','BEVEL'); b.width=.006; b.segments=2; return o

PAINT={'cream':(.80,.72,.56),'night':(.016,.011,.02),'red':(.50,.055,.022),'teal':(.008,.135,.125),'amber':(.80,.36,.045)}
def place(tf):
    """SVG translate, rotate and scale, as one function on complex numbers"""
    x,y=map(float,_re.search(r'translate\(([-\d.]+) ([-\d.]+)\)',tf).groups()); a=float(_re.search(r'rotate\(([-\d.]+)\)',tf).group(1)); k=float(_re.search(r'scale\(([-\d.]+)\)',tf).group(1))
    m=_c.rect(k,math.radians(a)); return lambda p: p*m+complex(x,y)

def sign(ox,oz,s,y=-.09,strength=13,tube=1.0,back=True):
    """ox, oz: where the middle of the 1380 x 990 sign goes. s: metres per drawing unit. Parts come from sign.py"""
    D=_j.load(open(HERE + 'sign.json'))
    W=lambda p,at=0:(ox+(p.real-830)*s, y-at, oz-(p.imag-525)*s)
    for n in D['panels']:
        f=place(n['tf']); cu=bpy.data.curves.new('tin','CURVE'); cu.dimensions='2D'; cu.fill_mode='BOTH'; cu.extrude=.0035; cu.bevel_depth=.0015
        for pts,_ in sample(n['d'],2.0):
            sp=cu.splines.new('POLY'); sp.points.add(len(pts)-1); sp.use_cyclic_u=True
            for i,p in enumerate(pts): q=W(f(p)); sp.points[i].co=(q[0],q[2],0,1)
        o=bpy.data.objects.new('tin',cu); o.rotation_euler=(math.pi/2,0,0); o.location=(0,y-n['at'],0); bpy.context.collection.objects.link(o); cu.materials.append(principled('tin-'+n['ink'],PAINT[n['ink']],.42,0,Coat_Weight=.35,Coat_Roughness=.2))
    for t in D['tubes']:
        f=place(t['tf'])
        for pts,closed in sample(t['d'],2.0): pts=soften(pts,closed,3); curve([W(f(p),t['at']+.012) for p in pts],closed,t['w']*s*.5*tube,gas_mat(t['g'],strength),4)
    for w in D['words']:
        subs=[]
        for pts,closed in sample(w['d'],2.2/w['s'] if w['s']>1 else 2.6):
            P=[W(complex(w['x']+p.real*w['s'],w['y']+p.imag*w['s'])) for p in pts]; curve(P,True,w['w']*s*.5*tube,gas_mat(w['g'],strength),4); subs.append(P)
        if back:
            cu=bpy.data.curves.new('can','CURVE'); cu.dimensions='2D'; cu.fill_mode='BOTH'; cu.extrude=.02*s*300; cu.offset=0
            for P in subs:
                sp=cu.splines.new('POLY'); sp.points.add(len(P)-1); sp.use_cyclic_u=True
                for i,p in enumerate(P): sp.points[i].co=(p[0],p[2],0,1)
            o=bpy.data.objects.new('can',cu); o.rotation_euler=(math.pi/2,0,0); o.location=(0,y+.035,0); bpy.context.collection.objects.link(o); cu.materials.append(principled('can'+w['g'],(.045,.022,.018),.35,.3,Coat_Weight=.4))

W,H=1440,900; s=reset(w=int(W*k),h=int(H*k),spp=spp)
def ply(m,nt,N,L):
    b=N['Principled BSDF']; tc=N.new('ShaderNodeTexCoord'); mp=N.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value=(1.2,1,14); n=N.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value=3; n.inputs['Detail'].default_value=9; L.new(tc.outputs['Object'],mp.inputs[0]); L.new(mp.outputs[0],n.inputs['Vector']); cr=N.new('ShaderNodeValToRGB'); cr.color_ramp.elements[0].color=(.012,.010,.013,1); cr.color_ramp.elements[1].color=(.06,.045,.05,1); L.new(n.outputs[0],cr.inputs[0]); L.new(cr.outputs[0],b.inputs['Base Color']); b.inputs['Roughness'].default_value=.4; bp=N.new('ShaderNodeBump'); bp.inputs['Strength'].default_value=.4; bp.inputs['Distance'].default_value=.004; L.new(n.outputs[0],bp.inputs['Height']); L.new(bp.outputs[0],b.inputs['Normal'])
def paste(f):
    def fn(m,nt,N,L):
        t=N.new('ShaderNodeTexImage'); t.image=bpy.data.images.load(HERE+'print/'+LG+'-'+f+'.png'); b=N['Principled BSDF']; L.new(t.outputs[0],b.inputs['Base Color']); b.inputs['Coat Weight'].default_value=.55; b.inputs['Coat Roughness'].default_value=.12; b.inputs['Roughness'].default_value=.5
        tc=N.new('ShaderNodeTexCoord'); a=N.new('ShaderNodeTexNoise'); a.inputs['Scale'].default_value=5; a.inputs['Detail'].default_value=3; a.inputs['Distortion'].default_value=1.6; L.new(tc.outputs['Object'],a.inputs['Vector']); mp=N.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value=(7,1.1,1); L.new(tc.outputs['Object'],mp.inputs[0]); c=N.new('ShaderNodeTexNoise'); c.inputs['Scale'].default_value=2.4; c.inputs['Detail'].default_value=2; L.new(mp.outputs[0],c.inputs['Vector']); ad=N.new('ShaderNodeMath'); L.new(a.outputs[0],ad.inputs[0]); L.new(c.outputs[0],ad.inputs[1]); bp=N.new('ShaderNodeBump'); bp.inputs['Strength'].default_value=.5; bp.inputs['Distance'].default_value=.03; L.new(ad.outputs[0],bp.inputs['Height']); L.new(bp.outputs[0],b.inputs['Normal']); L.new(bp.outputs[0],b.inputs['Coat Normal'])
    return mat('p-'+f,fn)
plane('ply',14,5,(0,0,2.1),(math.pi/2,0,0),mat('ply',ply))
r=random.Random(12); order=['werewolf', 'kings-cup', 'beer-pong', 'the-informant', 'red-or-black', 'three-six-nine', 'count-to-21', 'paranoia', 'the-boss', 'medusa', 'never-have-i-ever', 'wheel-of-vice', 'bau-cua', 'spin-the-bottle', 'five-fingers', 'number-bomb', 'would-you-rather', 'truth-or-drink', 'closing-time', 'word-chain', 'flip-cup', 'most-likely-to', 'pyramid', 'three-man', 'xi-dach', 'sevens', 'ride-the-bus', 'secret-ballot', 'horse-race', 'big-or-small', 'two-truths', 'ship-captain-crew']
pw,ph=.66,.88; x=-3.0
for i in range(16):
    for row in range(2):
        k2=order[(i+row*16)%32]; z=.72+row*(ph+.012)+r.uniform(-.012,.012); plane('p',pw,ph,(-5.0+i*(pw+.008)+r.uniform(-.008,.008),-.006-.0012*((i+row)%3),z),(math.pi/2,r.uniform(-.012,.012),0),paste(k2))
def wet(m,nt,N,L):
    b=N['Principled BSDF']; b.inputs['Base Color'].default_value=(.018,.017,.021,1); tc=N.new('ShaderNodeTexCoord'); n=N.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value=1.4; n.inputs['Detail'].default_value=6; L.new(tc.outputs['Object'],n.inputs['Vector']); r=N.new('ShaderNodeMapRange'); r.inputs[1].default_value=.44; r.inputs[2].default_value=.60; r.inputs[3].default_value=.02; r.inputs[4].default_value=.42; L.new(n.outputs[0],r.inputs[0]); L.new(r.outputs[0],b.inputs['Roughness']); g=N.new('ShaderNodeTexNoise'); g.inputs['Scale'].default_value=120; g.inputs['Detail'].default_value=4; L.new(tc.outputs['Object'],g.inputs['Vector']); bp=N.new('ShaderNodeBump'); bp.inputs['Distance'].default_value=.004; L.new(r.outputs[0],bp.inputs['Strength']); L.new(g.outputs[0],bp.inputs['Height']); L.new(bp.outputs[0],b.inputs['Normal'])
plane('road',16,8,(0,-4,0),(0,0,0),mat('wet',wet))
rrect(0,.05,14,.10,.02,-.20,.20,principled('kerb',(.05,.048,.055),.35))
area((0,-5,3.2),(0,0,1.6),3.0,26,(1,.85,.74)); area((1.5,-4.2,3.2),(1.5,0,4.0),1.2,34,(1,.86,.70),gl=False)
# Real lamps over the posters, so every light in the picture has something it comes from.
iron=principled('iron',(.03,.028,.034),.4,.6)
for x in (-4.2,-2.4,-.6,1.2,3.0,4.8):
    curve([(x,-.02,2.66),(x,-.30,2.76),(x,-.52,2.74),(x,-.60,2.66)],False,.012,iron)
    bpy.ops.mesh.primitive_cone_add(vertices=48,radius1=.15,radius2=.035,depth=.15,end_fill_type='NOTHING',location=(x,-.60,2.60)); c=bpy.context.object; c.data.materials.append(principled('shade',(.42,.045,.02),.35,0,Coat_Weight=.5))
    bpy.ops.mesh.primitive_uv_sphere_add(radius=.04,location=(x,-.60,2.56)); bpy.context.object.data.materials.append(gas_mat('W',9))
    l=bpy.data.lights.new('lamp','SPOT'); l.energy=95; l.color=(1,.74,.46); l.spot_size=math.radians(112); l.spot_blend=.8; l.shadow_soft_size=.05; o=bpy.data.objects.new('lamp',l); o.location=(x,-.60,2.50); o.rotation_euler=(Vector((x,-.02,1.0))-Vector(o.location)).to_track_quat('-Z','Y').to_euler(); bpy.context.collection.objects.link(o)

b=plane('up',16,8,(0,.12,6.0),(math.pi/2,0,0),brick_mat(col=(.10,.05,.065),wet=.3,scale=1.5)); rrect(0,2.60,14,.10,.02,-.10,.16,principled('ledge',(.05,.045,.05),.35))
sign(1.62,3.86,.0026,y=-.16,strength=4); cam((.0,-8.9,2.66),(0,0,2.87),37,s)
t=time.time(); render(s,HERE+f'print/wall-{which}-{LG}.png'); print('sec',which,time.time()-t)
