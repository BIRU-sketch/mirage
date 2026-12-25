"""Make a compact transport network, metadata, masks and 11 sub-city boundaries."""
from collections import Counter,defaultdict
from zipfile import ZipFile
import cv2,struct,json,re,gzip,pickle,shapely
from shapely.geometry import shape
from geo import *
from finishes import specified,infer

AM=['አቃቂ ቃሊቲ','ንፋስ ስልክ ላፍቶ','ኮልፌ ቀራንዮ','ቦሌ','ልደታ','ቂርቆስ','የካ','አዲስ ከተማ','አራዳ','ጉለሌ','ለሚ ኩራ']
def boundaries():
    with ZipFile(RAW/'ab.zip') as archive:
        doc=json.load(archive.open("eth_admin3.geojson"))
    districts=[]
    for f in doc['features']:
        p=f['properties']
        if p['adm1_name']!='Addis Ababa':continue
        name=p['adm3_name'].replace(' Sub City','')
        polygon=shape(f['geometry'])
        if polygon.geom_type=='MultiPolygon':polygon=max(polygon.geoms,key=lambda p:p.area)
        am=AM[int(p['adm3_pcode'].split('.')[-1])-1]
        points=[list(map(round,xy(*q[:2]))) for q in polygon.simplify(.000075).exterior.coords]
        center=list(map(round,xy(*polygon.representative_point().coords[0][:2])))
        districts.append(dict(name=name,am=am,poly=points,center=center))
    assert len(districts)==11
    (OUT/'districts.json').write_text(json.dumps(districts,ensure_ascii=False,separators=(',',':'))+'\n')
    print('Districts',[(d['name'],d['center']) for d in districts])

def number(value,default):
    n=re.match(r'^\s*(\d+\.?\d*)',value)
    return float(n.group(1)) if n else default

def classify(t):
    road=t.get('highway')
    flags=0
    rail=t.get('railway')
    air=t.get('aeroway')
    if t.get('bridge','no') not in ['no','false'] or number(t.get('layer',''),0)>0: flags|=1
    oneway=t.get('oneway','no') in ('yes','1','true','-1') or t.get('junction')=='roundabout'
    if oneway:flags|=2
    if t.get('surface','') in ['unpaved','ground','dirt','gravel','sand','earth']:flags|=4
    if t.get('junction')=='roundabout':flags|=8
    if rail in ('light_rail','rail'):return (6 if rail=='light_rail' else 7),flags,1,3.6
    if air in ('runway','taxiway'):return (9 if air=='runway' else 10),flags,1,number(t.get('width',''),45 if air=='runway' else 20)
    if t.get('waterway') in ['canal','river','stream']:return 8,flags,1,number(t.get('width',''),9 if t['waterway']=='river' else 3)
    if not road or road in ('construction','platform','steps'):return None
    major=road.split('_')[0]
    kind=5 if major in ('motorway','trunk') else 4 if major=='primary' else 3 if major in ('secondary','tertiary') else 2 if major in ('residential','unclassified') else 1 if major in ('service','track') else 0
    n=(1,1,1,2,2 if oneway else 3,3 if oneway else 4)[kind]
    if road.endswith('link'):n=1;kind=min(3,kind)
    lanes=int(max(1,min(8,number(t.get('lanes',''),n))))
    if t.get('service') in ('driveway','parking_aisle'):kind=0
    width=number(t.get('width',''),(1.8,3.4,5.3,lanes*3.15+.65,lanes*3.4+.8,lanes*3.55+1.1)[kind])
    return kind,flags,lanes,min(40,width)

