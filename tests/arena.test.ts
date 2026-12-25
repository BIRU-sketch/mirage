import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {stadiumBowl} from '../src/world/design/arena.ts'
import {Fabric} from '../src/world/design/fabric.ts'
import {Network} from '../src/world/network.ts'
import {distanceToEdge} from '../src/world/movement.ts'
import {inside} from '../src/world/geo.ts'
import {racingLine,track,runnerAt,trainingGroups,stadium,arenaFloor,arenaWorld} from '../src/world/arena.ts'
import {bays,parkingRing,parkingAt} from '../src/world/arenasite.ts'

test('standard track has continuous tangents and a 400 m lane one measurement line',()=>{
  let p=racingLine(0),d=0
  for(let i=1;i<=4000;i++){
    const next=racingLine(i*.1)
    d+=Math.hypot(next[0]-p[0],next[1]-p[1])
    p=next
  }
  assert.ok(Math.abs(d-400)<.001)
  const q=racingLine(0)
  assert.ok(Math.hypot(q[0]-p[0],q[1]-p[1])<.002)
  for(const [lane,pace] of trainingGroups)for(let t=-4;t<401;t+=1.83){
    const {x,y,z,dx,dz}=runnerAt(lane,pace*t)
    const r=track.radius+track.width*(lane+.5)
    const [u,v]=racingLine(pace*t,r)
    assert.ok(Math.abs(Math.hypot(u,Math.max(0,Math.abs(v)-track.straight/2))-r)<1e-6)
    assert.ok(Math.abs(Math.hypot(dx,dz)-1)<1e-5)
    assert.ok(Math.abs(arenaFloor(x,z)-y)<.063)
  }
  assert.ok(arenaFloor(...arenaWorld(60,4))>stadium.y+8.76)
})

test('seat fronts, upper surfaces and pitch are visible from inside the bowl',()=>{
  const forms=[new Fabric(),new Fabric(),new Fabric()] as const
  stadiumBowl(...forms)
  let risers=0,treads=0,field=0
  for(const g of forms){
    assert.ok(g.data.every(Number.isFinite))
    for(let i=0;i<g.data.length;i+=12){
      const v=g.data
      if(v[i+8]%16!==5)continue
      if(v[i+10]===1||v[i+10]===6){
        assert.ok(v[i+4]>.99)
        field++
      }
      if(v[i+10]!==5||Math.abs(v[i])<50||v[i+1]<4)continue
      if(v[i+4]>.99)treads++
      else if(v[i]*v[i+3]+v[i+2]*v[i+5]<-30)risers++
    }
  }
  assert.ok(field>40&&risers>240&&treads>240)
})

test('stadium parking stays inside its parcel and keeps the entrance road open',()=>{
  const raw=gunzipSync(readFileSync('public/world/streets.bin.gz'))
  const net=new Network(raw.buffer.slice(raw.byteOffset,raw.byteOffset+raw.byteLength))
  assert.equal(bays.length,140)
  for(const {u,v} of bays)for(const a of [-1,1])for(const b of [-1,1]){
    assert.ok(inside(...parkingAt(u+a*1.25,v+b*2.65),parkingRing))
  }
  net.nearby(-535,-3719,120,route=>{
    for(const {x,z} of bays)for(let j=0;j<route.points.length-3;j+=3){
      if(Math.sqrt(distanceToEdge(x,z,route.points,j))<route.width*.5+3.37)assert.fail('parking bay overlaps a mapped travel lane')
    }
  })
})
