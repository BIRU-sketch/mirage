"""Candidate ground tenants from the same OpenStreetMap cut as the city.
The second pass matches addresses to an existing parcel, never to a user.
"""
import json,re
from geo import CACHE,stream,label

rows=[]
def candidate(feature,x,z,t):
    name=' '.join(label(t).split())
    if not name:return
    lower=name.casefold()
    if t.get('amenity')=='bank' or t.get('building')=='bank':
        kind='bank'
    elif t.get('tourism')=='hotel' or t.get('building')=='hotel':
        kind='hotel'
    elif t.get('shop')=='mall' or t.get('building') and re.search(r'\bmall\b|ሞል',lower):
        kind='mall'
    elif t.get('building') and (t.get('office') or re.search(r'\btower\b|ታወር',lower)):
        kind='office'
    else:return
    if not (-20467<x<20467 and -20467<z<20467):return
    rows.append([feature,kind,round(x,3),round(z,3),name,t.get('name:am','')])

for i,x,z,t in stream('nodes'):
    candidate('n'+str(i),x,z,t)
for i,points,t in stream('ways'):
    if t.get('building') or t.get('amenity')=='bank':
        outline=points[:-1] if points[0]==points[-1] else points
        x,z=map(lambda q:sum(q)/len(q),zip(*outline))
        candidate('w'+str(i),x,z,t)
(CACHE/'directory.json').write_text(json.dumps(rows,ensure_ascii=False))
print({kind:sum(row[1]==kind for row in rows) for kind in ('bank','hotel','mall','office')})
