import earcut from 'earcut'
import {housePattern,bays} from '../house.ts'
import type {Geometry,Surface,Vec} from '../mesh.ts'
import type {Building} from '../massing.ts'

type Vertex={x:number,z:number,u:number,v:number,rise:number,next:number,crest?:boolean}
type Crossing={i:number,u:number}

// Sub-centimetre offset from centre avoids crossings exactly through
// grid-aligned corners, including a concave notch at the building centre.
const seam=.004716,edge=.108

/** Fold a measured outline along the long axis of its enclosing rectangle.
 * Each pair of crossings forms a real ridge. Reconnect boundary runs at
 * those pairs separately, so neither the sheets nor a cap span an alley
 * between two wings of a U-shaped house. */
export function folds(b:Building){
  const c=Math.cos(b.a),s=Math.sin(b.a)
  const vertices:Vertex[]=[],crossings:Crossing[]=[]
  const ring=b.ring
  const span=b.d*.5+edge
  const last=ring[ring.length-1]
  let u0=(last[0]-b.x)*c+(last[1]-b.z)*s
  let v0=(last[1]-b.z)*c-(last[0]-b.x)*s-seam
  for(const [x,z] of ring){
    const u=(x-b.x)*c+(z-b.z)*s,v=(z-b.z)*c-(x-b.x)*s-seam
    if((v0<0)!==(v<0)){
      const t=v0/(v0-v)
      const along=u0+(u-u0)*t
      const i=vertices.length
      crossings.push({i,u:along})
      vertices.push({x:b.x+c*along-s*seam,z:b.z+s*along+c*seam,u:along,v:0,rise:b.pitch,next:i+1,crest:true})
    }
    // Size both inclined planes for the 1/16 m quantization of the
    // packed outlines. Every point on one side is exactly coplanar.
    const rise=b.pitch*Math.max(0,1-Math.abs(v)/span)
    vertices.push({x,z,u,v,rise,next:vertices.length+1})
    u0=u;v0=v
  }
  vertices[vertices.length-1].next=0
  if(crossings.length>2)crossings.sort((a,b)=>a.u-b.u||a.i-b.i)
  return {vertices,crossings}
}
type Fold=ReturnType<typeof folds>

/** Visit each roof plane in outline order. A turn at a seam has exactly
 * one continuation on the original side of the ridge. */
export function sheets({vertices:p,crossings}:Fold){
  const parts:Vertex[][]=[]
  if(!crossings.length)return [p]
  const joins=new Map<number,number>()
  for(let k=0;k<crossings.length;k++)joins.set(crossings[k].i,crossings[k^1].i)
  const seen=new Set<number>()
  for(const {i} of crossings){
    if(seen.has(i))continue
    const group:Vertex[]=[]
    let j=i
    do{
      seen.add(j)
      group.push(p[j])
      j=p[j].next
      if(joins.has(j)){
        group.push(p[j])
        j=joins.get(j)!
      }
    }while(j!==i)
    if(group.length>=3)parts.push(group)
  }
  return parts
}

// A house end can share one wall with its gable. Its ridge point adds
// just one vertex and one triangle, with continuous metre-based UVs.
// Keep the established facade fit so the doors still meet the courtyard.
function homeEnds(m:Geometry,b:Building,{vertices:p}:Fold){
  const pattern=housePattern(b)
  const style:Surface=[b.kind,b.roof,b.seed+pattern*256,b.h]
  const low=b.y-b.sink,top=b.y+b.h
  for(const a of p){
    if(a.crest)continue
    const q=p[a.next],end=q.crest?p[q.next]:q
    const dx=end.x-a.x,dz=end.z-a.z
    const length=Math.sqrt(dx*dx+dz*dz)
    if(length<.04)continue
    const n:Vec=[dz/length,0,-dx/length]
    const {span,start}=bays(length,pattern)
    const u=start*12,w=span*12,base=m.data.length/12
    m.push([a.x,low,a.z],n,u,-b.sink,style)
    m.push([a.x,top+a.rise,a.z],n,u,b.h+a.rise,style)
    if(q.crest){
      const t=((q.x-a.x)*dx+(q.z-a.z)*dz)/(length*length)
      m.push([q.x,top+q.rise,q.z],n,u+t*w,b.h+q.rise,style)
    }
    m.push([end.x,top+end.rise,end.z],n,u+w,b.h+end.rise,style)
    m.push([end.x,low,end.z],n,u+w,-b.sink,style)
    m.indices.push(base,base+1,base+2,base,base+2,base+3)
    if(q.crest)m.indices.push(base,base+3,base+4)
  }
}

