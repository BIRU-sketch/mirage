"""A continuous seat and pair of tapered trousers. The crotch seam opens
from one closed loop per leg into one waistband. The creases end at the vamp.
"""
from tailor import *

# Measured centres and radii from cuff to thigh.
CUT=[[82.,107,-7,52,71],[127.,107,-5,54,67],[195.,104,1,54,60],[318.,101,7,58,71],
     [405.,99,12,59,65],[476.,98,17,60,63],[516.,96,23,62,65],[583.,94,17,65,69],
     [672.,91,10,69,77],[752.,89,6,77,86],[811.,87,3,82,94],[853.,85,0,85,99],[944.,86,-1,86,103],[1064.,83,0,77,103]]
def leg_point(a,h,s):
    u=np.sin(a);v=np.cos(a)
    cx,cz,rx,rz=np.moveaxis(poly(CUT,h),-1,0)
    # A pressed ridge runs down the front and back of each leg.
    fold=smooth(981.,726.,h)
    pleat=(np.exp(-np.abs(u)*15.)*5.3-2.27*np.exp(-np.abs(u)*2.1))*fold
    taper=1.-.068*smooth(790.,433.,h)*np.abs(v)
    # Fold placement depends on front/back and distance from the knee, not
    # arbitrary noise. Keep the knee cap smooth, gather at the back of the joint.
    wave=h+14.*u+8.*np.cos(3.*a)+.091*s*(h-111.)
    knee=smooth(399.,474.,h)*smooth(596.,540.,h)
    crease=knee*(2.9-2.31*v)*(np.sin(.107*wave+1.04*u)+.54*np.sin(.181*wave-.024*h))
    crease+=.87*knee*np.cos(.33*wave-3.*a)
    breakline=bell(u,h-133.,2.,68.)*smooth(88.,112.,h)
    crease+=breakline*(3.81*np.sin(.121*wave)+1.91*np.cos(.203*wave+3.*a)+.92*np.cos(h*.371))
    crease+=1.44*np.sin(5.*a+.008*h)*smooth(963.,756.,h)
    crease+=3.*bell(u+.33,h-811.,.86,94.)*np.cos((h+v*16.+u*37.)*.098)
    # Match the circumference at the hip, with a separate rise at the back.
    x=cx+(rx+crease)*u*taper
    z=cz+(rz+crease+pleat)*v
    upper=smooth(849.,935.,h)
    theta=(a+PI*.5)*.5
    # The inseam meets exactly at x=0 at the start of the seat.
    x=np.maximum(0.,x)* (1.-smooth(833.,849.,h)*smooth(-.92,-1.,u))
    waist=170.-14.*smooth(944.,1050.,h)
    x=mix(x,waist*np.sin(theta),upper)
    z=mix(z,(101.+3.8*smooth(961.,1064.,h))*np.cos(theta)-1.2,upper)
    rear=smooth(-.08,-1.,v)
    y=h+smooth(216.,85.,h)*(8.*v+4.2+2.1*u+1.29*np.cos(4.*a))
    y+=smooth(824.,1000.,h)*rear*4.
    return xyz(s*x,y,z)

def trousers(m):
    for s in (-1,1):
        n=m.count(40)
        ys=np.unique(np.r_[86.,87.3,90.,np.linspace(94.,220.,m.count(26)),
                np.linspace(228.,395.,m.count(12)),np.linspace(403.,593.,m.count(30)),
                np.linspace(602.,841.,m.count(23)),849.,853.,865.,879.,892.,912.,932.,964.,1000.,1025.,1043.,1062.])
        theta=np.linspace(-PI*.5,PI*1.5,n+1)[None,:]
        p=leg_point(theta,ys[:,None],s)
        rig=lambda p:leg_skin(p,s)
        v=p.reshape(-1,3)
        bend=np.exp(-((v[:,1]-515.)/91.)**2)
        crease=s*(np.cos(v[:,1]*.116+v[:,0]*.041))*bend
        m.parts.append(cloth_grid(p,TROUSERS,flip=s<0,rig=rig,crease=crease))
        # Reverse the interior of the turned cuff.
        inner=p[0].copy()
        inner[:,0]-=s*np.sin(theta.ravel())*3.
        inner[:,2]-=np.cos(theta.ravel())*3.
        m.parts.append(cloth_grid(np.stack([p[0],inner,inner+Y*34.]),SILK,flip=s>0,rig=rig))
        m.parts.append(seam(p[0],1.1,TROUSERS,rig=rig))
        outer=leg_point(PI*.5,ys,s)
        m.parts.append(seam(outer,.73,THREAD,[.073,.086,.114],rig=rig))
        # Waistband and the narrow fly facing.
        a=theta*.5+PI*.25
        t=np.array([1017.,1019.,1049.,1051.])[:,None]
        belt=xyz(s*161.*np.sin(a),t,3.1+101.*np.cos(a))
        m.parts.append(cloth_grid(belt,TROUSERS,flip=s<0,rig=0))
        m.parts.append(seam(belt[1],.74,THREAD,rig=0))
    if m.fine:
        for a in (0.,14.):
            y=np.linspace(937.,1043.,18)
            m.parts.append(seam(xyz(a*smooth(936.,984.,y),y,99.+4.3*smooth(967.,1060.,y)),.83,THREAD,rig=0))
    button(m,np.array([0.,1035.,104.]),6.,HORN,rig=0)
