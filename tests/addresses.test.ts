import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {Entrances} from '../src/flight/entrances.ts'
import {relief} from '../scripts/world/sample.mjs'
import type {Address} from '../src/world/business.ts'
import {scenes} from '../src/world/scenes.ts'
import {homeStyle,homeSeed,styleCount} from '../src/world/design/homeStyle.ts'
import {apartment} from '../src/world/apartment.ts'

const doors=new Entrances(relief)
test('Public street poses acquire the exact intended door, including secondary entrances',()=>{
  assert.ok(doors.gates.length>=135)
  for(const g of doors.gates){
    const p=doors.pose(g)
    assert.ok([p.x,p.y,p.z,p.heading,p.pitch].every(Number.isFinite))
    doors.update(p,'',p.heading)
    assert.ok(doors.crossing===g,g.key+' approached '+doors.crossing?.key)
    doors.update(p,g.label,p.heading)
    assert.equal(doors.nearest,undefined)
  }
})
test('Every tower gate photo resolves to the corresponding fly-in entrance',()=>{
  const ids:Record<string,string>={cbe:'headquarters',conference:'cbe-centre',galleria:'cbe-galleria'}
  const gates=scenes.filter(s=>s.id.endsWith('-gate'))
  assert.ok(gates.length>=26)
  for(const {place,id} of gates){
    const tag=id.slice(0,-5)
    assert.equal(doors.forPlace(place)?.key,ids[tag]??tag,id)
  }
  const dashen=scenes.find(s=>s.id==='dashen')!.place
  assert.equal(doors.forPlace(dashen)?.key,'dashen')
  const [x,z,,yaw]=dashen.view!
  const phi=Math.atan2(dashen.x-x,z-dashen.z)
  assert.ok(Math.cos(phi-yaw*Math.PI/180)>.994)
})
test('Premise visits keep their own IDs even if a tower has a related name',()=>{
  const list:Address[]=JSON.parse(gunzipSync(readFileSync('public/world/directory.json.gz')).toString())
  const directory=new Map(list.map(v=>[v.id,v]))
  assert.equal(directory.size,list.length)
  assert.ok(list.filter(v=>v.use==='bank').length>=500)
  for(const {place,id} of scenes){
    if(!place.visit)continue
    assert.equal(doors.forPlace(place),undefined,id)
    const row=directory.get(place.visit.id)
    if(!row){assert.equal(place.type,'area',id);continue}
    assert.ok(Math.hypot(row.view[0]-place.visit.view[0],row.view[1]-place.visit.view[1])<.21,id)
  }
})
test('Paint and layout remain stable on a revisit and vary across floor plates',()=>{
  const palettes=new Set<number>(),schemes=new Set<string>(),sofas=new Set<number>()
  for(let j=0;j<300;j++){
    const seed=homeSeed({x:1733.162,z:-3781.742,seed:332},j)
    const s=homeStyle(seed),t=homeStyle(seed)
    assert.deepEqual([s.name,s.colour,s.couch,s.floor],[t.name,t.colour,t.couch,t.floor])
    palettes.add(s.palette)
    sofas.add(s.sofa)
    const w=2.7+j%19
    const p=apartment({left:-w*.5,right:w*.5,depth:2.411+j%13},seed)
    assert.ok(p.rooms.length)
    for(const r of p.rooms)assert.ok(r.z+r.d/2<=-p.hall+.00001)
    schemes.add(p.type)
  }
  assert.equal(palettes.size,styleCount)
  assert.ok(palettes.size>=12)
  assert.ok(sofas.size>=4)
  assert.ok(schemes.size>=6)
})
