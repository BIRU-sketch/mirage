/** Resolve speculative thresholds against measured geometry OFFLINE.
 * Only a conservative unobstructed foreground strip is dressed. It
 * represents a view into a compound, never a household/lot boundary. */
import {writeFileSync} from 'node:fs'
import {gzipSync} from 'node:zlib'
import {random} from '../../src/world/movement.ts'
import {rectangle} from '../../src/world/mesh.ts'
import {inside} from '../../src/world/geo.ts'
import {fromCell,cellId} from '../../src/world/packets.ts'
import {readBuilding} from '../../src/world/building.ts'
import {Courts,halfDepth,moduleWidth,parking} from '../../src/world/courts.ts'
import {Form,stride,header,frameAt,opening,threshold,point} from '../../src/world/yards.ts'
import {terrain,parts,binary,hash,blocked,bounds,clash,grid,record,indexArea} from './clearance.mjs'

const lots=new Courts(binary('courts'))
const emitted=Array.from({length:6400},()=>[])
const types=new Array(6).fill(0)
const floor8=x=>Math.floor(x*8)/8
let sites=0,fronts=0,count=0
const samples=[]
const view=process.env.SURVEY
const districts=[[-3100,-1810],[-910,-2820],[1500,-5100],[9820,-5490],[8650,-3000],[-3310,-4320]]
function courts(tile){
  for(const {x,z,type,count,a,c,s} of lots.rows(tile)){
    record(bounds(x,z,moduleWidth*count+.4,halfDepth(type)*2+.42,a))
    if(parking(type))record(bounds(x-s*5.29,z+c*5.29,moduleWidth*count,5,a))
  }
  for(const {entry} of lots.lots.get(tile)??[]){
    if(!entry)continue
    const [[a,b],[u,v]]=entry
    record(bounds(.5*(a+u),.5*(b+v),Math.hypot(a-u,b-v),6,Math.atan2(v-b,u-a)))
  }
}
// Nearest edge of a road reservation in front of this supporting line.
// Test finite segments to avoid extending the approach beyond a junction.
function street(f){
  let best=23,parallel=0
  const x=f.x-6*f.s,z=f.z+6*f.c
  const list=grid.get(hash(x,z))
  if(!list)return {best,parallel}
  for(const b of list){
    if(!b.road||b.kind>4)continue
    const dx=b.x-f.x,dz=b.z-f.z
    const u=Math.min(b.w,Math.max(-b.w,-dx*b.c-dz*b.s))
    const along=dx+b.c*u,across=dz+b.s*u
    const range=across*f.c-along*f.s
    if(range<=0||range>b.d+best)continue
    const dot=Math.abs(f.c*b.c+f.s*b.s)
    const off=Math.abs(along*f.c+across*f.s)
    const d=Math.hypot(range,off)-b.d
    if(off>range*.87||d>best)continue
    best=d;parallel=dot
  }
  return {best,parallel}
}

