"""Conform the rendered street fronts to their mapped traffic corridors.

Works on the packed local-metre footprints, after source fusion. Keep the
source tiles as the input to every new experiment. The complete derived
stream is staged independently from the active game.
"""
from frontage import frame, axes, cells, shapes, world, out
import cv2
import gzip
import json
import math
from pathlib import Path
import struct
import subprocess
from time import monotonic
import numpy as np
import shapely as shp

cv2.setNumThreads(1)
def envelopes(paved):
    # Lengths are in metres. Gaps include a small margin for quantization
    # and stay within the approximate sidewalk in streets that have one.
    verge = [0,.35,.611,1.073,1.806,1.13,.65,.65]
    lines = []
    for _, kind, flags, width, p in axes():
        if kind not in (1,2,3,4,5,6,7) or flags&1:
            continue
        lines.append((shp.LineString(p),width*.5+verge[kind]*paved+.16,kind))
    axis,width,kind = map(np.array,zip(*lines))
    # Match the mitered road mesh on the outside of bends. Limit very
    # acute turns. A service road may legitimately end at a loading door.
    cuts = shp.buffer(axis,width,quad_segs=6,join_style='mitre',mitre_limit=1.29)
    access = kind==1
    cuts[access] = shp.buffer(axis[access],width[access],cap_style='flat',
                              join_style='mitre',mitre_limit=1.29)
    return cuts, shp.STRtree(cuts)

def trim(walls, corners, keep, roads, tree):
    # GEOS operates on the original edges, not a raster of the road mask.
    # Process overlapping carriageways successively at crossings.
    a,b = tree.query(walls,predicate='intersects')
    if len(keep):
        use = ~np.isin(a,keep)
        a,b = a[use],b[use]
    outlines=np.flatnonzero(corners)
    bad=outlines[~shp.is_valid(walls[outlines])]
    if len(keep):bad=bad[~np.isin(bad,keep)]
    if not len(a) and not len(bad):return a, []
    left = np.empty(len(walls),dtype=object)
    left[a] = walls[a]
    ids = np.union1d(a,bad)
    if len(bad):left[bad] = shp.buffer(walls[bad],0.)
    while len(a):
        take = np.r_[True,a[1:]!=a[:-1]]
        aa,bb = a[take],b[take]
        left[aa] = shp.difference(left[aa],roads[bb])
        a,b = a[~take],b[~take]
    return ids,shp.simplify(left[ids],.114,preserve_topology=True)

def parcels(g):
    if g.geom_type=='Polygon':
        if not g.is_empty:yield g
    elif g.geom_type in ('MultiPolygon','GeometryCollection'):
        for poly in g.geoms:yield from parcels(poly)

def box(x,z,w,d,a):
    c,s=math.cos(a),math.sin(a)
    u,v=np.array([c,s])*w*.5,np.array([-s,c])*d*.5
    return np.stack([-u-v,u-v,u+v,v-u])+[x,z]

