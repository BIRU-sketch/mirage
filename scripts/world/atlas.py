"""Paint game cartography independently of the 3D viewport."""
from geo import *
from basins import fields
import cv2
cv2.setNumThreads(1)
lo=128
relief=np.load(CACHE/'height.npy')[lo:-lo,lo:-lo]
cover=np.load(CACHE/'land.npy')[:,:,::-1]
n=cover.shape[0]
height=cv2.resize(relief,(n,n),interpolation=cv2.INTER_CUBIC)
slope=np.gradient(height)
light=np.clip((slope[0]*.7+slope[1]*.7)*.17,-.5,.5)
contour=lambda a:np.minimum(height%a,a-height%a)
lines=np.clip((3.6-contour(100))*.22,0,1)+np.clip((1.5-contour(20))*.18,0,1)
trees=cover[:,:,2].astype('f')/180
occupied=cover[:,:,1].astype('f')/355
channel=np.zeros_like(cover)
land=np.zeros_like(cover)
for k,(low,step,dark,grn) in enumerate([(32,.055,37,3),(68,.043,32,16),(62,.068,24,-4)]):
    c=low+(height-2140)*step-15*lines-9*trees
    channel[:,:,k]=np.clip(c*(1+light*.95),0,255)
    land[:,:,k]=np.clip((dark+grn*trees+15*occupied-1.5*lines)*(1+light*.72),0,255)
for i,p,t in stream('ways'):
    if len(p)<3 or i in (24274779,27531707,93412789,1455301159,422487483):continue
    water=t.get('natural')=='water' or t.get('water') in ('river','basin','lake','reservoir')
    parks=t.get('leisure') in ('park','garden','pitch','stadium','golf_course')
    if not water and not parks:continue
    q=np.rint((np.asarray(p)+HALF)/20).astype('int32')
    if max(abs(q[0]-1024))>1220:continue
    cv2.fillPoly(land,[q],(77,59,30) if water else (49,61,33))
    if water:cv2.fillPoly(channel,[q],(101,66,32))
# The mapped Aba Samuel perimeter includes cultivated land and river
# meanders. Leave the terrain and overlaid watercourses visible there.
# Paint open reservoirs from the same zero contour as the flight surface.
for x,z,step,field in fields():
    lx,lz=field.shape[1]*step,field.shape[0]*step
    l,t=max(0,(x+HALF)//20),max(0,(z+HALF)//20)
    r,b=min(n,(x+lx+HALF)//20+1),min(n,(z+lz+HALF)//20+1)
    X,Z=np.meshgrid(np.arange(l,r,dtype='f')*20+10-HALF,np.arange(t,b,dtype='f')*20+10-HALF)
    wet=cv2.remap(field,(X-x)/step-.5,(Z-z)/step-.5,cv2.INTER_LINEAR)
    for target,color in [(land,[77,59,30]),(channel,[101,66,32])]:
        view=target[t:b,l:r]
        k=np.clip((wet.astype('f')-110)/36,0,1)[:,:,None]
        view[:]=view*(1-k)+np.asarray(color)*k
for name,array in [('relief',channel),('chart',land)]:
    cv2.imwrite(str(OUT/(name+'.webp')),array,[cv2.IMWRITE_WEBP_QUALITY,91])

