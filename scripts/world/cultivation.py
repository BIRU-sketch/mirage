"""Crop confidence from ESA WorldCover 2021 and the 2025 optical survey.
The game uses it to plant the country around Addis Ababa. Rows and plot
boundaries are a later artistic interpretation, never property lines.
"""
from concurrent.futures import ThreadPoolExecutor
import struct
import numpy as np
import cv2, rasterio
from rasterio.windows import Window
from geo import CACHE,RAW,LAT,LON,EAST,NORTH
from satellite import read

def acquire(deg):
    name=f'ESA_WorldCover_10m_2021_v200_N{deg:02d}E036_Map.tif'
    path=RAW/name
    if path.exists():return path
    url='https://esa-worldcover.s3.eu-central-1.amazonaws.com/v200/2021/map/'+name
    head=read(url,0,65536)[1]
    assert head[:4]==b'II*\0'
    directory,=struct.unpack_from('<I',head,4)
    count,=struct.unpack_from('<H',head,directory)
    tags={}
    for j in range(count):
        key,t,n,k=struct.unpack_from('<HHII',head,directory+2+12*j)
        if n==1:tags[key]=k
        if key in (324,325):
            assert t==4 and n==1296
            tags[key]=struct.unpack_from('<'+'I'*n,head,k)
    assert (tags[256],tags[257],tags[322],tags[323])==(36000,36000,1024,1024)
    ranges=[]
    for row in (range(3) if deg==6 else range(33,36)):
        a,b=row*36+30,row*36+34
        ranges.append((tags[324][a],tags[324][b]+tags[325][b]))
    temp=path.with_suffix('.part')
    with temp.open('wb') as f,ThreadPoolExecutor(2) as pool:
        f.truncate(tags[324][-1]+tags[325][-1])
        f.write(head)
        for pos,buf in pool.map(lambda pair:read(url,*pair),ranges):
            print(name,pos,len(buf),flush=True)
            f.seek(pos)
            f.write(buf)
    temp.replace(path)
    return path

def actual():
    grid=np.zeros((4096,4096),'uint8')
    steps=(np.arange(4096)-2047.5)*10
    for deg in (6,9):
        path=acquire(deg)
        with rasterio.open(path) as field:
            assert field.crs.to_epsg()==4326
            left,top=field.bounds.left,field.bounds.top
            x=np.floor((LON+steps/EAST-left)/field.res[0]).astype('i')
            y=np.floor((top-LAT+steps/NORTH)/field.res[1]).astype('i')
            mask=(y>=0)&(y<field.height)
            sub=y[mask]
            w=Window(x.min(),sub.min(),np.ptp(x)+1,np.ptp(sub)+1)
            tiles=field.read(1,window=w)
            grid[mask]=tiles[(sub-sub.min())[:,None],(x-x.min())[None,:]]
    assert not (grid==0).any()
    print('Ground types',dict(zip(*[a.tolist() for a in np.unique(grid,return_counts=True)])))
    np.save(CACHE/'worldcover.npy',grid)
    return grid

def coverage():
    path=CACHE/'worldcover.npy'
    grid=np.load(path) if path.exists() else actual()
    # A single orphan pixel is too uncertain to support cultivated rows.
    crop=np.float32(grid==40)
    evidence=cv2.GaussianBlur(crop,(9,9),1.3)
    conf=crop*.49+evidence*.51
    conf*=np.clip((evidence-.17)*3.7,0,1)
    out=cv2.resize(conf,(2048,2048),interpolation=cv2.INTER_AREA)
    return out

if __name__=='__main__':actual()
