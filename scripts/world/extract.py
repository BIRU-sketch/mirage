"""Project one OSM region into a branchable local cache. ODbL source, see NOTICE."""
import osmium as osm
from pickle import dump
from collections import Counter
from geo import *

stats=Counter()
files={k:open(CACHE/k,'wb') for k in ('nodes','ways','boundaries','relations')}
keys=set('name name:am name:en place boundary admin_level aeroway landuse natural waterway water leisure tourism historic building building:levels height min_height roof:shape roof:colour building:colour amenity shop highway tracks lanes bridge layer surface oneway junction service railway public_transport religion sport width ref office man_made aerodrome:type'.split())

def keep(group,data):
    stats[group]+=1
    dump(data,files[group],protocol=5)

# Ignore metadata, users and histories. Process only objects with useful tags.
p = osm.FileProcessor(str(RAW/'osmfr.pbf')).with_locations('sparse_mem_array').with_filter(osm.filter.KeyFilter(*keys))
for obj in p:
    if obj.is_node():
        x,z=xy(obj.lon,obj.lat)
        if max(abs(x),abs(z))<HALF:
            keep('nodes',(obj.id,x,z,{k:v for k,v in obj.tags if k in keys}))
    elif obj.is_way():
        if len(obj.nodes)<2 or not obj.nodes[0].location.valid():continue
        loc=obj.nodes[0].location
        x,z=xy(loc.lon,loc.lat)
        if max(abs(x),abs(z))>OUTER and 'boundary' not in obj.tags:continue
        tags={k:v for k,v in obj.tags if k in keys}
        pts=[xy(n.lon,n.lat) for n in obj.nodes if n.location.valid()]
        if len(pts)<2: continue
        if 'boundary' in tags:keep('boundaries',(obj.id,pts,tags))
        if max(abs(x),abs(z))>HALF+400:continue
        keep('ways',(obj.id,pts,tags))
        for key in ['building','highway','railway','waterway','aeroway','landuse']:
            if key in tags: stats[key]+=1
    elif obj.is_relation() and ('boundary' in obj.tags or obj.tags.get('route')=='light_rail'):
        keep('relations',(obj.id,dict(obj.tags),[(m.ref,m.role) for m in obj.members if m.type=='w']))
for f in files.values(): f.close()
print(stats)
