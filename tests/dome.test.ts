import {strict as assert} from 'node:assert'
import test from 'node:test'
import {cinema,interiorAt,verifyGrades} from '../src/world/venues.ts'
import {domeTheatre} from '../src/world/design/scienceCampus.ts'
import {domeHouse} from '../src/world/design/spaceTheatre.ts'
import {orrery,domeY} from '../src/world/sciencePark.ts'
import {domeRise,domeStep} from '../src/world/observatory.ts'
import {walkthrough} from './tour.ts'
import {relief} from '../scripts/world/sample.mjs'

test('The planetarium is a truncated spherical room with 214 staggered places',()=>{
  assert.equal(cinema.seating!.rows.reduce((n,r)=>n+r.n,0),214)
  assert.ok(verifyGrades(relief).find(row=>row.key==='planetarium')!.pad>.43)
  const [x,z]=orrery.at(14,1)
  assert.equal(interiorAt(x,domeY+6,z),cinema)
  assert.equal(interiorAt(x,domeY+18,z),undefined)
  assert.equal(interiorAt(orrery.x,domeY+21,orrery.z),cinema)
})

test('Dome gate, foyer, lift and stepped centre aisle are open. Seats and screen are solid',()=>{
  const {fly,stop,lift,stairs}=walkthrough(cinema,domeHouse,domeTheatre,[orrery.x,domeY,orrery.z,orrery.a])
  lift()
  stairs()
  const top=domeRise+1.534
  fly([0,23.143,1.549],[0,14.947,1.549],[0,14.045,1.534],[0,7.26,top],
      [0,5.473,top],[0,-5.837,domeStep(0)+1.534],[0,-8.448,1.527],[0,-8.448,14.661])
  fly([0,14.833,1.486],[-4.564,13.337,1.462],[-7.176,10.333,1.482],[-7.176,8.623,1.472])
  fly([0,6.663,top],[-7.743,6.663,top],[-7.743,8.623,top])
  stop([0,0,6.556],[0,0,30])
  stop([1.571,1.231,7.473],[1.571,1.231,.3])
  stop([2.687,13.493,1.572],[2.687,20.711,1.516])
})
