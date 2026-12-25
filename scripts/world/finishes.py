"""Encode mapped road surfaces and a distinct, reproducible 2057 estimate.

The low nibble of a street's flag byte is unchanged. Bit 7 distinguishes
our extrapolations from material directly recorded in OpenStreetMap.
"""
from collections import Counter,defaultdict
import math,struct
import numpy as np
from scipy.spatial import cKDTree

ASPHALT,SLAB,SETT,BLOCK,EARTH,GRAVEL,PAVED=range(1,8)
names=['unknown','asphalt','slab','sett','block','earth','gravel','paved']
codes={
    'asphalt':ASPHALT,'chipseal':ASPHALT,'concrete':SLAB,'concrete:plates':SLAB,
    'concrete:lanes':SLAB,'cobblestone':SETT,'sett':SETT,'unhewn_cobblestone':SETT,
    'cobblestone:flattened':SETT,'paving_stones':BLOCK,'paving_stones:30':BLOCK,
    'ground':EARTH,'earth':EARTH,'mud':EARTH,'dirt':EARTH,'grass':EARTH,'sand':EARTH,
    'gravel':GRAVEL,'fine_gravel':GRAVEL,'compacted':GRAVEL,'unpaved':GRAVEL,
    'pebblestone':GRAVEL,'paved':PAVED,
}

def specified(tags,kind):
    if kind>5:return 0
    return codes.get(tags.get('surface','').strip().lower(),0)

def sample(x,z):
    # Coherent patches for adjacent lanes, with small per-street variation.
    i=math.floor(x*10); j=math.floor(z*10)
    h=((i*73856093)^(j*19349663))&0xffffffff
    h=((h^(h>>16))*0x45d9f3b)&0xffffffff
    h=((h^(h>>16))*0x45d9f3b)&0xffffffff
    return ((h^(h>>16))&0xffff)/65536.

def infer(data):
    keys=[];loc=[];tag=[];kind=[];length=[]
    ends=defaultdict(list)
    start=0
    while start<len(data):
        k,b,_,width,n,name=struct.unpack_from('<BBBBHH',data,start)
        if k<6:
            line=np.frombuffer(data,dtype='<i4',count=n*2,offset=start+8).reshape(-1,2)
            first=line[0];last=line[-1]
            a=(first.astype('f8')+last)*.05
            if n>2:
                span=np.diff(line,axis=0)
                steps=np.hypot(span[:,0],span[:,1])
                distance=steps.sum()*.1
                a=np.average((line[:-1]+line[1:])*.05,axis=0,weights=steps)
            else:distance=.1*math.hypot(*(last-first))
            idx=len(keys)
            for p,q in [(first,line[1]),(last,line[-2])]:
                x,z=q-p
                s=1./math.hypot(x,z)
                ends[(k,int(p[0]),int(p[1]))].append((idx,width,x*s,z*s))
            keys.append(start+1);kind.append(k);tag.append(b>>4);loc.append(a);length.append(distance)
        start+=8+n*8

    # Join only aligned, similarly sized continuations. Named material
    # changes survive even when a road has many independent OSM ways.
    parent=list(range(len(keys)))
    labels=tag.copy()
    def find(i):
        while parent[i]!=i:
            parent[i]=parent[parent[i]]
            i=parent[i]
        return i
    for here in ends.values():
        if len(here)<2:continue
        matches=[]
        for i,(a,w,x,z) in enumerate(here):
            for b,h,u,v in here[i+1:]:
                if abs(w-h)>5 or a==b:continue
                dot=x*u+z*v
                if dot<-.934:matches.append((dot,a,b))
        taken=set()
        for dot,a,b in sorted(matches):
            if a in taken or b in taken:continue
            taken.update([a,b])
            i=find(a);j=find(b)
            if i==j or labels[i] and labels[j] and labels[i]!=labels[j]:continue
            parent[j]=i
            labels[i]=labels[i] or labels[j]
    known=[i for i,v in enumerate(tag) if v and kind[i]<3]
    samples=cKDTree([loc[i] for i in known])
    prediction={}
    counts=Counter();km=Counter();source=Counter()
    continued=0
    for i,at in enumerate(keys):
        k=kind[i]
        f=tag[i];root=find(i)
        if f:
            source[names[f]]+=1
        elif labels[root]:
            f=labels[root];continued+=1
        elif k>=3:f=ASPHALT
        elif root in prediction:f=prediction[root]
        else:
            x,z=loc[root]
            # An open-world art direction choice for 2057. The weights
            # are priors, not assertions about individual present roads.
            inner=min(1,max(0,(11300-math.hypot(x+580,z+4220))/7800))
            if k==0:
                weights=[0,.07,.12,.11,.16+.17*inner,.33-.15*inner,.21,0]
            elif k==1:
                weights=[0,.25+.13*inner,.13,.12,.11,.14-.11*inner,.25-.10*inner,0]
            else:
                weights=[0,.41+.24*inner,.02,.255,.043,.09-.08*inner,.182-.16*inner,0]
            # Neighbours matter more when evidence is close by and on
            # a comparable type of street. Limit any one way's vote.
            dist,near=samples.query([x,z],k=12,distance_upper_bound=364)
            for r,j in zip(dist,near):
                if not math.isfinite(r):continue
                q=known[j]
                value=tag[q]
                if value==PAVED:value=ASPHALT if k==2 else SLAB
                w=(.481 if kind[q]==k else .095)/(1+(r/99.)**2)
                weights[value]+=w
            dice=sample(math.floor(x/163),math.floor(z/163))
            if sample(x+172,z-462)<.29:dice=sample(x,z)
            t=sum(weights)*dice;f=ASPHALT
            for v,w in enumerate(weights):
                t-=w
                if t<0:
                    f=v
                    break
            prediction[root]=f
        data[at]=(data[at]&15)|(f<<4)|(0 if tag[i] else 128)
        counts[names[f]]+=1;km[names[f]]+=length[i]*.001
    print('Mapped surfaces',dict(source),sum(source.values()),'continued',continued)
    print('2057 surface counts',dict(counts))
    print('2057 km across simulation',[(k,round(v,1)) for k,v in km.items()])
