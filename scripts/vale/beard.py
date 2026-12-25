"""Very short guard hairs. Scatter over the actual triangles, using local
skin normals as a growth field. The pigment in the plates survives at
distance. Geometry is reserved for close inspection and shares the groom.
"""
from workshop import *
from face import ORIGIN
from locks import ribbons

def field(p):
    x,y,z=p.T
    a=abs(x)
    # Moustache clears the nostril rim, the smile and the vermilion.
    upper=smooth(-48.,-54.,y+.016*a*a)*smooth(-69.,-63.,y+.009*a*a)
    upper*=smooth(30.,19.,a)*smooth(25.,31.,z)
    under=bell(x,y+87.1,9.,4.3)*smooth(17.,27.,z)
    sideburn=smooth(-11.,-29.,y)*smooth(-69.,-55.,z)*smooth(-18.,-38.,z)
    sideburn*=smooth(56.,69.,a)*smooth(-92.,-63.,y)
    panel=smooth(-37.,-48.,y-.34*z)*smooth(25.,46.,a)*smooth(-90.,-54.,z)
    panel*=smooth(-128.,-84.,y)*smooth(-19.,-66.,y)
    jaw=smooth(-83.,-104.,y-.08*z)*smooth(-136.,-114.,y)*smooth(-49.,-17.,z)
    corner=smooth(-58.,-69.,y)*smooth(24.,33.,a)*smooth(51.,39.,a)*smooth(2.,16.,z)
    chin=bell(a-14.,y+105.,18.,12.)*smooth(6.,23.,z)
    density=np.maximum.reduce([sideburn*.77,panel*.51,jaw*.86,corner*.47,
                               upper,under*.88,chin])
    return density,upper

def guard(skin):
    vertices,f=skin
    p=vertices[:,:3]-ORIGIN
    n=vertices[:,3:6]
    rng=np.random.default_rng(44831)
    # Draw a point uniformly per unit area, reject rather than wrapping
    # a hair from a bare patch across the lip or the submandibular rim.
    a,b,c=np.moveaxis(p[f],1,0)
    area=norm(np.cross(b-a,c-a))
    w=area*field((a+b+c)/3.)[0]*(vertices[f,25].mean(axis=1)>.72)
    batch=7900
    triangles=f[rng.choice(len(f),size=batch,p=w/w.sum())]
    r=rng.random((batch,2))
    r[r.sum(axis=1)>1]=1-r[r.sum(axis=1)>1]
    bary=np.column_stack([r,1.-r.sum(axis=1)])
    def point(s):return (s[triangles]*bary[:,:,None]).sum(axis=1)
    pos=point(p)
    normal=unit(point(n))
    density,upper=field(pos)
    inside=density>.055
    pos,normal=pos[inside],normal[inside]
    upper=upper[inside]
    x,y,z=pos.T
    count=len(pos)
    d=xyz(np.sign(x)*(.392*upper+.191*smooth(0.,-54.,z)),-.91,-.317)
    d+=.286*rng.standard_normal((count,3))
    tangent=unit(d-(normal*d).sum(axis=1)[:,None]*normal)
    slant=rng.uniform(.46,1.32,(count,1))
    direction=unit(normal+tangent*slant)
    length=rng.uniform(.44,1.16,(count,1))*(1.+.25*upper[:,None])
    tips=pos+direction*length
    roots=pos-normal*.048
    lines=np.stack([roots,tips],axis=1)
    width=rng.uniform(.032,.061,(count,1))*[1.,.367]
    pigment=rng.uniform(.14,.41,(count,1))*[1.,.791,.634]
    # Each follicle keeps the local neck and jaw influences of its root.
    v,f=ribbons(lines,width,np.repeat(normal[:,None],2,axis=1),pigment,0.,.87)
    v[:,21:25]=np.tile([4,3,2,0],(len(v),1))
    v[:,25:]=np.repeat(point(vertices[:,25:])[inside],4,axis=0)
    return v,f

def trim(parts,fine):
    if fine:parts['locks']=combine([parts['locks'],guard(parts['skin'])])
    return parts
