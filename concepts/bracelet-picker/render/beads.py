# Renders the nine concept bracelets. pip install bpy, then: python beads.py rose,moss 1100 64
import os,bpy,math,random,sys,bmesh
from mathutils import Vector,Matrix
a=sys.argv; names=a[1].split(','); RES=int(a[2]); SPP=int(a[3])
def lin(h):
    h=h.lstrip('#');return tuple((lambda c:c/12.92 if c<=.04045 else((c+.055)/1.055)**2.4)(int(h[i:i+2],16)/255) for i in(0,2,4))+(1,)
def setup():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s=bpy.context.scene;s.render.engine='CYCLES';c=s.cycles;c.device='CPU';c.samples=SPP;c.use_adaptive_sampling=True;c.adaptive_threshold=.03
    c.use_denoising=True;c.max_bounces=8;c.caustics_reflective=False;c.caustics_refractive=False
    s.render.film_transparent=True;s.render.resolution_x=s.render.resolution_y=RES
    s.render.image_settings.file_format='PNG';s.render.image_settings.color_mode='RGBA'
    s.view_settings.view_transform='Standard';s.view_settings.exposure=-.12
    w=bpy.data.worlds.new('w');s.world=w;w.use_nodes=True
    n=w.node_tree.nodes;n['Background'].inputs[0].default_value=(1,.95,.88,1);n['Background'].inputs[1].default_value=.8
    T=w.node_tree;tc=n.new('ShaderNodeTexCoord');mp=n.new('ShaderNodeMapping');wv=n.new('ShaderNodeTexWave');rp=n.new('ShaderNodeValToRGB')
    mp.inputs['Rotation'].default_value=(.4,.7,.3);wv.inputs['Scale'].default_value=.55;wv.inputs['Distortion'].default_value=1.5;wv.inputs['Detail'].default_value=0
    rp.color_ramp.elements[0].position=.25;rp.color_ramp.elements[0].color=(.10,.08,.09,1);rp.color_ramp.elements[1].position=.8;rp.color_ramp.elements[1].color=(1,.96,.9,1)
    T.links.new(tc.outputs['Generated'],mp.inputs[0]);T.links.new(mp.outputs[0],wv.inputs[0]);T.links.new(wv.outputs['Fac'],rp.inputs[0]);T.links.new(rp.outputs[0],n['Background'].inputs[0])
    def L(loc,size,e,col=(1,1,1)):
        d=bpy.data.lights.new('l','AREA');d.energy=e;d.size=size;d.color=col;o=bpy.data.objects.new('l',d);s.collection.objects.link(o);o.location=loc;o.rotation_euler=(-Vector(loc)).to_track_quat('-Z','Y').to_euler()
    L((-4,5,7),2.5,560);L((6,1,5),1.2,260,(1,.93,.82));L((0,-7,4),3,150,(.85,.92,1))
    # dark cards give the metal and gems contrast
    cam=bpy.data.cameras.new('c');cam.type='ORTHO';cam.ortho_scale=7.9;o=bpy.data.objects.new('c',cam);s.collection.objects.link(o);o.location=(0,-2.6,12);o.rotation_euler=(math.atan2(2.6,12),0,0);s.camera=o
M={}
def mat(kind,col,col2=None,scale=3):
    k=(kind,col,col2,scale)
    if k in M:return M[k]
    m=bpy.data.materials.new('m');m.use_nodes=True;t=m.node_tree;b=t.nodes['Principled BSDF'];I=b.inputs
    I['Base Color'].default_value=lin(col)
    if kind=='gold':I['Metallic'].default_value=1;I['Roughness'].default_value=.16
    else:
        I['Roughness'].default_value={'gem':.03,'stone':.13,'pearl':.22,'milk':.12}[kind];I['Coat Weight'].default_value=.4;I['Coat Roughness'].default_value=.03
        if kind=='gem':I['Transmission Weight'].default_value=.72;I['IOR'].default_value=1.6
        if kind in('milk','pearl'):I['Subsurface Weight'].default_value=.35;I['Subsurface Scale'].default_value=.12
        if kind=='milk':I['Transmission Weight'].default_value=.25
        if kind=='pearl':I['Sheen Weight'].default_value=.3;I['Coat Weight'].default_value=.8;I['Coat Tint'].default_value=(1,.9,.93,1)
        if col2:
            N=t.nodes;tc=N.new('ShaderNodeTexCoord');oi=N.new('ShaderNodeObjectInfo');ad=N.new('ShaderNodeVectorMath');no=N.new('ShaderNodeTexNoise');r=N.new('ShaderNodeValToRGB')
            sc=N.new('ShaderNodeVectorMath');sc.operation='SCALE';sc.inputs['Scale'].default_value=40;t.links.new(oi.outputs['Random'],sc.inputs[0])
            t.links.new(tc.outputs['Object'],ad.inputs[0]);t.links.new(sc.outputs[0],ad.inputs[1]);t.links.new(ad.outputs[0],no.inputs['Vector'])
            no.inputs['Scale'].default_value=scale;no.inputs['Detail'].default_value=7;no.inputs['Distortion'].default_value=1.2
            r.color_ramp.elements[0].position=.38;r.color_ramp.elements[1].position=.66;r.color_ramp.elements[0].color=lin(col);r.color_ramp.elements[1].color=lin(col2)
            t.links.new(no.outputs['Fac'],r.inputs[0]);t.links.new(r.outputs[0],I['Base Color'])
    M[k]=m;return m
