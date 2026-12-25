/** Plot layout for MIRAGE. Keep mapped parking areas separate from
 * speculative frontage planting and service bays. No real ownership,
 * parking permissions, door positions or trip destinations are inferred.
 */
import {writeFileSync} from 'node:fs'
import {gzipSync} from 'node:zlib'
import {Way,keyAt} from '../../src/world/network.ts'
import {sidewalk} from '../../src/world/streets.ts'
import {cellId,fromCell} from '../../src/world/packets.ts'
import {net,terrain,land,parts,reserved,home,hash,blocked,bounds,clash,grid,record,round,rotate,indexArea} from './clearance.mjs'
import {random} from '../../src/world/movement.ts'
import {rectangle} from '../../src/world/mesh.ts'
import {inside} from '../../src/world/geo.ts'
import {Court,Courts,moduleWidth,halfDepth,parking,places,shadePlants,rowSize} from '../../src/world/courts.ts'

const bins=Array.from({length:6400},()=>[])
function available(x,z,a,type,source){
  const car=parking(type),lot=type===Court.Mapped
  const depth=halfDepth(type)*2
  const center=bounds(x,z,moduleWidth+.13,depth+.24,a)
  const {s,c}=center
  // Allow the drive aisle to overlap other aisles and service roads.
  const drive=car?bounds(x-s*5.28,z+c*5.28,moduleWidth+.042,4.94,a):null
  const samples=rectangle(x,z,moduleWidth,depth,a)
  if(blocked(x,z)||net.space.distance(x,z)<(car?2.03:2.28))return false
  let low=Infinity,high=-Infinity
  for(const [u,v] of samples){
    if(blocked(u,v)||net.space.distance(u,v)<.54||lot&&!inside(u,v,source.ring))return false
    const h=terrain.at(u,v)
    low=Math.min(low,h);high=Math.max(high,h)
  }
  if(high-low>(car?.34:.45))return false
  const cell=grid.get(hash(x,z))
  if(!cell)return true
  for(const b of cell){
    if(b.ring){
      if(b.id===source.id)continue
      if(inside(x,z,b.ring)||samples.some(q=>inside(...q,b.ring)))return false
    }else{
      if(clash(center,b))return false
      if(drive&&!b.permeable&&clash(drive,b))return false
    }
  }
  return true
}

let tag=0
const plots=new Set()
const aprons=[]
const byKind=[0,0,0,0]
function emitStrip(source,x,z,w,angle,type){
  const yaw=rotate(angle),a=yaw*Math.PI/32768,c=Math.cos(a),s=Math.sin(a)
  const count=Math.floor(w/moduleWidth)
  let n=0
  const take=(i,len)=>{
    if(len<(type===Court.Mapped?2:3))return
    const offset=moduleWidth*(i+.5*len-.5*count)
    const u=round(x+c*offset),v=round(z+s*offset)
    if(Math.max(Math.abs(u),Math.abs(v))>=20479)return
    const id=keyAt(u,v)
    const seed=Math.floor(random((u*32)^(v*32*257)^tag)*65536)
    bins[id].push({u,v,yaw,type,len,seed})
    if(source.parking)plots.add(source.id)
    byKind[type]+=len
    tag++;n+=len
    const width=moduleWidth*len
    record(bounds(u,v,width-.08,halfDepth(type)*2-.064,a))
    if(parking(type))record({...bounds(u-s*5.29,v+c*5.29,width-.08,4.88,a),permeable:true})
  }
  let start=-1
  for(let i=0;i<=count;i++){
    const along=(i+.5-count*.5)*moduleWidth
    if(i<count&&available(x+c*along,z+s*along,a,type,source)){
      if(start<0)start=i
    }else if(start>=0){
      take(start,i-start);start=-1
    }
  }
  return n
}
// Rows face each other across a shared circulation aisle. Favour the
// longest aligned edge and test every bay against the mapped boundary.
function mapped(p){
  const {x,z,w,d,a}=p
  if(d<5.74||w<5.76)return
  const bays=Math.floor(d/16.92)
  const offset=bays?bays*8.46-2.92:Math.min(2.71,d*.5-2.93)
  const n=bays?bays*2:1
  for(let j=0;j<n;j++){
    const q=-offset+Math.floor(j/2)*16.92+(j%2?11.08:0)
    emitStrip(p,x-Math.sin(a)*q,z+Math.cos(a)*q,w-.19,a+Math.PI*(j%2),Court.Mapped)
  }
}

