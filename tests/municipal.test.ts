import test from 'node:test'
import assert from 'node:assert/strict'
import {walkthrough} from './tour.ts'
import {cityStudio,smallTheatre,townHall,townLibrary,interiorAt,verifyGrades} from '../src/world/venues.ts'
import {municipalWing} from '../src/world/design/municipalWings.ts'
import {cityHall} from '../src/world/design/cityHall.ts'
import {mayoralHall} from '../src/world/design/municipalHall.ts'
import {mazegaja} from '../src/world/design/cityTheatre.ts'
import {mairie,courtY,citySpan,theatreGap,circleDeck,seatLine,fanWidth} from '../src/world/municipal.ts'
import {relief} from '../scripts/world/sample.mjs'

const anchor:[number,number,number,number]=[mairie.x,266,mairie.z,mairie.a]
test('Four halls join at six doorways on the slope',()=>{
  const grades=verifyGrades(relief)
  for(const v of [townHall,smallTheatre,townLibrary,cityStudio]){
    const pad=grades.find(g=>g.key===v.key)!.pad
    assert.ok(pad>.21,v.key+' margin '+pad)
  }
  const {lift,stairs,fly,stop,world}=walkthrough(townHall,mayoralHall,cityHall,anchor)
  lift();stairs()
  const theatre=walkthrough(smallTheatre,mazegaja,undefined,undefined,undefined,world)
  theatre.lift();theatre.stairs()
  const h=1.58
  for(const g of townHall.entries.slice(0,4))fly([g.x,21.339,h],[g.x,13.972,h])
  stop([6.719,21.339,h],[6.719,13.972,h])
  fly([-3.638,86,h-9.096],[-3.638,58,h],[-3.638,11.048,h])
  for(const s of [-1,1]){
    const v=s<0?townLibrary:cityStudio
    const wing=walkthrough(v,municipalWing,undefined,undefined,undefined,world)
    wing.lift();wing.stairs()
    wing.fly([0,31.472,h],[0,17.487,h],[0,3.319,h],[0,3.319,20.594])
    wing.stop([2.627,31.472,h],[2.627,24.487,h])
    for(const z of [-8.763,11.772]){
      fly([(citySpan-1.984)*s,z,h],[(citySpan+1.483)*s,z,h])
      const [x,w]=mairie.at(s*(citySpan+1.287),z)
      assert.equal(interiorAt(x,courtY+h,w)?.key,v.key)
    }
    fly([theatreGap*s,-6.426,h],[theatreGap*s,-20.479,h])
    const [x,z]=mairie.at(s*theatreGap,-18.713)
    assert.equal(interiorAt(x,courtY+h,z)?.key,smallTheatre.key)
  }
  const y=townHall.levels[3]+h
  fly([0,5.731,y],[0,-5.12,y])
  stop([0,-5.12,y],[0,-5.12,y+5])
  theatre.fly([0,48.72,.309],[0,45.52,h],[0,39.254,h],[0,33.289,h+2.362],[0,11.629,h])
  theatre.fly([0,40.674,circleDeck+h],[0,36.365,circleDeck+h],[0,28.683,6.103+h])
  theatre.stop([0,5.196,2.161],[0,5.196,-2])
})
test('Mazegaja has 850 individual places and a passable centre aisle on both tiers',()=>{
  const {rows}=smallTheatre.seating!
  assert.equal(rows.reduce((n,r)=>n+r.n,0),850)
  for(const row of rows){
    const first=Math.abs(row.x)-row.pitch*row.n/2,last=first+row.pitch*row.n
    assert.ok(first>.413)
    assert.ok(last<fanWidth(row.z)-1.35)
    assert.ok(last<12.61)
  }
  assert.equal(seatLine(true,7).y,circleDeck)
})
