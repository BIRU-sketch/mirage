"""A five-metre height texture for the central 30.72 km.

A bounded proxy for distant relief and glass reflections. Start with the
observed height grid, add mapped building silhouettes that the imagery
missed and stamp in the hand-authored contemporary and 2057 volumes.
"""
import gzip,struct,math,subprocess,cv2
from geo import *

def build(path=OUT/'mass.bin.gz'):
    cv2.setNumThreads(1)
    observed=np.load(CACHE/'estimated.npy',mmap_mode='r')
    occ=np.load(CACHE/'occupancy.npy',mmap_mode='r')
    out=np.zeros((6144,6144),np.uint8)
    # sqrt encoding, 12 levels per square root metre
    for y in range(0,6144,96):
        row=1024+y
        v=observed[row:row+96,1024:7168].astype('f')*.1
        block=occ[2*row:2*row+192,2048:14336]
        cover=cv2.resize((block>11).astype('f'),(6144,96),interpolation=cv2.INTER_AREA)
        h=np.where(cover>.42,np.maximum(v,2.5+.8*cover),np.where(v<1.73,0,v*.79))
        out[y:y+96]=np.minimum(255,np.rint(np.sqrt(h)*12))
    overview=gzip.decompress((path.parent/'overview.bin.gz').read_bytes())
    def stamp(x,z,w,d,a,h):
        corners=cv2.boxPoints(((x/5+3071.5,z/5+3071.5),(max(.5,w*.2-.48),max(.5,d*.2-.48)),a))
        cv2.fillConvexPoly(out,np.rint(corners).astype('i'),min(255,round(math.sqrt(h)*12)))
    for i in range(0,len(overview),18):
        key,x,z,w,d,a,h=struct.unpack_from('<HHHHHhH',overview,i)
        stamp((key%80-40)*512+x/32,(key//80-40)*512+z/32,w/16,d/16,a*180/32768,h/10)
    field=CACHE/'volume.raw'
    out.tofile(field)
    del observed,occ,out
    subprocess.run(['node','scripts/world/volume.mjs',str(field)],check=True)
    data=field.read_bytes()
    path.write_bytes(gzip.compress(data,compresslevel=4,mtime=0))
    print('Height cells',np.count_nonzero(np.frombuffer(data,np.uint8)),'of',len(data))

if __name__=='__main__':build()
