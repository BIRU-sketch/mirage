"""Read just band 2 of the 4-m overview of Open Buildings Temporal V1.

The COG contains other bands and resolutions. Reduce network traffic by
inspecting its TIFF directories before reading the contiguous height strip.
"""
import json,struct,concurrent.futures
from io import BytesIO
import rasterio as rio
import cv2
from pyproj import Transformer
from satellite import read
from geo import *

cv2.setNumThreads(2)
URL='https://storage.googleapis.com/open-buildings-temporal-data/v1/manifests/17_EPSG_32637_2023_06_30.json'
def available():
    path=RAW/'height.json'
    if not path.exists():
        from subprocess import check_output
        path.write_bytes(check_output(['curl','-fsSL','--retry','3',URL]))
    doc=json.loads(path.read_text())
    for ts in doc["tilesets"]:
        assert ts["crs"]=='EPSG:32637'
        for source in ts['sources']:
            t=source['affineTransform']
            x,y=int(t['translateX']),int(t['translateY'])
            if 440000<x<494500 and 972000<y<1027000:
                url=(doc["uriPrefix"]+source["uris"][0]).replace("gs://","https://storage.googleapis.com/")
                yield x,y,url

def window(spec):
    x,y,url=spec
    dest=RAW/f'h_{x}_{y}.npy'
    if dest.exists():return dest
    header=bytearray(read(url,0,131072)[1])
    assert header[:4]==b'II*\0'
    i=8
    while i:
        n,=struct.unpack_from('<H',header,i)
        tags={k:(v,c,i+10+12*j) for j in range(n) for k,f,c,v in [struct.unpack_from('<HHII',header,i+2+12*j)]}
        if tags[256][0]==3125:break
        i,=struct.unpack_from('<I',header,i+2+12*n)
    if not i:raise ValueError('Missing overview')
    assert tags[284][0]==2
    off,count,_=tags[324]; total=count//3
    sizes=np.frombuffer(header,'<I',count,offset=tags[325][0])[total:2*total]
    offsets=np.frombuffer(header,'<I',count,offset=off)
    pieces=offsets[total:2*total]
    lo=int(pieces.min())
    hi=int((pieces+sizes).max())
    assert 0<hi-lo<60000000
    band=read(url,lo,hi)[1]
    pieces[:]=pieces-lo+len(header)
    struct.pack_into('<I',header,4,i)
    struct.pack_into('<I',header,i+2+12*n,0)
    with rio.io.MemoryFile(bytes(header)+band) as mem:
        with mem.open() as src:
            data=src.read(2)
    print('Read',dest,round(len(band)/1e6,1),'MB',data.min(),data.max(),flush=True)
    np.save(dest,np.clip(data*10,0,65535).astype('uint16'))
    return dest

def mosaic(specs):
    # Work in 5 m cells. Aggregate the partially overlapping S2 mosaics.
    utm=Transformer.from_crs(32637,4326,always_xy=True)
    up=Transformer.from_crs(4326,32637,always_xy=True)
    output=np.zeros((8192,8192),np.uint16)
    for x,y,url in specs:
        h=np.load(RAW/f'h_{x}_{y}.npy')
        cx,cz=xy(*utm.transform(x+6250,y-6250))
        ix,iz=[int((k+HALF)/5) for k in (cx,cz)]
        left,right=max(0,ix-1300),min(8192,ix+1300)
        if left>=right:continue
        for top in range(max(0,iz-1300),min(8192,iz+1300),256):
            bottom=min(8192,top+256)
            xx,zz=np.meshgrid(np.arange(left,right)*5+2.5-HALF,np.arange(top,bottom)*5+2.5-HALF)
            e,n=up.transform(*geo(xx,zz))
            a=cv2.remap(h,((e-x)/4-.5).astype('f'),((y-n)/4-.5).astype('f'),cv2.INTER_LINEAR)
            output[top:bottom,left:right]=np.maximum(a,output[top:bottom,left:right])
    np.save(CACHE/'estimated.npy',output)
    for x,z in [(-632,-4041),(-1051,-3856),(-1978,-2298),(-300,-5400),(-1400,-4000)]:
        i,j=int((x+HALF)/5),int((z+HALF)/5)
        print(x,z,output[j,i]/10,output[j-6:j+6,i-6:i+6].max()/10)
    cv2.imwrite(str(CACHE/'buildings.png'),cv2.resize(output.clip(0,255).astype('uint8'),(1600,1600),interpolation=cv2.INTER_AREA))

if __name__=='__main__':
    specs=sorted(available(),key=lambda t:(t[0]+6250-474000)**2+(t[1]-6250-996000)**2)
    with concurrent.futures.ThreadPoolExecutor(3) as pool: list(pool.map(window,specs))
    mosaic(specs)