G={}
def geo(shape):
    if shape in G:return G[shape]
    bm=bmesh.new();smooth=True
    if shape in('round','disc','ovoid','baroque'):
        bmesh.ops.create_uvsphere(bm,u_segments=40,v_segments=24,radius=.5)
        for v in bm.verts:
            x,y,z=v.co
            if shape=='disc':v.co=(x*.42 if abs(x)<.1 else math.copysign(.21*min(1,(abs(x)/.5)**.35),x),y,z)
            if shape=='ovoid':v.co.x*=1.45
            if shape=='baroque':v.co*=1+.09*math.sin(7*x+3*y)+.07*math.cos(6*z-4*x)
    elif shape in('facet','rondelle'):
        n=10;w=.36 if shape=='rondelle' else .46
        P=[(-w,.16),(-w*.55,.42),(0,.5),(w*.55,.42),(w,.16)];R=[]
        for i,(x,r) in enumerate(P):R.append([bm.verts.new((x,r*math.cos(2*math.pi*(j+.5*(i%2))/n),r*math.sin(2*math.pi*(j+.5*(i%2))/n))) for j in range(n)])
        bmesh.ops.convex_hull(bm,input=bm.verts[:]);smooth=False
    elif shape=='nugget':
        random.seed(5)
        for i in range(26):
            v=Vector((random.gauss(0,1),random.gauss(0,1),random.gauss(0,1))).normalized()*.55;bm.verts.new((v.x*1.05,v.y,v.z*.85))
        bmesh.ops.convex_hull(bm,input=bm.verts[:]);smooth=False
    me=bpy.data.meshes.new(shape);bm.to_mesh(me);bm.free()
    for p in me.polygons:p.use_smooth=smooth
    G[shape]=me;return me
def add(shape,m,loc,ang,size,roll=0):
    me=geo(shape).copy();me.materials.append(m);o=bpy.data.objects.new('b',me);bpy.context.collection.objects.link(o);o.location=loc;o.scale=(size,)*3;o.rotation_euler=Matrix.Rotation(ang,4,'Z').__matmul__(Matrix.Rotation(roll,4,'X')).to_euler()
    if not me.polygons[0].use_smooth:
        b=o.modifiers.new('b','BEVEL');b.width=.012;b.segments=2
    return o
def torus(loc,R,r,rot,m):
    bpy.ops.mesh.primitive_torus_add(major_radius=R,minor_radius=r,major_segments=64,minor_segments=16,location=loc,rotation=rot);o=bpy.context.object;bpy.ops.object.shade_smooth();o.data.materials.append(m);return o
