"""Three-dimensional centre lines. Cross section is expanded in the vertex
shader so a .09 mm fibre does not disappear when a viewer orbits a lock."""
from workshop import *
from face import ORIGIN
from scipy.ndimage import gaussian_filter1d

# Roots to ends, left = wearer's left. Swept waved hair and one forward curl.
SWEPT=[
 (11.,[(14,70,6),(21,80,19),(15,91,30),(-2,94,36),(-25,87,29),(-41,73,18),(-45,57,13),(-40,36,21),(-44,30,21),(-51,32,18)]),
 (7.3,[(8,68,4),(7,82,21),(-6,86,29),(-30,82,23),(-43,67,12),(-50,54,-3),(-55,50,-10),(-62,45,-14)]),
 (13.,[(27,69,9),(35,83,14),(34,101,17),(17,111,15),(-9,107,19),(-33,110,8),(-55,99,-11),(-61,90,-31)]),
 (9.,[(9,70,6),(10,81,19),(3,96,29),(-24,106,19),(-43,111,2),(-50,114,-23),(-39,121,-41)]),
 (10.,[(32,70,-7),(46,80,8),(57,88,3),(68,77,-11),(77,66,-28),(85,54,-48),(83,42,-69)]),
 (9.,[(-11,68,13),(-33,72,20),(-50,66,9),(-68,58,-16),(-81,49,-28),(-85,52,-50),(-84,60,-66)]),
]
# A few longer guide groups to bridge the open temples.
TEMPLE=[
 [(55,45,-23),(63,51,-17),(74,54,-18),(85,46,-33),(91,43,-60),(87,55,-81),(82,58,-104)],
 [(44,62,-17),(50,69,-3),(66,70,-12),(81,66,-25),(90,69,-47),(83,81,-66)],
 [(66,15,-41),(73,24,-37),(82,29,-39),(87,33,-58),(90,31,-81),(84,37,-107)],
 [(68,-1,-51),(72,10,-50),(79,20,-54),(84,23,-68),(82,30,-88)],
 [(57,27,-37),(65,41,-29),(76,44,-26),(85,36,-34),(89,31,-52),(85,30,-79)],
]

def ribbons(lines,width,normal,colours,flex,ambient):
    b,m,_=lines.shape
    p=np.repeat(lines.reshape(-1,3),2,axis=0)
    tangent=unit(np.gradient(lines,axis=1))
    data=np.empty((b,m,2,4))
    data[:,:,:,:3]=tangent[:,:,None,:]
    data[:,:,0,3]=-width
    data[:,:,1,3]=width
    uv=np.repeat(np.column_stack([colours,np.ones(b)]),m*2,axis=0)
    tint=np.broadcast_to([1.,0.,1.,1.],(b,m,4)).copy()
    tint[:,:,0]=ambient
    tint[:,:,1]=flex
    ta=np.repeat(tint.reshape(-1,4),2,axis=0)
    ix=grid(2,m)
    f=ix[None]+(np.arange(b)*m*2)[:,None,None]
    return mesh(p+ORIGIN,f.reshape(-1,3),n=np.repeat(normal.reshape(-1,3),2,axis=0),uv=uv,spec=data.reshape(-1,4),tint=ta,rig=4)

def pigment(rng,count):
    f=rng.random((count,1))**1.88
    return mix(np.array([[.165,.108,.078]]),np.array([[.566,.459,.366]]),f)
