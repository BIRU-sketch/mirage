"""An Oxford made around a left and right last. One axis for the toe
roll, including welt, leather, outsole and laces. Millimetres above contact."""
from tailor import *

# Stations from heel to toe, width, centre height of the vamp and asymmetry.
LAST=[[-76,.41,66.,0.],[-74,14.,89.,0.],[-67.,27.,102.,0.],[-54.,34.,107.,0.],
      [-36.,38.,111.,0.],[-16.,39.,116.,0.],[2.,39.,119.,0.],[33.,40.,113.,-.6],
      [58.,44.,94.,-.37],[82.,49.,78.,.25],[112.,52.,65.,1.74],[136.,51.,59.,.2],
      [156.,47.,56.,-3.],[178.,41.,53.,-6.],[194.,33.,49.,-8.],[205.,22.,44.,-9.],
      [210.,14.,39.,-10.],[213.,.35,32.,-10.]]
BLACK=[.063,.055,.052]
RIM=[.124,.071,.04]
def plant(p,s):
    a=.082*s
    x,y,z=np.moveaxis(p,-1,0)
    return xyz(s*107.+x*s*np.cos(a)+z*np.sin(a),y,-2.+z*np.cos(a)-s*x*np.sin(a))
def base(z):
    return 10.*smooth(134.,215.,z)+11.*smooth(78.,-14.,z)
def last(z,u):
    width,h,off=np.moveaxis(poly(LAST,z),-1,0)
    heel=base(z)+14.
    t=np.sin(u)
    bend=smooth(101.,126.,z)*smooth(151.,128.,z)*np.sin(z*.59+2.*t)
    top=(h-heel)*np.maximum(0.,np.cos(u))**.81+bend*.88*np.cos(u)
    return xyz(off+width*t,heel+top,z)
def oxford(m):
    for s in (-1,1):
        foot=leg(s)+2
        rig=lambda p:group(foot,foot+1,smooth(89.,157.,p[:,2]))
        k=m.count(27)
        h=np.unique(np.r_[np.linspace(-76,-64.,m.count(8)),np.linspace(-63.,84.,m.count(18)),
                         np.linspace(85.,162.,m.count(16)),np.linspace(164.,213.,m.count(12))])
        z=h[:,None]
        a=np.linspace(-PI*.5,PI*.5,k)[None,:]
        upper=last(z,a)
        m.parts.append(cloth_grid(plant(upper,s),LEATHER,ink=BLACK,flip=s>0,rig=rig))
        # Cap toe with twin seams curving gently around the last.
        for d in [137.4,141.2]:
            t=a.ravel()
            line=last(d+5.*np.cos(t),t)
            m.parts.append(seam(plant(line,s),.89 if d<140 else .52,LEATHER,[.036,.031,.028],rig=rig))
        # Oxford facings and five pairs of eyelets worked over the tongue.
        for side in (-1,1):
            zz=np.linspace(17.,89.,m.count(14))[:,None]
            k=np.linspace(.0,1.,m.count(11))[None,:]
            u=side*(.055+.62*k+.071*(k-.52)*np.cos((zz-16.)/37.))
            panel=last(zz,u)+xyz(side*1.23*k,1.78+.74*(1-k),0)
            m.parts.append(cloth_grid(plant(panel,s),LEATHER,flip=s*side>0,rig=rig))
            m.parts.append(seam(plant(panel[:,0],s),1.05,LEATHER,[.044,.038,.032],rig=rig))
            edge=arc([[-.02,0],[0,11.],[.21,25.],[.89,39.],[1.4,57.]],m.count(18))
            line=last(edge[:,1],side*(.80+edge[:,0]*.48))
            m.parts.append(seam(plant(line,s),.97,LEATHER,BLACK,rig=rig))
        for j in range(5 if m.fine else 4):
            z0=43.+j*10.
            cord=np.linspace(-.335,.335,m.count(9))
            path=last(z0+cord*6.,cord)
            path[:,1]+=3.4+2.01*np.cos(cord*4.51)
            m.parts.append(seam(plant(path,s),1.12,LACES,[.032,.028,.026],edges=5,rig=rig))
            if m.fine:
                for end in [0,-1]:
                    m.parts.append(jewel(plant(path[end],s),[2.2,1.2,2.],LEATHER,BLACK,cols=9,rows=4,rig=rig))
        if m.fine:
            for side in (-1,1):
                loop=arc([[0,119,41],[12*side,121.,49],[28*side,103.,39],[18*side,114.,33],[0,118.,40]],16)
                m.parts.append(seam(plant(loop,s),1.11,LACES,rig=rig))
                tail=arc([[0,117,40],[21*side,115,50],[30*side,94,67],[35*side,76,86]],13)
                m.parts.append(seam(plant(tail,s),1.,LACES,rig=rig))
        # Welt and leather stack. A separate heel block leaves a visible arch.
        for heel in (False,True):
            z=np.linspace(-76.,6.,m.count(16)) if heel else h
            zv=np.r_[z,z[::-1]]
            sign=np.r_[np.ones_like(z),-np.ones_like(z)]
            w,_,offset=poly(LAST,zv).T
            if heel:w*=1.-.09*smooth(-12.,8.,zv)
            surface=base(zv)
            if heel:surface=surface*0.
            rows=np.array([[.0,-2.],[1.2,.3],[12.,.7],[13.9,-.3]]) if heel else np.array([[0.,-.94],[1.5,1.31],[5.,1.8],[8.,1.71],[10.9,2.1],[14.,2.34],[15.7,.31]])
            d,r=rows.T
            x=sign*(w+r[:,None])+offset
            p=xyz(x,surface+d[:,None],zv)
            m.parts.append(cloth_grid(plant(p,s),SOLE,flip=s<0,wrap=True,rig=rig))
            band=np.stack([p[0,:len(z)],p[0,len(z):][::-1]],axis=1)
            m.parts.append(cloth_grid(plant(band,s),SOLE,rig=rig))
            if not heel:
                line=plant(np.vstack([p[-2],p[-2,0]]),s)
                m.parts.append(seam(line,1.35,LEATHER,RIM,rig=rig))
                m.parts.append(seam(plant(p[3],s),.67,SOLE,[.019,.017,.015],rig=rig))
        theta=TAU*np.arange(m.count(27))[None,:]/m.count(27)
        y=np.array([69.,93.,117.,148.,193.,251.])[:,None]
        sock=xyz(35.*np.sin(theta),y,39.*np.cos(theta))
        v=plant(sock,s)
        m.parts.append(cloth_grid(v,KNIT,flip=s<0,wrap=True,ink=[.055,.06,.085],rig=lambda p:group(foot-1,foot,smooth(159.,80.,p[:,1]))))