def charm(kind,loc,s,m,m2):
    pts=[]
    if kind=='heart':
        for i in range(60):t=2*math.pi*i/60;pts.append((16*math.sin(t)**3/17,(13*math.cos(t)-5*math.cos(2*t)-2*math.cos(3*t)-math.cos(4*t))/17-.1))
    if kind=='star':
        for i in range(16):r=[1.05,.3,.62,.3][i%4];t=math.pi/2+2*math.pi*i/16;pts.append((r*math.cos(t),r*math.sin(t)))
    if kind=='moon':
        for i in range(41):t=math.radians(60+240*i/40);pts.append((math.cos(t),math.sin(t)))
        for i in range(1,40):t=math.radians(293-226*i/40);pts.append((.36+.86*math.cos(t),.86*math.sin(t)))
    if kind=='leaf':
        for i in range(25):t=i/24;pts.append((.52*math.sin(math.pi*t)**.8,1-2*t))
        for i in range(1,24):t=1-i/24;pts.append((-.52*math.sin(math.pi*t)**.8,1-2*t))
    if kind=='flower':
        for i in range(120):t=2*math.pi*i/120;r=.72+.28*abs(math.cos(2.5*t))**.6;pts.append((r*math.sin(t),r*math.cos(t)))
    if kind=='drop':
        for i in range(60):t=2*math.pi*i/60;pts.append((.62*math.sin(t)*(1-math.cos(t))**.5*.8,math.cos(t)))
    if kind=='disc':
        for i in range(72):t=2*math.pi*i/72;pts.append((math.cos(t)*.85,math.sin(t)*.85))
    for _ in range(2):
        z=pts;pts=[]
        for i in range(len(z)):
            (x0,y0),(x1,y1)=z[i],z[(i+1)%len(z)];pts+=[(.75*x0+.25*x1,.75*y0+.25*y1),(.25*x0+.75*x1,.25*y0+.75*y1)]
    c=bpy.data.curves.new('c','CURVE');c.dimensions='2D';c.fill_mode='BOTH';c.extrude=.03;c.bevel_depth=.045;c.bevel_resolution=4;sp=c.splines.new('POLY');sp.points.add(len(pts)-1);sp.use_cyclic_u=True
    for p,(x,y) in zip(sp.points,pts):p.co=(x*s,y*s,0,1)
    o=bpy.data.objects.new('c',c);bpy.context.collection.objects.link(o);top=max(y for x,y in pts)*s;X,Y=loc
    cy=Y-.2-top;o.location=(X,cy,.12);o.rotation_euler=(-.12,.14,.05);c.materials.append(m)
    torus((X,Y-.1,.1),.12,.028,(.5,.5,0),m)
    if m2:add('facet',m2,(X+(-.62*s if kind=='moon' else 0),cy+(0 if kind!='heart' else .02),.2),0,.42*s if kind!='flower' else .55*s,.4)
W='#F7F0E6'
# spec: pattern of (shape, material, size); s = gold spacer disc, o = small gold ball
def spec(n):
    gd=mat('gold','#F0C678')
    S=('disc',gd,.27);O=('round',gd,.17)
    pearl=('round',mat('pearl','#F6EDE6'),.40);bar=('baroque',mat('pearl','#F4EAE4'),.5)
    if n=='moon':
        A=('rondelle',mat('milk','#DCE8F6','#F7FAFF'),.60);B=('facet',mat('gem','#BFD8F2'),.36);C=('facet',mat('stone','#7C8FA8','#B9CCE2'),.40)
        return [A,S,B,pearl,B,S,C,O,C,S],'moon',mat('gem','#CFE4FA')
    if n=='moss':
        A=('round',mat('stone','#3F5B32','#A9B77C',4),.56);B=('facet',mat('gem','#A8C84E'),.40);C=('rondelle',mat('gem','#5F7F2C'),.42)
        return [A,S,B,B,S,C,O,pearl,O,C,S],'leaf',None
    if n=='neon':
        A=('round',mat('milk','#A8E03A','#D7F77A'),.54);B=('facet',mat('stone','#17191A','#2C3130'),.38);C=('rondelle',mat('gem','#CFF25A'),.42)
        return [A,O,A,S,B,B,B,S,C,S,B,B,B,S],'drop',mat('gem','#C8F04A')
    if n=='ember':
        A=('facet',mat('gem','#D8451A'),.50);B=('round',mat('stone','#B4381A','#F08A4A',2.5),.46);C=('rondelle',mat('gem','#F6A23C'),.40);D=('nugget',mat('stone','#F2C9A0','#D9703A'),.52)
        return [A,S,C,B,O,B,C,S,D,S],'star',mat('gem','#FF8A3C')
    if n=='coral':
        A=('round',mat('stone','#F0604C','#FF8E78',2),.44);B=('rondelle',mat('milk','#FFC2B4','#FFE3DA'),.46);
        return [A,A,O,B,S,pearl,S,B,O,A],'drop',mat('gem','#FF7F68')
    if n=='rose':
        A=('facet',mat('milk','#F3A6B8','#FBD3DC'),.54);B=('rondelle',mat('gem','#F7B9C8'),.40);C=('facet',mat('gem','#D86584'),.34)
        return [A,S,B,bar,B,S,C,O,C,S],'heart',mat('gem','#F08BA6')
    if n=='garnet':
        A=('facet',mat('gem','#8E1230'),.50);B=('round',mat('stone','#5A0E20','#8E2A3C'),.42);C=('rondelle',mat('gem','#D05A74'),.38)
        return [A,O,A,S,C,pearl,C,S,B,O,B,S],'heart',mat('gem','#A3173A')
    if n=='lilac':
        A=('facet',mat('gem','#9A78E0'),.52);B=('round',mat('milk','#C9BCF4','#EDE6FF'),.46);C=('rondelle',mat('gem','#6F8BE8'),.40)
        return [A,S,B,C,O,C,B,S,pearl,S],'flower',mat('gem','#F0BE3C')
    if n=='onyx':
        A=('round',mat('stone','#0E0E10','#1A1A1D'),.52);B=('facet',mat('stone','#101012','#2A2A2E'),.38);P=('round',mat('pearl','#F8F4F0'),.52)
        return [A,O,P,O,A,S,B,B,B,S],'disc',mat('gem','#F4F4F4')
