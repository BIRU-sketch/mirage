"""Adrian's craniofacial landmarks, hand-fit lid poses and orbital geometry.
The source cage is Dan Ulrich's CC0 Animation head (Blender Studio v1.4.1).
Positions here are in the optical frame centred between the sclerae.
"""
from workshop import *

ORIGIN = np.array([0.,1790.,101.])
EYE = np.array([32.15,1.1,-.25])
RADII = np.array([12.45,11.34,12.04])
# Outer and wet edges, temporal to nasal. Ring 0 is above the iris centre.
EDGE=[11977,7772,12022,8586,11978,9621,11912,3495,11849,4086,12312,5276,
      12368,8582,11710,8727,12354,6548,11652,4985,11653,4373,11644,5039,
      11655,6008,11917,8101,11855,6878,11981,6882,11854,6079,11715,4310,
      11812,9169,12419,3898,11944,3473,11923,5158,12043,6807,11946,5477]

def carve(p):
    x,y,z=p.T
    a=np.abs(x)
    side=np.sign(x)
    front=smooth(-67,5,z)
    eyes=bell(a-32,y,19,10)*smooth(-21,5,z)
    # Raise the bridge, retain the small ridge above the nostrils.
    nose=bell(x,y+28,15,29)*front
    # Philtrum, vermilion border, corner lift and asymmetric cheek compression.
    smile=bell(a-26,y+71,13,11)*front
    mouth=bell(x,y+72,27,14)*front
    lips=bell(x,y+72,23,10)*front
    chin=bell(x,y+105,45,25)*front
    jaw=bell(a-55,y+84,28,27)*smooth(-103,-42,z)
    temple=bell(a-66,y+2,21,57)*smooth(-102,-43,z)
    cheek=bell(a-46,y+23,22,15)*smooth(-62,4,z)
    crown=bell(x,y-73,81,47)*smooth(-64,10,z)
    ridge=bell(a-21,y-13,34,12)*front
    ear=smooth(67,82,a)*smooth(-40,-66,z)*smooth(-122,-93,z)
    # Measurements in the front and profile plates. Narrow the upper lip, extend
    # the jaw to a flatter chin plane, give the zygomatic arch a little definition.
    X1=x*.998 + side*(jaw*4.8-2.45*temple+cheek*.56-1.9*ear)
    X1+=x*(.015*mouth-.052*nose)*front
    X1+=.82*nose+1.52*lips-.75*chin+.4*cheek
    Y1=y+eyes*1.14+1.68*smile+.61*side*smile-.2*mouth
    Y1+=-.83*chin-3.4*nose+.56*cheek+2.*ridge-3.*jaw
    Y1+=2.72*ear+smooth(72,117,y)*(-4.6)
    Z1=z+6.85*nose+4.05*mouth-1.65*lips+11.25*chin+3.8*jaw+3.15*cheek
    Z1+=2.65*ridge+6.35*crown-1.7*smile-3.2*temple-2.4*ear
    # Preserve a circular scleral seat. Both lids and the globe share this scale.
    e=smooth(1.48,.74,((a-32.)/18.)**2+((y+1.8)/9.1)**2)*smooth(-13,1,z)
    X1=mix(X1,side*(EYE[0]+(a-32.28)*1.042),e)
    Y1=mix(Y1,EYE[1]+y*.909+.18*smooth(19,42,a)-.71*smooth(-.03,3.,y)*smooth(10.,4.,y),e)
    Z1=mix(Z1,z+EYE[2],e)
    # Trapezius and neck enter the shirt collar. Retain the under-chin plane.
    w=smooth(-91,-155,y)*smooth(-7,-49,z)
    X1=mix(X1,x*(.96-.25*smooth(-125,-185,y)),w)
    Z1=mix(Z1,(z+98)*.88-83.+smooth(-135,-176,y)*18,w)
    # Turn the occiput into the nape before fitting the neck ring. The
    # taper here is in the optical frame, not in global Y.
    Z1+=11.1*bell(y+121,z+139,37,27)*smooth(-48.,-102.,z)
    taper=smooth(-133.,-173.,Y1)
    X1=mix(X1,np.clip(X1,-61.,61.),taper)
    Z1=mix(Z1,np.clip(Z1,-39.,65.),taper)
    return xyz(X1,Y1,Z1)
