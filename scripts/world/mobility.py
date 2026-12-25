"""Join directed, connected sections of the road graph into through paths.

Each signed integer means a 1-based street index. The sign indicates travel
direction. Matching end nodes and preferring through movements limits vehicle
popping at the ends of short ways and roundabout sections.
"""
from geo import OUT
from collections import defaultdict
from math import hypot
import struct,json,gzip

def paths():
    raw=gzip.decompress((OUT/'streets.bin.gz').read_bytes())
    incoming=defaultdict(list)
    outgoing=defaultdict(list)
    edges={}
    index=0
    offset=0
    while offset<len(raw):
        kind,flags,lanes,width,n,name=struct.unpack_from('<BBBBHH',raw,offset)
        index+=1
        offset+=8
        first=offset
        offset+=8*n
        if kind not in (2,3,4,5) or width<13:continue
        def xy(i):return struct.unpack_from('<ii',raw,first+8*i)
        def dir(a,b):
            x,z=b[0]-a[0],b[1]-a[1]
            r=hypot(x,z) or 1
            return x/r,z/r
        begin,end=xy(0),xy(n-1)
        for sign in ([1] if flags&2 else [1,-1]):
            key=sign*index
            a,b= (begin,end) if sign>0 else (end,begin)
            incoming[b].append(key)
            outgoing[a].append(key)
            edges[key]=(a,b,dir(a,xy(1 if sign>0 else n-2)),dir(xy(n-2 if sign>0 else 1),b),kind,lanes,name)
    link={};heads=set(edges)
    for p,candidates in incoming.items():
        targets=outgoing.get(p,[])
        pairs=[]
        for i in candidates:
            _,_,_,(a,b),k,n,label=edges[i]
            for j in targets:
                if i==-j:continue
                _,_,(dx,dz),_,kind,lanes,name=edges[j]
                dot=a*dx+b*dz
                if dot<-.33 or abs(kind-k)>1 or (kind==2)!=(k==2):continue
                score=dot-.22*abs(kind-k)-.14*abs(lanes-n)+.24*(label!=0 and label==name)
                pairs.append((score,i,j))
        for score,i,j in sorted(pairs,reverse=True):
            if i not in link and j in heads:
                link[i]=j
                heads.discard(j)
    flows=[]
    used=set()
    for start in [*sorted(heads),*edges]:
        current=start
        path=[]
        while current and current not in used:
            used.add(current)
            path.append(current)
            current=link.get(current)
        if path and (len(path)>1 or edges[start][4]>2):flows.append(path)
    data=json.dumps(flows,separators=(',',':')).encode()
    (OUT/'flows.json.gz').write_bytes(gzip.compress(data,mtime=0))
    print(len(edges),'directed sections',len(flows),'chains',sum(len(c) for c in flows),'connected streets')

if __name__=='__main__':paths()
