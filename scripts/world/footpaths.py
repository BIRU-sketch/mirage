"""Replay the same world-space sidewalk survey on candidate streets."""
import json, subprocess, sys, time
import numpy as np
import shapely as shp
from frontage import cells, shapes, out

def compare(label,feet,points,grid):
    start=time.monotonic()
    world=out/label/'world' if label!='source' else out/label
    protected=json.loads(subprocess.check_output(['node','scripts/world/retained.mjs',str(world)]))['sites']
    closest=np.full(len(feet),10.,dtype='f')
    for path in sorted((world/'blocks').glob('*.bin.gz')):
        for x,z,data in cells(path):
            if not data:continue
            _,faces,_=shapes(x,z,data)
            k=(z//512+40)*80+(x//512+40)
            if str(k) in protected:faces=np.delete(faces,protected[str(k)])
            a,b=grid.query(faces,predicate='dwithin',distance=.28)
            if len(a):
                dist=shp.distance(faces[a],points[b])
                np.minimum.at(closest,b,dist)
    print('Footprint replay',label,'in',round(time.monotonic()-start,1),'s',flush=True)
    print('path  class   samples  centres   shoulders')
    for variant in (0,1):
        for kind in (2,3,4,'all'):
            mask=feet[:,3]==variant
            if kind!='all':mask &= feet[:,2]==kind
            q=closest[mask]
            print(variant,kind,len(q),int((q<=.01).sum()),int((q<.28).sum()),flush=True)
    np.save(out/(label+'-clips.npy'),feet[(closest<.28)&(feet[:,3]>0)])

if __name__=='__main__':
    feet=np.fromfile(out/'pedestrians.bin',dtype='<f4').reshape(-1,6)
    points=shp.points(feet[:,:2])
    grid=shp.STRtree(points)
    for label in sys.argv[1:]:
        compare(label,feet,points,grid)
