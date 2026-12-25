"""Tailoring workroom. Interpolate cut lines on an asymmetric torso form
before offsetting the garment layers. Measurements in millimetres, +Z front.
"""
from workshop import *

# Named joints shared by the garments, footwear, skin and gameplay controller.
PELVIS,SPINE,CHEST,NECK,HEAD=range(5)
def arm(sign):return 5 if sign>0 else 9  # clavicle, upper arm, forearm, wrist
def leg(sign):return 13 if sign>0 else 17 # upper leg, tibia, foot, toe
def fingers(sign):return 21 if sign>0 else 31
# One draw for every textile layer. Style selects the micro-surface response.
JACKET,VEST,SHIRT,SILK,LAPEL,TROUSERS,SLEEVE,CUFF,KERCHIEF=range(9)
THREAD,HORN,METAL,ENAMEL,LEATHER,SOLE,LACES,KNIT,DERMIS,NAIL,DIAL,GLASS=range(9,21)
WOOL=[.106,.13,.182]
SHADOW=[.047,.062,.101]
LINER=[.082,.114,.143]
COTTON=[.887,.88,.856]
ONYX=[.105,.079,.062]
STEEL=[.66,.682,.696]
BASE=[[.111,.134,.185],[.099,.119,.163],COTTON,LINER,[.13,.15,.201],
      [.109,.129,.173],WOOL,COTTON,[.93,.926,.901],SHADOW,ONYX,STEEL,[.925,.915,.868],
      [.072,.061,.059],[.047,.036,.031],[.04,.034,.032],SHADOW,[.72,.52,.402],[.72,.476,.389],
      [.018,.154,.174],[.31,.43,.48]]
def skinning(p):
    x,y,z=p.T
    w0=1.-smooth(980.,1206.,y)
    w2=smooth(1172.,1440.,y)
    clav=smooth(1390.,1510.,y)*smooth(64.,193.,abs(x))*.64
    w2-=clav
    head=smooth(1516,1612,y)*smooth(141,57,abs(x))*.46
    w2-=head
    count=len(y)
    ids=np.zeros((count,4));ids[:,0]=PELVIS;ids[:,1]=SPINE;ids[:,2]=CHEST
    ids[:,3]=np.where(x>0,5,9)
    w=np.column_stack([w0,1.-w0-w2-head-clav,w2,clav])
    ids[head>0,0]=NECK
    w[head>0,0]=head[head>0]
    w=sat(w)
    return ids,w/w.sum(axis=1)[:,None]
def arm_skin(p,s):
    x,y,z=p.T
    a=arm(s)
    clav=smooth(1353.,1481.,y)*.56
    wrist=smooth(982.,890.,y)*.19
    lo=smooth(1225.,1107.,y)
    w=np.column_stack([clav,1.-lo-clav,lo-wrist,wrist])
    return np.broadcast_to(np.array([a,a+1,a+2,a+3]),(len(p),4)),w
def leg_skin(p,s):
    x,y,z=p.T
    k=leg(s)
    pelvis=smooth(827.,1020.,y)
    shin=smooth(599.,434.,y)
    shoe=smooth(191.,63.,y)*.32
    return np.broadcast_to([0,k,k+1,k+2],(len(p),4)),np.column_stack([pelvis,1-pelvis-shin,shin-shoe,shoe])
def fabric(p,f,kind=JACKET,ink=None,n=None,rig=skinning,chart=None,crease=None,drape=None,feature=0,occ=1.):
    p=np.asarray(p,dtype=float).reshape(-1,3)
    if callable(rig):rig=rig(p)
    if n is None:n=normals(p,f)
    n=np.asarray(n,dtype=float).reshape(-1,3)
    x,y,z=p.T
    if chart is None:
        chart=np.column_stack([x*.001,y*.001,z*.001,0.*x])
    tint=np.ones((len(p),4))
    tint[:,:3]=BASE[kind] if ink is None else ink
    tint[:,3]=occ
    attrs=np.broadcast_to([kind,0,0,0],(len(p),4)).copy().astype(float)
    if crease is not None:attrs[:,1]=crease
    attrs[:,2]=feature
    if drape is not None:attrs[:,3]=drape
    return mesh(p,f,n,chart,attrs,tint,rig=rig)