def front_uv(p):
    x,y,z=p.T
    a=np.abs(x)
    # Telephoto reference plates. The parallax correction keeps the pupils
    # 64.3 mm apart and the right cheek freckle on the same side in every view.
    sc=4.736*(1.+.034*smooth(0,51,z)-.024*smooth(-21,-139,z))
    u=525.+x*sc+2.3*bell(x,y+48,30,31)+3.8*bell(x,y+77,39,16)
    v=658.-y*4.743
    return u,v
def paint(p):
    x,y,z=p.T
    a=np.abs(x)
    u,v=front_uv(p)
    # Restrict the projection to visible frontal skin. The temple, pinna and
    # submandibular plane are sampled from the side, the nape from behind.
    sideZ=335.-z*3.97
    sideY=550.-y*3.85
    ear=smooth(-34,-67,z)*smooth(57,73,a)
    sideZ+=ear*(z+90)*.12+ear*20
    sideY+=ear*9
    sideZ+=74.*smooth(50.,66.,a)*smooth(-16.,41.,y)*smooth(-80.,-48.,z)
    sideZ+=47.*smooth(57.,68.,a)*smooth(-26.,.5,y)*smooth(-73.,-55.,z)*smooth(28.,.4,y)
    sideY-=17.*smooth(59.,75.,a)*smooth(-30.,32.,y)
    v-=20.*smooth(40.,67.,y)*smooth(59.,44.,a)
    v-=22.*smooth(31.,57.,y)*smooth(36.,48.,a)
    front=(1.-smooth(50,63,a))*smooth(-56,-10,z)+smooth(46,64,a)*smooth(-33,2,z)*.12
    front=np.maximum(front,smooth(-17,8,z)*smooth(68,43,a)*smooth(37,21,y))
    front=np.maximum(front,smooth(-28,5,z)*smooth(38,21,a)*smooth(-83,-109,y))
    front=np.maximum(front,smooth(-98,-37,z)*smooth(61,25,a)*smooth(-99,-154,y))
    # Exclude the photographed eyes and flyaway forelock from moving skin texels.
    sideZ=np.where((sideZ<356)&(sideY>518)&(sideY<588)&(a>43),np.maximum(sideZ,356.),sideZ)
    # A strand in the portrait actually sits above the forehead. Allocate
    # continuous skin there, then model the lock in the groom.
    # Blend the two forehead samples in the material, leaving the local
    # UV derivatives intact at both sides of the strand.
    back=smooth(-92,-148,z)*smooth(77,45,a)
    # Clip collar-edge samples on exposed neck.
    v=np.where(v>1407.,1407.-(v-1407.)*.52,v)
    u=mix(u,512.+x*3.34,smooth(-110.,-158.,y))
    # Move the alar UV seam behind the nostril rim.
    v+=8.*bell(a-9,y+45,9,4.)
    # Keep the same UV scale through the beard and under the ear.
    sideY-=.82*np.maximum(0.,-y-95.)
    sideZ+=smooth(-91.,-125.,y)*smooth(-61.,-32.,z)*70.
    sideZ-=smooth(-93.,-123.,y)*smooth(-112.,-143.,z)*52.
    s=sideZ/1254
    t=sideY/1254
    pback=(508.-x*4.81)/1024
    qback=(665.-y*4.65-2.84*np.maximum(0.,-y-76.))/1536
    base=smooth(-110.,-168.,y)
    u=mix(u,526.+x*3.17,base)
    v=mix(v,1230.-y*.74,base)
    t=np.where(t>.795,.795-(t-.795)*.41,t)
    qback=np.where(qback>.758,.758-(qback-.758)*.5,qback)
    front=mix(front,smooth(-83.,-47.,z),base)
    back=mix(back,smooth(-113.,-136.,z),base)
    return np.column_stack([u/1024,v/1536,s,t]),np.column_stack([pback,qback,front,back])
