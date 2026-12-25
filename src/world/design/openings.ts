import {Geometry,type GeometryPacket} from '../mesh.ts'

/** Exact oriented aperture, in metres. Clipping is done on the original
 * material coordinates, so the sheet above a door still lines up with
 * the texture at either jamb. Supports folded gables and multiple skins. */
export type Void={x:number,y:number,z:number,a:number,w:number,h:number,d:number}
type MeshSource={data:ArrayLike<number>,indices:ArrayLike<number>}
type Vertex=number[]
type PointClip=(v:Vertex)=>number

function split(p:Vertex[],clip:PointClip){
  const kept:Vertex[]=[],removed:Vertex[]=[]
  let u=p[p.length-1],a=clip(u)
  for(const v of p){
    const b=clip(v)
    if((a<0)!==(b<0)){
      const t=a/(a-b)
      const at=u.map((x,j)=>x+t*(v[j]-x))
      kept.push(at);removed.push(at)
    }
    if(b<0)removed.push(v)
    else kept.push(v)
    u=v;a=b
  }
  return {kept,removed}
}

function append(m:Geometry,p:Vertex[]){
  if(p.length<3)return
  const offset=m.data.length/12
  for(const v of p)m.data.push(...v)
  for(let j=1;j<p.length-1;j++)m.indices.push(offset,offset+j,offset+j+1)
}

function cut(source:MeshSource,opening:Void,begin:number,end:number){
  const {x,y,z,a,w,h,d}=opening
  const c=Math.cos(a),s=Math.sin(a),u=w*.5,v=d*.5
  const dx=Math.abs(u*c)+Math.abs(v*s),dz=Math.abs(u*s)+Math.abs(v*c)
  const planes:PointClip[]=[
    p=>u+c*(p[0]-x)+s*(p[2]-z),p=>u-c*(p[0]-x)-s*(p[2]-z),
    p=>p[1]-y,p=>y+h-p[1],
    p=>v-s*(p[0]-x)+c*(p[2]-z),p=>v+s*(p[0]-x)-c*(p[2]-z),
  ]
  const {data:f,indices:g}=source
  const patch=new Geometry(),holes:number[]=[]
  for(let i=begin;i<end;i+=3){
    const l=g[i]*12,r=g[i+1]*12,b=g[i+2]*12
    if(Math.min(f[l+1],f[r+1],f[b+1])>=y+h||Math.max(f[l+1],f[r+1],f[b+1])<=y||
      Math.min(f[l],f[r],f[b])>x+dx||Math.max(f[l],f[r],f[b])<x-dx||
      Math.min(f[l+2],f[r+2],f[b+2])>z+dz||Math.max(f[l+2],f[r+2],f[b+2])<z-dz)continue
    let poly=[l,r,b].map(o=>Array.from({length:12},(_,j)=>f[o+j]))
    const pieces:Vertex[][]=[]
    for(const clip of planes){
      const {kept,removed}=split(poly,clip)
      if(removed.length>=3)pieces.push(removed)
      poly=kept
      if(poly.length<3)break
    }
    if(poly.length<3)continue
    holes.push(i)
    for(const p of pieces)append(patch,p)
  }
  return {patch,holes}
}

/** Permanent cut made by a landmark author before the packet is indexed. */
export function carve(m:Geometry,opening:Void,start=0){
  const {patch,holes}=cut(m,opening,start,m.indices.length)
  if(!holes.length)return false
  const offset=m.data.length/12
  let j=0,write=holes[0]
  for(let i=write;i<m.indices.length;i+=3){
    if(i===holes[j]){j++;continue}
    m.indices[write++]=m.indices[i]
    m.indices[write++]=m.indices[i+1]
    m.indices[write++]=m.indices[i+2]
  }
  m.indices.length=write
  for(const v of patch.data)m.data.push(v)
  for(const i of patch.indices)m.indices.push(offset+i)
  return true
}

/** Parcel cuts are temporary. Degenerate only intersected triangles. The
 * exact same indices back the colour, shadow, depth and collision passes.
 * Releasing the room restores these few bytes without rebuilding the tile. */
export function openParcel(source:GeometryPacket,opening:Void,start:number,end:number){
  const {patch,holes}=cut(source,opening,start,end)
  if(!holes.length)return
  const g=source.indices
  const saved:number[]=[]
  const first=holes[0],count=holes[holes.length-1]+3-first
  for(const i of holes){
    saved.push(g[i+1],g[i+2])
    g[i+1]=g[i+2]=g[i]
  }
  return {
    first,count,packet:patch.packet(),restore(){
      holes.forEach((i,j)=>{g[i+1]=saved[2*j];g[i+2]=saved[2*j+1]})
    },
  }
}
