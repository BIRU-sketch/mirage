"""Mesh construction tools for the Vale asset. Millimetres, Y up, face +Z.
+X is the wearer's left. Coordinates stay in bind space until draw time.
The finish pass packs attributes into tightly interleaved, typed buffers.
"""
from pathlib import Path
import os, math, json, gzip
import numpy as np
from scipy.interpolate import CubicSpline, PchipInterpolator
from scipy.spatial import cKDTree

CACHE=Path('.cache/vale')
ART=Path('art/vale')
OUT=Path('public/vale')
OUT.mkdir(parents=True,exist_ok=True)
PI=np.pi
TAU=PI*2
X,Y,Z=np.eye(3)
def sat(t):return np.clip(t,0.,1.)
def smooth(a,b,x):
    t=sat((x-a)/(b-a))
    return t*t*(3-2*t)
def norm(x):
    return np.linalg.norm(x,axis=-1)
def unit(x):
    return x/np.maximum(1.e-10,norm(x))[...,None]
def mix(a,b,t):
    return a+(b-a)*t
def bell(x,y,w,h):
    return np.exp(-((x/w)**2+(y/h)**2))
def xyz(x,y,z):
    return np.stack(np.broadcast_arrays(x,y,z),axis=-1)
def poly(keys,t):
    keys=np.array(keys)
    return PchipInterpolator(keys[:,0],keys[:,1:])(np.clip(t,keys[0,0],keys[-1,0]))
def curve(keys,t,closed=False):
    keys=np.array(keys,dtype=float)
    if closed: keys=np.vstack([keys,keys[0]])
    s=np.r_[0.,np.cumsum(np.maximum(.0001,norm(np.diff(keys,axis=0))))]
    return CubicSpline(s/s[-1],keys,bc_type='periodic' if closed else 'natural')(t)
def triangles(q):
    return np.vstack([q[:,[0,1,2]],q[:,[0,2,3]]])
def normals(v,f):
    a,b,c=v[f].transpose((1,0,2))
    n=np.cross(b-a,c-a)
    # Angle weight to avoid a long thin triangle on a turn dominating the rim.
    n=unit(n)
    out=np.zeros_like(v,dtype=np.float64)
    for k in range(3):
        out+=np.stack([np.bincount(f[:,k],z,minlength=len(v)) for z in n.T],axis=-1)
    return unit(out)
def grid(n,m,wrap=False,flip=False,wrapV=False):
    """n horizontal vertices, m rows. First triangle points +u cross +v."""
    idx=np.arange(n*m,dtype=np.int32).reshape(m,n)
    if wrap:idx=np.column_stack([idx,idx[:,0]])
    if wrapV:idx=np.vstack([idx,idx[0]])
    quads=np.stack([k.ravel() for k in [idx[:-1,:-1],idx[:-1,1:],idx[1:,1:],idx[1:,:-1]]],axis=-1)
    f=triangles(quads)
    return f[:,::-1] if flip else f
def axes(n):
    a=np.array([1,0,0]) if abs(n[0])<.78 else np.array([0,1,0])
    d=unit(np.cross(n,a))
    return d,np.cross(n,d)
def axes_along(path,start=None):
    path=np.asarray(path)
    t=unit(np.gradient(path,axis=0))
    p=axes(t[0])[0] if start is None else start
    U=[]
    for n in t:
        p=unit(p-n*(n@p))
        U.append(p)
    return np.array(U),np.cross(t,U)
def sphere(center,r,cols=20,rows=12,orient=None):
    a=np.arange(cols)[None,:]*TAU/cols
    b=np.linspace(-PI/2,PI/2,rows+1)[:,None]
    p=xyz(np.sin(a)*np.cos(b),np.sin(b),np.cos(a)*np.cos(b)).reshape(-1,3)
    n=unit(p/r)
    p=p*r
    if orient is not None:
        p=p@orient
        n=n@orient
    return center+p,grid(cols,rows+1,True),n
def steel(path,r,edges=6,start=None,cap=False):
    """A spun rim or length of piping with a parallel transported frame."""
    u,v=axes_along(path,start)
    co=np.arange(edges)*TAU/edges
    n=u[:,None,:]*np.cos(co)[None,:,None]+v[:,None,:]*np.sin(co)[None,:,None]
    p=path[:,None,:]+n*np.broadcast_to(r,(len(path),))[:,None,None]
    f=grid(edges,len(path),True)
    if cap:
        top=np.array([[0,k,k+1] for k in range(1,edges-1)])
        f=np.vstack([f,top[:,::-1],top+edges*(len(path)-1)])
    return p.reshape(-1,3),f,n.reshape(-1,3)
def refine(v,q):
    """Catmull-Clark limit approximation on a closed quad sculpt."""
    edges=np.sort(np.stack([q,np.roll(q,-1,axis=1)],axis=-1),axis=-1)
    e,ids=np.unique(edges.reshape(-1,2),axis=0,return_inverse=True)
    ids=ids.reshape(q.shape)
    face=v[q].mean(1)
    mid=v[e].mean(1)
    adj=np.zeros_like(mid)
    np.add.at(adj,ids.ravel(),np.repeat(face,4,axis=0))
    edge=mid*.5+adj*.25
    n=np.bincount(q.ravel(),minlength=len(v)).clip(1)[:,None]
    near=np.zeros_like(v)
    np.add.at(near,q.ravel(),np.repeat(face,4,axis=0))
    np.add.at(near,e.ravel(),np.repeat(2*mid,2,axis=0))
    limit=(near/n+(n-3)*v)/n
    fc=np.arange(len(q))+len(v)+len(e)
    ed=ids+len(v)
    oq=np.stack([q,ed,np.tile(fc[:,None],(1,4)),np.roll(ed,1,axis=1)],axis=-1)
    return np.vstack([limit,edge,face]),oq.reshape(-1,4)
