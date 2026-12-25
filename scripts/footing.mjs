// Survey representative foot plants on mapped streets. This measures the
// mismatch to the actual pavement ribbon, not field data or city accuracy.
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {Relief} from '../src/world/geo.ts'
import {grade} from '../src/world/gardens.ts'
import {Network,positionAlong,Way} from '../src/world/network.ts'
import {Ride} from '../src/world/ride.ts'
import {sidewalk,walkInset} from '../src/world/streets.ts'
import assert from 'node:assert/strict'

function bytes(name){
  const buf=gunzipSync(readFileSync('public/world/'+name+'.bin.gz'))
  return buf.buffer.slice(buf.byteOffset,buf.byteOffset+buf.byteLength)
}
const net=new Network(bytes('streets')),terrain=new Relief(bytes('relief'))
grade(terrain)
const ride=new Ride(net,terrain)
const changed=[],locked=[],offset=[]
let total=0,misses=0,worst=[]
for(let i=0;i<net.routes.length;i++){
  const r=net.routes[i],margin=sidewalk(r)
  if(r.flags&1||r.kind>Way.Arterial||r.length<9||!margin&&r.kind!==Way.Path)continue
  for(let d=2.762;d<r.length-1;d+=Math.max(17.741,r.length/9)){
    for(const s of [-1,1]){
      const edge=margin?s*(r.width*.5+walkInset(margin)):0
      const area=ride.trace(r,d,edge,s,.671)
      if(!area){misses++;continue}
      const q=ride.sample(r,d,edge)
      offset.push(Math.hypot(area.x-q.x,area.z-q.z))
      for(const x of [-.291,0,.264]){
        const point=ride.sample(r,d+s*x,edge)
        const ref=positionAlong(r,d+s*x,edge)
        const y0=terrain.at(ref.x,ref.z)+.087+r.kind*.022
        changed.push(Math.abs(point.y-y0))
        const err=Math.abs(point.y-(area.y-.012+area.grade*x))
        if(!worst.length||err>worst[0])worst=[err,i,d,x,edge,area.bank,area.grade]
        assert.ok(Number.isFinite(err))
        locked.push(err)
      }
      total++
    }
  }
}
function quantiles(a){
  a.sort((a,b)=>a-b)
  return [.5,.9,.95,.99,.999,1].map(x=>+a[Math.floor((a.length-1)*x)].toFixed(5))
}
console.log({total,misses,oldDistance:quantiles(changed),crossing:quantiles(offset),foot:quantiles(locked),worst})