def cloth_grid(p,kind,flip=False,wrap=False,**kwargs):
    return fabric(p,grid(p.shape[1],p.shape[0],wrap,flip),kind,**kwargs)
def seam(P,r=.87,kind=THREAD,ink=None,edges=5,**kwargs):
    p,f,n=steel(np.asarray(P),r,edges)
    return fabric(p,f,kind,ink,n=n,**kwargs)
def jewel(origin,r,kind,ink=None,orient=None,cols=16,rows=9,**kwargs):
    p,f,n=sphere(origin,np.asarray(r),cols,rows,orient)
    return fabric(p,f,kind,ink,n=n,**kwargs)
def lathe(origin,axis,radial,stations,kind,ink=None,count=20,**kwargs):
    """Turn the profile clockwise about the local spindle."""
    axis=unit(np.array(axis));u=unit(np.asarray(radial)-np.dot(radial,axis)*axis);v=np.cross(axis,u)
    phi=np.arange(count)*TAU/count
    section=u*np.cos(phi[:,None])+v*np.sin(phi[:,None])
    dist,r=np.array(stations).T
    surface=origin+axis*dist[:,None,None]+r[:,None,None]*section
    return cloth_grid(surface,kind,wrap=True,ink=ink,**kwargs)
def button(maker,O,r,kind=HORN,N=Z,up=Y,rig=skinning):
    N=unit(np.array(N));up=unit(np.array(up)-N*np.dot(N,up));right=np.cross(up,N)
    parts=maker.parts
    shape=np.array([[-.12,.04],[-.12,.79],[0,.96],[.15,1.],[.29,.90],[.31,.78],[.18,.63],[.135,.15],[.12,.006]])
    parts.append(lathe(O,N,right,shape*r,kind,rig=rig,count=24 if maker.fine else 12))
    if maker.fine:
        for i in (-1,1):
            for j in (-1,1):
                C=O+(.206*right*i+.197*up*j+.154*N)*r
                parts.append(jewel(C,[.119*r,.119*r,.20],THREAD,[.036,.023,.021],np.array([right,up,N]),cols=7,rows=4,rig=rig))
            c=O+(.206*right*i+.173*N)*r
            parts.append(seam(np.array([c-.198*up*r,c+.06*r*N,c+.198*up*r]),r*.051,THREAD,[.23,.209,.16] if kind==HORN else [.61,.585,.555],edges=4,rig=rig))
    return parts
# y, half breadth, chest, back. Separate shoulder slope on upper rows.
BLOCK=[
 [819,194,119,-127],[860,194,120,-128],[962,186,122,-123],[1054,177,119,-117],
 [1132,164,116,-98],[1180,162,117,-94],[1245,166,122,-104],[1315,177,133,-113],
 [1374,191,139,-118],[1420,199,132,-116],[1460,207,112,-108],[1490,211,86,-94],
 [1525,214,72,-69],[1548,151,53,-61],[1578,82,39,-55],[1610,74,32,-44]]
OPEN=[[819,157],[838,139],[845,130],[865,119],[915,101],[1001,79],[1101,59],
      [1170,54],[1235,54],[1318,60],[1384,66],[1445,70],[1509,69],[1618,71]]
def width(y):return poly(BLOCK,y)[...,0]
def cut(y):return poly(OPEN,y)[...,0]
def section(x,y,back=False):
    w,front,rear=np.moveaxis(poly(BLOCK,y),-1,0)
    a=np.minimum(.999,np.abs(x)/w)
    p=2.2+.25*smooth(1470.,1340.,y)
    taper=(1.-a**p)**(1./p)
    fall=(rear+front)*.5+(rear-front)*.5*taper if back else (front+rear)*.5+(front-rear)*.5*taper
    k=1. if back else -1.
    # Front dart, slight break at the waist and broad compression below axilla.
    fold=1.90*bell(abs(x)-113.,y-1144.,39.,118.)*np.sin(y*.072+x*.019)
    fold+=2.2*bell(abs(x)-156.,y-1326.,32.,141.)*np.sin(y*.048-.063*abs(x)+np.sin(.08*y))
    fold+=1.20*bell(abs(x)-165.,y-949.,17.,152.)*np.sin(x*.15+y*.016)
    if back:
        # Compression across the waist and broad, shallow diagonal
        # tension lines where the sleeves pull on the back panels.
        a=abs(x)
        bend=y-(1121.+.043*x+.32*a)
        fold+=3.81*bell(x,bend,142.,87.)*np.cos(.085*bend+.63*np.sin(x*.021))
        pull=y-(1266.+.641*a-.054*x)
        fold+=3.5*bell(a-147.,pull,41.,90.)*np.sin(pull*.077)
        fold+=2.66*bell(a-89.,y-1445.+.39*a,56.,13.)
        fold+=1.52*bell(a-56.,y-1464.-.31*a,57.,23.)
        fold-=2.83*bell(a-120.,y-940.,27.,136.)
    return fall+fold*k
