"""Bake two continuous vegetation fields for the far terrain.
The optical field comes from the exact root positions, sizes and species.
The repeating normal field is a deterministic synthesis of small crowns.
"""
from geo import *
from cultivation import coverage
import cv2,gzip
from PIL import Image
cv2.setNumThreads(2)

def exposure(output=OUT,diagnostics=CACHE):
    area=np.zeros((4096,4096),np.float32)
    radius=np.array([.258,.413,.36,.242],dtype='f')
    for k in range(400):
        buf=gzip.decompress((output/'trees'/f'{k}.bin.gz').read_bytes())
        offsets=np.frombuffer(buf,'<u4',17)
        for j in range(16):
            trees=np.frombuffer(buf,'<u4',(offsets[j+1]-offsets[j])//4,offsets[j])
            if not len(trees):continue
            x=2048*(k%20)+512*(j%4)+(trees&1023)*.5
            z=2048*(k//20)+512*(j//4)+((trees>>10)&1023)*.5
            h=((trees>>20)&63)*.5
            r=radius[(trees>>26)&3]*h
            np.add.at(area,((z*.1).astype('i'),(x*.1).astype('i')),np.pi*r*r*.01)
    # Partial overlap and gaps within the crowns. Average the resulting
    # coverage fraction, not the optical depth, for each 20 m square.
    area=cv2.GaussianBlur(area,(5,5),.587)
    alpha=cv2.resize(1.-np.exp(-1.274*area),(2048,2048),interpolation=cv2.INTER_AREA)
    green=np.load(diagnostics/'land.npy')
    pack=np.dstack((green,np.clip(np.rint(255*alpha),0,255).astype('uint8')))
    # Keep the fine coverage steps even in sparse urban patches. Packing
    # all four fields avoids adding a texture read to the terrain shader.
    pack[:,:,:3]=np.clip(np.rint(green.astype('f')*.25)*4,0,255)
    # A road and a crop cannot cover the same ground. Encode their
    # opposing confidence in blue. At boundaries a field fades to a
    # neutral verge before it reaches the road. Keep even minor paths.
    crop=coverage()
    b=pack[:,:,2].astype('f')
    open_ground=1-np.clip(green[:,:,1].astype('f')/48,0,1)
    crop*=open_ground*(1-alpha)**2
    crop=np.where(b>0,0,crop)
    # Bole has converted land and stretches of low mown grass between
    # the strips. Avoid field furrows on these backgrounds and the plaza.
    z,x=np.ogrid[-20470:20480:20,-20470:20480:20]
    airport=(x>1600)&(x<9300)&(abs(z+x*.245-1260)<830)
    centre=(x+220)**2+(z+4010)**2<1550**2
    crop[airport|centre]=0
    pack[:,:,2]=np.clip(128+np.rint(b*.5)-np.rint(crop*32)*4,0,255)
    print('Cultivation area in km²',round(float(crop.sum())*.0004,2))
    data=gzip.compress(pack.tobytes(),compresslevel=4,mtime=0)
    (output/'cover.bin.gz').write_bytes(data)
    cv2.imwrite(str(diagnostics/'depth.png'),pack[:,:,3])
    print('Coverage grid',len(data),'bytes',np.percentile(alpha,[10,50,90,99]))
    for x,z in [(-390,-11930),(-1480,-12000),(-190,-3650),(-2200,-5870)]:
        u,v=x//20+1024,z//20+1024
        print(x,z,round(float(alpha[v-14:v+14,u-14:u+14].mean()),3))

def crowns():
    # Intersect stands of tilted, irregular ellipsoids with an orthographic
    # height raster, wrapping the geometry at the tile boundaries.
    n=1024
    rng=np.random.default_rng(195757)
    top=np.full((n,n),-4,dtype='f')
    yy,xx=np.mgrid[-14:15,-14:15].astype('f')
    for i in range(96):
        for j in range(96):
            x0,z0=(np.asarray([i,j])+rng.random(2))*n/96
            h=rng.random()*6.+5
            size=rng.random()*4.6+4.8
            for a in range(5):
                if a==0:
                    x,z=x0,z0
                    r=size*.84
                    height=h
                else:
                    x,z=(rng.random(2)-.5)*size*1.675+[x0,z0]
                    r=rng.uniform(.25,.66)*size
                    height=h+rng.uniform(-3.7,.48)
                x1=int(x+.5);z1=int(z+.5)
                t=xx+x1-x
                b=yy+z1-z
                reach=1-(t*t+rng.uniform(.68,1.39)*b*b+t*b*rng.uniform(-.33,.33))/(r*r)
                y=height+(np.sqrt(np.maximum(reach,0.))-1)*r*rng.uniform(.77,1.47)
                if 14<=x1<n-14 and 14<=z1<n-14:
                    old=top[z1-14:z1+15,x1-14:x1+15]
                    np.maximum(old,y,out=old,where=reach>0)
                else:
                    keep=reach>0
                    key=((yy[keep].astype('i')+z1)%n,(xx[keep].astype('i')+x1)%n)
                    top[key]=np.maximum(top[key],y[keep])
    def blur(a,sigma):
        b=np.pad(a,32,mode='wrap')
        return cv2.GaussianBlur(b,(0,0),sigma)[32:-32,32:-32]
    def unit(t):return (t-t.mean())/t.std()
    grain=rng.standard_normal(top.shape,dtype=np.float32)
    top+=unit(blur(grain,1.32))*.54+.52*grain
    surf=blur(top,.6)
    # A high rim has greater sky visibility than a gap between lobes.
    lut=np.clip(.51+.104*(surf-blur(surf,4.05))+.049*grain,0,1)
    sx=.68*(np.roll(surf,1,1)-np.roll(surf,-1,1))
    sz=.68*(np.roll(surf,1,0)-np.roll(surf,-1,0))
    inv=.5/np.sqrt(1+sx*sx+sz*sz)
    # An approximately uniform CDF lets coverage be varied continuously.
    rank=np.argsort(np.argsort(top.ravel())).reshape(top.shape)/(n*n-1)
    a=np.stack((.5+sx*inv,.5+sz*inv,lut,rank),axis=2)
    atlas=np.clip(np.rint(a*255),0,255).astype('uint8')
    # Use binary RGBA. The fourth component is data, not image opacity.
    data=gzip.compress(atlas.tobytes(),compresslevel=3,mtime=0)
    (OUT/'foliage.bin.gz').write_bytes(data)
    print('Crown normals',len(data),'bytes')
    Image.fromarray((rank*255).astype('uint8')).resize((448,448)).save(CACHE/'crown-detail.png')

if __name__=='__main__':
    exposure()
    crowns()
