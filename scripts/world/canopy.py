"""Window ETH Global Canopy Height 2020 per the 3-degree COG tile index.

Lang et al. (2023), https://doi.org/10.1038/s41559-023-02206-6
Lang, Schindler & Wegner (2022), https://doi.org/10.3929/ethz-b-000609802 (CC BY 4.0)
"""
from concurrent.futures import ThreadPoolExecutor
import struct
import rasterio as rio
from rasterio.windows import Window
import cv2
from geo import *
from satellite import read

# Public file paths published at https://langnico.github.io/globalcanopyheight/assets/tile_index.html
ROOT='https://libdrive.ethz.ch/public.php/dav/files/cO8or7iOe5dT2Rt/3deg_cogs/'
cv2.setNumThreads(2)

def fetch(north):
    name=f'ETH_GlobalCanopyHeight_10m_2020_N{north:02}E036_Map.tif'
    src=ROOT+name
    path=RAW/name
    if path.exists():return path
    head=read(src,0,65536)[1]
    assert head[:4]==b'II*\0'
    offset=struct.unpack_from('<I',head,4)[0]
    data={}
    for i in range(struct.unpack_from('<H',head,offset)[0]):
        code,kind,count,pos=struct.unpack_from('<HHII',head,offset+2+i*12)
        if code in (256,257,322,323):data[code]=pos
        if code in (324,325):data[code]=struct.unpack_from('<'+'I'*count,head,pos)
    assert [data[k] for k in (256,257,322,323)]==[36000,36000,1024,1024]
    starts,lengths=data[324],data[325]
    ranges=[]
    for row in range(33 if north==9 else 0,36 if north==9 else 3):
        a=row*36+30
        b=row*36+34
        ranges.append((starts[a],starts[b]+lengths[b]))
    tmp=path.with_suffix('.part')
    with tmp.open('wb') as dest,ThreadPoolExecutor(3) as pool:
        dest.truncate(starts[-1]+lengths[-1]+4)
        dest.write(head)
        for pos,block in pool.map(lambda x:read(src,*x),ranges):
            dest.seek(pos)
            dest.write(block)
            print(name,pos,len(block),flush=True)
    tmp.replace(path)
    return path

def sample():
    # The Equator-facing tile begins at latitude 9 degrees.
    top=33*1024
    left=30*1024
    with rio.open(fetch(9)) as north,rio.open(fetch(6)) as south:
        assert north.nodata==south.nodata==255
        heights=np.vstack([north.read(1,window=Window(left,top,5120,36000-top)),south.read(1,window=Window(left,0,5120,3072))])
    axis=(np.arange(4096,dtype='f')-2048)*10+5
    col=(LON-36)*12000-left-.5+axis*(12000/EAST)
    row=(12-LAT)*12000-top-.5+axis*(12000/NORTH)
    # Check both directions against the reference-coordinate function.
    # MIRAGE Z and raster Y increase southward, latitude increases northward.
    lon,lat=geo(axis.astype('d'),axis.astype('d'))
    np.testing.assert_allclose(36+(col+left+.5)/12000,lon,rtol=0,atol=5e-6)
    np.testing.assert_allclose(12-(row+top+.5)/12000,lat,rtol=0,atol=1e-6)
    h=np.empty((4096,4096),'f')
    # A masked pixel (incl. much of the city) is unknown, not a bare
    # pixel or a 255 m tree. Keep its support separate during reprojection.
    support=(heights!=255).astype('f')
    src=heights*support
    for i in range(0,4096,256):
        pair=np.meshgrid(col,row[i:i+256])
        v=cv2.remap(src,*pair,cv2.INTER_LINEAR)
        w=cv2.remap(support,*pair,cv2.INTER_LINEAR)
        h[i:i+256]=np.where(w>=.5,v/np.maximum(.5,w),-1.)
    np.save(CACHE/'canopy.npy',h)
    print('Canopy top height',h.min(),h.max(),np.percentile(h,[10,50,90,99]))
    for x,z,label in [(-390,-11930,'Entoto'),(-165,-3600,'centre'),(-2177,-5742,'Merkato'),(1536,-3745,'Kazanchis'),(1745,-9693,'Yeka'),(4042,352,'Bole')]:
        u,v=2048+x//10,2048+z//10
        p=h[v-45:v+46,u-45:u+46]
        known=p[p>=0]
        print(label,len(known),'of',p.size,'known',np.percentile(known,[10,50,90,99]).round(1))
    return h

if __name__=='__main__':sample()
