"""Compare vegetation placements with red/NIR and canopy observations.

Run with the output directories of one or more staged worlds. The measured
signals are inputs to the reconstruction, so these are alignment measures,
not independent estimates of biological accuracy.
"""
import gzip,sys
from pathlib import Path
import numpy as np
from geo import CACHE

def compare(world):
    vi=np.load(CACHE/'ndvi.npy',mmap_mode='r')
    h=np.load(CACHE/'canopy.npy',mmap_mode='r')
    cover=np.frombuffer(gzip.decompress((world/'cover.bin.gz').read_bytes()),'u1').reshape(2048,2048,4)
    bins=np.zeros(7,dtype='i8')
    histogram=np.zeros((55,55),'i8')
    windows=[(-390,-11930,'Entoto'),(-165,-3600,'centre'),(-2177,-5742,'Merkato'),(1536,-3745,'Kazanchis'),(1745,-9693,'Yeka'),(4042,352,'Bole'),(1504,-5030,'Aware'),(-4706,6056,'South')]
    sectors=np.zeros((len(windows),4),'f8')
    for k in range(400):
        buf=gzip.decompress((world/'trees'/f'{k}.bin.gz').read_bytes())
        offsets=np.frombuffer(buf,'<u4',17)
        for j in range(16):
            trees=np.frombuffer(buf,'<u4',(offsets[j+1]-offsets[j])//4,offsets[j])
            if not len(trees):continue
            x=2048*(k%20)+512*(j%4)+(trees&1023)*.5
            z=2048*(k//20)+512*(j//4)+((trees>>10)&1023)*.5
            height=((trees>>20)&63)*.5
            cols=(x*.1).astype('i'); rows=(z*.1).astype('i')
            signal=vi[rows,cols]
            observation=h[rows,cols]
            np.add.at(histogram,(np.clip(observation.astype('i'),0,54),height.astype('i')),1)
            bins+=np.bincount(np.searchsorted([-1000,150,250,390,520,710],signal),minlength=7)
            for n,(u,v,_) in enumerate(windows):
                if abs(x[0]-u-20480)>1130 or abs(z[0]-v-20480)>1130:continue
                use=(np.abs(x-u-20480)<500)&(np.abs(z-v-20480)<500)
                sectors[n]+=(use.sum(),np.sum(height[use]),np.sum((height>12)&use),np.sum((signal<150)&use))
    print(world,'count',bins.sum(),'invalid and NDVI bands through .15 .25 .39 .52 .71 and above',bins)
    print('roots in cells below .15',round(100*bins[1]/bins.sum(),2),'%')
    print('name               trees/km² mean H  H>12  VI<15 greenery  shade')
    for (x,z,name),s in zip(windows,sectors):
        u,v=1024+x//20,1024+z//20
        a=cover[v-25:v+25,u-25:u+25].mean(axis=(0,1))/255.
        print(f'{name:19}{s[0]:7.0f} {s[1]/max(s[0],1):5.1f} {s[2]:6.0f} {s[3]:6.0f} {a[0]:7.3f} {a[3]:7.3f}')

if __name__=='__main__':
    for arg in sys.argv[1:] or ['public/world']:compare(Path(arg))