def locks(path,radius,rng,count,steps,fine,loose=False):
    s=np.linspace(0.,1.,steps)
    knot=curve(path,s)
    u,v=axes_along(knot)
    phi=rng.random((count,1))*TAU+np.sin(4*s)*.12+s*rng.normal(.74,.5,(count,1))
    shape=poly([[0,.65],[.28,1.],[.55,.63],[.75,.392],[.92,.24],[1,.025]],s).ravel()
    if loose:shape=.22+.78*np.sin(PI*s)
    d=radius*shape*rng.uniform(.10,1.,(count,1))**.65
    d*=rng.choice([1.,1.62,2.02],p=[.86,.115,.025],size=(count,1))
    offset=(np.cos(phi)[:,:,None]*u+np.sin(phi)[:,:,None]*v*.78)*d[:,:,None]
    fly=(rng.normal(size=(count,1,3))*s[None,:,None]**2)*.047*radius
    fly+=rng.normal(size=(count,1,3))*np.maximum(0.,1.-2.4*s[None,:,None])*2.2
    wave=np.sin(15*s[None,:]+rng.random((count,1))*TAU)*.32
    pts=knot[None]+offset+fly+v[None]*wave[:,:,None]
    width=(.53+.49*np.sin(PI*s))*(1.-.988*smooth(.68,1.,s))
    width=width[None]*rng.uniform(.052,.17,(count,1))*(1. if fine else 1.84)
    radial=unit(pts-[0,8,-72])
    normal=unit(radial+.19*unit(offset))
    flex=(.39+.61*s)*np.ones((count,1)) if not loose else .46+.32*s
    # More visible outer filaments catch a cooler, lighter glint.
    ambient=sat(.48+.48*s+.24*np.sum(radial*unit(offset),axis=2))
    return ribbons(pts,width,normal,pigment(rng,count),flex,ambient)
def wisps(p,n,g,rng,count,steps,fine):
    use=np.flatnonzero((g>.1)&(p[:,1]>-73.)&(n[:,1]>-.72))
    chosen=rng.choice(use,count,replace=False)
    root=p[chosen]
    outward=n[chosen]
    x,y,z=root.T
    a=np.sign(x)
    # The near temple sweeps behind the ear, the back descends to the nape.
    front=smooth(-51,21,z)
    volume=smooth(65,105,y)
    direction=xyz(np.where(x<27.,-1.,1.)*front-.23*a*(1.-front),
                  -.98+front*1.79+volume*.78,
                  -1.+smooth(-119,-167,z)*.98)
    direction+=rng.normal(size=(count,3))*.25
    d=unit(direction-(direction*outward).sum(axis=1)[:,None]*outward)
    b=np.cross(d,outward)
    s=np.linspace(0.,1.,steps)[None,:]
    length=rng.uniform(10.,39.,(count,1))
    phase=rng.random((count,1))*PI
    lift=rng.uniform(2.,6.2,(count,1))
    lift[rng.random(count)>.872]*=1.88
    rise=lift*np.sin(PI*s)-1.40-.28*s*s*length
    turn=(np.sin(s*6.+phase)-np.sin(phase))*length*.055
    pts=root[:,None]+outward[:,None]*rise[:,:,None]+d[:,None]*(length*s)[:,:,None]+b[:,None]*turn[:,:,None]
    width=rng.uniform(.043,.131,(count,1))*(1. if fine else 1.5)*(1.-.991*s**1.7)
    flex=s*(.37+.56*smooth(-49.,109.,y)[:,None])
    return ribbons(pts,width,np.broadcast_to(outward[:,None],pts.shape),pigment(rng,count),flex,.74+.17*s)
def fibres(p,n,g,fine):
    rng=np.random.default_rng(6205)
    group=[]
    for i,(r,path) in enumerate(SWEPT):
        count=[267,66,50,47,36,40][i]
        group.append(locks(path,r,rng,count if fine else max(8,count//3),31 if fine else 20,fine))
    for side in (-1,1):
        for k,path in enumerate(TEMPLE):
            pth=np.array(path,dtype=float)*[side,1,1]
            pth[:3]*=[.93,1.,1.14]
            pth[0,1]+=7.
            pth[3:,0]*=.95
            pth[:,1]+=np.sin(np.arange(len(pth))*.78+k*1.64)*side*3.02
            group.append(locks(pth,7.,rng,32 if fine else 10,16 if fine else 11,fine,True))
    group.append(wisps(p,n,g,rng,1024 if fine else 253,11 if fine else 6,fine))
    return combine(group)
