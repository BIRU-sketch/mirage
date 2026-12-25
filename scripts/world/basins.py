"""Trace the observable impoundments on the same grid as the city.

Each patch stores a signed distance at four-metre spacing for both
navigation and the GPU. The source images resolve ten metres. Smaller
ripples, reeds and wet material boundaries are synthesized by the game.
"""
import gzip,struct
import numpy as np
import cv2
from geo import HALF,CACHE,OUT,stream

# NW corner in world metres, size, absolute surface, optical family,
# optional survey way. The order is fixed for the artist's viewpoints.
LAKES=[
    ('Gefersa', -15552,-11008,3072,2944,2586,0,0),
    ('North Gefersa',-14080,-12544,1024,1664,2603.65,0,27531707),
    ('Dire',18176,-20992,2112,2880,2553,1,93412789),
    ('Yeka',3648,-6912,640,512,2663.05,2,1455301159),
]
STEP=4
def select_observation(mask,reference):
    # Keep a named connected body and cut off adjacent ponds and shade.
    # Reference coverage anchors the component. Gefersa's main reservoir
    # has no complete ring in the linear, unassembled OSM extract.
    mask=cv2.morphologyEx(mask,cv2.MORPH_CLOSE,
        cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(7,7)))
    mask=cv2.morphologyEx(mask,cv2.MORPH_OPEN,
        cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(5,5)))
    n,labels,stats,_=cv2.connectedComponentsWithStats(mask)
    if n<=1:raise ValueError('No open water found')
    ranked=stats[:,cv2.CC_STAT_AREA] if reference is None else np.bincount(labels[reference>0],minlength=n)
    component=1+int(np.argmax(ranked[1:]))
    mask=np.uint8(labels==component)
    # Preserve islands large enough to be distinct in the optical image.
    contours,hierarchy=cv2.findContours(mask,cv2.RETR_CCOMP,cv2.CHAIN_APPROX_SIMPLE)
    for i,c in enumerate(contours):
        if hierarchy[0,i,3]>=0 and cv2.contourArea(c)<42:cv2.drawContours(mask,[c],-1,1,-1)
    return mask

def distance_field(binary):
    # Quartic shoulders would broaden the bank. A linear signed field
    # keeps equal metres on either side of a zero crossing.
    def dt(a):return cv2.distanceTransform(a,cv2.DIST_L2,cv2.DIST_MASK_PRECISE)
    d=(dt(binary)-dt(1-binary)+.5-binary)*STEP
    d=cv2.GaussianBlur(d,(7,7),.96)
    return np.clip(np.rint(128+d*2),0,255).astype('uint8')

def fit_terrain(heights,x,z,y,field):
    # A 32 m quad must agree with all the water samples it supports.
    # Surround it with a low margin, then transition to the survey grade
    # through two dry cells. The local wet gravel covers the join.
    assert x%32==0 and z%32==0
    n,m=field.shape[0]//8,field.shape[1]//8
    wet=field.reshape(n,8,m,8).max(axis=(1,3))>=114
    pad=np.zeros((n+1,m+1),'uint8')
    for i in range(2):
        for j in range(2):
            pad[j:j+n,i:i+m]|=wet
    row,col=768+z//32,768+x//32
    tile=heights[row:row+n+1,col:col+m+1]
    coast=cv2.distanceTransform(1-pad,cv2.DIST_L2,cv2.DIST_MASK_PRECISE)
    t=np.clip(coast*.445,0,1)
    t=t*t*(3-2*t)
    target=y-.10+np.minimum(coast*.51,1.8)
    actual=target+(tile-target)*t
    delta=actual-tile
    print('  grade offsets',np.percentile(delta[coast<2.25],[0,5,50,95,100]).round(2))
    tile[:]=actual

def fields(source=OUT):
    buf=gzip.decompress((source/'basins.bin.gz').read_bytes())
    magic,revision,count=struct.unpack_from('<4sHH',buf)
    assert (magic,revision,count)==(b'MRWL',1,len(LAKES))
    k=8
    for _ in range(count):
        x,z,w,h,y,kind,step,_=struct.unpack_from('<hhHHfBBH',buf,k)
        k+=16
        assert step and h and w
        field=np.frombuffer(buf,np.uint8,w*h,k).reshape(h,w)
        yield x,z,step,field
        k+=w*h
    assert k==len(buf)

