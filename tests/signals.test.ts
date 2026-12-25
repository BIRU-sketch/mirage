import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {QueueLane,controls,indexSignals,signalAspect} from '../src/world/signals.ts'
import {Network,Way} from '../src/world/network.ts'
import {routeFromPoints,schedule} from '../src/world/movement.ts'

test('Signal phase alternation is consistent with the lamp material',()=>{
  assert.equal(signalAspect(0,0),'green')
  assert.equal(signalAspect(18,0),'amber')
  assert.equal(signalAspect(21,0),'red')
  assert.equal(signalAspect(22.5,1),'red')
  assert.equal(signalAspect(23,1),'green')
  for(let q=-460;q<920;q++)assert.ok(signalAspect(q/10,0)==='red'||signalAspect(q/10,1)==='red')
})

test('Queues maintain gaps at rest and in motion over repeated cycles',()=>{
  const route=routeFromPoints([[0,0],[1250,0]],Way.Arterial)
  const flow=schedule([route],[1],119)!
  const gates=[{at:150,phase:0},{at:470,phase:1},{at:920,phase:0}]
  const lane=QueueLane.create(flow,0,gates)
  let stops=0,departures=0,passes=0
  let slowest=Infinity
  const waiting=new Set<number>()
  for(let i=1;i<=4600;i++){
    const t=i*.1
    lane.update(t-.000001)
    for(let j=0;j<lane.cars.length;j++){
      const m=lane.cars[j]
      if(j>0){
        const prev=lane.cars[j-1]
        slowest=Math.min(slowest,m.x-prev.x-m.half-prev.half)
      }
      if(m.x<m.from||m.v<0)assert.fail('Traffic went backwards')
      if(m.v===0&&m.braking&&!waiting.has(m.id)){waiting.add(m.id);stops++}
      else if(m.v>3&&waiting.delete(m.id))departures++
      for(const signal of gates){
        if(m.from+m.half<=signal.at+.005&&m.x+m.half>signal.at+.005){
          passes++
          // The simulated lamps change in intervals of a tenth of a second.
          if(signalAspect(t-.000002,signal.phase)==='red'&&signalAspect(t+.000002,signal.phase)==='red'){
            assert.fail('Unexpected red light crossing at '+t)
          }
        }
      }
    }
    if(i%50===0){
      const index=lane.lowerBound(920,t)
      if(index)assert.ok(lane.cars[index-1].x<=920.0001)
      if(index<lane.cars.length)assert.ok(lane.cars[index].x>=919.9999)
    }
  }
  assert.ok(slowest>=1.699,'Minimum bumper clearance '+slowest)
  assert.ok(stops>20&&departures>15&&passes>45)
})

test('The real road chains agree with the spatial signal index',()=>{
  const read=(name:string)=>readFileSync('public/world/'+name)
  const net=new Network(new Uint8Array(gunzipSync(read('streets.bin.gz'))).buffer)
  const signals=JSON.parse(read('transit.json').toString()).signals
  const paths=JSON.parse(gunzipSync(read('flows.json.gz')).toString())
  const index=indexSignals(net,signals)
  let controlled=0
  for(let j=0;j<paths.length;j++){
    const flow=schedule(net.routes,paths[j],j+1)
    if(!flow)continue
    const gates=controls(flow,index)
    if(!gates.length)continue
    controlled++
    let previous=-1
    for(const g of gates){
      assert.ok(g.at>previous&&g.at<flow.length)
      previous=g.at
    }
    for(let i=0;i<flow.lanes;i++){
      const lane=QueueLane.create(flow,i,gates)
      for(let k=1;k<100;k++){
        lane.update(k*.75)
        for(let m=1;m<lane.cars.length;m++){
          const car=lane.cars[m],prev=lane.cars[m-1]
          if(car.x-prev.x-car.half-prev.half<1.69)assert.fail('Queue overlap on route '+j)
        }
      }
    }
  }
  assert.ok(controlled>25)
})


test('Street clearances cross tile boundaries and keep a parallel walker out of the next lane',async()=>{
  const {StreetSpace}=await import('../src/world/rightOfWay.ts')
  const {keyAt}=await import('../src/world/network.ts')
  const east=routeFromPoints([[-35,1],[35,1]],Way.Arterial)
  east.width=12
  const south=routeFromPoints([[0,-19],[0,24]],Way.Collector)
  south.width=7
  const tiles=Array.from({length:6400},()=>[] as {index:number,i:number}[])
  tiles[keyAt(0,1)].push({index:0,i:0},{index:1,i:0})
  const space=new StreetSpace({tiles,routes:[east,south]} as Network)
  assert.equal(space.distance(-1,-1),-4)
  assert.equal(space.distance(-1,-1,east),-2.5)
  assert.equal(space.distance(-12,9),2)
  const walker={x:-9,z:2,dx:1,dz:0}
  assert.equal(space.pedestrian(walker,south),true)
  assert.ok(walker.z>7)
  assert.equal(space.junction(0,1,1,0,east),3.5)
  assert.equal(space.junction(2,1,1,0,east),0)
})

import {RoadView,firstMotor} from '../src/world/roadView.ts'
import {positionAlong} from '../src/world/network.ts'
import {Relief} from '../src/world/geo.ts'

test('Long streets split in travel order, preserve identity and include audible vehicles behind the drone',()=>{
  const relief=Object.assign(Object.create(Relief.prototype),{at:()=>34.1})
  const roads=new RoadView(relief)
  const route=routeFromPoints([[0,0],[50,2],[200,870],[500,846],[1310,73],[1650,95]],Way.Arterial)
  for(const sign of [1,-1]){
    const flow=schedule([route],[sign],471)!
    const part=flow.sections[0],strand={flow,part}
    const chunks=roads.split(strand)
    assert.ok(chunks.length>=20&&chunks===roads.split(strand))
    assert.equal(chunks[0].from,0)
    assert.equal(chunks.at(-1)?.to,route.length)
    const pos={x:0,y:35,z:0}
    for(let i=0;i<chunks.length;i++){
      const row=chunks[i]
      if(i)assert.equal(chunks[i-1].to,row.from)
      for(let k=0;k<=24;k++){
        const d=row.from+(row.to-row.from)*k/24
        const p=positionAlong(route,sign>0?d:route.length-d,1.73)
        assert.ok(Math.hypot(p.x-row.x,p.z-row.z)<row.r)
      }
    }
    for(let t=0;t<200;t++){
      const advance=flow.gap*t/200,ids:number[]=[]
      for(const {from,to} of chunks){
        const first=firstMotor(from,advance,flow.gap,flow.vehicles)
        const end=firstMotor(to,advance,flow.gap,flow.vehicles)
        for(let i=first;i<end;i++)ids.push(i)
      }
      assert.equal(ids.length,flow.vehicles)
      assert.ok(ids.every((id,i)=>id===i))
    }
    roads.gather([strand],pos,1100)
    const sound=roads.density
    roads.select({visible:()=>false},pos,1100)
    assert.ok(roads.visible.length>0&&roads.visible.length<roads.local.length)
    assert.ok(roads.visible.some(row=>Math.hypot(row.x,row.z)<70))
    const count=roads.visible.length
    roads.select({visible:()=>true},pos,1100)
    assert.ok(roads.visible.length>count)
    assert.equal(roads.density,sound)
  }
})