function clear(f,w,d,u,box){
  const [x,z]=point(f,u,d*.5)
  const cell=grid.get(hash(x,z))
  const b=bounds(x,z,w+.46,d+.44,f.a)
  let corners
  for(const q of cell??[]){
    if(q===box||!clash(q,b))continue
    if(!q.ring)return
    corners??=rectangle(x,z,w+.46,d+.44,f.a)
    if(inside(x,z,q.ring)||corners.some(p=>inside(...p,q.ring)))return
    // Small plots can fit entirely inside the test rectangle.
    for(const [a,c] of q.ring){
      if(Math.abs((a-x)*b.c+(c-z)*b.s)<b.w&&Math.abs((c-z)*b.c-(a-x)*b.s)<b.d)return
    }
  }
  corners??=rectangle(x,z,w+.46,d+.44,f.a)
  const h=corners.map(p=>terrain.at(...p))
  if(Math.max(...h)-Math.min(...h)>.98||Math.abs(h[2]-h[3])>w*.104||
    Math.abs(h[1]-h[2])>d*.129||Math.abs(h[0]-h[3])>d*.129)return
  if(blocked(x,z)||blocked(...corners[2])||blocked(...corners[3]))return
  return b
}
function find(b,box){
  const points=b.ring.length?b.ring:rectangle(b.x,b.z,b.w,b.d,b.a)
  const list=[]
  for(let i=0;i<points.length;i++){
    const f=frameAt(points,i)
    if(f.width<4.73)continue
    if(b.ring.length&&points.some(([x,z])=>(z-f.z)*f.c-(x-f.x)*f.s>.08))continue
    const {best,parallel}=street(f)
    if(best<1.54)continue
    const score=(best<14?8:0)+parallel*4-best*.38+Math.min(15,f.width)*.42+random(b.seed+i*296)*2
    list.push({edge:i,f,best,parallel,score})
  }
  list.sort((a,b)=>b.score-a.score)
  let result
  for(const {edge,f,best,parallel,score} of list){
    if(result&&score+6<result.score)break
    const maximum=floor8(Math.min(best-.27,8.9375))
    const span=floor8(Math.min(f.width-.27,14.25))
    for(const k of [1,.65]){
      const width=floor8(Math.max(4.375,span*k))
      if(k<1&&span-width<1.1)continue
      const shift=Math.floor((f.width-width-.22)*2)*.25
      for(const offset of k===1?[0]:[shift,-shift]){
        let previous=Infinity
        for(const lim of [maximum,6.125,4.125,2.875,1.875]){
          if(lim>maximum||lim>previous-.25||lim<1.75)continue
          previous=lim
          const rank=score+lim*.77+.24*width
          if(result&&rank<=result.score)break
          const zone=clear(f,width,lim,offset,box)
          if(!zone)continue
          result={edge,width,depth:lim,offset,zone,score:rank,street:best<14.5&&parallel>.51&&best-lim<5.6}
          break
        }
      }
    }
  }
  return result
}
function character(b,q){
  const seed=Math.round(b.x*32)^Math.round(b.z*32)*721^b.seed
  const t=random(seed+37),j=random(seed+117)
  const spatial=139*Math.floor((b.x+152)/157)+47419*Math.floor((b.z+27)/157)
  // Correlate local material stock within a short walk. Do not assign a
  // social class to a district. Geometry and street alignment come first.
  const backing=random(spatial)
  if(q.depth<2.375||q.width<5)return Form.Veranda
  if(!q.street&&(t<.72||q.depth<4)||q.street&&t<.116)return Form.Shared
  const scale=.17*(b.kind===2)+.24*(b.h>4.7)+.12*(b.roof===2)+.17*(b.w*b.d>106)+
    .21*backing+.25*j+.10*(q.width>8.7)
  if(q.width>6.98&&q.depth>3.69&&scale>.695)return j<.47?Form.Rock:Form.Terrace
  if(scale>.507&&q.width>6.21&&q.depth>3.14)return j>.53?Form.Rock:Form.Lime
  if(q.depth<3.2&&j<.37)return Form.Veranda
  return j+backing*.53>.8?Form.Lime:Form.Sheet
}

const halo=[]
const allowed=process.env.BUNDLE?.split(',').map(Number)
for(let id=0;id<400;id++){
  if(!parts.has(id)||allowed&&!allowed.includes(id))continue
  const [ox,oz]=fromCell(cellId(id,0))
  const houses=[]
  const near=indexArea(id,b=>{
    if(b.kind>3||b.w<4.73||b.w>36||b.d<2.75||b.d>25||b.h>10.6||b.w*b.d<21||b.blocks[b.i+15]>40)return
    houses.push(b)
  },courts)
  for(let j=halo.length-1;j>=0;j--){
    const q=halo[j]
    if(q.z+128<oz)halo.splice(j,1)
    else if(near(q.x,q.z))record(q)
  }
  houses.sort((a,b)=>b.h-a.h||b.d-a.d)
  sites+=houses.length
  const previous=count
  for(const h of houses){
    if(blocked(h.x,h.z))continue
    const b=readBuilding(terrain,new DataView(h.blocks.buffer,h.blocks.byteOffset,h.blocks.byteLength),h.i,...fromCell(h.tile),true)
    const q=find(b,h.box)
    if(!q)continue
    q.form=character(b,q)
    emitted[h.tile].push({local:h.offset,...q})
    count++
    record(q.zone)
    if(Math.max(Math.abs(q.zone.x-ox-1024),Math.abs(q.zone.z-oz-1024))>942)halo.push(q.zone)
    if(q.street)fronts++
    types[q.form]++
    if(view&&districts.some(([x,z])=>(x-b.x)**2+(z-b.z)**2<1200**2)){
      const f=threshold(b,q),g=opening(f)
      samples.push([q.form,f.x,f.z,f.a,q.width,q.depth,b.h,q.street?1:0,g.open?1:0,h.tile,h.offset])
    }
  }
  if(count-previous>840||id%20===0)console.log(id,houses.length,count-previous,count)
}
const bytes=Buffer.alloc(header+count*stride)
let next=header
for(let cell=0;cell<6400;cell++){
  bytes.writeUInt32LE(next,cell*4)
  for(const {local,edge,offset,width,depth,form} of emitted[cell].sort((a,b)=>a.local-b.local)){
    bytes.writeUInt16LE(local/4,next)
    bytes[next+2]=edge
    bytes.writeInt8(offset*4,next+3)
    bytes[next+4]=width*8
    bytes[next+5]=depth*8
    bytes[next+6]=form
    next+=stride
  }
}
bytes.writeUInt32LE(next,6400*4)
const packed=gzipSync(bytes,{level:9,mtime:0})
writeFileSync(process.env.OUT??(allowed?'.cache/yards.gz':'public/world/yards.bin.gz'),packed)
if(view)writeFileSync('.cache/yard-points.json',JSON.stringify(samples))
console.log({sites,fronts,count,types,bytes:next,packed:packed.length})
