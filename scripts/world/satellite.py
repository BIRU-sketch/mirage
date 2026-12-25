"""Cache full-resolution windows of the RGB, green, red and near-infrared COGs."""
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from subprocess import check_output
import struct

RAW=Path('.cache/raw')
RAW.mkdir(parents=True,exist_ok=True)

def read(url, start, end):
    data=check_output(['curl','-sfSL','--retry','4','--max-time','150','-r',f'{start}-{end-1}',url])
    if len(data)!=end-start: raise IOError('Missing range')
    return start,data

def fetch(key,channel='TCI'):
    url=f'https://sentinel-cogs.s3.us-west-2.amazonaws.com/sentinel-s2-l2a-cogs/37/P/D{key}/2025/11/S2C_37PD{key}_20251123_0_L2A/{channel}.tif'
    suffix='' if channel=='TCI' else '-'+channel
    dest=RAW/f'D{key}{suffix}.tif'
    if dest.exists(): return
    head=read(url,0,65536)[1]
    assert head[:4]==b'II*\0'
    table,=struct.unpack_from('<I',head,4)
    count,=struct.unpack_from('<H',head,table)
    tags={}
    for i in range(count):
        code,kind,n,val=struct.unpack_from('<HHII',head,table+2+i*12)
        tags[code]=val if n==1 else struct.unpack_from('<'+'I'*n,head,val) if kind==4 else None
    assert (tags[256],tags[322],tags[323])==(10980,1024,1024)
    rows=range(7,11) if key=='L' else range(4)
    ranges=[]
    for r in rows:
        first=r*11+4
        last=r*11+10
        ranges.append((tags[324][first],tags[324][last]+tags[325][last]))
    with open(str(dest)+'.part','wb') as f, ThreadPoolExecutor(3) as pool:
        f.truncate(tags[324][-1]+tags[325][-1])
        f.write(head)
        for pos,data in pool.map(lambda x:read(url,*x),ranges):
            f.seek(pos)
            f.write(data)
            print(key,pos,len(data),flush=True)
    Path(str(dest)+'.part').rename(dest)

if __name__=='__main__':
    for key in ['L','K']:
        for band in ['TCI','B03','B04','B08']:fetch(key,band)
