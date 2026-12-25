"""Diffuse sky occlusion at four heights above the city's relief.

Each panorama direction contributes sin(elevation)^2, which integrates
the cosine response on a horizontal receiver. Store occlusion at coarser
levels of the height texture. Fine prop shadows remain a runtime effect.
"""
from geo import *
import cv2, gzip, time, sys, subprocess

def sector_offsets():
    # The angular envelope accounts for near and distant occluders.
    for i in range(16):
        theta=2*np.pi*(i+.5)/16
        u,v=np.cos(theta),np.sin(theta)
        pairs=set()
        for r in (1.39,2.36,3.85,6.25,9.8,15.6,23.3,34.5,48.5):
            p,q=round(u*r),round(v*r)
            if (p,q) in pairs:continue
            pairs.add((p,q))
            yield i,p,q,np.float32(1/(5*np.hypot(p,q)))

def sky(ground,roofs,level):
    n=ground.shape[0]
    stride=1<<level
    size=n//stride
    cutoff=np.float32((stride*.5-1)*10+1)
    pad=56
    out=np.empty((size,size),'uint8')
    start=stride//2
    lines=list(sector_offsets())
    for y in range(0,size,80):
        h=min(size-y,80)
        a=pad+start+y*stride
        b=a+h*stride
        x=pad+start
        ref=ground[a-pad:b-pad:stride,x-pad:x-pad+n:stride]+cutoff
        slopes=np.zeros_like(ref)
        acc=np.zeros_like(ref)
        tmp=np.zeros_like(ref)
        for index,(k,p,q,inv) in enumerate(lines):
            np.subtract(roofs[a+q:b+q:stride,x+p:x+p+n:stride],ref,out=tmp)
            tmp*=inv
            np.maximum(tmp,slopes,out=slopes)
            if index+1==len(lines) or lines[index+1][0]!=k:
                slopes*=slopes
                acc+=slopes/(1.+slopes)
                slopes.fill(0)
        out[y:y+h]=np.rint(acc*(255./16)).clip(0,255)
    # The near field has 5 m relief data. Attenuate the grid imprint.
    blurred=cv2.GaussianBlur(out,(3,3),.594)
    return np.minimum(255,((blurred.astype('uint16')+1)//3)*3).astype('uint8')

def build(path=OUT/'openness.bin.gz',volume=OUT/'mass.bin.gz'):
    t=time.monotonic()
    cv2.setNumThreads(2)
    surface=CACHE/'terraces.f32'
    subprocess.run(['node','scripts/world/volume.mjs','--terrain',str(surface)],check=True)
    height=np.fromfile(surface,dtype='<f4').reshape(1537,1537)
    mass=np.frombuffer(gzip.decompress(volume.read_bytes()),'uint8').reshape(6144,6144)
    # Source covers 32 m x 1536 intervals; sample at 5 m texel centres.
    axis=(np.arange(6144,dtype='f')+.5)*(5./32.)+288.
    g=np.empty(mass.shape,'f')
    for row in range(0,len(axis),192):
        x,y=np.meshgrid(axis,axis[row:row+192])
        g[row:row+192]=cv2.remap(height,x,y,cv2.INTER_LINEAR)
    roofs=mass.astype('f')/12.
    roofs*=roofs
    roofs+=g
    roofs=np.pad(roofs,56,mode='edge')
    levels=[]
    for level in range(1,5):
        m=sky(g,roofs,level)
        print('Level',level,m.shape,'mean',round(float(m.mean()),2),'max',m.max(),'time',round(time.monotonic()-t,2),flush=True)
        levels.append(m.tobytes())
    data=gzip.compress(b''.join(levels),compresslevel=4,mtime=0)
    path.write_bytes(data)
    print(len(data),'bytes',flush=True)

if __name__=='__main__':build(Path(sys.argv[1])) if len(sys.argv)>1 else build()
