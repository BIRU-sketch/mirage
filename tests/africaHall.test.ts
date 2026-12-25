import test from 'node:test'
import assert from 'node:assert/strict'
import {Relief} from '../src/world/geo.ts'
import {grade} from '../src/world/gardens.ts'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {hall,hallWalks,africaFloor,cascades,flight,level,foot,end,terrace,reservedHall} from '../src/world/africaHall.ts'
import {replaced} from '../src/world/parcels.ts'
import {Fabric} from '../src/world/design/fabric.ts'
import {africaHall,secretariat} from '../src/world/design/africaHall.ts'
import {hallSteps} from '../src/world/design/hallSteps.ts'
import {Way,positionAlong} from '../src/world/network.ts'
import {routeFromPoints} from '../src/world/movement.ts'

const raw=gunzipSync(readFileSync('public/world/relief.bin.gz'))
const terrain=new Relief(raw.buffer.slice(raw.byteOffset,raw.byteOffset+raw.byteLength))
grade(terrain)

test('The stair falls toward the avenue, clear of traffic and neighbouring buildings',()=>{
  for(const [x,z] of [[451.06,-3838.38],[412.72,-3849.56],[499.69,-3834.41]])assert.ok(replaced(x,z))
  for(const [x,z] of [[543,-3821],[380,-3845],[453,-3975]]){
    assert.ok(!replaced(x,z)&&!reservedHall(x,z))
    assert.equal(africaFloor(x,z),-Infinity)
  }
  assert.equal(terrace(end),foot)
  assert.equal(terrace(22),level)
  let previous=level,steps=0
  for(let v=22;v<=end+2;v+=.063){
    const next=terrace(v)
    assert.ok(previous>=next&&next>=foot)
    if(next<previous)steps++
    for(const x of [-8.93,0,8.93]){
      const p=hall.at(x,v)
      assert.ok(Math.abs(x-hall.u(...p))+Math.abs(v-hall.v(...p))<1e-8)
      assert.ok(next>terrain.at(...p))
    }
    previous=next
  }
  assert.equal(steps,flight.stairs*cascades)
})

test('Visitors pass up the stairs on either side of the spillway',()=>{
  for(const path of hallWalks){
    const route=routeFromPoints(path,Way.Path)
    for(let d=0;d<=route.length;d+=.1)for(const offset of [-.376,.376]){
      const {x,z}=positionAlong(route,d,offset)
      const u=hall.u(x,z),v=hall.v(x,z)
      if(v>=flight.start)assert.ok(Math.abs(u)>4.63&&Math.abs(u)<8.687)
      assert.ok(africaFloor(x,z)>terrain.at(x,z))
    }
  }
})

test('The hall, terraces and offices fit their individual draw budgets',()=>{
  for(const draw of [africaHall,secretariat,hallSteps(terrain)]){
    const forms:[Fabric,Fabric,Fabric]=[new Fabric(),new Fabric(),new Fabric()]
    draw(...forms)
    for(const [i,m] of forms.entries()){
      assert.ok(m.indices.length>0)
      assert.ok(m.indices.length<3*[2200,10000,16000][i])
      assert.ok(m.indices.every(x=>x>=0&&x*12<m.data.length))
      assert.ok(m.data.every(Number.isFinite))
      if(draw===secretariat)for(let j=0;j<m.data.length;j+=12){
        if(Math.abs(m.data[j])>20)assert.ok(m.data[j+1]<37.85,'Office trim above roof')
      }
    }
  }
})
