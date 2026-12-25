"""Dorsal and palmar UVs, relaxed finger cascade, and two bend controls
per digit. The watch is carried by the wrist, never by the shirt cuff."""
from tailor import *
# x of each finger axis at sampled positions down the original hand.
AXES=[
 [[77,-31],[100,-35],[119,-40],[138,-46],[154,-49],[169,-50]],
 [[77,-11],[100,-12],[120,-12],[140,-13],[162,-13],[185,-12],[195,-12]],
 [[77,11],[100,11],[120,12],[140,13],[162,15],[187,18],[205,18]],
 [[77,32],[100,33],[120,38],[140,44],[162,50],[181,53],[191,54]],
 [[27,33],[53,50],[73,65],[93,77],[116,88]]]
TIP=np.array([167.,194.,205.,190.,115.])
BASE_X=np.array([-33.,-12.,10.,31.,39.])
PIP=np.array([134.,151.,158.,151.,85.])
DIP=np.array([151.,173.,182.,172.,99.])
PALM_X=np.array([694.,792.,895.,992.,1185.])
BACK_X=np.array([91.,198.,297.,403.,548.])
BACK_TIP=np.array([959.,1089.,1130.,1065.,739.])

def digits(base):
    x,y,z=base.T
    dist=-y
    axes=np.stack([poly(k,dist)[:,0] for k in AXES],axis=1)
    label=np.argmin(abs(x[:,None]-axes),axis=1)
    centre=axes[np.arange(len(x)),label]
    return label,centre
def unwrap(base,n):
    x,y,z=base.T
    i,axis=digits(base)
    down=-y
    offset=x-axis
    thumb=i==4
    knuckle=smooth(np.where(thumb,40.,85.),np.where(thumb,82.,117.),down)
    # Map each digit along its own centre line to keep the texture away
    # from the background in the narrow web between two fingers.
    progress=sat(down/TIP[i])
    taper=smooth(.84,1.,progress)
    projx=offset*(3.05-1.31*taper)
    u=mix(251.+x*3.68,BACK_X[i]+projx,knuckle)
    b=mix(860.+x*3.78,PALM_X[i]+projx,knuckle)
    v=194.+(BACK_TIP[i]-194.)*progress
    v+=5.*smooth(20.,-8.,down)+1.08*np.minimum(0.,down)
    v+=smooth(53.,95.,down)*smooth(160.,108.,down)*.38*(down-45.)
    u=np.where(thumb,251.+x*3.41,u)
    b=np.where(thumb,860.+x*3.58,b)
    v=np.where(thumb,201.+down*4.46,v)
    v=np.maximum(171.,v)
    fly=smooth(70.,111.,down)*smooth(24.,62.,x)*smooth(37.,11.,abs(offset))
    u=np.where(thumb,mix(u,539.+offset*1.73,fly),u)
    b=np.where(thumb,mix(b,1183.+offset*1.6,fly),b)
    normalized=np.column_stack([u,v,b,v])/1254
    gloss=smooth(.87,.935,progress)*smooth(-.2,.71,n[:,2])
    return normalized,gloss

