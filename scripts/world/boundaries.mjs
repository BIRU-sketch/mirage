/** Resolve the public line survey against the same swept rectangles as
 * yards and motor courts. Invalid spans are omitted. Valid points retain
 * their location. Heights and decorative finishes are invented. */
import {readFileSync,writeFileSync} from 'node:fs'
import {gzipSync} from 'node:zlib'
import {indexArea,terrain,record,grid,home,hash,clash,binary,round,blocked,bounds} from './clearance.mjs'
import {fromCell} from '../../src/world/packets.ts'
import {keyAt} from '../../src/world/network.ts'
import {random} from '../../src/world/movement.ts'
import {Courts,halfDepth,moduleWidth,parking} from '../../src/world/courts.ts'
import {Yards,threshold,point} from '../../src/world/yards.ts'
import {readBuilding} from '../../src/world/building.ts'
import {Verge,header,recordSize} from '../../src/world/edges.ts'

const mapped={hedge:Verge.Hedge,wall:Verge.Masonry,fence:Verge.Fence,retaining_wall:Verge.Retaining,
  city_wall:Verge.Masonry,guard_rail:Verge.Rail,kerb:Verge.Kerb,tree:Verge.Tree,tree_row:Verge.Tree}
const yards=new Yards(binary('yards')),courts=new Courts(binary('courts'))
const spans=JSON.parse(readFileSync('.cache/city/edges.json'))
const area=new Map(),result=Array.from({length:6400},()=>[])
for(const [i,[kind,line,surface]] of spans.entries()){
  const type=mapped[kind],seed=i*173+21
  if(type===undefined)continue
  const tree=type===Verge.Tree
  const style=surface==='brick'?1:surface==='chain_link'?0:surface==='grilled'?1:Math.floor(random(seed+932)*(tree?4:6))
  const height=[.92,1.93,1.58,1.12,.78,.17,7.2][type]+random(seed+624)*[.53,.39,.45,.69,.12,0,7.8][type]
  const submit=(x,z,u,v)=>{
    if(Math.max(Math.abs(x),Math.abs(z),Math.abs(u),Math.abs(v))>=20478)return
    const k=home((x+u)*.5,(z+v)*.5)
    if(!area.has(k))area.set(k,[])
    area.get(k).push({x:round(x),z:round(z),u:round(u),v:round(v),height,style,type,i,tree})
  }
  if(line.length===1)submit(...line[0],...line[0])
  for(let j=1;j<line.length;j++){
    const [x,z]=line[j-1],[a,b]=line[j]
    const n=Math.max(1,Math.ceil(Math.hypot(a-x,b-z)/(tree?7.93:6.11)))
    for(let k=0;k<n;k++){
      const X=x+(a-x)*k/n,Z=z+(b-z)*k/n
      submit(X,Z,tree?X:x+(a-x)*(k+1)/n,tree?Z:z+(b-z)*(k+1)/n)
    }
  }
}

function plot({blocks,tile,i,offset}){
  const yard=yards.find(tile,offset)
  if(!yard)return
  const view=new DataView(blocks.buffer,blocks.byteOffset,blocks.byteLength)
  const b=readBuilding(terrain,view,i,...fromCell(tile),true)
  const f=threshold(b,yard)
  const [x,z]=point(f,0,f.depth*.5+.61)
  record(bounds(x,z,f.width+.4,f.depth+1.66,f.a))
}
function parkingLots(tile){
  for(const row of courts.rows(tile)){
    const {x,z,a,c,s,type,count}=row
    record(bounds(x,z,count*moduleWidth+.2,halfDepth(type)*2+.19,a))
    if(parking(type))record(bounds(x-5*s,z+5*c,count*moduleWidth,5,a))
  }
  for(const lot of courts.lots.get(tile)??[]){
    if(!lot.entry)continue
    const [[x,z],[a,b]]=lot.entry
    record(bounds(.5*(x+a),.5*(z+b),Math.hypot(x-a,z-b),6,Math.atan2(b-z,a-x)))
  }
}
const totals=Object.keys(Verge).map(()=>0)
let count=0
for(const [id,items] of area){
  indexArea(id,plot,parkingLots)
  for(const item of items){
    const {x,z,u,v,tree,type}=item
    const X=(x+u)/2,Z=(v+z)/2
    if(blocked(X,Z)||blocked(x,z)||blocked(u,v))continue
    const a=Math.atan2(v-z,u-x),len=Math.hypot(u-x,v-z)
    if(!tree&&len<.62)continue
    const box=bounds(X,Z,tree?1.76:len+.19,tree?1.76:type===Verge.Hedge?1.04:.508,a)
    if(grid.get(hash(X,Z))?.some(other=>!other.ring&&clash(box,other)))continue
    if(tree)record(box,6)
    result[keyAt(X,Z)].push(item)

  }
}
// Clipping a long boundary against roads can leave a lone bay. Keep
// short surveyed features whole, but omit disconnected scraps of a run.
const tips=new Map()
const key=(i,x,z)=>i+' '+x+' '+z
for(const group of result)for(const r of group){
  tips.set('a'+key(r.i,r.x,r.z),'a'+key(r.i,r.u,r.v))
  tips.set('b'+key(r.i,r.u,r.v),'b'+key(r.i,r.x,r.z))
}
for(const [id,group] of result.entries()){
  result[id]=group.filter(({x,z,u,v,tree,type,i})=>{
    if(!tree&&spans[i][1].length>2){
      const prev=tips.get('b'+key(i,x,z)),next=tips.get('a'+key(i,u,v))
      if(!(prev&&next||tips.has(prev)||tips.has(next)))return false
    }
    totals[type]+=tree?1:Math.hypot(u-x,v-z)
    count++
    return true
  })
}
const data=Buffer.alloc(header+count*recordSize)
let j=header
for(let cell=0;cell<result.length;cell++){
  data.writeUInt32LE(j,cell*4)
  for(const {x,z,u,v,type,height,style,tree,i} of result[cell]){
    data.writeInt32LE(x*32,j);data.writeInt32LE(z*32,j+4)
    data.writeInt16LE((u-x)*32,j+8);data.writeInt16LE((v-z)*32,j+10)
    data[j+12]=type;data[j+13]=style
    data[j+14]=Math.round(height*(tree?2:50))
    data[j+15]=i%256
    j+=recordSize
  }
}
data.writeUInt32LE(j,header-4)
const bytes=gzipSync(data,{level:8})
if(process.argv.includes('--verify')){
  if(!data.equals(Buffer.from(binary('edges'))))throw Error('Edge survey does not match')
}else writeFileSync('public/world/edges.bin.gz',bytes)
console.log(count,'records in',result.filter(t=>t.length).length,'cells.',bytes.length,'bytes')
console.log(Object.fromEntries(Object.keys(Verge).map((k,i)=>[k,Math.round(totals[i])])))
