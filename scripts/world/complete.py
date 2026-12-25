"""Patch striped omissions in aerial footprints with Google Open Buildings v3.

Retrieve just the relevant vector tiles using HTTP ranges. The height layer
is a gate for selecting tiles, not a source of invented building outlines.
"""
from collections import Counter
from concurrent.futures import ThreadPoolExecutor
import gzip, math, pickle, sys
import cv2, functools, pmtiles.reader
pmtiles.reader.deserialize_directory=functools.lru_cache(12)(pmtiles.reader.deserialize_directory)
from pmtiles.reader import Reader
from satellite import read
from geo import *

URL='https://s3.us-west-2.amazonaws.com/us-west-2.opendata.source.coop/google-research-open-buildings/google-open-buildings.pmtiles'
PM=RAW/'google'
N=2**15
def coord(i,j):
    return xy(i*360/N-180,math.degrees(math.atan(math.sinh(math.pi*(1-2*j/N)))))

def select():
    # Ignore small differences at the edges of roofs and individual trees.
    occ=np.load(CACHE/'occupancy-ms.npy',mmap_mode='r')
    elev=np.load(CACHE/'estimated.npy',mmap_mode='r')
    dense=cv2.resize(occ,(8192,8192),interpolation=cv2.INTER_NEAREST)
    clear=cv2.dilate((dense>=11).astype('uint8'),np.ones((4,4),'uint8'))==0
    gaps=(elev>28)&clear&(dense<=1)
    center=round((LON+180)*N/360),round(N*(1-math.asinh(math.tan(math.radians(LAT)))/math.pi)/2)
    for i in range(center[0]-18,center[0]+18):
        for j in range(center[1]-18,center[1]+18):
            a,b=[max(0,round((t+HALF)/5)) for t in coord(i,j)]
            c,d=[max(0,round((t+HALF)/5)) for t in coord(i+1,j+1)]
            if np.count_nonzero(gaps[b:d,a:c])>270:yield i,j

def fetch(download=False):
    PM.mkdir(exist_ok=True)
    head=RAW/'open-head'
    if not head.exists():head.write_bytes(read(URL,0,32768)[1])
    prefix=head.read_bytes()
    requests=[]
    def chunk(start,n):
        if start+n<=len(prefix):return prefix[start:start+n]
        if start>=reader.header()['tile_data_offset']:
            requests.append((start,start+n,i,j))
            return
        path=PM/f'{start}.dir'
        if not path.exists():path.write_bytes(read(URL,start,start+n)[1])
        return path.read_bytes()
    reader=Reader(chunk)
    assert reader.header()['max_zoom']==15
    for i,j in select():
        if not (PM/f'{i}_{j}.pbf').exists():reader.get(15,i,j)
    groups=[]
    for r in sorted(requests):
        a,b,i,j=r
        if not groups or a>groups[-1][-1][1]+12000 or b-groups[-1][0][0]>3000000:groups.append([])
        groups[-1].append(r)
    size=sum(g[-1][1]-g[0][0] for g in groups)
    print(len(requests),'tiles',len(groups),'ranges',size/1e6,'MB',flush=True)
    if not download:return
    def group(rows):
        a,b=rows[0][0],rows[-1][1]
        response=read(URL,a,b)[1]
        for start,end,i,j in rows:
            data=response[start-a:end-a]
            assert data[:2]==b'\x1f\x8b'
            (PM/f'{i}_{j}.pbf').write_bytes(data)
        return len(rows)
    count=0
    with ThreadPoolExecutor(4) as pool:
        for n in pool.map(group,groups):
            count+=n
            if count//50!=(count-n)//50:print(count,flush=True)

def process():
    from mapbox_vector_tile.Mapbox import vector_tile_pb2 as mvt
    stats=Counter()
    tmp=CACHE/'google.part'
    with open(tmp,'wb') as out:
        for x,z in sorted(select()):
            path=PM/f'{x}_{z}.pbf'
            if not path.exists():continue
            layer=mvt.tile.FromString(gzip.decompress(path.read_bytes())).layers[0]
            w=layer.extent
            x0,z0=coord(x,z)
            x1,z1=coord(x+1,z+1)
            confidence=list(layer.keys).index('confidence')
            scores=[v.ListFields()[0][1] for v in layer.values]
            for b in layer.features:
                if b.type!=3:continue
                tags=b.tags
                score=next((scores[tags[i+1]] for i in range(0,len(tags),2) if tags[i]==confidence),0)
                stats[round(score,1)]+=1
                if score<.67:continue
                # MVT, single outer ring. Coordinates are zigzag deltas in
                # screen space. Retain the piece whose centre lies in the tile.
                g=b.geometry
                if len(g)<9 or g[0]!=9 or g[3]&7!=2:continue
                u=v=0
                ring=[]
                for j in range(-1,g[3]>>3):
                    f=1 if j<0 else j*2+4
                    du,dv=g[f],g[f+1]
                    u+=(du>>1)^-(du&1)
                    v+=(dv>>1)^-(dv&1)
                    ring.append((u,v))
                if not 0<=sum(p[0] for p in ring)<w*len(ring) or not 0<=sum(p[1] for p in ring)<w*len(ring):continue
                outline=[(x0+p[0]*(x1-x0)/w,z0+p[1]*(z1-z0)/w) for p in ring]
                pickle.dump(outline,out,protocol=5)
    tmp.replace(CACHE/'google')
    print(stats)
if __name__=='__main__':
    cv2.setNumThreads(2)
    fetch('--fetch' in sys.argv)
    if '--decode' in sys.argv:process()
