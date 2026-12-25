import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {layer} from '../scripts/world/layer.mjs'
import {sanctuary} from '../src/world/merkato.ts'
import {Network} from '../src/world/network.ts'
import {pitches,trades,marketZone} from '../src/world/trades.ts'
import {rectangle} from '../src/world/mesh.ts'
import {pitchModel} from '../src/world/design/trading.ts'

function binary(name:string){
  const bytes=gunzipSync(readFileSync(layer(name+'.bin.gz')))
  return bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength) as ArrayBuffer
}
test('Market pitches clear the carriageways and the religious enclosures',()=>{
  const net=new Network(binary('streets'))
  const sites=pitches(binary('merkato'))
  const n=new Set<string>()
  const counts=new Uint16Array(trades.length)
  for(const {x,z,dx,dz,trade} of sites){
    assert.ok(marketZone(x,z))
    assert.ok(net.space.distance(x,z)>=2.15)
    for(const [u,v] of rectangle(x,z,4.01,3.05,Math.atan2(dz,dx))){
      assert.ok(!sanctuary(u,v)&&net.space.distance(u,v)>=.55)
    }
    n.add(x+','+z)
    counts[trade]++
  }
  assert.equal(n.size,sites.length)
  assert.ok(sites.length>2000)
  assert.ok(counts.every(v=>v>95))
})
test('Every market model fits its clearance envelope with bounded detail',()=>{
  trades.forEach((_,i)=>{
    for(let lod=0;lod<3;lod++){
      const {data,indices}=pitchModel(i,lod)
      assert.ok(data.every(Number.isFinite)&&indices.every(index=>index*12<data.length))
      assert.ok(indices.length/3<=[2000,110,14][lod])
      for(let j=0;j<data.length;j+=12){
        assert.ok(Math.abs(data[j])<2.08&&Math.abs(data[j+2])<2)
        if(data[j+1]<2.1&&data[j+8]!==21)assert.ok(Math.abs(data[j])<1.96&&Math.abs(data[j+2])<1.53)
      }
    }
  })
})

import {tradingLanes,marketHours} from '../src/world/trades.ts'
import {Gazetteer,marketSections} from '../src/world/gazetteer.ts'
import {schedule} from '../src/world/movement.ts'
import {porter} from '../src/world/design/porter.ts'
import {resident} from '../src/world/design/people.ts'

test('Trade streets share no through route and retain night access',()=>{
  const net=new Network(binary('streets'))
  const paths=JSON.parse(gunzipSync(readFileSync('public/world/flows.json.gz')).toString()) as number[][]
  const active=new Set<number>()
  paths.forEach((p,i)=>schedule(net.routes,p,i+1)?.sections.forEach(s=>active.add(s.index)))
  const lanes=tradingLanes(net,active)
  assert.ok(lanes.size>20&&lanes.has(net.routes[1007]))
  for(const i of active)assert.ok(!lanes.has(net.routes[i]))
  assert.ok(!marketHours(6.499)&&marketHours(6.5)&&marketHours(19.49)&&!marketHours(19.5))
  console.log('Daytime pedestrian streets',lanes.size)
})
test('Products, English and Amharic searches select the right Tera',()=>{
  const gaz=new Gazetteer([],{places:[],names:[]})
  for(const p of marketSections){
    assert.strictEqual(gaz.search(p.am!)[0],p)
    assert.strictEqual(gaz.search(p.name)[0],p)
    assert.ok(gaz.search('Merkato').includes(p))
  }
  assert.equal(gaz.search('woven straw')[0].name,'Mesob Tera')
  assert.equal(gaz.search('spices')[0].name,'Berbere Tera')
})
test('Articulated carts and clothing have complete index streams at all distances',()=>{
  for(const i of [0,1,2,3]){
    const models=[0,1,2,3,4,5].map(n=>resident(n,i))
    if(i<2)models.push(porter(i))
    for(const m of models){
      assert.ok(m.data.every(Number.isFinite))
      assert.ok(m.indices.every(j=>j*12<m.data.length))
    }
  }
})

import {awningBulb,StallLamps,stallShade} from '../src/world/stallLamps.ts'
import {pitch,LightGrid} from '../src/world/fixtures.ts'
import {smooth} from '../src/world/geo.ts'

test('Each open awning illuminates its counter until its own curtain drops',()=>{
  const sites=pitches(binary('merkato'))
  const schedule=new StallLamps(sites,{at:()=>191})
  const x=-2517,z=-5322
  const lights=(h:number)=>schedule.lights(schedule.phase(x,z,h))
  const open=lights(17.8)
  assert.equal(open.length,sites.length*pitch)
  for(let i=0;i<sites.length;i++){
    const s=sites[i],j=i*pitch
    const h=stallShade(s.id)
    const dy=smooth(1.5,2.6,2.092)*(.48*(h-.373)-.33*.025*(.72-h))
    assert.ok(Math.abs(open[j+1]-(191+.048+2.092+dy))<2e-5)
    const u=open[j]-s.x,v=open[j+2]-s.z
    assert.ok(Math.abs(u*s.dx+v*s.dz-awningBulb.x)<.0004)
    assert.ok(Math.abs(v*s.dx-u*s.dz-awningBulb.z)<.0004)
  }
  const grid=new LightGrid()
  grid.reset(x,z);grid.add(open);grid.finish()
  assert.ok(grid.count>300&&grid.dropped===0)
  const a=lights(18.54).length,b=lights(18.93).length
  assert.ok(a<open.length&&a>b&&b>0)
  assert.equal(lights(19.23).length,0)
  assert.equal(lights(5.7).length,0)
  assert.equal(schedule.phase(0,0,12),-1)
})

import {supplier,provisionBag} from '../src/world/design/supply.ts'

test('Cloth deliveries and shopping bags use a continuous grip across distance tiers',()=>{
  for(const lod of [0,3,1]){
    const m=supplier(lod)
    let pattern=0,hand=0
    assert.ok(m.indices.every(v=>12*v<m.data.length))
    assert.ok(m.data.every(Number.isFinite))
    for(let i=0;i<m.data.length;i+=12){
      const kind=m.data[i+8],joint=m.data[i+11]
      if(kind===18){
        assert.equal(joint,9)
        assert.ok(m.data[i+1]>=.52&&m.data[i+1]<=1.99)
        pattern++
      }
      if(kind===12&&joint===9&&Math.abs(m.data[i+1]-1.34)<.155)hand++
    }
    assert.ok(pattern>48&&hand>0)
    assert.ok(m.indices.length/3<(lod===1?550:12000))
  }
  for(const near of [true,false]){
    const m=provisionBag(near)
    assert.ok(m.data.every(Number.isFinite))
    for(let i=0;i<m.data.length;i+=12){
      assert.equal(m.data[i+11],-5)
      assert.ok(m.data[i+1]>.28&&m.data[i+1]<.81)
    }
  }
})
