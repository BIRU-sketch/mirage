"""Fuse footprint sources by occupancy, infer housing type and pack spatial tiles.

Each .bin.gz file has 4x4 blocks of 512 m. The first 17 uint32 values
are byte offsets. Buildings use <HHHHhHBBBB> followed by a local ring if
the measured footprint differs significantly from the oriented rectangle.
"""
from geo import *
from network import number
import json, struct, gzip, cv2, math, time,sys
from collections import defaultdict,Counter
from random import Random

# The uncut fusion remains available for repeatable street and survey
# comparisons. streetfront.py writes the playable tiles.
survey=CACHE/'frontage'/'source'
cv2.setNumThreads(2)
rng=Random(205703)
def raster(p):return np.rint((p+HALF)*.4).astype('i')

def bake():
    start=time.time()
    hmap=np.load(CACHE/'estimated.npy',mmap_mode='r')
    # A small max filter compensates for registration error between sensors.
    highest=cv2.dilate(hmap,np.ones((3,3),'uint8'))
    photo=np.load(CACHE/'ortho.npy',mmap_mode='r')
    mask=np.load(CACHE/'roads.npy')
    cells=defaultdict(bytearray)
    skyline=bytearray()
    log=Counter()
    reserved=json.load(open(Path(__file__).parent/'sites.json'))
    for _,x,z,r,h in reserved:
        cv2.circle(mask,tuple(raster(np.array([x,z]))),round(r*.4),15,-1)
    cv2.ellipse(mask,(8034,6719),(33,49),-41,0,360,15,-1)
    # Keep plazas, the science garden and civic approaches open.
    for x,z,r in [(193,-3379,49),(-17,-4904,82)]:
        cv2.circle(mask,tuple(raster(np.array([x,z]))),round(r*.4),15,-1)
    # Keep Meskel Square, the stadium approaches and public promenades open.
    for i,pts,tags in stream('ways'):
        if i in (151431279,151431280,8110602):
            cv2.fillPoly(mask,[raster(np.asarray(pts))],15)
    # Expand the most important road buffers only inside a narrow ring.
    near=cv2.dilate(cv2.inRange(mask,4,6),cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(15,15)))
    flags={'industrial','warehouse','factory','hangar','manufacture','storage_tank'}
    def add(coords,source,t,ht,oid):
        if len(coords)<3:return
        p=np.asarray(coords,dtype='f')
        (x,z),(w,d),angle=cv2.minAreaRect(p)
        if max(abs(x),abs(z))>=HALF-.1 or d<1.6 or w<1.6:return
        if d>w:w,d,angle=d,w,angle+90
        if w>700:return
        u,v=int((x+HALF)*.4),int((z+HALF)*.4)
        val=mask[v,u]
        if val>=12 or val==11 or (val>=3 and (source or val>=4)):
            log['masked']+=1
            return
        if source==2:
            # Reject false positives on vegetation, in fields and where an
            # existing outline from either primary source already occupies the lot.
            if val>=2 or highest[v//2,u//2]<25:return
            probed=raster(np.concatenate((p*.69+np.array([x,z])*.31,
                         (p+np.roll(p,1,axis=0))*.39+np.array([x,z])*.22)))
            q=mask[probed[:,1].clip(0,16383),probed[:,0].clip(0,16383)]
            if np.count_nonzero(q>=3)>len(q)*.18:return
        area=abs(cv2.contourArea(p))
        if area<9 or area>w*d*1.01:return
        if source and (area>100 or val):
            # Aerial detection can carry across adjacent roofs. Keep the
            # surveyed structure in such cases, including terraces and blocks.
            uc=round(w*.07)
            if max(0,u-uc)<u+uc and area>220 and np.max(mask[max(0,v-uc):v+uc+1,max(0,u-uc):u+uc+1])>=14:
                log['overlap']+=1
                return
        angle=math.radians((angle+90)%180-90)
        seed=rng.randrange(256)
        market=-3070<x<-1780 and -5920<z<-4780
        cbd=(-1900<x<-107 and -4320<z<-2930) or (600<x<1600 and -4490<z<-3490)
        bole=1200<x<5500 and -3350<z<-800
        central= -3240<x<2300 and -6310<z<-1060
        age=x<-1100 or z<-5300
        frontage=near[v,u]>0
        usage=t.get('building','')
        levels=number(t.get('building:levels',''),0)
        i,j=u//2,v//2
        raw=(.6*int(hmap[j,i])+.4*int(highest[j,i]))*.1
        factory=usage in flags or (area>850 and raw<10 and not central and not bole)
        # The hierarchy is explicit measurements > mapped levels > EO estimate
        # > size/land use prior. New skyline sites are handled separately.
        if ht>=2.5 and ht<245:
            height=ht
            log['surveyed_height']+=1
        elif 1<=levels<=50:
            height=levels*3.33+.5
            log['levels']+=1
        else:
            if raw>0:
                log['inferred']+=1
                if raw>10:raw*=1.12
                if raw<6:raw*=.86
                floors=max(1,round(raw/3.45))
            else:
                floors=1
            if area<80 or d<5.3:floors=min(floors,2)
            if area<42:floors=1
            if factory:floors=min(4,max(2,floors))
            if usage=='apartments':floors=max(4,floors)
            if usage in ('office','commercial','hotel') and area>180:floors=max(floors,3)
            if frontage and not factory and area>145 and (cbd or bole or central or raw>10) and seed<79:
                floors=max(floors,3+seed%5)
            if (cbd or bole) and d>12 and area>370 and not factory and (raw>9 or frontage):
                floors=max(floors,4+seed%7)
                if seed%9==2 and not market:floors=max(floors,9+seed%17)
            if market and area<240:floors=min(floors,2)
            height=floors*(3.34 if floors<6 else 3.62)+(.09*(seed%7)-.24)
        if oid in [1049311889,1049311890,855656485,1049311887,1049311888,798092377,798092378,148082748,40162508,42981919,43456286,27436703,1049518607,1049518606]:return
        if oid==51001222:height=82
        if oid in [674289542,963995768]:height=42
        if oid==120776245:height=14
        if oid==200657467:height=16
        if usage in ['cathedral','mosque','church'] or t.get('amenity')=='place_of_worship':
            kind=13
            height=min(22,max(height,9))
        elif factory:kind=11
        elif height>25:kind=8+seed%3 if seed%10<8 else 7
        elif height>10:kind=4+(seed%4)
        elif height>5 and area>155:kind=(4+seed%4) if seed%3 else 2
        elif (frontage or market) and area>38 and seed%10<7:kind=12
        elif (bole or (x>3500 and z<-4240)) and area>102:kind=2
        elif area<72 or age:kind=(0,1,3,3,0,1,2,0)[seed%8]
        else:kind=(0,2,3,2,2,0,3,1)[seed%8]
        if kind==11:roof=5
        elif kind==13:roof=3
        elif height>13 or (kind in [4,7] and seed%3):roof=0
        else:
            a,b,c=map(int,photo[int((z+OUTER)/12),int((x+OUTER)/12)])
            roof=2 if a-c>43 and a-b>30 else 3 if c-a>36 else 4 if (a-c>24 and seed%3>0) else 1
            if kind==2 and seed%6<2:roof=2
            if t.get('roof:shape')=='flat':roof=0
        # Preserve complex outlines at close range. Avoid degenerate rings.
        ring=b''
        if (area/(w*d)<.935 or (len(p)>5 and area>500)) and area>42:
            pts=cv2.approxPolyDP(p,1.05 if source else .55,True).reshape(-1,2)
            if 3<=len(pts)<160:
                # In X/Z (positive south), a positive signed area winds clockwise.
                if cv2.contourArea(pts,oriented=True)<0:pts=pts[::-1]
                ring=np.rint((pts-[x,z])*16).astype('<i2').tobytes()
                log['detailed_rings']+=1
        uid=(int((z+HALF)//TILE)*80+int((x+HALF)//TILE))
        pack=struct.pack('<HHHHhHBBBB',round((x%TILE)*32),round((z%TILE)*32),round(w*16),round(d*16),
                         round(angle*32768/math.pi),round(height*10),kind,roof,seed,len(ring)//4)
        cells[uid].extend(pack)
        cells[uid].extend(ring)
        if round(height*10)>=230:
            log['taller23']+=1
            skyline.extend(struct.pack('<H',uid))
            skyline.extend(pack)
        if source!=1 or area>55:
            cv2.fillPoly(mask,[raster(p)],14 if not source else 13)
        else: mask[v,u]=13
        log[('OSM','MS','Google')[source]]+=1
        log['type'+str(kind)]+=1
    if '--append' in sys.argv:
        # Allow adding a new survey without reprocessing the primary sources.
        doc=json.loads((survey/'structure.json').read_text())
        if doc['stats'].get('Google'):raise RuntimeError('Already merged, rebuild without --append')
        log.update(doc['stats'])
        skyline.extend(gzip.decompress((survey/'overview.bin.gz').read_bytes()))
        mask=np.load(CACHE/'occupancy-ms.npy')
        for part in doc['parts']:
            streamData=gzip.decompress((survey/'blocks'/f'{part}.bin.gz').read_bytes())
            offsets=struct.unpack_from('<17I',streamData)
            for i in range(16):
                uid=(part//20*4+i//4)*80+part%20*4+i%4
                cells[uid].extend(streamData[offsets[i]:offsets[i+1]])
    else:
        for ident,points,tags in stream('ways'):
            if tags.get('building') in [None,'no','roof','ruins','greenhouse','collapsed','construction'] or len(points)<4:continue
            add(points[:-1],0,tags,number(tags.get('height',''),-1),ident)
        print('OSM',log,'time',time.time()-start,flush=True)
        for i,(points,ht) in enumerate(stream('microsoft')):
            add(points,1,{},ht,0)
            if i%200000==199999: print('Processed',i+1,log['MS'],'time',time.time()-start,flush=True)
        np.save(CACHE/'occupancy-ms.npy',mask)
    rng.seed(205705)
    if '--fetch' in sys.argv:
        import complete
        complete.fetch(True)
        complete.process()
    if '--append' in sys.argv and not (CACHE/'google').exists():raise RuntimeError('Decode Google tiles first')
    if (CACHE/'google').exists():
        # Test in a dilated occupancy image before paying the cost of a
        # complete outline test. A pixel here represents a 2.5 m square.
        busy=cv2.dilate((mask>=11).astype('uint8'),np.ones((3,3),'uint8'))
        for p in stream('google'):
            x,z=p[0]
            if abs(x)>=HALF or abs(z)>=HALF:continue
            i,j=int((x+HALF)*.4),int((z+HALF)*.4)
            if busy[j,i] and mask[j,i]>=11:continue
            if busy[j,i]:
                a,b=zip(*p)
                x,z=sum(a)/len(a),sum(b)/len(b)
                if abs(x)>=HALF or abs(z)>=HALF:continue
                if busy[int((z+HALF)*.4),int((x+HALF)*.4)]:continue
            add(p,2,{},-1,0)
    np.save(CACHE/'occupancy.npy',mask)
    destination=survey/'blocks'
    destination.mkdir(parents=True,exist_ok=True)
    blocks=[]
    for row in range(20):
        for col in range(20):
            part=bytearray()
            offsets=[68]
            for iz in range(4):
                for ix in range(4):
                    part.extend(cells[(row*4+iz)*80+col*4+ix])
                    offsets.append(len(part)+68)
            if len(part):
                data=gzip.compress(struct.pack('<17I',*offsets)+part,compresslevel=5,mtime=0)
                target=destination/f'{row*20+col}.bin.gz'
                target.write_bytes(data)
                blocks.append(row*20+col)
    (survey/'overview.bin.gz').write_bytes(gzip.compress(skyline,compresslevel=6,mtime=0))
    (survey/'structure.json').write_text(json.dumps(dict(parts=blocks,stats=log),indent=1)+'\n')
    print('Complete',log,len(blocks),'bundles',round(time.time()-start,1),flush=True)
if __name__=='__main__':bake()
