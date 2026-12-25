"""Grade the tailoring patterns, then reorient every sewn surface.
The frame is 1.90 m to the top of the head in shoes. The groom comes
above that line. Coordinates are in millimetres, as in the pattern book.
The arm and leg landmarks are shared with src/vale/pose.ts.
"""
from workshop import np,poly,xyz,mix,unit,smooth,bell

# Chest, shoulder and sleeve balance stations in the block's coordinates.
# Height, half breadth factor, projection to front and back, height gain.
CHEST=[
    [803,1.058,1.081,1.110,24],[955,1.069,1.069,1.139,30],
    [1085,1.038,1.077,1.088,37],[1155,1.026,1.069,1.085,42],
    [1220,1.084,1.088,1.112,50],[1305,1.170,1.166,1.181,59],
    [1380,1.199,1.180,1.204,68],[1450,1.192,1.140,1.196,77],
    [1490,1.185,1.133,1.172,81],[1520,1.166,1.138,1.158,79],
    [1560,1.153,1.126,1.170,68],[1610,1.142,1.109,1.169,60],
]
def coat(v):
    x,y,z=v.T
    sx,front,back,rise=np.moveaxis(poly(CHEST,y),-1,0)
    side=smooth(-36.,36.,z)
    reach=mix(back,front,side)
    # Keep room over pectoralis and shoulder blades, ease over the
    # abdomen. Carve the hollow below the shoulder at the side seam.
    chest=bell(abs(x)-94,y-1364,87,77)*smooth(49.,111.,z)
    scapula=bell(abs(x)-103,y-1404,72,79)*smooth(-29.,-91.,z)
    lat=bell(abs(x)-129,y-1310,67,71)*smooth(-22.,-74.,z)
    spine=bell(x,y-1316,21,163)*smooth(-28.,-86.,z)
    back_dart=bell(abs(x)-115.,y-1237.,19.,126.)*smooth(-38.,-74.,z)
    zz=z*reach+chest*9.6-11.6*scapula-5.*lat+6.4*spine+3.6*back_dart
    xx=x*sx
    yy=y+rise+4.7*bell(abs(x)-165.,y-1491.,68.,55.)
    return xyz(xx,yy,zz)

# The sleeve gains width around the deltoid, the biceps and the triceps
# separately. Leave the turnback and the watch on the existing wrist size.
def sleeve(v):
    from sleeves import SLEEVE_FORM
    x,y,z=v.T
    cx,cz=poly(SLEEVE_FORM,y)[:,:2].T
    shift,gain,side,deep=poly([
        [882,32,32,1.,1.],[934,32,33,1.,1.],[1040,32,42,1.114,1.126],
        [1114,32,47,1.115,1.114],[1161,32,51,1.090,1.106],
        [1208,32,55,1.126,1.165],[1298,33,62,1.225,1.245],
        [1350,33,67,1.186,1.231],[1399,32,72,1.193,1.224],
        [1447,32,79,1.217,1.207],[1480,32,83,1.22,1.184],
        [1516,33,84,1.18,1.173]],y).T
    xx=np.sign(x)*(cx+shift+(abs(x)-cx)*side)
    zz=cz+(z-cz)*deep+2.26*bell(z-48.,y-1300.,24.,94.)
    yy=y+gain
    return xyz(xx,yy,zz)

def trouser(v):
    from trousers import CUT
    x,y,z=v.T
    cx,cz=poly(CUT,y)[:,:2].T
    gain,breadth,depth,move=poly([
        [75,0,1.026,1.016,0],[131,.4,1.048,1.038,0],
        [239,4.,1.095,1.111,.9],[339,8.,1.134,1.183,2.2],
        [430,11.,1.122,1.147,2.7],[516,14.,1.082,1.106,3.],
        [579,16.,1.146,1.188,4.],[680,20.,1.203,1.251,6.6],
        [749,23.,1.179,1.220,7.4],[828,25.,1.133,1.153,8.1],
        [970,30.,1.08,1.100,7.1],[1070,36.,1.051,1.069,4.3]],y).T
    # Progressively ease the seams into a continuous seat, preserving
    # both the centre line and the corners of the fly.
    a=abs(x)
    outer=cx+(a-cx)*breadth+move
    blend=smooth(777.,926.,y)
    xx=np.sign(x)*mix(mix(a,outer,smooth(0.,39.,a)),a*(1.08-.033*smooth(964.,1067.,y)),blend)
    glute=bell(a-93.,y-900.,79.,89.)*smooth(-46.,-91.,z)
    quad=bell(a-109.,y-733.,59.,113.)*smooth(30.,76.,z)
    calf=bell(a-107.,y-353.,43.,82.)*smooth(-21.,-43.,z)
    zz=cz+(z-cz)*depth-6.71*glute+4.61*quad-3.31*calf
    return xyz(xx,y+gain,zz)

def grade(parts,first,form):
    """Each part keeps its UVs, skinning and details. Transform normals
    by the cofactor matrix of the local deformation before the AO bake.
    Grouping pieces keeps pattern interpolation cheap on the authoring CPU.
    """
    groups=[v for v,_ in parts[first:]]
    count=np.cumsum([len(v) for v in groups])
    vertices=np.concatenate(groups)
    x=vertices[:,:3]
    new=form(x)
    n=vertices[:,3:6]
    basis=[(form(x+d)-new) for d in np.eye(3)*.017]
    a,b,c=basis
    adjusted=unit(n[:,:1]*np.cross(b,c)+n[:,1:2]*np.cross(c,a)+n[:,2:]*np.cross(a,b))
    for stop,v in zip(count,groups):
        v[:,:3]=new[stop-len(v):stop]
        v[:,3:6]=adjusted[stop-len(v):stop]

def cuffs(parts,first):
    # Move the entire articulated hand and watch as a unit. Never
    # stretch the watch case or its dial when grading a garment.
    for v,_ in parts[first:]:
        v[:,0]+=32.*np.sign(v[:,0])
        v[:,1]+=32.
