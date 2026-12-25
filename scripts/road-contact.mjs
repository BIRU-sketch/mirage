import {gunzipSync} from 'node:zlib'
import {readFileSync} from 'node:fs'
import {Network,positionAlong,deck} from '../src/world/network.ts'
import {Relief} from '../src/world/geo.ts'
import {grade} from '../src/world/gardens.ts'
import {Ride} from '../src/world/ride.ts'
import assert from 'node:assert/strict'

function bytes(file){
  const q=gunzipSync(readFileSync('public/world/'+file+'.bin.gz'))
  return q.buffer.slice(q.byteOffset,q.byteOffset+q.byteLength)
}
const net=new Network(bytes('streets'))
const ground=new Relief(bytes('relief'))
grade(ground)
const ride=new Ride(net,ground)
const diffs=[],tilt=[]
let maxJump=0,worst,empty=0,unstable=0,deflect=0
for(let i=0;i<net.routes.length;i++){
  const r=net.routes[i]
  if(r.kind<2||r.kind>5||r.length<.06)continue
  const side=.5*r.width*(1-1/Math.max(2,r.lanes))
  for(let d=.001;d<r.length;d+=Math.max(3.547,r.length/32)){
    const p=positionAlong(r,d,side)
    const q=ride.sample(r,d,side)
    const delta=q.y-(ground.at(p.x,p.z)+.08+.022*r.kind+deck(r,d))
    diffs.push(Math.abs(delta))
    const v=ride.trace(r,d,side,1,2.845)
    if(!v){empty++;continue}
    assert.ok(Object.values(v).every(Number.isFinite))
    const jump=Math.abs(v.y-q.y)
    if(jump>.33)unstable++
    if(jump>maxJump){maxJump=jump;worst=[i,d,r.length,q,{...v}]}
    if(Math.hypot(v.x-p.x,v.z-p.z)>3.7)deflect++
    tilt.push(Math.abs(v.bank))
  }
}
function pct(a){
  a.sort((a,b)=>a-b)
  return [.5,.9,.95,.99,.999,1].map(f=>+a[Math.floor((a.length-1)*f)].toFixed(4))
}
console.log({samples:diffs.length,change:pct(diffs),crossfall:pct(tilt),empty,deflect,unstable,maxJump,worst})