def place(base,s):
    i,axis=digits(base)
    x,y,z=base.T
    d=-y
    # Fold the thumb towards the index, draw the splayed phalanges
    # together, then flex the two distal joints around their local axes.
    thumb=i==4
    u=smooth(103.,163.,d)
    tx=x+(BASE_X[i]-axis)*u*.84
    fromp=smooth(28.,101.,d)*smooth(34.,58.,x)
    tx=mix(tx,x*.54+7.,fromp)
    f=np.where(thumb,.13,.145+(3.-i)*.041)
    dz=-np.maximum(0.,d-99.)*f
    dz-=np.maximum(0.,d-PIP[i])*np.where(thumb,.11,.205)
    dz-=np.maximum(0.,d-DIP[i])*np.where(thumb,.117,.141)
    dz-=smooth(22.,84.,d)*smooth(45.,89.,x)*4.8
    dy=np.maximum(0.,d-112.)*f*.37+np.maximum(0.,d-PIP[i])*.173
    dy+=(-z)*smooth(89.,149.,d)*.193+32.*fromp*.024
    zz=z+dz
    angle=-.165+.125*smooth(-47.,76.,d)
    px=s*(257.5+.947*zz*np.cos(angle)+.947*tx*np.sin(angle))
    py=892.+(y+dy)*.937
    pz=34.+.97*(tx*np.cos(angle)-zz*np.sin(angle))-.13*np.maximum(y,0.)
    # Compress the soft tissue slightly beneath the leather strap.
    w=smooth(855.,874.,py)*smooth(922.,892.,py)
    w*=np.where(s>0,1.,.16)
    px=mix(px,s*(257.5+(px*s-257.5)*.92),w)
    pz=mix(pz,35.+(pz-35.)*.90,w)
    body=xyz(px,py,pz)
    active=smooth(np.where(thumb,54.,92.),np.where(thumb,79.,133.),d)
    curl=smooth(PIP[i]-6.,PIP[i]+11.,d)*active
    anchor=arm(s)+3
    # The four long fingers have separate distal joints. The thumb has
    # two phalanges and remains on the existing pair of controls.
    tips=(41 if s>0 else 45)+np.minimum(i,3)
    distal=smooth(DIP[i]-5.,DIP[i]+8.,d)*curl*(i<4)
    ids=np.column_stack([np.full_like(i,anchor),fingers(s)+i*2,fingers(s)+i*2+1,tips])
    w=np.column_stack([1.-active,active-curl,curl-distal,distal])
    return body,(ids,w)
def hands(m):
    v,q=read('hand1')
    if m.fine:v,q=refine(v,q)
    f=triangles(q)
    uv,gloss=unwrap(v,normals(v,f))
    n=normals(v,f)
    for s in (-1,1):
        p,rig=place(v,s)
        # The thumb points forward on both sides, requiring one winding reversal.
        mesh_f=f[:,::-1] if s>0 else f
        m.parts.append(fabric(p,mesh_f,DERMIS,rig=rig,chart=uv,crease=n[:,2],feature=gloss))
        # Joint centres are in neutral bind space, kept separately for future props.
    watch(m)