def front(x,y,d=0.):
    return xyz(x,y,section(x,y)+d)
def hem(p):
    x,y,z=p.T
    return smooth(1194.,846.,y)*(.47+.53*smooth(25.,121.,abs(z)))
def tailoring_uv(p):
    x,y,z=p.T
    return np.column_stack([(512+x/.623)/1024,((1682.-y)/.6344)/1536,(510.-x*.82)/1024,(1428.-y*.748)/1536])
def arc(pts,n):
    return curve(np.asarray(pts),np.linspace(0,1,n))
class Tailor:
    def __init__(self,fine):
        self.fine=fine
        self.parts=[]
    def count(self,n):return n if self.fine else max(4,round(.61*n))
    def stitches(self,points,ink=[.165,.17,.204],width=.258,rig=skinning):
        if not self.fine:return
        points=np.asarray(points)
        dist=np.r_[0.,np.cumsum(norm(np.diff(points,axis=0)))]
        mask=np.r_[True,np.diff(dist)>.001]
        dist,points=dist[mask],points[mask]
        if len(dist)<2:return
        # Each pick stitch is a short, slightly arched woven thread.
        d=np.arange(1.65,dist[-1]-1.,4.51)
        if not len(d):return
        edge=CubicSpline(dist,points)
        start=edge(d);end=edge(d+1.19)
        along=unit(end-start);side=unit(np.cross(Z,along))*width
        p=np.stack([start-side,start+side,end-side,end+side],axis=1).reshape(-1,3)
        f=(np.array([[0,1,3],[0,3,2]])+np.arange(len(d))[:,None,None]*4).reshape(-1,3)
        self.parts.append(fabric(p,f,THREAD,ink,n=np.broadcast_to(Z,p.shape),rig=rig))
    def jacket(self):
        # Continuous wrap below the sleeve heads. Roll into the shoulder seam,
        # keeping the neck open on the centre front.
        K=self.count(43)
        rows=np.unique(np.r_[839.,840.5,np.linspace(844.,1453.,self.count(67)),1468,1480,1492,1504,1514,1522,1531,1541,1551,1562,1573,1580])
        T=rows[:,None]
        for s in (1,-1):
            q=np.linspace(0,1,K)[None,:]
            # From the front edge to the side seam and back, one y at a time.
            w=width(T)
            start=np.arcsin(np.minimum(cut(T)/w,.99))
            angle=start+q*(PI-start)
            high=smooth(1458.,1581.,T)
            x0=w*np.sin(angle)
            y=T-high*(np.maximum(0.,x0-65.)*.147+smooth(117.,213.,x0)*5.)
            x=x0*s
            a=abs(x)
            # A jacket top cup slopes continuously into the back collar.
            front_z=section(x,T)
            back_z=section(x,T,True)
            z=np.where(angle<PI*.5,front_z,back_z)
            z+=np.where(angle<PI*.5,1.,-1.)*(.88+.57*np.cos(x*.034))*smooth(1212.,928.,T)
            z+=np.where(angle>PI*.5,1.,0.)*1.3*np.exp(-(x/2.7)**2)
            z+=2.7*smooth(99.,71.,a)*smooth(918.,1160.,T)*smooth(1535.,1327.,T)
            p=xyz(x,y,z)
            # Cut two overlapping side vents into the skirts. The
            # three return faces can spread apart as the leg advances
            # without exposing a hole in the waist or the seat.
            i=round(K*.666)
            edge=p[:,i]
            across=unit(p[:,i-1]-p[:,i+1])
            out=s*unit(np.cross(Y,across))
            end=smooth(1087.,1051.,T)
            open_seam=smooth(1076.,831.,T)
            panel=.24+.76*smooth(1528.,1443.,T)
            tips=panel*(.68+open_seam*5.)
            outer=edge+across*tips
            inner=edge-across*tips
            bed=-(.33+end*4.06)*panel
            layer=np.stack([outer,outer+bed*out,inner+bed*out,inner+out*end*2.39],axis=1)
            p=np.concatenate([p[:,:i],layer,p[:,i+1:]],axis=1)
            # The channel is shared by cuff and knee folds on other
            # pieces. Here it distinguishes the vent and its return.
            # Keep a narrow bevel along the spinal seam, independent
            # of the sampling density of the rest of the back.
            centre=p[:,-1].copy()
            slope=p[:,-2]-centre
            crest=centre+1.96*unit(slope)-Z*.439
            p=np.concatenate([p[:,:-1],crest[:,None,:],centre[:,None,:]],axis=1)
            part=np.zeros_like(p[:,:,0])
            part[:,i-1:i+2]=open_seam*[.24,1.,1.]
            part[:,i+2:i+5]=open_seam*[-.649,-.649,-.137]
            v=p.reshape(-1,3)
            self.parts.append(cloth_grid(p,JACKET,flip=s<0,chart=tailoring_uv(v),drape=hem(v),crease=part.ravel()))
            # Across the scapula and rear waist the bias of the
            # wool changes with arm swing. Model these ripples once
            # and retain a second relief direction for the pose.
            self.balance(self.parts[-1],p)
            # A pressed centre seam. Keep its shadow within the
            # stitch width instead of darkening a whole mesh interval.
            if s==1:
                self.parts.append(seam(p[:-4,-1]-Z*.59,.365,THREAD,[.085,.099,.138],edges=4))
            # Rolled facing, interior silk and a darker perimeter along the hem.
            facing=p[:,:4].copy()
            facing[:,:,2]-=np.array([1.,6.,7.,7.])
            facing[:,:,0]-=s*np.array([.1,-1.,-2.,-2.])
            v=facing.reshape(-1,3)
            self.parts.append(cloth_grid(facing,SILK,flip=s>0,drape=hem(v)))
            self.parts.append(seam(p[:,0],1.54,LAPEL,edges=6))
            self.parts.append(seam(p[0],1.42,JACKET,edges=6))
            if self.fine:
                self.stitches(p[:-9,0]+[3.06*s,0,1.2])
                bar=outer[np.argmin(abs(rows-1071.))]
                self.parts.append(seam([bar-[s*5.,2.,2.2],bar+[s*3.,2.,2.2]],.77,THREAD,edges=5))
            self.flap(s)
            self.lapel(s)
        for y in (1162.,1054.):
            x=-cut(y)-12.
            button(self,front(x,y,4.5),8.75,N=[-.23,0,.975])
            self.buttonhole(-x+6,y,15.,0.)
        self.welt()
    def balance(self,part,p):
        # Store the signed relief derivative with the panel so that
        # the cloth normals follow the compression under the arm.
        v,faces=part
        x,y,z=v[:,:3].T
        back=smooth(-29.,-85.,z)
        a=abs(x)
        height=y-1218.-.55*a
        pull=bell(a-135.,height,61.,126.)*back
        tension=bell(a-102.,y-1408.,67.,95.)*back
        ridge=-2.2*np.sin(.075*height)*pull
        ridge+=2.4*np.sin(.057*(y+.25*a))*tension
        shade=np.clip(ridge*.039-.057*back*bell(x,y-1389.,24.,146.),-.105,.12)
        v[:,14:17]*=(1.+shade[:,None])
        lift=-4.*tension-3.2*pull*np.sin(height*.075+.85)
        lift*=smooth(8.,53.,a)
        v[:,12]=lift
        bent=v[:,:3].copy()
        bent[:,2]+=lift
        # delta is signed fixed point in the file. Values here are
        # 100 times a unit normal to preserve small changes.
        v[:,18:21]=np.clip(100.*(normals(bent,faces)-v[:,3:6]),-124.,124.)
    def buttonhole(self,x,y,L,rise,d=3.8):
        z=np.linspace(-.5,.5,10)
        v=front(x+z*L,y+z*rise,d)
        self.parts.append(seam(v,1.52,THREAD,[.053,.053,.066]))
        if self.fine:
            self.parts.append(seam(v+Y*1.38,.48,THREAD,[.175,.184,.208]))
            self.parts.append(seam(v-Y*1.38,.48,THREAD,[.105,.116,.14]))
    def flap(self,s):
        u=np.linspace(0,1,self.count(17))[None,:]
        t=np.array([0.,.02,.07,.25,.5,.76,.84,.89,.94,.98,1.])[:,None]
        end=(1-np.sqrt(1.-smooth(.84,1.,t)**2))*5.5
        x=(123.+u*51.+end*(1-2*u)+t*5.)*s
        y=1093.-t*50.+u*7.+np.abs(u-.5)*1.6
        p=front(x,y,4.+2.1*np.sin(PI*t))
        self.parts.append(cloth_grid(p,JACKET,flip=s>0))
        path=np.vstack([p[:-1,0],p[-1,:],p[-2::-1,-1]])
        self.parts.append(seam(path,1.,LAPEL))
        self.parts.append(seam(p[0]+Y*3.,2.1,THREAD))
        self.stitches(p[-1]+[0,2.8,.9])
    def welt(self):
        u=np.linspace(0,1,self.count(23))[None,:]
        t=np.linspace(0,1,self.count(5))[:,None]
        for kind,start,w,dy,height,d in [(KERCHIEF,93,76,11,13,3.),(JACKET,89,83,7,22,5.9)]:
            x=start+u*w+.53*t
            y=1372.+u*dy+height*t
            if kind==KERCHIEF:y+=2.1
            else:y-=11.
            p=front(x,y,d+np.sin(PI*t)*.75)
            self.parts.append(cloth_grid(p,kind))
            if kind==JACKET:
                self.parts.append(seam(p[-1],1.1,THREAD))
                self.stitches(p[0]+[0,2.,.8])
    def lapel(self,s):
        # The roll line is curved, with a separate stepped gorge and an
        # over-collar. Lift off the chest peaks at the breast, not at the tip.
        u=np.linspace(0.,1.,self.count(17))[None,:]
        t=np.linspace(0.,1.,self.count(32))[:,None]
        def roll(t,u):
            y=1184.+t*342.-u*t**3*43.
            a=cut(y)-2.1
            w=1.+(149.-a-5.*t)*t**.91
            x=(a+w*u)*s
            stand=(.93+8.7*np.sin(PI*u)*t**.65+5.3*t+u*2.5)
            return front(x,y,stand+1.)
        p=roll(t,u)
        self.parts.append(cloth_grid(p,LAPEL,flip=s<0))
        self.parts.append(seam(p[:,-1],1.1,LAPEL))
        self.parts.append(seam(p[-1],1.28,LAPEL))
        # Close the turned edge and the short face at the notch.
        # Continue the inner roll into the gorge, then leave the
        # stepped point of the lower lapel free at the outside.
        inset=p.copy()
        inset[:,:,2]=section(p[:,:,0],p[:,:,1])-1.25
        self.parts.append(cloth_grid(np.stack([inset[:,-1],p[:,-1]]),LAPEL,flip=s>0))
        join=inset[:,0].copy()
        join[:,0]+=4.86*s
        join[:,2]-=6.41
        self.parts.append(cloth_grid(np.stack([p[:,0],inset[:,0],join]),LAPEL,flip=s>0))
        self.parts.append(cloth_grid(np.stack([inset[-1],p[-1]]),LAPEL,flip=s<0))
        notch=roll(np.ones_like(u),u*.426)[0]
        skirt=notch+[0.,.9,-1.5]
        skirt[:,1]+=np.linspace(2.81,11.2,len(skirt))
        skirt[:,2]-=3.18
        self.parts.append(cloth_grid(np.stack([notch,skirt]),LAPEL,flip=s<0))
        self.stitches(roll(t,np.full_like(t,.954))[:,0]+Z*.68)
        self.collar(s)
        if s>0:
            self.buttonhole(118.,1466.,16.,-6.5,15.5)

    def collar(self,s):
        # Follow the slope of the shoulder with one piece of wool
        # between the nape seam and the cut end at the gorge. Outside
        # edge, inner edge on the roll line, local facing direction.
        stations=np.array([
            [0,1544,-67,    0,1588,-61,     0,0,-1],
            [41,1545,-65,  30,1588,-57,     0,.23,-1],
            [79,1548,-57,  56,1587,-43,    .24,.51,-1],
            [104,1552,-39, 70,1586,-22,    .48,.86,-.52],
            [119,1550,-11, 75,1582,5,      .65,1,.02],
            [124,1545,19,  76,1574,29,     .5,.85,.47],
            [129,1535,47,  74,1558,57,     .4,.67,.71],
            [133,1517,71,  72,1539,75,     .25,.48,.92],
            [136,1500,77,  69,1526,79,     .14,.25,1.]])
        u=np.linspace(0.,8.,self.count(37))
        keys=CubicSpline(np.arange(9),stations)(u)
        t=np.linspace(0.,1.,self.count(11))[:,None,None]
        a,b,n=np.split(keys,3,axis=1)
        orient=np.array([s,1.,1.])
        n=unit(n)*orient
        p=(a+t*(b-a))*orient+3.34*np.sin(PI*t)*n
        under=p-2.68*n
        self.parts.append(cloth_grid(p,LAPEL,flip=s>0))
        self.parts.append(cloth_grid(under,LAPEL,flip=s<0))
        self.parts.append(cloth_grid(np.stack([under[0],p[0]]),LAPEL,flip=s<0))
        self.parts.append(cloth_grid(np.stack([p[-1],under[-1]]),LAPEL,flip=s<0))
        self.parts.append(cloth_grid(np.stack([p[:,-1],under[:,-1]]),LAPEL,flip=s>0))
        self.parts.append(seam(p[0],1.09,LAPEL))
        self.parts.append(seam(p[-1],1.13,LAPEL))
        self.parts.append(seam(p[:,-1],1.25,LAPEL))
        self.stitches(p[:,-2]+.52*n[-2])

    def waistcoat(self):
        for s in (1,-1):
            u=np.linspace(0.,1.,self.count(21))[None,:]
            y0=np.unique(np.r_[998.,1000.,np.linspace(1004.,1315.,self.count(22)),1327,1343,1360,1380,1406,1432,1457,1479,1498,1513,1528,1540])[:,None]
            lower=smooth(1070.,998.,y0)
            v=smooth(1327.,1361.,y0)
            fold=np.maximum(0.,y0-1343.)*.377
            edge=fold+(1.-v)*(-8.2 if s>0 else 3.1)+lower*51.
            w=119.-46.*smooth(1474.,1539.,y0)
            x=s*(edge+(w-edge)*u)
            y=y0+lower*(u*19.-(1.-u)*3.)
            d=-9.6-1.7*s+1.44*np.cos(y*.056+abs(x)*.063)*smooth(1335.,1149.,y)
            d-=.049*abs(x)
            p=front(x,y,d)
            self.parts.append(cloth_grid(p,VEST,flip=s<0,chart=tailoring_uv(p.reshape(-1,3))))
            self.parts.append(seam(p[:,0]+Z*.48,1.37,VEST))
            self.parts.append(seam(p[0],1.38,VEST))
            self.stitches(p[:,0]+[2.71*s,0,1.04])
            if s>0:self.stitches(p[0]+[0,2.,.74])
            # The narrow ticket welt on the waistcoat sits inside the jacket opening.
            q=np.linspace(0.,1.,4)[:,None]
            w=front(s*(30.+67.*u),1094.+q*9.3+u*8.,-6.+.81*np.sin(PI*q))
            self.parts.append(cloth_grid(w,VEST,flip=s<0))
            self.parts.append(seam(w[-1,:],.84,THREAD))
        for i,y in enumerate((1316.,1263.,1211.,1159.,1107.)):
            c=front(1.47,y,-4.2)
            button(self,c,6.5)
            self.buttonhole(11.,y,14.,0.,-5.8)
        self.buttonhole(14.,1054.,12.,-1.,-6.2)
    def shirt(self):
        # The placket opens in two overlapping strips. The stand and rolled
        # collar are a continuous section around the nape and both points.
        u=np.linspace(0.,1.,self.count(21))[None,:]
        k=np.unique(np.r_[1240.,1283.,1322.,1355.,1382.,1402.,1414.,np.linspace(1423.,1543.,self.count(27))])[:,None]
        throat=[[1380,0,111,101],[1430,1,104,97],[1449,8,102,94],
          [1470,17,97,85],[1495,29,89,79],[1519,34,80,69],
          [1536,36,71,63],[1555,39,61,46]]
        shirtTop={}
        for s in (1,-1):
            base,inner,outer=np.moveaxis(poly(throat,k),-1,0)
            base-=(7. if s>0 else -3.)*smooth(1430.,1402.,k)
            x=s*(base+(96.-14.*smooth(1496.,1568.,k)-base)*u)
            y=np.broadcast_to(k,x.shape)
            w=smooth(1418.,1498.,y)
            z=section(x,y)-21.+1.84*np.sin(u*11.+.017*y)+s*1.17
            z=mix(z,mix(inner,outer,u**1.57)-u**3*29.,w)
            z+=3.3*np.sin(u*13.+.039*y)*smooth(1409.,1513.,y)
            # Raised folded edge of the placket and its inside return.
            z+=3.25*np.exp(-((u-.041)/.133)**2)*smooth(1403.,1455.,y)
            # The front panel disappears underneath the waistcoat. The
            # stand is a separate layer above the upper end of its V.
            tuck=smooth(-11.,1.,abs(x)-np.maximum(0.,y-1343.)*.377)*smooth(1533.,1510.,y)
            z=mix(z,np.minimum(z,section(x,y)-18.2),tuck)
            z=np.minimum(z,section(x,y)-5.+(1.-smooth(56.,74.,abs(x)))*29.)
            p=xyz(x,y,z)
            self.parts.append(cloth_grid(p,SHIRT,flip=s<0,chart=tailoring_uv(p.reshape(-1,3))))
            shirtTop[s]=p[-1].copy()
            edge=p[:,0]
            facing=edge+[s*1.3,0,-2.43]
            facing[:,0]-=s*.53
            inner=facing.copy()
            inner[:,2]-=22.*smooth(1410.,1474.,k[:,0])
            inner[:,0]-=3.*s*smooth(1410.,1452.,k[:,0])
            self.parts.append(cloth_grid(np.stack([edge,facing,inner]),SHIRT,flip=s<0))
            # Extend the inside facing to the neck. The opening remains
            # lined, including when looking down over the collar roll.
            guard=inner.copy()
            guard[:,2]-=smooth(1460.,1517.,k[:,0])*21.
            guard[:,0]-=s*smooth(1460.,1524.,k[:,0])*8.
            self.parts.append(cloth_grid(np.stack([inner,guard]),SHIRT,flip=s<0))
            self.parts.append(seam(edge,.796,CUFF))
            self.stitches(p[:,1]+[.45*s,0,.72],[.733,.716,.676],.168)
            if s<0:
                for h,u0 in [(1457,.193),(1536,.103)]:
                    stop=np.argmin(abs(k.ravel()-h))
                    button(self,p[stop,round((p.shape[1]-1)*u0)]+[0,0,1.27],4.79,ENAMEL,N=[s*.32,.457,.86])
        button(self,front(1.,1376.,-15.),5.1,ENAMEL)
        # Eight pattern stations from the rear seam to the collar point.
        # Each station describes a return, top roll and outside drop.
        keys=np.array([
         [[0,1564,-46],[0,1607,-51],[0,1609,-54],[0,1607,-57],[0,1556,-56]],
         [[34,1560,-36],[35,1606,-42],[37,1608,-45],[39,1604,-48],[41,1550,-45]],
         [[61,1555,-14],[57,1602,-16],[60,1604,-19],[63,1600,-21],[74,1548,-21]],
         [[63,1540,12],[62,1590,14],[65,1592,14],[68,1588,14],[78,1540,15]],
         [[57,1539,34],[57,1579,33],[61,1581,34],[65,1577,34],[75,1532,44]],
         [[45,1515,44],[48,1567,49],[55,1570,51],[62,1567,54],[76,1525,61]],
         [[37,1518,56],[43,1556,62],[51,1561,66],[60,1558,68],[76,1507,65]],
         [[35,1532,61],[37,1549,72],[44,1554,75],[54,1551,76],[78,1486,76]]],float)
        stations=np.linspace(0,7,self.count(47))
        paths=CubicSpline(np.arange(8),keys)(stations)
        t=np.linspace(0,1,self.count(23))
        raw=PchipInterpolator([0,.277,.387,.516,1],paths,axis=1)(t)
        for s in (-1,1):
            p=raw.copy()
            p[:,:,0]*=s
            # Tuck the collar points under the notch, leaving the
            # rounded front of the collar free above it.
            x,y,z=np.moveaxis(p,-1,0)
            tuck=smooth(69.,76.,abs(x))*smooth(1541.,1508.,y)
            p[:,:,2]=mix(z,np.minimum(z,section(x,y)-3.82),tuck)
            self.parts.append(cloth_grid(p,CUFF,flip=s<0))
            self.parts.append(seam(p[-1],.84,CUFF))
            # Standing band. Line it all the way up behind the roll
            # with a curved return to the top edge of the open shirt.
            edge=shirtTop[s]
            u=np.linspace(0.,1.,len(edge))
            back_edge=curve(p[-1,:round(.51*len(t))],u)
            back_edge[:,2]-=1.85
            back_edge[:,0]+=s*2.57*u
            back_edge[:,1]-=1.
            t0=back_edge.copy()
            t0[:,2]-=4.1+19.*u
            t0[:,0]+=s*(3.*u)
            t0[:,1]-=3.2
            self.parts.append(cloth_grid(np.stack([edge,back_edge,t0]),SHIRT,flip=s<0))
            collar_end=curve(p[-1,:round(.51*len(t))],u)
            self.parts.append(cloth_grid(np.stack([back_edge,collar_end]),CUFF,flip=s<0))
            off=t0.copy()
            off[:,0]-=18.*s
            off[:,2]-=18.
            self.parts.append(cloth_grid(np.stack([t0,off]),SHIRT,flip=s<0))
            self.parts.append(seam(np.stack([edge[0],back_edge[0]]),.72,CUFF))
            self.parts.append(seam(p[:,-1],.96,CUFF))
            self.stitches(p[-2]+[.42*s,.36,1.01],[.701,.665,.608],.174)
            inner=p[-1].copy()
            # Back the rolled linen with its own facing. The folded
            # point closes into the placket instead of leaving a slit.
            inner[:,2]-=1.26
            self.parts.append(cloth_grid(np.stack([inner,p[-1]]),CUFF,flip=s>0))

    def finish(self,ao=True):
        v,f=combine(self.parts)
        if ao:
            access=cavity(v,f,v[:,3:6],rays=80 if self.fine else 48,radius=55.,bias=.34)
            v[:,17]*=.12+.88*access**.77
        return v,f
    def torso(self):
        self.jacket()
        self.waistcoat()
        self.shirt()
        return self

def build(fine,ao=True):
    from sleeves import jacketSleeves
    from hands import hands
    from trousers import trousers
    from oxford import oxford
    from physique import grade,coat,sleeve,trouser,cuffs
    maker=Tailor(fine).torso()
    grade(maker.parts,0,coat)
    first=len(maker.parts)
    jacketSleeves(maker)
    grade(maker.parts,first,sleeve)
    first=len(maker.parts)
    hands(maker)
    cuffs(maker.parts,first)
    first=len(maker.parts)
    trousers(maker)
    grade(maker.parts,first,trouser)
    oxford(maker)
    return {'suit':maker.finish(ao)}

if __name__=='__main__':
    import face,groom,beard
    for fine in (False,True):
        write('study'+str(int(fine))+'.bin.gz',beard.trim({**face.build(fine),**groom.build(fine),**build(fine)},fine))