def encode(poly, prior, old_area, index):
    # Preserve rectilinear roofs when the surviving shape is rectangular.
    # Store a tight perimeter for actual notches or diagonals.
    area=poly.area
    if area<max(5.5, min(16.,old_area*.063)):return
    p=np.asarray(poly.exterior.coords,dtype='f')[:-1]
    if len(p)<3:return
    (x,z),(w,d),angle=cv2.minAreaRect(p)
    if min(w,d)<1.52 or area/max(w,d)<1.07:return
    if max(abs(x),abs(z))>=20479.9:return
    if d>w:w,d,angle=d,w,angle+90
    angle=(angle+90)%180-90
    a=round(angle*32768/180.)
    if a==16384:a=-16384
    x,z=round(x*32)/32,round(z*32)/32
    w,d=round(w*16),round(d*16)
    rect=area/(w*d/256)>.975
    if rect:
        # Compare both directions. A street may cut a notch halfway down
        # a long wall without changing the four corners at all.
        outline=shp.Polygon(box(x,z,w/16,d/16,a*math.pi/32768))
        rect=shp.hausdorff_distance(poly.boundary,outline.boundary)<.119
    ring=b''
    if not rect:
        if len(p)>220:
            p=cv2.approxPolyDP(p,.317,True).reshape(-1,2)
        if len(p)>255:raise ValueError(('outline too complex',x,z))
        if cv2.contourArea(p,oriented=True)<0:p=p[::-1]
        local=np.rint((p-[x,z])*16).astype('<i2')
        local=local[np.any(local!=np.roll(local,1,axis=0),axis=1)]
        if len(local)<3:return
        snapped=shp.Polygon(local)
        if not snapped.is_valid:
            fixes=sorted(parcels(snapped.buffer(0.)),key=lambda q:q.area,reverse=True)
            if not fixes:return
            clean=shp.set_precision(fixes[0],1.)
            pieces=sorted(parcels(clean),key=lambda q:q.area,reverse=True)
            if not pieces:return
            q=shp.orient_polygons(pieces[0])
            local=np.array(q.exterior.coords[:-1],dtype='<i2')
        ring=local.tobytes()
    h,kind,roof,seed=map(int,prior[5:9])
    # Avoid assigning an entire tower to a detached strip off the far
    # side of a road. The principal remnant keeps the recorded height.
    if index and h>123 and area<old_area*.225:
        h,kind,roof=69,4,0
    uid=(math.floor(z/512)+40)*80+math.floor(x/512)+40
    header=frame.pack(round(x%512*32),round(z%512*32),w,d,a,h,kind,roof,seed,len(ring)//4)
    return uid,header+ring,area

def build(source, target, paved=1.):
    start=monotonic()
    target.mkdir(parents=True,exist_ok=True)
    meta=json.loads((source/'structure.json').read_text())
    if 'frontage' in meta:raise ValueError('Start with a fresh extraction or the preserved source.')
    protected=json.loads(subprocess.check_output(['node','scripts/world/retained.mjs',str(source)]))['sites']
    cuts,grid=envelopes(paved)
    streams=[bytearray() for cell in range(6400)]
    originals,changed,removed,split,tall_loss,fragments=0,0,0,0,0,0
    before,after=0.,0.
    ledger=[]
    for part in sorted(meta['parts']):
        path=source/'blocks'/f'{part}.bin.gz'
        for x,z,data in cells(path):
            if not data:continue
            uid=(z//512+40)*80+x//512+40
            f,walls,_=shapes(x,z,data)
            areas=shp.area(walls)
            before+=areas.sum()
            after+=areas.sum()
            originals+=len(f)
            ids,adjusted=trim(walls,f[:,9],protected.get(str(uid),[]),cuts,grid)
            pos=0
            for i,new_shape in zip(ids,adjusted):
                old=f[i]
                start_pos=int(old[-1])
                streams[uid].extend(data[pos:start_pos])
                pos=start_pos+16+int(old[9])*4
                old_area=areas[i]
                entries=sorted(parcels(new_shape),key=lambda p:p.area,reverse=True)
                n=0
                area=0.
                for j,poly in enumerate(entries):
                    item=encode(poly,old,old_area,j)
                    if not item:continue
                    key,packed,a=item
                    streams[key].extend(packed)
                    area+=a
                    n+=1
                changed+=1
                removed+=int(n==0)
                split+=int(n>1)
                fragments+=max(0,n-1)
                tall_loss+=int(n==0 and old[5]>=230)
                after+=area-old_area
                ledger.append((uid,start_pos,n,old_area,area,old[5]/10,x+old[0]/32.,z+old[1]/32.))
            streams[uid].extend(data[pos:])
        if part%50==49:print(part+1,originals,changed,removed,split,round(monotonic()-start,2),flush=True)
    info=dict(originals=originals,adjusted=changed,covered=removed,divided=split,additions=fragments,
              coveredTall=tall_loss,before=round(before),after=round(after),pavement=paved)
    print(info,flush=True)
    audit=out if target.resolve()==world.resolve() else target.parent
    audit.mkdir(parents=True,exist_ok=True)
    np.save(audit/'audit.npy',np.array(ledger))
    write(target,streams,meta,info)
    print('Finished in',round(monotonic()-start,2),'seconds',flush=True)

def write(target,streams,meta,info):
    path=target/'blocks'
    path.mkdir(exist_ok=True)
    overview=bytearray()
    parts=[]
    records=rings=0
    for part in range(400):
        offsets=[68]
        bundle=bytearray()
        for k in range(16):
            uid=(part//20*4+k//4)*80+part%20*4+k%4
            stream=streams[uid]
            bundle.extend(stream)
            offsets.append(len(bundle)+68)
            offset=0
            while offset<len(stream):
                corners=stream[offset+15]
                if struct.unpack_from('<H',stream,offset+10)[0]>=230:
                    overview.extend(struct.pack('<H',uid))
                    overview.extend(stream[offset:offset+16])
                records+=1
                rings+=int(corners>0)
                offset+=16+4*corners
        if not bundle:continue
        packed=struct.pack('<17I',*offsets)+bundle
        (path/f'{part}.bin.gz').write_bytes(gzip.compress(packed,compresslevel=5,mtime=0))
        parts.append(part)
    assert records==info['originals']-info['covered']+info['additions']
    info.update(display=records,perimeters=rings,high=len(overview)//18)
    meta['parts']=parts
    meta['frontage']=info
    (target/'overview.bin.gz').write_bytes(gzip.compress(overview,compresslevel=6,mtime=0))
    (target/'structure.json').write_text(json.dumps(meta,indent=1)+'\n')
    print(records,'display forms,',rings,'perimeters,',info['high'],'skyline entries')

if __name__=='__main__':
    import argparse
    parser=argparse.ArgumentParser()
    parser.add_argument('--pavement',type=float,default=1.)
    parser.add_argument('--source',type=Path,default=out/'source')
    parser.add_argument('--stage',type=Path,default=out/'trial'/'world')
    args=parser.parse_args()
    build(args.source,args.stage,args.pavement)