function frontage(b){
  const {x,z,a,w,d,h,key}=b
  if(blocked(x,z))return
  const faces=[]
  for(let i=0;i<4;i++){
    const len=i%2?d:w,half=.5*(i%2?w:d),angle=a+i*Math.PI*.5
    if(len<9.25)continue
    const nx=-Math.sin(angle),nz=Math.cos(angle)
    const X=x+nx*half,Z=z+nz*half
    const hit=net.closest(X+nx*9,Z+nz*9,22.4)
    if(!hit)continue
    const gap=(hit.x-X)*nx+(hit.z-Z)*nz-hit.route.width*.5-sidewalk(hit.route)
    if(gap<5.27)continue
    const major=hit.route.kind>=Way.Collector
    const alignment=Math.abs(nx*hit.dz-nz*hit.dx)
    if(alignment<.49&&h<32)continue
    faces.push({X,Z,len,angle,nx,nz,gap,major,score:gap-14*alignment-(major?10:0)})
  }
  faces.sort((a,b)=>a.score-b.score)
  let served=0
  for(const {X,Z,nx,nz,angle,len,gap,major} of faces){
    const entry=(at,width,type)=>emitStrip(b,X+nx*at,Z+nz*at,width,angle,type)
    const span=Math.min(len-.75,54.6)
    const deep=gap>=12.61
    const choose=random(key+served*317+106)
    const car=deep&&len>12.5&&choose<(major?.56:.76)
    if(car&&entry(5.94,span,Court.Frontage))served++
    else{
      const layout=major&&random(key+15)>.375||b.icon?Court.Terrace:Court.Garden
      if(entry(Math.min(5.52,Math.max(3.68,gap*.55)),span,layout))served++
    }
    if(served>=(h>24||b.icon?2:1))break
  }
}
// Choose a link near the long edge of the lot. Existing service
// streets have priority. Skip the links that would cross a building,
// another court or a steep bank. These are proposed driveways.
function entry(p){
  let choice,best=52
  const {ring}=p
  let connected=false
  for(let i=0;i<ring.length;i++){
    const [ax,az]=ring[i],[bx,bz]=ring[(i+1)%ring.length]
    const dx=bx-ax,dz=bz-az,n=Math.hypot(dx,dz)
    if(n<6)continue
    const count=Math.max(1,Math.floor(n/4.3))
    for(let j=0;j<count;j++){
      const t=3/n+(1-6/n)*(j+.5)/count
      const x=ax+dx*t,z=az+dz*t
      const hit=net.closest(x,z,26,1,4)
      if(!hit)continue
      const u=hit.x-x,v=hit.z-z,length=Math.hypot(u,v)
      const gap=length-hit.route.width*.5-sidewalk(hit.route)
      if(gap<.76){connected=true;continue}
      const c=u/length,s=v/length
      if(Math.abs(c*dx+s*dz)>.64*n||inside(x+1.31*c,z+1.31*s,ring))continue
      const grade=Math.abs(terrain.at(x,z)-terrain.at(hit.x,hit.z))/length
      if(grade>.089||gap>23.5)continue
      let clear=true
      const a=Math.atan2(s,c)
      for(let f=1;f<gap;f+=1.9){
        const X=x+c*f,Z=z+s*f,b=bounds(X,Z,2.15,5.8,a)
        const cell=grid.get(hash(X,Z))
        if(cell?.some(q=>q.ring?q.id!==p.id&&inside(X,Z,q.ring):!q.permeable&&!q.road&&clash(q,b))){
          clear=false;break
        }
      }
      if(!clear)continue
      const key=gap+grade*71+hit.route.kind*2.6+Math.abs(t-.5)*3.11
      if(key<best){
        best=key
        choice=[[round(x-c*2.3),round(z-s*2.3)],[round(hit.x),round(hit.z)]]
      }
    }
  }
  return connected?undefined:choice
}
const used=[]
const accepts=process.env.BUNDLE?.split(',').map(Number)
for(let id=0;id<400;id++){
  if(accepts&&!accepts.includes(id))continue
  const [ox,oz]=fromCell(cellId(id,0))
  const plots=land.filter(p=>p.parking&&home(p.x,p.z)===id)
  if(!parts.has(id)&&!plots.length)continue
  const buildings=[]
  const near=indexArea(id,({x,z,w,d,a,h,kind,i,blocks})=>{
    if(kind===11||kind===13||h<8.28||w*d<124||w>124||d>124)return
    const key=(x*32)^(z*32*5371)^blocks[i+14]
    if(h<11.4&&random(key+179)<.69)return
    buildings.push({x,z,w,d,a,h,key})
  },null,b=>buildings.push(b))
  if(!buildings.length&&!plots.length)continue
  for(const p of used)if(near(p.x,p.z,84))record(p)
  const start=tag
  for(const p of plots){
    const before=tag
    mapped(p)
    if(tag!==before)aprons.push({id:p.id,tile:keyAt(p.x,p.z),x:p.x,z:p.z,w:p.w,d:p.d,a:p.a,
      ring:p.ring.map(([x,z])=>[round(x),round(z)]),entry:entry(p)})
  }
  buildings.sort((a,b)=>b.h-a.h)
  for(const b of buildings)frontage(b)
  // Persist rows that extend into another 2,048 m work area.
  for(let j=-1;j<=4;j++)for(let i=-1;i<=4;i++){
    const tile=keyAt(ox+512*i,oz+512*j)
    for(const row of bins[tile]){
      if(row.stored)continue
      row.stored=true
      const {u,v,yaw,type,len}=row
      const a=yaw*Math.PI/32768
      if(Math.max(Math.abs(u-ox-1024),Math.abs(v-oz-1024))<875)continue
      used.push(bounds(u,v,moduleWidth*len,halfDepth(type)*2,a))
      if(parking(type))used.push({...bounds(u-5.29*Math.sin(a),v+5.29*Math.cos(a),moduleWidth*len,4.88,a),permeable:true})
    }
  }
  if((id%30===0||tag-start>69)&&!process.env.QUIET)console.log('Bundle',id,buildings.length,'candidates',tag-start,'rows')
}
const payload=Buffer.from(JSON.stringify(aprons))
const bytes=Buffer.alloc(6401*4+tag*rowSize+payload.byteLength)
let next=6401*4
for(let id=0;id<6400;id++){
  bytes.writeUInt32LE(next,id*4)
  const [x,z]=fromCell(id)
  for(const {u,v,yaw,type,len,seed} of bins[id]){
    bytes.writeUInt16LE((u-x)*32,next)
    bytes.writeUInt16LE((v-z)*32,next+2)
    bytes.writeInt16LE(yaw,next+4)
    bytes[next+6]=type;bytes[next+7]=len
    bytes.writeUInt16LE(seed,next+8)
    next+=rowSize
  }
}
bytes.writeUInt32LE(next,6400*4)
bytes.set(payload,next)
const courts=new Courts(bytes.buffer)
let cars=0,plants=0,active=0,max=0
for(let id=0;id<6400;id++){
  const rows=courts.rows(id)
  if(rows.length)active++
  max=Math.max(max,rows.length)
  for(const row of rows){
    cars+=places(row).length
    shadePlants(row,()=>plants++)
  }
}
console.log({plots:plots.size,links:aprons.filter(q=>q.entry).length,tag,byKind,cars,plants,active,max,bytes:next})
const out=process.env.OUT??(accepts?'.cache/courts.bin.gz':'public/world/courts.bin.gz')
writeFileSync(out,gzipSync(bytes,{level:9,mtime:0}))