export function foldedRoof(m:Geometry,b:Building,style:Surface){
  const fold=folds(b)
  const top=b.y+b.h,scale=b.pitch/(b.d*.5+edge)
  const c=Math.cos(b.a),s=Math.sin(b.a),unit=1/Math.sqrt(1+scale*scale)
  for(const part of sheets(fold)){
    const coords:number[]=[]
    let side=0
    for(const {u,v} of part){coords.push(u,v);if(Math.abs(v)>Math.abs(side))side=v}
    const tris=earcut(coords)
    if(!tris.length)continue
    const q=(side<0?-1:1)*unit*scale
    const n:Vec=[-s*q,unit,c*q]
    const base=m.data.length/12
    for(const {x,z,u,v,rise} of part)m.push([x,top+rise,z],n,u+b.w*.5,(b.d*.5-Math.abs(v))/unit,style)
    for(let i=tris.length-1;i>=0;i--)m.indices.push(base+tris[i])
  }

  if(b.kind<4)return homeEnds(m,b,fold)
  const cladding:Surface=[14,1,b.seed,b.pitch]
  const p=fold.vertices
  for(const a of p){
    const end=p[a.next]
    if(!a.rise&&!end.rise)continue
    const dx=end.x-a.x,dz=end.z-a.z
    const length=Math.sqrt(dx*dx+dz*dz)
    if(length<.00001)continue
    const n:Vec=[dz/length,0,-dx/length]
    const base=m.data.length/12
    m.push([a.x,top,a.z],n,0,0,cladding)
    if(a.rise)m.push([a.x,top+a.rise,a.z],n,0,a.rise,cladding)
    if(end.rise)m.push([end.x,top+end.rise,end.z],n,length,end.rise,cladding)
    m.push([end.x,top,end.z],n,length,0,cladding)
    m.indices.push(base,base+1,base+2)
    if(a.rise&&end.rise)m.indices.push(base,base+2,base+3)
  }
}

/** A rolled sheet edge projects roughly a hand's breadth. Limit bevels
 * at acute corners, and stop each ridge cap before both ends. */
export function foldedTrim(m:Geometry,b:Building,material:Surface){
  const {vertices:p,crossings}=folds(b)
  const y=b.y+b.h
  const out=p.map(a=>{
    const e=p[a.next],dx=e.x-a.x,dz=e.z-a.z
    const inv=1/(Math.sqrt(dx*dx+dz*dz)||1)
    return [dz*inv,-dx*inv]
  })
  const rim=p.map(({x,z,rise},k)=>{
    const a=out[(k+p.length-1)%p.length],e=out[k]
    const w=.126/Math.max(1,a[0]*e[0]+a[1]*e[1]+1)
    return {inside:[x,y+rise,z] as Vec,
      lip:[x+(a[0]+e[0])*w,y+rise+.004,z+(a[1]+e[1])*w] as Vec,
      bottom:[x,y+rise-.137,z] as Vec}
  })
  for(let i=0;i<rim.length;i++){
    const a=rim[i],e=rim[p[i].next]
    m.quad(a.bottom,a.lip,e.lip,e.bottom,material)
    m.quad(a.lip,a.inside,e.inside,e.lip,material)
  }
  const s=Math.sin(b.a),c=Math.cos(b.a)
  for(let j=0;j<crossings.length;j+=2){
    const a=p[crossings[j].i],e=p[crossings[j+1].i]
    if(e.u-a.u<.84)continue
    const h=y+b.pitch
    const from:Vec=[a.x+c*.065,h+.073,a.z+s*.065]
    const to:Vec=[e.x-c*.065,h+.073,e.z-s*.065]
    const lip=([x,,z]:Vec,d:number):Vec=>[x-s*d,h-.012,z+c*d]
    m.quad(lip(from,-.145),from,to,lip(to,-.145),material)
    m.quad(lip(to,.145),to,from,lip(from,.145),material)
  }
}
