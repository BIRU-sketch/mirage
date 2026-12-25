"""Satellite-driven ground cover and a deterministic, obstruction-aware tree layer."""
import cv2,gzip
import numpy as np
from geo import *

def build(output=OUT,diagnostics=CACHE):
    cv2.setNumThreads(3)
    occ=np.load(CACHE/'occupancy.npy',mmap_mode='r')
    street=np.load(CACHE/'roads.npy',mmap_mode='r')
    ortho=np.load(CACHE/'ortho.npy',mmap_mode='r')
    height=np.load(CACHE/'canopy.npy',mmap_mode='r')
    index=np.load(CACHE/'ndvi.npy',mmap_mode='r')
    woody=np.empty((4096,4096),np.uint8)
    light=np.empty((4096,4096),np.uint8)
    # Combine roof fraction, visible greenery and road extent in a shared
    # 10 m grid for ground shading, night radiance and planting density.
    n=4096
    axis=(np.arange(n)-2048)*10+5
    field=np.empty((n,n,3),np.uint8)
    for row in range(0,n,256):
        x,z=np.meshgrid(axis,axis[row:row+256])
        p=cv2.remap(ortho,(x/12+2047.5).astype('f'),(z/12+2047.5).astype('f'),cv2.INTER_LINEAR)
        r,g,b=p.transpose(2,0,1).astype('f')
        light[row:row+256]=(.29*r+.58*g+.13*b).astype('uint8')
        sub=occ[row*4:(row+256)*4]
        asphalt=street[row*4:(row+256)*4]
        urban=cv2.resize(((sub>11)*255).astype('uint8'),(n,256),interpolation=cv2.INTER_AREA)
        road=cv2.resize((np.isin(asphalt,[4,5,6,7,8,10])*255).astype('uint8'),(n,256),interpolation=cv2.INTER_AREA)
        green=np.clip((g-r+5)*6.4+(g-b-8)*2.6+(65-g)*.64,0,255)
        # Uncertainty matters most for bare ground and new construction.
        # Split the evidence for any growing plant from the evidence for a
        # tree. Fields of short crops can have substantial red absorption.
        vi=index[row:row+256].astype('f')*.001
        valid=vi>=-1
        soft=np.clip((vi-.196)*1.098,0,1)
        upper=np.clip((vi-.232)*1.56,0,1)**2*.72
        branches=np.where(valid,upper*186.15+green*.27,green)
        woody[row:row+256]=np.rint(branches).astype('uint8')
        grass=np.where(valid,soft*190.23+.254*green,green)
        field[row:row+256]=np.stack([grass,urban,road],axis=2).astype('uint8')
    # Woodland rasterization adds the optical coverage channel.
    np.save(diagnostics/'land.npy',cv2.resize(field,(2048,2048),interpolation=cv2.INTER_AREA))
    cv2.imwrite(str(diagnostics/'land.jpg'),cv2.resize(field,(1000,1000),interpolation=cv2.INTER_AREA)[:,:,::-1])
    # Each packet is 4 bytes. X/Z in half-metre units within a cell,
    # height in 50 cm steps and species in two bits. Emit in bundles.
    (output/'trees').mkdir(exist_ok=True)
    total=0
    rng=np.random.default_rng(1886)
    lush=cv2.GaussianBlur(woody,(7,7),1.2)
    near=cv2.GaussianBlur(field[:,:,1],(11,11),3.2)
    for iy in range(20):
        for ix in range(20):
            halfx,halfz=ix*2048,iy*2048
            heights=[]
            payload=bytearray()
            offsets=[68]
            for i in range(16):
                x0,z0=halfx+i%4*512,halfz+i//4*512
                xy=np.indices((64,64),dtype='i').reshape(2,-1)*16+rng.integers(0,16,(2,4096),dtype='i')
                x,z=xy[0]*.5+x0,xy[1]*.5+z0
                u,v=(x*.4).astype('i'),(z*.4).astype('i')
                c,l=(x*.1).astype('i'),(z*.1).astype('i')
                border=(u>0)&(v>0)&(u<16383)&(v<16383)
                u,v=np.clip(u,1,16382),np.clip(v,1,16382)
                green=(woody[l,c]*.74+lush[l,c]*.26)/255.
                urban=near[l,c]
                chance=np.clip((green*1.82)**1.52,.008,.93)
                # Combine 2020 canopy top height with 2025 optical evidence.
                # Very low heights over green ground often indicate lawn.
                # Dark blue-green gums are easy to miss using RGB alone.
                top=height[l,c]
                confidence=np.clip(.045+green*2.3+(133-light[l,c].astype('f'))*.012,0,1)
                dense=np.clip((top-8.5)/13,0,1)*confidence
                chance*=np.where(top>=0,np.clip(.32+top*.093,.32,1),1)
                chance+=(1-chance)*(.881*dense)
                # A previous tall estimate on a parcel that has since
                # lost its vegetation is a weak basis for a mature tree.
                age=index[l,c].astype('f')*.001
                live=np.clip((age-.184)*4.72,0,1)
                chance*=np.where(age>=-1.,.311+.689*live,1.)
                chance+=np.where((urban>4)&(urban<148),.052+.067*live,.008)
                ok=(occ[v,u]==0)&border&(rng.random(len(u))<chance)
                for dx,dz in [(-1,0),(1,0),(0,-1),(0,1)]:ok&=occ[v+dz,u+dx]==0
                ax=x-HALF;az=z-HALF
                # Airport, the stadium, national parade grounds and open plazas.
                airport=(ax>1600)&(ax<9300)&(abs(az+ax*.245-1260)<830)
                ok&=~airport
                g=green[ok]
                r=rng.random(len(g))
                # A grid cell estimates the upper canopy. An individual
                # stem can be shorter. Preserve variation within each stand.
                measured=top[ok]
                base=4+r*8+g*14
                blend=np.where(measured>=0,.39+.56*dense[ok],0.)
                mature=measured*(.72+.36*r)+.75
                h=np.clip(np.rint(2*(base+(mature-base)*blend)),8,63).astype('uint32')
                species=rng.choice([0,1,2,3],size=len(g),p=[.21,.71,.063,.017]).astype('uint32')
                species[((g>.45)|(measured>13))&(az[ok]<-8100)&(r>.105)]=0
                packed=xy[0,ok].astype('uint32')+(xy[1,ok].astype('uint32')<<10)+(h<<20)+(species<<26)
                payload.extend(packed.astype('<u4').tobytes())
                total+=len(g)
                offsets.append(len(payload)+68)
            data=np.asarray(offsets,dtype='<u4').tobytes()+payload
            (output/'trees'/f'{iy*20+ix}.bin.gz').write_bytes(gzip.compress(data,compresslevel=3,mtime=0))
        if iy%4==3:print('Tree count',total,flush=True)
    print(total,flush=True)
if __name__=='__main__':build()