def lids(base,p):
    x,y,z=p.T
    a=np.abs(x)
    dx=a-EYE[0]
    # Separate the upper and lower bands using the two canthi. Each margin
    # rolls forward over the cornea during the blink. The socket stays put.
    join=-2.8+smooth(18,46,a)*1.86
    upper=y>join
    spread=np.sqrt(np.maximum(0.,1.-((a-31.83)/14.95)**2))
    l=join+(3.68+3.*smooth(17,29,a))*spread
    b=join-(.8+2.98*smooth(20,30,a))*spread
    r=smooth(16.5,20.3,a)*smooth(48.,44.,a)*smooth(-4.,1.3,z)
    wet=smooth(4.,.55,np.where(upper,y-l,b-y))*r
    fall=np.where(upper,smooth(8.6,4.2,y),smooth(-10.,-5.1,y))
    crease=-2.79-.61*spread+2.38*smooth(34,47,a)+.32*smooth(27,18,a)
    dy=(crease-y)*fall*r
    dy+=np.where(upper,-.4,.37)*wet
    # Retain lid thickness above the closed eye.
    ball=lambda yy: EYE[2]+RADII[2]*np.sqrt(np.maximum(0.,1.-(dx/RADII[0])**2-((yy-EYE[1])/RADII[1])**2))
    dist=ball(y+dy)-ball(y)
    dz=(dist+.64*wet)*smooth(0,7,z)*smooth(14.,11.,abs(dx))
    dz*=np.where(upper,smooth(8.8,5.,y),smooth(-11.,-6.,y))
    return xyz(0,dy,dz)
def masks(p,n):
    x,y,z=p.T
    a=np.abs(x)
    front=smooth(-19,7,z)
    # Ambient cavity in orbit, alar groove, below jaw. The small square in
    # the normal response is broken up with pore-scale roughness in skin.glsl.
    orbit=bell(a-32,y+1,20,8)*front
    nostril=bell(a-10,y+47,6,3.3)*front
    jaw=smooth(-101,-124,y)*smooth(-80,20,z)
    lip=bell(x,y+74,24,8)*front
    ear=smooth(67,77,a)*smooth(-40,-81,z)*smooth(-136,-107,z)*smooth(23,10,y)
    ao=1.-.12*orbit-.32*nostril-.28*jaw-.021*smooth(-140,-179,y)
    return np.column_stack([sat(ao),sat(lip),sat(ear),sat(orbit)])
def neck_weights(p):
    x,y,z=p.T
    head=smooth(-165,-72,y+smooth(-89,-13,z)*34)
    root=smooth(-116,-195,y)*(1-head)
    return np.broadcast_to([4,3,2,0],(len(p),4)),np.column_stack([head,1.-head-root,root,0.*y])
def throat(p,f,move):
    """Continue the sculpt's own neck boundary down under the linen.
    Reuse the cut vertices so there is no normal, skinning or colour seam."""
    f=f[(p[f,1].min(axis=1)>-133.)]
    edges=np.concatenate([f[:,[0,1]],f[:,[1,2]],f[:,[2,0]]])
    _,ix,count=np.unique(np.sort(edges,axis=1),axis=0,return_index=True,return_counts=True)
    edge=edges[ix[count==1]]
    table=dict(edge)
    index=[edge[0,0]]
    for _ in range(len(table)-1):index.append(table[index[-1]])
    assert table[index[-1]]==index[0] and len(set(index))==len(index)
    s=p[index]
    # Evenly space the new edge rings after the first few rows to remove
    # zig-zags caused by the coarse cut. Wind the wall outwards.
    phi=np.unwrap(np.arctan2(s[:,0],s[:,2]+88.))
    sign=1 if phi[-1]>phi[0] else -1
    # Remove angular reversals left by the stepped trim, keeping the
    # winding and mean azimuth. Straight lofts across reversed samples
    # otherwise put narrow inward-facing facets in the finished neck.
    ideal=sign*np.arange(len(index))*TAU/len(index)
    ideal+=np.mean(phi-ideal)
    p=p.copy()
    for i in range(6):
        s=p[index]
        midpoint=.5*(np.roll(s,-1,axis=0)+np.roll(s,1,axis=0))
        p[index]=mix(s,midpoint,.48)
    s=p[index]
    phi=np.unwrap(np.arctan2(s[:,0],s[:,2]+88.))
    phi+=np.round(np.mean(ideal-phi)/TAU)*TAU
    vlist=[p]
    prev=np.asarray(index)
    offset=len(p)
    faces=[f]
    for h in [-136,-140,-145,-151,-160,-170,-180,-191,-203,-217,-230,-245,-260,-275,-293,-311,-326,-342]:
        u=smooth(-127.,-157.,h)
        a=mix(phi,ideal,smooth(-125.,-149.,h))
        width=54.85+5.15*smooth(-149.,-201.,h)
        rx=width*np.sin(a)
        y=np.full(len(index),h)
        front=poly([[1393,96],[1425,92],[1459,78],[1498,67],[1532,62],[1577,61],[1601,64]],1735+h)[0]
        z=13.+(51.+(front-64.)*smooth(-.19,.91,np.cos(a)))*np.cos(a)
        z+=4.2*bell(np.sin(a),h+131.,.71,27.)*smooth(-.3,-.78,np.cos(a))
        z+=4.1*bell(np.sin(a),h+184.,.207,12.)*smooth(.42,.8,np.cos(a))
        z+=3.25*bell(np.abs(np.sin(a))-.49-(h+190.)*.0047,h+174.,.14,56.)*smooth(-.07,.23,np.cos(a))
        row=xyz(mix(s[:,0],rx,u),y,mix(s[:,2],z-101.,u))
        vlist.append(row)
        now=offset+np.arange(len(index))
        faces.append(triangles(np.column_stack([np.roll(prev,-1),prev,now,np.roll(now,-1)])))
        prev=now
        offset+=len(now)
    return np.vstack(vlist),np.vstack(faces),np.vstack([move,np.zeros((offset-len(p),3))])