def build(n):
    M.clear();G.clear();setup();pat,ch,cm=spec(n);gd=mat('gold','#F0C678');rnd=random.Random(n)
    RX,RY,CY=2.62,2.5,.42
    N=4000;P=[(RX*math.sin(2*math.pi*i/N),CY+RY*math.cos(2*math.pi*i/N)*(1 if math.cos(2*math.pi*i/N)>0 else 1)) for i in range(N+1)]
    S=[0]
    for i in range(N):S.append(S[-1]+math.dist(P[i],P[i+1]))
    T=S[-1];gap=.44
    wid={'disc':.40,'facet':.92,'rondelle':.72,'nugget':1.05,'baroque':1.04,'round':.985,'ovoid':1.4}
    # half strand from clasp down to the bottom, mirrored: symmetric layouts read as designed
    half=(T/2-gap);seq=[];u=0;i=0
    ends=[('round',gd,.2),('disc',gd,.3)]
    q=ends[:]
    while True:
        first=bool(q);b=q.pop(0) if q else pat[i%len(pat)]
        if not first:b=(b[0],b[1],b[2]*1.32)
        if not first:i+=1
        w=wid[b[0]]*b[2]
        if u+w>half-.16:break
        seq.append((b,u+w/2,w));u+=w
    k=(half-.15)/u
    def at(s):
        import bisect
        j=min(max(bisect.bisect(S,s),1),N);p,qv=P[j-1],P[j];return p,math.atan2(qv[1]-p[1],qv[0]-p[0])
    for side in(0,1):
        for b,c,w in seq:
            s=gap+c*k;s=s if side==0 else T-s;p,an=at(s);z=rnd.uniform(-.02,.02)
            o=add(b[0],b[1],(p[0],p[1],z),an+rnd.uniform(-.05,.05),b[2]*rnd.uniform(.97,1.03),rnd.uniform(0,6))
            o.scale.x*=k
    # bottom centre ring and charm
    add('round',gd,(0,CY-RY,0),0,.3)
    # cord
    c=bpy.data.curves.new('s','CURVE');c.dimensions='3D';c.bevel_depth=.022;sp=c.splines.new('POLY');A=[P[j] for j in range(int(N*.02),int(N*.98),20)];sp.points.add(len(A)-1)
    for q_,(x,y) in zip(sp.points,A):q_.co=(x,y,0,1)
    o=bpy.data.objects.new('s',c);bpy.context.collection.objects.link(o);c.materials.append(gd)
    # spring gate ring clasp at the top
    torus((0,CY+RY+.12,.05),.3,.058,(0,0,0),gd)
    for sx in(-1,1):
        p,an=at(gap*.72 if sx>0 else T-gap*.72);torus((p[0]*.98,p[1]+.02,.03),.1,.026,(.7,0,.3*sx),gd)
    charm(ch,(0,CY-RY-.12),.52,gd,cm)
    bpy.context.scene.render.filepath=os.path.join(os.path.dirname(os.path.abspath(__file__)),f'{n}.png');bpy.ops.render.render(write_still=True)
for n in names:build(n)
