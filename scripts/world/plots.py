"""Reserve OSM green spaces, sports grounds and car parks for plot dressing."""
import json
import numpy as np
from shapely import Polygon
from geo import CACHE, stream

polygons = []
exclude = {'pitch', 'sports_centre', 'playground', 'park', 'garden', 'golf_course',
           'swimming_pool', 'nature_reserve', 'stadium', 'track', 'water_park'}
for i, pts, tags in stream('ways'):
    if 'building' in tags or len(pts)<4 or pts[0]!=pts[-1]:
        continue
    parking = tags.get('amenity')=='parking'
    if not (parking or tags.get('leisure') in exclude
            or tags.get('landuse') in {'cemetery', 'construction', 'allotments',
                                       'grass', 'forest', 'village_green', 'military'}
            or tags.get('natural') in {'water', 'wetland', 'wood'}
            or tags.get('amenity') in {'marketplace', 'place_of_worship', 'grave_yard',
                                       'bus_station', 'fuel', 'hospital', 'school'}):
        continue
    p = Polygon(pts).simplify(.33, preserve_topology=True)
    if not p.is_valid or p.area<12:
        continue
    corners = np.array(p.minimum_rotated_rectangle.exterior.coords)
    u,v = np.diff(corners,axis=0)[:2]
    a,b = np.linalg.norm(u),np.linalg.norm(v)
    first = u if a>=b else v
    center = corners[:4].mean(axis=0)
    polygons.append(dict(id=i, parking=parking,
        ring=np.array(p.exterior.coords[:-1]).round(3).tolist(),
        x=center[0],z=center[1],w=max(a,b),d=min(a,b),
        a=np.arctan2(first[1],first[0])))
(CACHE/'plots.json').write_text(json.dumps(polygons,separators=(',',':')))
print('Plot outlines',len(polygons),sum(q['parking'] for q in polygons),'parking')
