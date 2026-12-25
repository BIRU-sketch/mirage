import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import test from 'node:test'
import assert from 'node:assert/strict'
import {Finish,Network,Way,keyAt} from '../src/world/network.ts'
import {routeFromPoints} from '../src/world/movement.ts'
import {Ride} from '../src/world/ride.ts'
import type {Relief} from '../src/world/geo.ts'
import {footStrip,kerbHeight,streetSection,streets} from '../src/world/streets.ts'

test('the source bit is disjoint from direction, bridge, unpaved and roundabout flags',()=>{
  const b=gunzipSync(readFileSync('public/world/streets.bin.gz'))
  const n=new Network(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength))
  const observed=new Uint32Array(8),inferred=new Uint32Array(8)
  let offset=0
  for(const route of n.routes){
    const flags=route.flags+16*(route.finish??0)+(route.inferred?128:0)
    assert.equal(b[offset+1],flags)
    offset+=8+8*b.readUInt16LE(offset+4)
    if(route.kind>Way.Highway){
      assert.equal(route.finish,Finish.Unknown)
      assert.equal(route.inferred,false)
      continue
    }
    assert.ok(route.finish)
    const group=route.inferred?inferred:observed
    group[route.finish!]++
  }
  assert.equal(offset,b.byteLength)
  assert.equal(observed[Finish.Setts],163)
  assert.equal(observed[Finish.Blocks],334)
  assert.equal(observed.reduce((a,b)=>a+b),3986)
  assert.equal(observed[Finish.Gravel],816)
  assert.equal(inferred[Finish.Gravel]+observed[Finish.Gravel],9499)
  assert.equal(n.routes.length,66114)
})

test('a paved approach descends before the crossing and rises after it',()=>{
  const net=new Network(new ArrayBuffer(0))
  const road=routeFromPoints([[128,170],[160,170],[208,170]],Way.Arterial)
  const cross=routeFromPoints([[160,140],[160,170],[160,204]],Way.Collector)
  road.finish=Finish.Asphalt;road.width=9.5;road.flags=0
  cross.width=6.5;cross.flags=0
  const id=keyAt(160,170)
  net.routes.push(road,cross)
  for(const index of [0,1])for(const i of [0,3])net.tiles[id].push({index,i})
  const a=streetSection(net,road,0),b=streetSection(net,road,3)
  assert.equal(kerbHeight(road),.15)
  const lift=(d:number)=>footStrip(net,road,d<=32?a:b,d+128,170,d,0).footH
  assert.equal(lift(10),.15)
  assert.ok(lift(32)<0)
  assert.equal(lift(60),.15)
  const terrain={at:()=>0} as Relief
  const ride=new Ride(net,terrain)
  assert.ok(ride.sample(road,10,5.6).y>ride.sample(road,10,0).y+.149)
  assert.ok(ride.sample(road,32,5.6).y<ride.sample(road,32,0).y)
  const {surface,ranges}=streets(net,id,terrain)
  assert.ok(surface.data.every(Number.isFinite))
  assert.equal(surface.indices.length,ranges[0]+ranges[1]+ranges[2])
  assert.ok(surface.indices.every(i=>i*12<surface.data.length))
  assert.ok(ranges[0]>ranges[1]&&ranges[1]>=ranges[2])
})

test('unbound margins, bridge decks and the trading aisles remain flush',()=>{
  const way=routeFromPoints([[-2555,-5220],[-2555,-5243]],Way.Local)
  way.width=7
  way.finish=Finish.Concrete
  assert.equal(kerbHeight(way),0)
  way.kind=Way.Collector;way.flags=1
  assert.equal(kerbHeight(way),0)
  way.flags=0
  for(const v of [Finish.Earth,Finish.Gravel]){
    way.finish=v
    assert.equal(kerbHeight(way),0)
  }
})
