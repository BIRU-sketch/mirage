"""Measure displayed luminance and shadow tint in relative screen regions.
Use paired shots of the same pose. Reference photos have their own exposure.
"""
from pathlib import Path
import numpy as np
from PIL import Image
import sys
from os import environ

# Relative screen areas, each row independent. Ignore instrument panels.
regions=[tuple(map(float,i.split(','))) for i in environ.get('BANDS','0,.35,1,.58;0,.58,1,.94').split(';')]
print('file (top %)  mean  p05  p25  p50  p75  p95  local-rms  dark rgb / bright rgb')
for name in sys.argv[1:]:
    image=np.asarray(Image.open(name).convert('RGB'),np.float32)
    h,w=image.shape[:2]
    for x0,y0,x1,y1 in regions:
        view=image[int(h*y0):int(h*y1),int(w*x0):int(w*x1)]
        lum=view@np.array([.2126,.7152,.0722],np.float32)
        lo,hi=np.quantile(lum,[.2,.8])
        q=lum[:len(lum)//16*16,:lum.shape[1]//16*16]
        local=q.reshape(q.shape[0]//16,16,-1,16).std(axis=(1,3)).mean()
        print(Path(name).stem[:18],int(y0*100),*np.round([lum.mean(),*np.percentile(lum,[5,25,50,75,95]),local],1),
             *[view[m].mean(axis=0).round().astype(int) for m in (lum<=lo,lum>=hi)])
