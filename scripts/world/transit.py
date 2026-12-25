"""Station sites, signal nodes and both directions of each LRT service.

Positions come from the OpenStreetMap rail stop and station nodes. Snap
platform axes to the mean of paired tracks. Keep the routes separate, even
where blue and green services share the parallel central tracks.
"""
from geo import *
from shapely import Point,LineString,MultiLineString,line_merge,get_parts
import json,math
from collections import defaultdict

def build():
    relations={i:m for i,t,m in stream('relations') if t.get('route')=='light_rail'}
    ids={w for m in relations.values() for w,_ in m}
    track={i:p for i,p,t in stream('ways') if i in ids and t.get('railway')=='light_rail'}
    paths=[]
    for key in [5696982,5696983,5696985,5696986]:
        lines=[track[w] for w,r in relations[key] if w in track]
        path=max(get_parts(line_merge(MultiLineString(lines))),key=lambda a:a.length)
        points=list(path.coords)
        if (points[-1][0]>points[0][0] if key<5696985 else points[-1][1]<points[0][1])!=(key in (5696982,5696985)):points.reverse()
        print('Alignment',key,round(path.length),list(map(round,points[0])),list(map(round,points[-1])))
        paths.append(LineString(points))
    signals=[]
    rows=defaultdict(list)
    for i,x,z,t in stream('nodes'):
        if t.get('highway')=='traffic_signals':signals.append([round(x,1),round(z,1)])
        name=label(t)
        if t.get('railway') in ('station','halt','tram_stop','stop') and name:
            p=Point(x,z)
            if min(path.distance(p) for path in paths)<33:
                rows[name].append((x,z,t.get('name:am','')))
    result=[]
    for name,group in rows.items():
        x=sum(a for a,b,t in group)/len(group)
        z=sum(b for a,b,t in group)/len(group)
        local=next((t for a,b,t in group if t),'')
        p=Point(x,z)
        d=[round(r.project(p),1) if r.distance(p)<28 else -1 for r in paths]
        k=0 if d[0]>=0 else 2
        distances=[r.interpolate(a) for r,a in zip(paths,d) if a>=0]
        if not distances:continue
        x=sum(o.x for o in distances)/len(distances)
        z=sum(o.y for o in distances)/len(distances)
        active=paths[k]
        v=d[k]
        lo=active.interpolate(max(v-16,0));hi=active.interpolate(min(v+16,active.length))
        angle=math.atan2(hi.y-lo.y,hi.x-lo.x)
        span=min(10,max(3.7,distances[0].distance(distances[1]) if len(distances)>1 else 4.4))
        result.append(dict(name=name,am=local,x=round(x,2),z=round(z,2),a=round(angle,5),width=round(span,2),dist=d))
    print('Stops',len(result),'Signals',len(signals))
    data=dict(stops=result,signals=signals,paths=[[[round(x,1),round(z,1)] for x,z in p.coords] for p in paths])
    (OUT/'transit.json').write_text(json.dumps(data,ensure_ascii=False,separators=(',',':'))+'\n')

if __name__=='__main__':build()
