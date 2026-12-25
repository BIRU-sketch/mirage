"""Stream Microsoft footprints into a compact working set without loading a country."""
import gzip,json,pickle,random
from collections import Counter
from geo import *

def extract():
    hist=Counter()
    limits=HALF+80
    with open(CACHE/'microsoft','wb') as o:
        for tile in range(3,-1,-1):
            with gzip.open(RAW/f'microsoft-{tile}.gz') as f:
                for row in f:
                    obj=json.loads(row)
                    points=obj['geometry']['coordinates'][0]
                    x,z=xy(*points[0])
                    if max(abs(x),abs(z))>limits: continue
                    ht=obj['properties'].get('height') or -1
                    hist['all']+=1
                    hist['height' if ht>0 else 'unknown']+=1
                    pickle.dump(([(round(a,2),round(b,2)) for a,b in [xy(*p) for p in points[:-1]]],ht),o,protocol=5)
            print(tile,hist,flush=True)
if __name__=='__main__': extract()
