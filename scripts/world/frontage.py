"""Compare the packed buildings, not the coarse source mask, with the exact
street axes used by trams and cars. Distances use the local metre grid."""
from pathlib import Path
from struct import Struct, unpack_from
from collections import Counter
import gzip
import time
import json
import subprocess
import numpy as np
import shapely as shp

road = Struct('<BBBBHH')
frame = Struct('<HHHHhHBBBB')
world = Path('public/world')
out = Path('.cache/city/frontage')

def axes():
    streets = gzip.decompress((world / 'streets.bin.gz').read_bytes())
    offset, index = 0, 0
    while offset < len(streets):
        kind, flags, lanes, width, n, _ = road.unpack_from(streets, offset)
        offset += road.size
        p = np.frombuffer(streets, '<i4', n*2, offset).reshape(-1, 2)*.1
        yield index, kind, flags, width/4., p
        offset += n*8
        index += 1

def cells(path):
    data = gzip.decompress(path.read_bytes())
    off = unpack_from('<17I', data)
    part = int(path.name.split('.')[0])
    for k in range(16):
        x = (part%20*4+k%4-40)*512
        z = (part//20*4+k//4-40)*512
        yield x, z, data[off[k]:off[k+1]]

def shapes(x, z, data):
    pos = 0
    frames, which, rings = [], [], []
    while pos < len(data):
        p = frame.unpack_from(data, pos)
        frames.append(p+(pos,))
        if p[9]:
            xy = np.frombuffer(data, '<i2', 2*p[9], pos+16).reshape((-1,2))/16.
            rings.append(xy+[x+p[0]/32.,z+p[1]/32.])
            which.append(len(frames)-1)
        pos += 16+p[9]*4
    f = np.array(frames, dtype='i')
    a = f[:,4]*np.pi/32768.
    c,s = np.cos(a),np.sin(a)
    w,d = f[:,2]/32., f[:,3]/32.
    centres = np.stack([x+f[:,0]/32., z+f[:,1]/32.], axis=-1)
    u,v = np.stack([w*c,w*s],axis=-1), np.stack([-d*s,d*c],axis=-1)
    four = np.stack([centres-u-v,centres+u-v,centres+u+v,centres-u+v],axis=1)
    faces = shp.polygons(four)
    if len(which):
        index = np.repeat(np.arange(len(which)), [len(q) for q in rings])
        faces[which] = shp.polygons(shp.linearrings(np.concatenate(rings),indices=index))
    return f, faces, four

def census(source, visible=False):
    start = time.monotonic()
    out.mkdir(exist_ok=True, parents=True)
    protected = json.loads(subprocess.check_output(['node','scripts/world/retained.mjs',str(source.parent)]))['sites'] if visible else {}
    lines = [(i,k,w,shp.LineString(p)) for i,k,flags,w,p in axes()
             if k in (1,2,3,4,5,6,7) and not flags&1]
    ids, kinds, widths, center = map(np.array,zip(*lines))
    kerb = shp.buffer(center, widths*.5, quad_segs=3)
    grid = shp.STRtree(kerb)
    hit, all_hits = Counter(), Counter()
    heavy, centre, counts = Counter(), Counter(), Counter()
    touched, severe, talls, walls, invalid = 0,0,0,0,0
    rows = []
    for part, path in enumerate(sorted(source.glob('*.bin.gz'))):
        for x,z,data in cells(path):
            if not data:continue
            f, faces, corners = shapes(x,z,data)
            walls += len(f)
            invalid += int((~shp.is_valid(faces[f[:,9]>0])).sum())
            a,b = grid.query(faces, predicate='intersects')
            key = (z//512+40)*80+x//512+40
            if str(key) in protected:
                keep = ~np.isin(a,protected[str(key)])
                a,b = a[keep],b[keep]
            if not len(a):continue
            dist = shp.distance(faces[a],center[b])
            margin = widths[b]*.5-dist
            transport = kinds[b]>=2
            touched += np.unique(a[transport]).size
            severe += np.unique(a[transport & (margin>=1.)]).size
            talls += np.unique(a[transport & (margin>=1.) & (f[a,5]>=230)]).size
            counts.update(f[np.unique(a[transport & (margin>=1.)]),6])
            for key in np.unique(kinds[b]):
                q = kinds[b]==key
                all_hits[key]+=np.unique(a[q]).size
                hit[key]+=np.unique(a[q & (margin>=.2)]).size
                heavy[key]+=np.unique(a[q & (margin>=1.)]).size
                centre[key]+=np.unique(a[q & (dist<.01)]).size
            pos = np.where(transport & (margin>=.1))[0]
            if pos.size:
                aa,bb = a[pos],b[pos]
                rows.append(np.stack([x+f[aa,0]/32.,z+f[aa,1]/32.,f[aa,2]/16.,f[aa,3]/16.,f[aa,4]/32768*180,
                                      f[aa,5]/10,f[aa,6],f[aa,9],ids[bb],kinds[bb],margin[pos]],axis=1))
        if part%100==99:print('processed',part+1,walls,'time',round(time.monotonic()-start,1),flush=True)
    print('class  kerb  .2 m  1 m  axis')
    for k in sorted(all_hits):print(int(k),all_hits[k],hit[k],heavy[k],centre[k])
    print(walls,'total, transport',touched,'overlapping, severe',severe,'of which tall',talls)
    print('Invalid perimeters', invalid)
    print('By use', {int(k):int(n) for k,n in counts.items()})
    print('Time',time.monotonic()-start)
    np.save(out/(source.parent.parent.name+'-incidences.npy'),np.concatenate(rows) if rows else np.empty((0,11)))

if __name__=='__main__':
    import argparse
    parser=argparse.ArgumentParser()
    parser.add_argument('--world',type=Path,default=world)
    parser.add_argument('--visible',action='store_true')
    args=parser.parse_args()
    census(args.world/'blocks',args.visible)
