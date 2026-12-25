"""Keep geometric outlines of mapped street edges and vegetation only."""
from collections import Counter
from pickle import dump
import osmium as osm
from geo import CACHE,RAW,OUTER,xy,stream
import json

def collect():
    counts=Counter()
    tmp=CACHE/'waysides.part'
    items=(osm.FileProcessor(str(RAW/'osmfr.pbf'))
           .with_locations('sparse_mem_array')
           .with_filter(osm.filter.KeyFilter('barrier','natural','man_made')))
    with open(tmp,'wb') as file:
        for obj in items:
            edge=obj.tags.get('barrier','')
            land=obj.tags.get('natural','')
            if obj.is_way() and (edge or land=='tree_row'):
                if len(obj.nodes)<2:continue
                p=obj.nodes[0].location
                if not p.valid() or max(map(abs,xy(p.lon,p.lat)))>=OUTER:continue
                kind=edge or land
                if kind not in ('fence','wall','retaining_wall','hedge','tree_row','kerb','guard_rail','city_wall'):continue
                points=[xy(n.lon,n.lat) for n in obj.nodes if n.location.valid()]
                if len(points)<2:continue
                material=obj.tags.get('fence_type','') or obj.tags.get('material','')
                dump((kind,points,material),file,protocol=5)
                counts[kind]+=1
            elif obj.is_node() and land=='tree':
                p=xy(obj.lon,obj.lat)
                if max(map(abs,p))>=OUTER:continue
                dump(('tree',[p],''),file,protocol=5)
                counts['tree']+=1
    tmp.replace(CACHE/'waysides')
    print(counts)

def export():
    if not (CACHE/'waysides').exists():collect()
    with (CACHE/'edges.json').open('w') as output:
        json.dump(list(stream('waysides')),output,separators=(',',':'))
if __name__=='__main__':export()