def planes(p):
    """Refine the mandible, cheek and brow in three dimensions. Evaluate
    texture coordinates first so fine details follow the skin surface.
    Keep the lid margins and hairline in registration with their guides.
    """
    x,y,z=p.T
    a=abs(x)
    s=np.sign(x)
    front=smooth(-57.,5.,z)
    ear=smooth(-58.,-87.,z)*smooth(57.,74.,a)
    outer=smooth(21.,56.,a)*smooth(-116.,-48.,z)*(1.-ear)
    # Broader gonial angle, straighter lower jaw, longer chin plane.
    jaw=outer*bell(a-59.,y+79.,35.,32.)
    chin=bell(x,y+107.,33.,17.)*front
    corner=bell(a-31.,y+104.,24.,21.)*front
    cheek=bell(a-48.,y+24.,24.,19.)*smooth(-68.,-2.,z)
    hollow=bell(a-47.,y+51.,18.,13.)*front
    brow=bell(a-28.,y-14.,24.,9.)*smooth(5.,11.,y)*front
    cleft=bell(x,y+106.,4.72,6.9)*front
    tip=bell(x,y+41.,17.,14.)*front
    mouth=bell(x,y+72.,24.,9.8)*front
    cheekbone=bell(a-59.,y+27.,19.,18.)*smooth(-87.,-25.,z)
    low=smooth(-81.,-136.,y)*smooth(8.,-43.,z)
    neck=smooth(-89.,-143.,y)
    base=smooth(-93.,-174.,y)
    xx=x+s*(2.67*jaw+1.53*cheekbone-.156*hollow+2.35*corner+.61*brow)
    xx+=x*(.048*mouth+.055*chin+.011*cheek+.116*low+.059*neck)
    yy=y+.76*cheek-2.39*jaw-.96*corner-.38*chin-.47*brow
    yy+=base*(4.+14.*smooth(-160.,-250.,y))
    zz=z+2.19*jaw+3.16*chin-.875*cleft+1.82*corner+1.33*mouth
    zz+=1.51*cheek-1.02*hollow+1.38*brow-1.68*tip
    # Join the mastoid to the shirt, continuing the sternocleidomastoid
    # down into the open collar on both sides of the throat.
    zz+=.127*neck*(z+87.)
    zz+=low*smooth(-117.,-141.,z)*(-7.66)
    cord=bell(a-31.-(y+144.)*.264,y+168.,10.,48.)*smooth(-78.,-37.,z)
    zz+=3.62*cord
    xx+=s*1.62*cord
    return xyz(xx,yy,zz)

