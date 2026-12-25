import assert from 'node:assert/strict'
import test from 'node:test'
import {Vector3,Mesh,ShaderMaterial,BufferGeometry} from 'three'
import {walkthrough} from './tour.ts'
import {relief} from '../scripts/world/sample.mjs'
import {international as port} from '../src/world/venues.ts'
import {bole,terminal} from '../src/world/design/aviation.ts'
import {terminalInterior} from '../src/world/design/concourse.ts'
import {Airspace} from '../src/flight/airspace.ts'
import {deck,beltLength,baggageAt,baggageZ,belts,terminalFrame} from '../src/world/terminalPlan.ts'
import {luggage} from '../src/render/baggage.ts'
import {random} from '../src/world/movement.ts'

test('Terminal 2 has two entrances from the court and four from the upper roadway, all connected to the gates',()=>{
  const {fly,stop,lift,stairs}=walkthrough(port,terminalInterior,terminal(relief),[bole.x,bole.y,bole.z,terminalFrame.a])
  const h=deck+1.611
  assert.equal(port.seating.rows.reduce((n,row)=>n+row.n,0),896)
  for(const s of [-1,1]){
    fly([s*28.8,-71,1.736],[s*28.8,-53.86,1.736],[s*8,-53.86,1.736],[s*8,-11.072,1.736],[s*2.421,8.963,1.473],
        [s*2.421,21.693,deck+1.473],[s*2.421,27.617,h],[s*2.421,49.19,h])
    for(const x of [9.6,48]){
      fly([s*x,-72,h],[s*x,-53.939,h],[s*35.41,-53.939,h],[s*35.41,-9.511,h],[s*11.253,-9.511,h],
          [s*11.253,24.171,h],[s*5.133,24.171,h],[s*5.133,54.269,h])
    }
    stop([s*12.732,33.074,deck+.58],[s*12.732,36.918,deck+.58])
    stop([s*29,12.332,.524],[s*29,17.922,.524])
  }
  stop([1,54.821,h],[1,64,h])
  stop([4.002,-25.812,deck+.617],[4.002,-17.611,deck+.617])
  lift()
  stairs()
})

test('Luggage maintains speed as the path closes and leaves no solid hulls when the room unloads',()=>{
  for(let d=-1;d<beltLength+1;d+=.0417){
    const a=baggageAt(d),b=baggageAt(d+.01),c=baggageAt(d+beltLength)
    assert.ok(Math.abs(Math.hypot(a.x-b.x,a.z-b.z)-.01)<.00001)
    assert.ok(Math.hypot(a.x-c.x,a.z-c.z)<.00001)
  }
  const space=new Airspace()
  const root=new Mesh(new BufferGeometry(),new ShaderMaterial())
  const runtime=luggage(root,port,space)
  const hit=(t:number)=>{
    const offset=.61*random(187)*beltLength/18+t*.457
    const {x:u,z:v}=baggageAt(offset)
    const [x,z]=terminalFrame.at(belts[0]+u,baggageZ+v)
    const end=new Vector3(x,port.base+.978,z)
    space.move(new Vector3(x,port.base+1.977,z),end,new Vector3(0,-.5,0))
    return space.contacts>0
  }
  assert.ok(hit(0))
  runtime.update(25.76)
  assert.ok(hit(25.76))
  runtime.dispose()
  assert.equal(root.children.length,0)
  assert.ok(!hit(25.76))
})

import {sightAcrossFloor} from '../src/world/roomSight.ts'
test('Adjacent-floor visibility retains the view through each vertical opening',()=>{
  function point(u:number,v:number,h:number){
    const [x,z]=terminalFrame.at(u,v)
    return {x,y:port.base+h,z}
  }
  for(const [x,z] of [[-16.981,-34.998],[16.981,-35.227],[0,14.214]]){
    const a=point(x+10,z,deck+1.586)
    const b=point(x-10,z,deck-1.856)
    assert.ok(sightAcrossFloor(port,0,a)(b.x,b.y,b.z,.067,.068))
    assert.ok(sightAcrossFloor(port,1,b)(a.x,a.y,a.z,.067,.068))
  }
  const p=point(-62,9,deck+1.656),q=point(-66,31,1.707)
  assert.equal(sightAcrossFloor(port,1,p),undefined)
  assert.ok(!sightAcrossFloor(port,0,p)(q.x,q.y,q.z,.586,.988))
})
