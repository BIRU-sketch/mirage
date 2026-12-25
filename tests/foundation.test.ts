import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {normalize,defaults} from '../src/flight/settings.ts'
import {Relief,toWorld,toGeo,inside,wrap,EXTENT} from '../src/world/geo.ts'
import {keyAt,positionAlong,Network,Way} from '../src/world/network.ts'
import {bundleId,cellId,fromCell} from '../src/world/packets.ts'
import {Gazetteer} from '../src/world/gazetteer.ts'
import {RailService} from '../src/world/transit.ts'
import {schedule} from '../src/world/movement.ts'

function load(name:string){return readFileSync('public/world/'+name)}
const transit=JSON.parse(load('transit.json').toString())
const plain=(bytes:Buffer)=>new Uint8Array(bytes).buffer

test('World coordinates round-trip and preserve east and north orientation',()=>{
  for(const [lat,lon] of [[9.007,38.767],[8.917,38.747],[9.106,38.72],[8.98,38.76]]){
    const p=toWorld(lat,lon),g=toGeo(p.x,p.z)
    assert.ok(Math.abs(g.lat-lat)+Math.abs(g.lon-lon)<1e-10)
  }
  assert.ok(toWorld(9,38.77).x>0&&toWorld(9,38.77).z<0)
  assert.equal(wrap(-361,360),359)
  assert.ok(inside(1,1,[[0,0],[0,3],[2,2],[2,0]]))
})
test('Every street cell belongs to exactly one streaming bundle',()=>{
  const seen=new Set()
  for(let b=0;b<400;b++)for(let i=0;i<16;i++){
    const key=cellId(b,i)
    const [x,z]=fromCell(key)
    assert.equal(keyAt(x+.01,z+.01),key)
    assert.equal(bundleId(key),b)
    seen.add(key)
  }
  assert.equal(seen.size,6400)
  assert.equal(keyAt(-EXTENT,-EXTENT),0)
  assert.equal(keyAt(EXTENT,EXTENT),6399)
})
test('Terrain follows both triangles of the NW to SE diagonal',()=>{
  const h=new Uint16Array(1537*1537)
  const k=768*1537+768
  h.fill(12000)
  h[k+1]+=200;h[k+1537]+=400;h[k+1538]+=240
  const t=new Relief(h.buffer)
  assert.equal(t.at(24,8),8)
  assert.equal(t.at(8,24),13)
  assert.equal(t.at(16,16),6)
  assert.ok(Number.isFinite(t.at(90000,-90000)))
  assert.throws(()=>new Relief(new ArrayBuffer(16)))
})
test('The shipped relief rises to the north and covers Bole',()=>{
  const t=new Relief(plain(gunzipSync(load('relief.bin.gz'))))
  const downtown=t.at(140,-3380)
  assert.ok(t.at(265,-11792)>downtown+280)
  assert.ok(t.at(3960,-200)<downtown+42)
  assert.ok(downtown>90&&downtown<290)
})
test('Stored preferences are bounded, type checked and resettable',()=>{
  assert.deepEqual(normalize({}),defaults)
  const s=normalize({preset:'high',volume:99,lens:NaN,resolution:-1,detail:Infinity,bank:false})
  assert.equal(s.volume,1)
  assert.equal(s.lens,defaults.lens)
  assert.equal(s.bank,false)
  assert.equal(s.resolution,40)
  assert.equal(s.detail,1.1)
  assert.equal(normalize({preset:'constructor' as never}).preset,'balanced')
})
test('Bilingual location search, coordinates, districts and stations',()=>{
  const gaz=new Gazetteer(JSON.parse(load('districts.json').toString()),JSON.parse(gunzipSync(load('index.json.gz')).toString()),transit.stops)
  assert.equal(gaz.districts.length,11)
  assert.equal(gaz.search('CBE')[0].name,'Commercial Bank of Ethiopia')
  assert.equal(gaz.search('መርካቶ')[0].name,'Merkato')
  assert.equal(gaz.search('9.0138° N  38.751° E')[0].type,'pin')
  assert.equal(gaz.search('0, 0').length,0)
  assert.equal(gaz.search('menelik ii square')[0].type,'heritage')
  assert.equal(gaz.search('menelik station')[0].type,'station')
  assert.equal(gaz.district({x:140,z:-3380})?.name,'Kirkos')
})
test('Four train directions decelerate to actual stations without reversing',()=>{
  assert.equal(transit.paths.length,4)
  assert.ok(transit.stops.length>32)
  for(let index=0;index<4;index++){
    const service=new RailService(transit,index)
    assert.ok(service.line.length>15500)
    assert.ok(service.at(-1)===null&&service.at(service.duration+1)===null)
    for(const a of service.segments){
      assert.equal(service.at(a.depart-4),a.start)
      assert.ok(Math.abs(service.at(a.arrive)!-a.end)<1e-6)
      assert.ok(service.at(a.depart+.1)!-a.start<.011)
      assert.ok(a.fast<=18.2)
    }
    let previous=0
    for(let t=0;t<service.duration;t+=.3){
      const d=service.at(t)!
      assert.ok(d>=previous-1e-4&&d<service.line.length)
      previous=d
    }
  }
})
test('Simulated lanes walk the packed street geometry in metres',()=>{
  const network=new Network(plain(gunzipSync(load('streets.bin.gz'))))
  assert.ok(network.routes.length>60000)
  const found=network.closest(-688,-3522,15,Way.Tram,Way.Tram)
  assert.ok(found)
  const mid=positionAlong(found.route,found.d)
  assert.ok(Math.hypot(mid.x-found.x,mid.z-found.z)<.01)
  const other=positionAlong(found.route,found.d,2.6)
  assert.ok(Math.abs(Math.hypot(mid.x-other.x,mid.z-other.z)-2.6)<.02)
  const list=JSON.parse(gunzipSync(load('flows.json.gz')).toString()) as number[][]
  assert.ok(list.length>17000)
  let usable=0
  list.forEach((path,i)=>{
    for(const n of path)assert.ok(n!==0&&Math.abs(n)<=network.routes.length)
    const flow=schedule(network.routes,path,i+1)
    if(!flow)return
    assert.ok(flow.gap>0&&flow.speed>0&&flow.vehicles>=1)
    usable++
  })
  assert.ok(usable>10000)
})