def build(output=OUT):
    cv2.setNumThreads(1)
    index=np.load(CACHE/'ndwi.npy',mmap_mode='r')
    nir=np.load(CACHE/'nir.npy',mmap_mode='r')
    terrain=np.load(CACHE/'height.npy',mmap_mode='r')
    occupancy=np.load(CACHE/'occupancy.npy',mmap_mode='r')
    routes=np.load(CACHE/'roads.npy',mmap_mode='r')
    ways={row[7] for row in LAKES if row[7]}
    water={i:p for i,p,t in stream('ways') if i in ways}
    floor=terrain.copy()
    data=bytearray(struct.pack('<4sHH',b'MRWL',1,len(LAKES)))
    for name,x,z,span_x,span_z,y,kind,way in LAKES:
        step=STEP
        width,height=span_x//step,span_z//step
        X,Z=np.meshgrid(np.arange(x,x+span_x,step,dtype='f')+step/2,np.arange(z,z+span_z,step,dtype='f')+step/2)
        def sample(a):
            return cv2.remap(a,(X+HALF)*.1-.5,(Z+HALF)*.1-.5,cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE)
        wi=sample(index)
        ir=sample(nir)
        ref=None
        if way:
            ref=np.zeros((height,width),'uint8')
            q=np.rint((np.asarray(water[way])-[x+step/2,z+step/2])/step).astype('i')
            cv2.fillPoly(ref,[q],1)
        # Finish the northern tip of Dire beyond the simulation boundary
        # using the surveyed outline. No extrapolated data from the image.
        optical=np.uint8((wi>33)&(ir<1350))
        if way==93412789:optical[Z<-HALF]=ref[Z<-HALF]
        wet=select_observation(optical,ref)
        road=routes[np.rint((Z+HALF)/2.5).astype('i').clip(0,16383),np.rint((X+HALF)/2.5).astype('i').clip(0,16383)]
        occ=occupancy[np.rint((Z+HALF)/2.5).astype('i').clip(0,16383),np.rint((X+HALF)/2.5).astype('i').clip(0,16383)]
        roads=(wet>0)&(road>0)&(road<9)&(Z>-HALF)
        sites=(wet>0)&(occ>11)&(Z>-HALF)
        high=cv2.remap(terrain,X/32+768,Z/32+768,cv2.INTER_LINEAR)
        print(name,'m²',int(wet.sum())*step**2,'buildings',int(sites.sum()),'paths',int(roads.sum()),
            'DEM',np.percentile(high[wet>0],[5,50,95]).round(2),'NIR',int(np.median(ir[wet>0])))
        # Retain dry access for mapped buildings and overland routes,
        # including the structures on the two embankments.
        blocked=cv2.dilate(np.uint8(sites|roads),np.ones((3,3),'uint8'))
        wet[blocked>0]=0
        field=distance_field(wet)
        assert not any(np.any(side>=128) for side in (field[0],field[-1],field[:,0],field[:,-1]))
        fit_terrain(floor,x,z,y,field)
        data+=struct.pack('<hhHHfBBH',x,z,width,height,y,kind,step,0)
        data+=field.tobytes()
        print('  visible',int(np.sum(field>=128))*step**2,'reference',int(ref.sum())*step**2 if way else '-')
        cv2.imwrite(str(CACHE/('lake-'+name.split()[0]+'.png')),field)
    packed=np.rint((floor-1600)*20).clip(0,65535).astype('<u2')
    (output/'relief.bin.gz').write_bytes(gzip.compress(packed.tobytes(),compresslevel=6,mtime=0))
    blob=gzip.compress(data,compresslevel=6,mtime=0)
    print('Shore field',len(data),'->',len(blob))
    (output/'basins.bin.gz').write_bytes(blob)
if __name__=='__main__':build()