def sculpt(fine):
    base,q=read('head1')
    p=carve(base)
    move=lids(base,p)
    # Lash roots are taken from the same ring in both levels of detail.
    other=cKDTree(base).query(base[EDGE]*[-1,1,1])[1]
    rings=[(planes(p[i]),move[i]) for i in [EDGE,other]]
    if fine:
        both,q=refine(np.hstack([p,move]),q)
        p,move=both[:,:3],both[:,3:]
    f=triangles(q)
    # Shoulders are supplied by the tailored body. Trim below the collar.
    p,f,move=throat(p,f,move)
    both,f=compact(np.hstack([p,move]),f)
    p,move=both[:,:3],both[:,3:]
    uv,feat=paint(p)
    tint=masks(p,None)
    p=planes(p)
    n=normals(p,f)
    globes_v,globes_f=globes(False)
    occlusion=cavity(np.vstack([p,globes_v[:,:3]-ORIGIN]),np.vstack([f,len(p)+globes_f]),n,p,rays=112,bias=.066,radius=22.)
    tint[:,0]*=.022+.978*occlusion**.83
    # Shade the nasal passages and oral cavity beyond their occluding rims.
    x,y,z=p.T
    cavityMask=bell(abs(x)-8.9,y+45.1,5.8,4)*smooth(39.7,31.,z)
    oral=bell(x,y+72,18,1.55)*smooth(31.,25.,z)
    tint[:,0]*=(1.-cavityMask*.97)*(1.-.96*oral)
    pocket=bell(abs(x)-8.9,y+41.8,5.2,3.9)*smooth(41,36,z)*smooth(25,31,z)
    tint[:,0]*=(1.-.95*sat(pocket*1.17))
    skin=mesh(p+ORIGIN,f,n,uv,feat,tint,move,neck_weights(p))
    return skin,rings
def globes(fine):
    parts=[]
    for side in (-1,1):
        anchor=EYE*[side,1,1]
        p,f,n=sphere(anchor,RADII,64 if fine else 36,40 if fine else 20)
        local=p-anchor
        # Curvature break at the corneal limbus.
        r=norm(local[:,:2])
        p[:,2]+=.40*(1.-smooth(.1,6.4,r))*smooth(3,10,local[:,2])
        n=unit(n+xyz(local[:,0],local[:,1],0.)*smooth(6.8,4.2,r)[:,None]*.021)
        attrs=np.column_stack([local,np.full(len(p),side)])
        parts.append(mesh(p+ORIGIN,f,n,spec=attrs,rig=4))
    return combine(parts)

def lashes(rings,fine):
    rng=np.random.default_rng(142)
    pieces=[]
    for ring,move in rings:
        side=np.sign(ring[0,0])
        for upper in (True,False):
            ids=np.arange(-7,9) if upper else np.arange(32,12,-1)
            count=(109 if upper else 63) if fine else (43 if upper else 22)
            for i in range(count):
                a=(i+.15+rng.random()*.7)/count
                s=np.linspace(0.,1.,6 if fine else 4)
                root=curve(ring[ids],a)
                blink=curve(move[ids],a)
                length=(.61+.39*np.sin(PI*a)**.6)*rng.uniform(3.15,5.8)*(1. if upper else .66)
                spread=(a-.25)*.84+rng.normal()*.129
                bend=(.55 if upper else -.66)+rng.normal()*.16
                p=root+length*xyz(side*spread*s,bend*s*s+(.10 if upper else -.27)*s,s-.31*s*s)
                delta=blink+length*xyz(0,(-.69 if upper else -.04)*s,(-.066 if upper else .04)*s)
                width=(.058 if fine else .083)*rng.uniform(.67,1.12)*(1.-s*.96)
                edge=width[:,None]*X
                g=np.stack([p-edge,p+edge],axis=1).reshape(-1,3)
                shade=rng.uniform(.65,1.)*(1. if upper else .91)
                pieces.append(mesh(g+ORIGIN,grid(2,len(p)),n=[0,1,0],tint=[.22*shade,.14*shade,.088*shade,1],move=np.repeat(delta,2,axis=0),rig=4))
    return combine(pieces)
def build(fine):
    skin,rings=sculpt(fine)
    return {'skin':skin,'eyes':globes(fine),'lashes':lashes(rings,fine)}
if __name__=='__main__':
    for fine in (False,True):
        write('study'+str(int(fine))+'.bin.gz',build(fine))
