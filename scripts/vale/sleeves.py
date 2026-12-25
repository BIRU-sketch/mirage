"""Two-piece jacket sleeves, compressed elbows and working shirt cuffs."""
from tailor import *
SLEEVE_FORM=[
 [897,257,34,34,41],[917,257,29,35,42],[1008,255,11,41,48],[1090,251,-7,46,54],
 [1158,245,-23,48,54],[1228,240,-17,51,60],[1310,231,-9,56,66],[1392,222,-3,59,73],
 [1441,219,-4,53,69],[1478,216,-6,42,54],[1500,211,-6,28,39],
 [1511,204,-7,16,22],[1516,198,-8,.9,1.2]]
def sleevePoint(theta,y,s,fine=True):
    cx,cz,rx,rz=np.moveaxis(poly(SLEEVE_FORM,y),-1,0)
    u,v=np.sin(theta),np.cos(theta)
    # Break and drape across the elbow. Angular seams follow the outer head.
    phase=y+u*20.+v*8.1+5.3*np.cos(theta*3.+y*.042)+s*6.
    compress=np.exp(-((y-1170.)/99.)**2)
    fold=compress*((1.72+1.96*v)*np.sin(phase*.116)+1.34*np.cos(phase*.169))
    fold+=2.52*np.exp(-((y-1346.)/91.)**2)*np.cos(phase*.073+theta*2.)
    fold+=1.58*np.exp(-((y-1009.)/70.)**2)*np.sin(phase*.094-.7*u)
    fold+=.94*np.cos(4*theta+.024*y)*smooth(1510.,1471.,y)
    if fine:fold+=.81*np.sin(phase*.23+.71*u)*compress
    # Keep the seam on the fabric when the elbow compresses.
    for seam_at in (2.19,4.71):
        fold-=1.04*smooth(.036,0.,abs(np.sin(.5*(theta-seam_at))))
    yz=-(rx*.064)*v+5.67*u*smooth(1098.,908.,y)
    x=s*(cx+(rx+fold)*u)
    z=cz+(rz+fold)*v
    return xyz(x,y+yz,z)
def jacketSleeves(m):
    for s in (-1,1):
        rig=lambda p:arm_skin(p,s)
        cols=m.count(35)
        angles=TAU*np.arange(cols)/cols
        for a in (2.19,4.71):
            angles=angles[abs(angles-a)>.10]
            angles=np.r_[angles,a-.068,a,a+.068]
        theta=np.sort(angles)[None,:]
        y=np.unique(np.r_[917,918.5,921.,np.linspace(925.,1360.,m.count(74)),
                   np.linspace(1365.,1495.,m.count(16)),1500.,1506.,1511.,1514.,1516.])[:,None]
        p=sleevePoint(theta,y,s,m.fine)
        v=p.reshape(-1,3)
        # The crease channel drives a small additional displaced pleat during flexion.
        bend=np.exp(-((v[:,1]-1161.)/71.)**2)*s
        crease=np.sin(v[:,1]*.131+v[:,0]*.041)*bend
        m.parts.append(cloth_grid(p,SLEEVE,flip=s<0,wrap=True,rig=rig,crease=crease,chart=tailoring_uv(v)))
        # The stitch line shares the vertex weights and displacement
        # of the fold it sits in.
        line=np.tile((theta==2.19)|(theta==4.71),[len(y),1]).ravel()
        m.parts[-1][0][line,14:17]*=.811
        # Double-faced turnback. The interior of a cuff remains dark silk.
        inner=p[0].copy()
        inner[:,0]-=np.sin(theta.ravel())*5*s
        inner[:,2]-=np.cos(theta.ravel())*6
        m.parts.append(cloth_grid(np.stack([p[0],inner,inner+Y*44]),SILK,flip=s>0,wrap=True,rig=rig))
        m.parts.append(seam(np.vstack([p[0],p[0,:1]]),1.14,LAPEL,rig=rig))
        for i in range(4):
            d=1.891+.033*i
            centre=sleevePoint(d,938.+i*14.4,s,m.fine)
            normal=np.array([s*math.sin(d),.058,math.cos(d)])
            button(m,centre+normal*2.65,6.38,N=normal,rig=rig)
        # Shirt cuffs peek beyond the sleeve. Allow extra clearance at the watch.
        k=np.array([900.,902.,931.,968.])[:,None]+(4.2 if s>0 else 0.)
        a=theta
        f=xyz(s*(257.+np.sin(a)*30.7),k+np.sin(a)*3.15-.058*np.cos(a)*31.,
              32.-(k-900.)*.183+np.cos(a)*37.2)
        m.parts.append(cloth_grid(f,CUFF,flip=s<0,wrap=True,rig=rig))
        m.parts.append(seam(np.vstack([f[0],f[0,:1]]),.91,CUFF,rig=rig))
        ring=f[0].copy()
        ring[:,0]-=np.sin(theta.ravel())*7.1*s
        ring[:,2]-=np.cos(theta.ravel())*6.9
        m.parts.append(cloth_grid(np.stack([f[0],ring,ring+Y*14]),CUFF,flip=s>0,wrap=True,rig=rig))
        if m.fine:
            button(m,sleevePoint(2.14,912.,s)-[4.2*s,0,-1.],3.79,ENAMEL,[s,0,-.24],rig=rig)
