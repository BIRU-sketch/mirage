"""The swept pompadour, temple taper and wavy nape are cut in polar
cross-sections over the fitted skull. The outer curls have their own guides.
Widths are real distances (millimetres), independent of screen resolution.
"""
from workshop import *
from face import ORIGIN,carve
from scipy.spatial import ConvexHull

CENTRE=np.array([0.,0.,-76.])
# Polar angle from the glabella, location of the hairline and maximum lift.
PROFILE=np.array([
 [0,67,39],[13,72,41],[23,77,40],[32,74,36],[42,63,30],
 [51,48,26],[57,33,25],[62,21,22],[69,7,17],[75,12,17],
 [82,17,17],[91,23,18],[101,20,18],[107,8,19],[112,-12,17],
 [120,-37,14],[135,-47,13],[151,-56,13],[165,-64,14],[180,-74,16]])
def make_cage():
    v,q=read('head1')
    v=carve(v)
    x,y,z=v.T
    pts=v[(y>-97)&~((abs(x)>68)&(y<22)&(z<-52)&(z>-123))]
    hull=ConvexHull(pts-CENTRE)
    normal=hull.equations[:,:3]
    dist=-hull.equations[:,3]
    return normal/dist[:,None]
def crown_points(u,t,planes):
    theta=u*TAU
    a=np.abs(theta-PI)
    degrees=180.-np.rad2deg(a)
    cut,lift=poly(PROFILE,degrees).T
    cut+=-3.*np.sin(theta*2.1)*smooth(73.,30.,degrees)+1.87*np.sin(theta*18.41)+1.27*np.cos(theta*32.)
    phi0=np.arcsin(cut/107.)
    phi=phi0+(PI*.5-phi0)*t
    ray=xyz(np.sin(theta)*np.cos(phi),np.sin(phi),np.cos(theta)*np.cos(phi))
    distance=1./np.hstack([(p@planes.T).max(1) for p in np.array_split(ray,max(1,len(ray)//250))])
    surface=CENTRE+ray*distance[:,None]
    x,y,z=surface.T
    h=surface[:,1]
    high=smooth(.44,1.,t)
    front=smooth(-54.,-7.,z)
    gain=smooth(0.,mix(.51,.38,front),t)**.74
    # A diagonal part at the temple opens onto a higher swept ridge.
    part=bell(x-29.+.08*z,z+7,6,53)
    roll=bell(x+28,z+6,25,39)
    width=mix(lift,21.3,high)+roll*5.9-part*8.3
    # Model groups, then comb finer guide strands along the groups.
    waves=np.sin(.153*x-.069*z+.92*np.sin(.135*y-.023*x))
    waves+=.58*np.sin(.111*z+.141*y+.074*x+1.13*np.sin(.15*x-.092*y))
    waves+=.235*np.sin(.216*x-.236*z+.211*y)
    width+=waves*3.32
    # Push the crest up and slightly back above the part, narrower near ears.
    extent=-3.7+gain*(width+3.7)
    p=surface+ray*extent[:,None]
    p[:,0]+=(-5.*roll+3.*part)*gain
    p[:,1]+=gain*(front*(-8.4+1.7*roll)-3.)
    p[:,0]+=gain*3.4*(x/80.)
    p[:,2]+=front*gain*(19.6*smooth(1.,.42,t)-4.)+.88*gain*np.sin(x*.147)
    p[:,0]-=np.sign(x)*smooth(62.,88.,abs(x))*4.1
    p[:,2]+=6.*smooth(-140.,-170.,z)*smooth(0.,-63.,y)
    return p,surface,gain
def make_cap(fine):
    planes=make_cage()
    k,l=(124,62) if fine else (76,38)
    u=np.tile(np.arange(k)/k,l)
    t=np.repeat(np.linspace(0,1,l),k)
    p,base,gain=crown_points(u,t,planes)
    f=grid(k,l,True)
    n=normals(p,f)
    n[t>.997]=Y
    return p,f,n,gain
def stats():
    p,f,n,g=make_cap(True)
    print('bounds',np.round(p.min(0)),np.round(p.max(0)))
    for i in range(0,len(p),124*6):
        row=p[i:i+124]
        print(i,' '.join(str(list(map(round,r))) for r in row[[0,10,20,25,31,40,52,62]]))

def cap_maps(p,n,gain):
    x,y,z=p.T
    a=abs(x)
    # Projection is selected in bind space, not from the viewing direction.
    # Keep a guard band below the silhouette so mipmaps cannot pick up grey.
    angle=np.rad2deg(np.arctan2(a,z+76.))
    cu=516.+x*4.54
    cv=945.+z*3.85
    su=334.-z*3.71
    sv=543.-y*3.64
    # Keep the ear outside the combed side group.
    su+=smooth(247.,476.,sv)*smooth(835.,519.,su)*113.
    su+=smooth(333.,531.,sv)*smooth(611.,774.,su)*smooth(997.,843.,su)*101.
    sv-=smooth(569.,717.,su)*smooth(864.,709.,su)*smooth(353.,633.,sv)*118.
    sv-=smooth(28.,-18.,y)*68.
    su+=28.*smooth(412.,560.,sv)*smooth(642.,516.,su)
    su+=np.maximum(0.,sv-400)*smooth(681.,550.,su)*.125
    su+=87.*smooth(187.,390.,sv)*smooth(718.,470.,su)
    frontal=1.-smooth(27.,59.,angle)
    rear=smooth(109.,150.,angle)
    top=smooth(.51,.89,y/133.+smooth(0.,1.,n[:,1])*.055)
    top*=smooth(33.,-8.,z)*smooth(-191.,-139.,z)*smooth(92.,64.,a)
    # Keep sideburns short and tapered.
    fu=526.+x*4.43
    fv=653.-y*4.51
    fu+=np.sign(x)*smooth(18.,45.,a)*smooth(87.,46.,y)*55.
    bu=509.-x*4.32
    bv=665.-y*4.55
    # Gently arc the projection around the vertex of the head.
    fv-=smooth(38.,68.,y)*smooth(0.,39.,a)*54.+63.*smooth(67.,40.,y)*smooth(10.,37.,a)
    fv-=smooth(122.,61.,y)*smooth(8.,32.,a)*23.
    fv-=smooth(52.,19.,y)*smooth(39.,69.,a)*52.
    bv-=smooth(51.,97.,y)*smooth(0.,35.,a)*7.
    mainU=np.where(angle<89.,fu,bu)
    mainV=np.where(angle<89.,fv,bv)
    uv=np.column_stack([mainU/1024,mainV/1536,su/1254,sv/1254])
    data=np.column_stack([cu/1024,cv/1536,frontal-rear,top])
    flex=.23+.69*smooth(-42.,115.,y)
    tags=np.column_stack([.63+.36*gain,flex*gain,smooth(42.,104.,y),gain])
    return uv,data,tags
def build(fine):
    p,f,n,g=make_cap(fine)
    uv,spec,dye=cap_maps(p,n,g)
    from locks import fibres
    return {'hair':mesh(p+ORIGIN,f,n,uv,spec,dye,rig=4),'locks':fibres(p,n,g,fine)}
if __name__=='__main__':
    from face import build as build_face
    for fine in (False,True):
        write('study'+str(int(fine))+'.bin.gz',{**build_face(fine),**build(fine)})
