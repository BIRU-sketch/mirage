/** Pack a row of trading pitches facing the kerb along each eligible market
 * street. These are fictional 2057 businesses. Rebuild after blocks or roads
 * change. The binary stores street furniture, not a copy of any photograph. */
import {readFileSync,writeFileSync} from 'node:fs'
import {gunzipSync,gzipSync} from 'node:zlib'
import {Network,Way,positionAlong} from '../../src/world/network.ts'
import {sidewalk} from '../../src/world/streets.ts'
import {fromCell,cellId} from '../../src/world/packets.ts'
import {random} from '../../src/world/movement.ts'
import {sanctuary} from '../../src/world/merkato.ts'
import {marketOrigin,marketZone,pitchBytes,trades,tradeAt} from '../../src/world/trades.ts'
import {rectangle} from '../../src/world/mesh.ts'
import {inside} from '../../src/world/geo.ts'

import {layer} from './layer.mjs'
const raw=base=>gunzipSync(readFileSync(layer(base+'.bin.gz')))
const s=raw('streets')
const net=new Network(s.buffer.slice(s.byteOffset,s.byteOffset+s.length))
const stride=32
const key=(x,z)=>Math.floor(x/stride)+1024*Math.floor(z/stride)
const grid=new Map()
function occupy(outline){
  const xs=outline.map(p=>p[0]),zs=outline.map(p=>p[1])
  const x0=Math.min(...xs)-3,x1=Math.max(...xs)+3
  const z0=Math.min(...zs)-3,z1=Math.max(...zs)+3
  for(let x=x0;x<x1+stride;x+=stride)for(let z=z0;z<z1+stride;z+=stride){
    const k=key(x,z)
    if(!grid.has(k))grid.set(k,[])
    grid.get(k).push(outline)
  }
}
function crosses(p,q){
  // Maps include concave lots. Test both containment and edge crossings.
  if(inside(...p[0],q)||inside(...q[0],p))return true
  for(let i=0;i<p.length;i++){
    const [x,z]=p[i],[x1,z1]=p[(i+1)%p.length]
    const a=x1-x,b=z1-z
    for(let j=0;j<q.length;j++){
      const [u,v]=q[j],[u1,v1]=q[(j+1)%q.length]
      const c=u1-u,d=v1-v
      const det=a*d-b*c
      if(Math.abs(det)<1e-8)continue
      const t=((u-x)*d-(v-z)*c)/det
      if(t<0||t>1)continue
      const r=((u-x)*b-(v-z)*a)/det
      if(r>=0&&r<=1)return true
    }
  }
  return false
}
for(const id of JSON.parse(readFileSync(layer('structure.json'))).parts){
  const [x,z]=fromCell(cellId(id,0))
  if(x> -1700||x+2048< -3290||z> -4540||z+2048< -6200)continue
  const bytes=raw('blocks/'+id)
  for(let k=0;k<16;k++){
    const [ox,oz]=fromCell(cellId(id,k))
    const end=bytes.readUInt32LE(k*4+4)
    for(let i=bytes.readUInt32LE(k*4);i<end;i+=16+4*bytes[i+15]){
      const u=ox+bytes.readUInt16LE(i)/32,v=oz+bytes.readUInt16LE(i+2)/32
      if(u< -3200||u> -1750||v< -6110||v> -4590)continue
      const n=bytes[i+15]
      occupy(n?Array.from({length:n},(_,j)=>[u+bytes.readInt16LE(i+16+j*4)/16,v+bytes.readInt16LE(i+18+j*4)/16]):
        rectangle(u,v,bytes.readUInt16LE(i+4)/16,bytes.readUInt16LE(i+6)/16,bytes.readInt16LE(i+8)*Math.PI/32768))
    }
  }
}

const pitches=[]
const counts=new Uint16Array(trades.length)
let tested=0
net.nearby(-2470,-5400,660,(r,i)=>{
  if(r.kind<Way.Service||r.kind>Way.Arterial||r.flags&9||r.length<12.5)return
  const major=r.kind>=Way.Collector
  const step=4.16+random(i*61)*.46
  for(const side of [-1,1]){
    for(let j=0,d=4.33+random(i*379+side)*2;d<r.length-4.08;j++,d+=step){
      const seed=i*391+side*83+j
      if(random(seed+126)>(major?.61:.905))continue
      const offset=side*(r.width*.5+Math.max(.81,sidewalk(r))+1.91)
      const p=positionAlong(r,d,offset)
      const x=Math.round(p.x*32)/32,z=Math.round(p.z*32)/32
      if(!marketZone(x,z)||sanctuary(x,z))continue
      tested++
      const angle=Math.atan2(-side*p.dz,-side*p.dx)
      const yaw=((Math.round(angle*32768/Math.PI)+32768)&65535)-32768
      const outline=rectangle(x,z,4.01,3.05,yaw*Math.PI/32768)
      if(outline.some(([x,z])=>sanctuary(x,z)||net.space.distance(x,z)<.55))continue
      if(net.space.distance(x,z)<2.15)continue
      if(grid.get(key(x,z))?.some(a=>crosses(a,outline)))continue
      occupy(outline)
      const trade=tradeAt(x,z,seed),color=Math.floor(random(seed*239+137)*7)
      counts[trade]++
      pitches.push({x,z,yaw,trade,color,id:Math.floor(random(seed-125)*65536)})
    }
  }
})
pitches.sort((a,b)=>key(a.x,a.z)-key(b.x,b.z))
const b=Buffer.alloc(pitches.length*pitchBytes)
pitches.forEach(({x,z,yaw,trade,color,id},j)=>{
  const i=j*pitchBytes
  b.writeUInt16LE((x-marketOrigin[0])*32,i)
  b.writeUInt16LE((z-marketOrigin[1])*32,i+2)
  b.writeInt16LE(yaw,i+4)
  b[i+6]=trade;b[i+7]=color
  b.writeUInt16LE(id,i+8)
})
console.log({tested,total:pitches.length,byTrade:Object.fromEntries(trades.map((t,i)=>[t,counts[i]]))})
writeFileSync(process.env.OUT??'public/world/merkato.bin.gz',gzipSync(b,{level:9}))