def read(name):
    d=np.load(ART/(name+'.npz'))
    return d['v'].astype(np.float64),d['q'].astype(np.int32)
def mesh(v,f,n=None,uv=None,spec=None,tint=None,move=None,rig=None):
    """Per-vertex local surface parameters and one additive corrective pose."""
    N=len(v)
    def val(a,size,default=0):
        a=np.asarray(default if a is None else a,dtype=float)
        return np.broadcast_to(a,(N,size))
    v=np.asarray(v,dtype=float)
    f=np.asarray(f,dtype=np.int32)
    if n is None:n=normals(v,f)
    if rig is None:rig=0
    if isinstance(rig,(int,np.integer)):
        rig=([rig,0,0,0],[1,0,0,0])
    a=[v,val(n,3),val(uv,4),val(spec,4),val(tint,4,1),val(move,3),val(rig[0],4),val(rig[1],4)]
    return np.hstack(a),f
def combine(items):
    verts=[]
    faces=[]
    start=0
    for v,f in items:
        verts.append(v)
        faces.append(f+start)
        start+=len(v)
    return np.vstack(verts),np.vstack(faces)
def compact(v,f):
    kept,remap=np.unique(f.ravel(),return_inverse=True)
    return v[kept],remap.reshape(f.shape)
def group(a, b, t):
    t=sat(t)
    zero=np.zeros_like(t)
    return np.broadcast_to([a,b,0,0],(len(t),4)),np.column_stack([1.-t,t,zero,zero])
def write(path,atlas):
    """Typed attribute streams, compression outside the file. Deterministic output."""
    blocks=[]
    table=[]
    for key,(d,f) in atlas.items():
        d,f=compact(d,f)
        N=len(d)
        if not np.all(np.isfinite(d)):raise ValueError(key+' nonfinite vertex')
        if np.any(np.abs(d[:,25:].sum(1)-1)>.0001):raise ValueError(key+' bad bone weights')
        print(f'{key:15} {N:7d} verts {len(f):8d} triangles')
        # Vertices in metres sent as floats to guarantee a stable depth order along
        # overlapping seams. Signed and unsigned 16-bit channels preserve the UVs.
        series=[(d[:,:3]*.001,'<f4'),(unit(d[:,3:6])*32767,'<i2'),(d[:,6:10]*16384,'<i2'),
                (d[:,10:14],'<f2'),(d[:,14:18]*255,'u1'),(d[:,18:21]*256,'<i2'),
                (d[:,21:25],'u1'),(d[:,25:]*255,'u1'),(f,'<u2' if N<65536 else '<u4')]
        for part,dtype in series:
            if np.dtype(dtype).kind!='f':
                b=np.iinfo(dtype)
                part=np.rint(part)
                if np.any(part<b.min) or np.any(part>b.max):
                    raise ValueError((key,dtype,(part.min(),part.max())))
            data=part.astype(dtype).tobytes()
            blocks.append(data+b'\0'*(-len(data)%4))
        table.append([key,N,f.size])
    meta=json.dumps({'version':1,'parts':table},separators=(',',':')).encode()
    data=np.uint32(len(meta)).tobytes()+meta+b'\0'*(-len(meta)%4)+b''.join(blocks)
    packed=gzip.compress(data,compresslevel=3,mtime=0)
    print(path,len(data),'->',len(packed),'bytes')
    (OUT/path).write_bytes(packed)

def cavity(v,f,n,probes=None,rays=96,bias=.18,radius=32):
    """Use Blender's system Embree SDK at build time only. Units are mm."""
    import ctypes,subprocess,hashlib
    cpp=Path(__file__).with_name('cavity.cpp')
    so=CACHE/'cavity.so'
    if not so.exists() or cpp.stat().st_mtime>so.stat().st_mtime:
        subprocess.run(['c++','-O3','-fPIC','-fopenmp','-shared',str(cpp),'-o',str(so),'-lembree4'],check=True)
    v=np.ascontiguousarray(v[:,:3],dtype=np.float32)
    f=np.ascontiguousarray(f,dtype=np.uint32)
    n=np.ascontiguousarray(n,dtype=np.float32)
    p=v if probes is None else np.ascontiguousarray(probes,dtype=np.float32)
    assert len(n)==len(p) and f.max()<len(v)
    h=hashlib.blake2s()
    for data in [v,f,n,p,cpp.read_bytes(),str((rays,bias,radius)).encode()]:h.update(data)
    cache=CACHE/('ao-'+h.hexdigest()+'.npy')
    if cache.exists():return np.load(cache)
    result=np.zeros(len(n),dtype=np.float32)
    call=ctypes.CDLL(str(so)).shade
    ptr=ctypes.c_void_p
    call.restype=None
    call.argtypes=[ptr,ctypes.c_int,ptr,ctypes.c_int,ptr,ptr,ctypes.c_int,ctypes.c_int,ctypes.c_float,ctypes.c_float,ptr]
    call(v.ctypes.data,len(v),f.ctypes.data,len(f),p.ctypes.data,n.ctypes.data,len(p),rays,bias,radius,result.ctypes.data)
    np.save(cache,result)
    return result
