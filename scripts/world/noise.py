"""Periodic fractal fields. R/G: low/high cloud potential, B: grain, A: soft eddies."""
from geo import *
import cv2
from PIL import Image
cv2.setNumThreads(3)
rng=np.random.default_rng(6057)
size=1024
x,y=np.meshgrid(np.arange(size,dtype='f'),np.arange(size,dtype='f'))
def field(freq,aspect=1,warp=0):
    n=rng.standard_normal((int(freq*aspect),freq)).astype('f')
    return cv2.remap(n,(x+warp)*freq/size,(y+warp*.5)*freq*aspect/size,cv2.INTER_CUBIC,borderMode=cv2.BORDER_WRAP)
warp=field(6)*21+field(18)*6+field(50)*2
billows=sum(abs(field(8<<i,warp=warp))*0.55**i for i in range(7))
f=sum(field(6<<i,warp=warp)*0.65**i for i in range(8))
base=f*.74-billows*.57+field(3)*.46
wisps=sum(field(6<<i,3,warp)*0.66**i for i in range(6))
ripples=sum(field(12<<i)*0.78**i for i in range(7))
grain=rng.standard_normal((size,size)).astype('f')
channels=[((s-s.mean())/s.std()*45+125).clip(0,255).astype('uint8') for s in (base,wisps,grain,ripples)]
Image.fromarray(np.stack(channels,axis=2)).save('public/art/fields.png',compress_level=3)
