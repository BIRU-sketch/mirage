"""A seamless 3D cloud field used both inside the deck and from below.

The first channel holds the broad density lobes. The second holds the
fine cellular field that breaks up their edges. All distances are periodic.
"""
import gzip
import numpy as np
from scipy.ndimage import map_coordinates
from scipy.spatial import cKDTree
from pathlib import Path

side=64
rng=np.random.default_rng(39027)
p=np.indices((side,)*3,dtype='f').reshape(3,-1)/side

def noise(period):
    g=rng.standard_normal((period,)*3,dtype='f')
    return map_coordinates(g,p*period,order=3,mode='grid-wrap')

def cells(period):
    q=(np.indices((period,)*3,dtype='f').reshape(3,-1)+rng.random((3,period**3)))/period
    tree=cKDTree(q.T,boxsize=1.)
    return (1.-tree.query(p.T,k=1,workers=2)[0]*period).clip(-.5,1)

def encode(g):
    return np.uint8(np.clip((g-g.mean())/g.std()*48+128,0,255))

low=encode(noise(4)*.66+cells(5)*2.24+cells(10)*1.15+noise(8)*.37+noise(16)*.15)
high=encode(cells(9)+cells(17)*.58+cells(24)*.32)
payload=np.stack([low,high],axis=1).tobytes()
Path('public/art/vapor.rg.gz').write_bytes(gzip.compress(payload,compresslevel=4,mtime=0))
