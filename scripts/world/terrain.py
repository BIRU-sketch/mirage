"""Reproject Copernicus surface and November Sentinel-2 data into MIRAGE's local frame."""
import gzip
import cv2
import rasterio as rio
from rasterio.windows import Window
from pyproj import Transformer
from geo import *

cv2.setNumThreads(3)

def relief():
    # Sample both GLO30 cells at their grid posts. Damp buildings/vegetation
    # spikes before adding structures, without flattening the escarpment.
    dem=np.vstack([rio.open(RAW/f'dem0{tile}.tif').read(1) for tile in (9,8)])
    line = np.arange(-OUTER,OUTER+1,32)
    lon,lat = geo(*np.meshgrid(line,line))
    alt=cv2.remap(dem,((lon-38)*3600).astype('f'),((10-lat)*3600).astype('f'),cv2.INTER_CUBIC)
    del dem,lon,lat
    low=cv2.morphologyEx(alt,cv2.MORPH_OPEN,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(5,5)))
    ground=low*.75+alt*.25
    ground=cv2.GaussianBlur(ground,(5,5),.56)
    urban=cv2.GaussianBlur(ground,(7,7),1.35)
    relief=np.minimum(abs(ground-urban)/3,1)
    alt=urban+(ground-urban)*(.32+.5*relief)
    np.save(CACHE/'height.npy',alt)
    # Heights above 1600 metres in 5 cm units.
    packed=np.rint((alt-1600)*20).clip(0,65535).astype('<u2')
    (OUT/'relief.bin.gz').write_bytes(gzip.compress(packed.tobytes(),compresslevel=6,mtime=0))
    print('Heights',alt.shape,alt.min(),alt.max(),flush=True)
    for name,lon,lat in [('Meskel',38.763,9.01),('Entoto',38.76,9.091),('Bole',38.799,8.978)]:
        x,z=xy(lon,lat)
        print(name,x,z,alt[round((z+OUTER)/32),round((x+OUTER)/32)],flush=True)

def colour():
    # 12 m per texel. UTM zone 37N, pixel centres.
    size=4096
    picture=np.zeros((size,size,3),dtype='uint8')
    utm = Transformer.from_crs('EPSG:4326','EPSG:32637',always_xy=True)
    axis=np.arange(size)*12-OUTER+6
    for key in ['L','K']:
        with rio.open(RAW/('D'+key+'.tif')) as src:
            left=4096
            top=7168 if key=='L' else 0
            im=src.read(window=Window(left,top,10980-left,3812 if key=='L' else 4096)).transpose(1,2,0).copy()
            for row in range(0,size,128):
                if (key=='L' and axis[row]>-2000) or (key=='K' and axis[row+127]<-2500):continue
                lon,lat=geo(*np.meshgrid(axis,axis[row:row+128]))
                x,y=utm.transform(lon,lat)
                u,v=(~src.transform)*(x,y)
                strip=cv2.remap(im,(u-left-.5).astype('f'),(v-top-.5).astype('f'),cv2.INTER_AREA,borderMode=cv2.BORDER_REPLICATE)
                valid=(axis[row:row+128]<-2200)==(key=='L')
                picture[row:row+128][valid]=strip[valid]
            del im
    print('TCI',picture.shape,picture.min(),picture.max(),picture.mean(),flush=True)
    np.save(CACHE/'ortho.npy',picture)
    cv2.imwrite(str(CACHE/'ortho.jpg'),cv2.resize(picture,(1280,1280),interpolation=cv2.INTER_AREA)[:,:,::-1])
    cv2.imwrite(str(OUT/'ortho.jpg'),picture[:,:,::-1],[cv2.IMWRITE_JPEG_QUALITY,90])
if __name__=='__main__':
    relief()
    colour()