def watch(m):
    # Dress watch. Hands indicate Addis time, set in the material.
    rig=arm(1)+2
    def part(p,k,ink=None,**kw):
        m.parts.append(cloth_grid(p,k,wrap=True,rig=rig,ink=ink,**kw))
    a=np.arange(m.count(56))*TAU/m.count(56)
    x=np.sin(a); z=np.cos(a)
    centre=np.array([257.5,885.,35.])
    strap=[.153,.083,.052]
    bands=np.array([[-11,23.1,31.],[-10.4,24.8,32.5],[-8.,25.5,33.],[8.,25.5,33.],[10.4,24.8,32.5],[11,23.,31.],[11.,21.,29.],[-11.,21.,29.],[-11,23.1,31.]])
    ring=centre+xyz(x[None,:]*bands[:,1,None],bands[:,0,None],z[None,:]*bands[:,2,None])
    part(ring,LEATHER,strap)
    if m.fine:
        for r in [2,3]:
            m.parts.append(seam(np.vstack([ring[r],ring[r,0]]),.24,THREAD,[.084,.044,.032],rig=rig))
            for i in range(len(a)):
                pt=ring[r,i];to=ring[r,(i+1)%len(a)]
                radial=unit(pt-centre-(pt-centre)[1]*Y)
                m.parts.append(seam(np.array([pt,to*.69+pt*.31])+radial*.171,.184,THREAD,[.511,.346,.218],5,rig=rig))
    N=unit(np.array([.93,0.,.368]))
    up=Y
    right=np.cross(up,N)
    core=centre+N*26.5
    oro=[.903,.761,.509]
    for k,stations,ink in [
          (METAL,[[-4.,.12],[-4.,16.],[-3.,19.7],[-2.97,20.],[-2.36,20.],[-2.27,19.5],[-1.91,20.31],
                  [.91,20.31],[1.25,20.02],[1.33,19.81],[2.47,19.67],[3.8,19.5],[4.2,17.],[2.,16.]],STEEL),
          (METAL,[[3.5,19.4],[4.92,19.1],[5.,18.4],[4.9,17.8],[4.,17.4]],oro),
          (DIAL,[[3.,17.62],[3.,.004]],[.059,.205,.267])]:
        m.parts.append(lathe(core,N,right,stations,k,ink,m.count(47),rig=rig))
    if not m.fine:return
    for side in (1,-1):
        for t in (-1,1):
            A=core+right*17.*side+up*10.*t-N*2.1
            B=core+right*22.*side+up*10.*t-N*5.2
            m.parts.append(seam(arc([A,A*.46+B*.54+N*.81,B],7),1.14,METAL,rig=rig))
    # Fluted crown, polished step on the inner bezel, and cut index rings.
    m.parts.append(lathe(core-up*19.,-up,right,[[0,1.5],[1.,1.5],[1.4,2.7],[1.7,3.12],
                          [3.61,3.12],[4.,2.64],[4.31,2.12],[4.31,.05]],METAL,oro,count=28,rig=rig))
    for v in TAU*np.arange(30)/30:
        start=core-up*20.78+3.121*(np.sin(v)*N+np.cos(v)*right)
        m.parts.append(seam(np.array([start,start-up*1.7]),.144,METAL,oro,edges=4,rig=rig))
    for ring_radius,width,surface in [(16.91,.146,oro),(13.273,.063,oro),(12.937,.047,STEEL)]:
        theta=np.linspace(0,TAU,95)[:,None]
        ring=core+N*3.097+ring_radius*(np.sin(theta)*right+np.cos(theta)*up)
        m.parts.append(seam(ring,width,METAL,surface,edges=5,rig=rig))
    # Raised monogram and two tiny lozenge markers.
    def mark(points,r=.125):
        a,b=np.asarray(points).T
        path=core+N*3.218+a[:,None]*right+b[:,None]*up
        m.parts.append(seam(path,r,METAL,oro,edges=6,rig=rig))
    mark([[-2.56,7.31],[-.93,10.61],[.715,7.31],[2.36,10.61]],.158)
    mark([[-1.96,8.51],[-.41,8.51]])
    mark([[-.16,10.61],[.74,8.73],[1.626,10.61]],.077)
    for s in [1,-1]:
        mark([[2.688*s,-8.133],[.781*s,-8.133]],.067)
    mark([[-.48,-8.133],[0.,-7.65],[.48,-8.133],[0.,-8.615],[-.48,-8.133]],.082)
    # Applied batons and five-minute engraving on the bezel.
    for j in range(60):
        phi=j*PI/30
        ray=right*np.sin(phi)+up*np.cos(phi)
        bat=j%5==0
        A=core+ray*(13.633 if bat else 15.19)+N*3.288
        B=core+ray*16.53+N*3.288
        tangent=right*np.cos(phi)-up*np.sin(phi)
        for delta in ([-.595,.595] if j%15==0 else [0.]):
            m.parts.append(seam(np.array([A,B])+tangent*delta,.399 if bat else .092,METAL,oro,4,rig=rig))
            if bat:m.parts.append(seam(np.array([A+ray*.41,B-ray*.246])+N*.35+tangent*delta,.122,ENAMEL,edges=5,rig=rig))
    # Pivot and swept hands. The renderer rotates the hands about this axle.
    for j,(length,radius) in enumerate([(10.,.66),(14.1,.477),(15.4,.221)]):
        A=core+N*(3.6+j*.32)
        B=A+up*length
        p,f,n=steel(np.array([A-up*2.36,B]),[radius,radius*.48],5,cap=True)
        m.parts.append(fabric(p,f,METAL,oro if j!=2 else [.82,.31,.15],n,rig=rig,feature=5+j))
    m.parts.append(jewel(core+N*4.7,[1.08,1.08,.61],METAL,oro,np.array([right,up,N]),cols=11,rows=6,rig=rig))