def roads():
    width=16384
    mask=np.zeros((width,width),np.uint8)
    data=bytearray()
    stats=Counter()
    names={'':0}
    landmarks={}
    places={}
    grid=defaultdict(list)
    nodes=defaultdict(int)
    rails={}
    # 0..6 are road classes. 7 is elevated rail, 8 surface rail,
    # 9 water, 10 airport pavement and 11 protected public space.
    for src in ('nodes','ways'):
        for obj in stream(src):
            if src=='nodes':ident,x,z,t=obj
            else:
                ident,pts,t=obj
                if 'building' in t and not label(t):continue
                if t.get('leisure') in ('stadium','pitch','swimming_pool') or t.get('natural') in ('water','wetland') or ident==151431279:
                    pp=np.rint((np.asarray(pts)+HALF)/2.5).astype('i')
                    if len(pp)>2:cv2.fillPoly(mask,[pp],11)
                x,z=pts[len(pts)//2]
                if max(abs(x),abs(z))>HALF+50: continue
                road=classify(t)
                if road and t.get('area')!='yes' and ident!=151431280:
                    kind,flags,lanes,w=road
                    flags|=specified(t,kind)<<4
                    if t.get('oneway')=='-1':pts=pts[::-1]
                    p=np.asarray(pts)
                    pi=np.rint(p*10).astype('<i4')
                    valid=np.r_[True,np.any(pi[1:]!=pi[:-1],axis=1)]
                    pi=pi[valid]
                    if len(pi)<2:continue
                    if kind==6:rails[ident]=pi.tolist()
                    n=label(t) if (kind in (3,4,5,6,9) or t.get('name:en')) else ''
                    if len(n)>60:n=n[:60]
                    data.extend(struct.pack('<BBBBHH',kind,flags,lanes,min(255,max(4,round(w*4))),len(pi),names.setdefault(n,len(names))))
                    data.extend(pi.tobytes())
                    stats[kind]+=1
                    # Collect lines in class order for consistent road priority.
                    grid[kind].append((np.rint((p+HALF)/2.5).astype('i'),w,flags))
                    if not n:continue
                else:x,z=np.mean(pts,axis=0)
            name=label(t).strip()
            if not name or len(name)>72 or max(abs(x),abs(z))>HALF:continue
            typ='area' if t.get('place') in ('neighbourhood','suburb','quarter','town','locality','village') else 'station' if t.get('railway') in ('station','tram_stop','halt') else 'park' if t.get('leisure') in ('park','garden') else 'landmark' if t.get('historic') or t.get('tourism') in ('museum','attraction','viewpoint') or t.get('leisure')=='stadium' or t.get('amenity') in ('hospital','marketplace','university','theatre','library','bus_station','arts_centre','cinema','place_of_worship') else 'road' if t.get('highway') in ('motorway','trunk','primary','secondary','tertiary') else ''
            if typ:
                alt=t.get('name:am','')
                key=name.lower()
                if key in places:continue
                places[key]=[name,round(x),round(z),typ,alt if alt!=name else '']
    for k in [0,1,2,3,4,5,6,7,8,9,10]:
        for line,w,flags in grid[k]:
            value=k+1 if k<6 else 7 if k==6 else min(10,k+1)
            cv2.polylines(mask,[line],False,value,max(1,round(w/2.5)-1))
    del grid
    infer(data)
    (OUT/'streets.bin.gz').write_bytes(gzip.compress(data,compresslevel=7,mtime=0))
    catalog=json.dumps(dict(names=list(names),places=list(places.values())),ensure_ascii=False,separators=(',',':')).encode()
    (OUT/'index.json.gz').write_bytes(gzip.compress(catalog,mtime=0))
    paths=[]
    for i,t,m in stream('relations'):
        if i not in [5696982,5696985]:continue
        routes=[rails[w] for w,r in m if w in rails]
        lines=[shapely.LineString(r) for r in routes]
        merged=shapely.line_merge(shapely.MultiLineString(lines))
        for line in shapely.get_parts(merged):
            if line.length>6000:paths.append([(round(x/10,1),round(z/10,1))for x,z in line.coords])
        print('Train',label(t),len(m),len(routes),[round(s.length/10) for s in shapely.get_parts(merged)])
    (OUT/'lrt.json').write_text(json.dumps(paths,separators=(',',':'))+'\n')
    np.save(CACHE/'roads.npy',mask)
    cv2.imwrite(str(CACHE/'roadmap.png'),cv2.resize(mask,(2048,2048),interpolation=cv2.INTER_AREA)*20)
    print(stats,'streets',len(names),'places',len(places),'network',len(data),flush=True)

if __name__=='__main__':
    cv2.setNumThreads(2)
    boundaries()
    roads()
