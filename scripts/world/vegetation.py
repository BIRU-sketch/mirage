"""10 m Sentinel-2 red and NIR vegetation index. Offline data only.

Window grid matches the 2020 canopy surface. MIRAGE positions are metres
east and south. Use the same 23 Nov 2025 acquisitions and seam as the
true colour mosaic so the three products can be compared in world space.
"""
import numpy as np
import cv2
from pyproj import Transformer
import rasterio as rio
from rasterio.windows import Window
from geo import CACHE,RAW,geo

def check(key,src):
    # The Earth Search COGs for these two acquisitions already have the
    # BOA shift applied. Use the TCI red channel to catch a future source
    # with a different convention, before computing any spectral index.
    w=Window(5916,8934 if key=='L' else 1228,852,861)
    with rio.open(RAW/f'D{key}.tif') as rgb:
        assert rgb.transform==src.transform and rgb.crs==src.crs
        visual=rgb.read(1,window=w).astype('f')
    red=src.read(1,window=w).astype('f')
    valid=(visual>6)&(visual<232)&(red>0)
    assert valid.sum()>100000
    exact=np.median(np.abs(visual[valid]-red[valid]*.102))
    shifted=np.median(np.abs(visual[valid]-(red[valid]-1000)*.102))
    print(key,'red vs TCI median absolute error',round(float(exact),3),'subtract 1000',round(float(shifted),3))
    if exact>3 or shifted<80:raise RuntimeError('Recheck L2A radiometry')

def build():
    cv2.setNumThreads(1)
    result=np.full((4096,4096),-2000,dtype='i2')
    liquid=np.full_like(result,-2000)
    infrared=np.zeros(result.shape,dtype='u2')
    axis=(np.arange(4096)-2048)*10.+5.
    utm=Transformer.from_crs('EPSG:4326','EPSG:32637',always_xy=True)
    cut=int(np.searchsorted(axis,-2200))
    for key,start,limit in [('L',0,cut),('K',cut,4096)]:
        left=4096
        top=7168 if key=='L' else 0
        with rio.open(RAW/f'D{key}-B04.tif') as red,rio.open(RAW/f'D{key}-B08.tif') as near,rio.open(RAW/f'D{key}-B03.tif') as green:
            check(key,red)
            assert red.transform==near.transform==green.transform and red.crs==near.crs==green.crs
            for row in range(start,limit,128):
                end=min(row+128,limit)
                x,y=utm.transform(*geo(*np.meshgrid(axis,axis[row:end])))
                u,v=(~red.transform)*(x,y)
                u-=.5;v-=.5
                l,t=int(u.min())-1,int(v.min())-1
                r,b=int(u.max())+3,int(v.max())+3
                assert left<=l<r<=10980 and top<=t<b<=min(10980,top+4096)
                window=Window(l,t,r-l,b-t)
                uu,vv=(u-l).astype('f'),(v-t).astype('f')
                def sample(src):
                    image=src.read(1,window=window)
                    return cv2.remap(image,uu,vv,cv2.INTER_LINEAR).astype('f')
                visible,nir=sample(red),sample(near)
                total=visible+nir
                valid=(visible>0)&(nir>0)&(total>120)
                ndvi=(nir-visible)/np.maximum(1.,total)
                result[row:end]=np.where(valid,np.rint(1000.*ndvi),-2000)
                # McFeeters open-water index. Turbid water, dense aquatic
                # plants and shade require separate review in imagery.
                g=sample(green)
                ndwi=(g-nir)/np.maximum(1.,g+nir)
                liquid[row:end]=np.where((g>0)&(nir>0),np.rint(1000.*ndwi),-2000)
                infrared[row:end]=np.rint(nir)
    np.save(CACHE/'ndwi.npy',liquid)
    np.save(CACHE/'nir.npy',infrared)
    np.save(CACHE/'ndvi.npy',result)
    print('Valid samples',int((result>=-1000).sum()),'of',result.size)
    for x,z,label in [(-390,-11930,'Entoto'),(-165,-3600,'centre'),(-2177,-5742,'Merkato'),(1536,-3745,'Kazanchis'),(1745,-9693,'Yeka'),(4042,352,'Bole'),(-250,-5205,'park'),(-4900,6700,'south')]:
        u,v=2048+x//10,2048+z//10
        p=result[v-45:v+46,u-45:u+46]
        print(label,np.percentile(p,[5,20,50,80,95]).round())
    return result

if __name__=='__main__':build()
