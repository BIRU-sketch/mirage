import assert from 'node:assert/strict'
import test from 'node:test'
import {walkthrough} from './tour.ts'
import {assembly} from '../src/world/venues.ts'
import {hallSteps} from '../src/world/design/hallSteps.ts'
import {hall,level} from '../src/world/africaHall.ts'
import {plenary,observers} from '../src/world/delegations.ts'
import {assemblyInterior} from '../src/world/design/assembly.ts'
import {africaHall} from '../src/world/design/africaHall.ts'

test('Africa Hall has 270 places at floor level and 188 in the gallery and court',()=>{
  const seats=assembly.seating!.rows
  assert.equal(seats.reduce((n,r)=>n+(r.y<observers?r.n:0),0),270)
  assert.equal(seats.reduce((n,r)=>n+(r.y>=observers?r.n:0),0),188)
  const w=assembly.window!
  assert.ok(Math.abs(w.w*w.h-150)<5)
})

test('Approach Africa Hall from the terrace and fly to the dais, observers’ gallery and stained glass',()=>{
  const {fly,stop,lift,stairs}=walkthrough(assembly,assemblyInterior,africaHall,[hall.x,level,hall.z,hall.a])
  const p=plenary+1.581,g=observers+1.462
  for(const s of [-1,1]){
    const u=s===1?16.853:-16.482
    fly([1.087*s,26.7,1.461],[1.087*s,12.35,1.461],[u,12.35,1.461],[u,9.217,1.461])
    fly([u,11.893,p],[0,11.893,p],[7.871*s,11.893,p],[7.871*s,8.137,p],
        [10.128*s,7.137,p],[10.128*s,2.316,p],[0,2.316,p],[0,-5.722,p])
  }
  fly([-16.482,-.97,p],[-14.211,-.97,p],[-14.211,2.344,p],[-6.112,2.344,p])
  fly([16.853,9.587,g],[18.852,9.587,g],[18.852,-2.53,g],[13.521,-2.53,g+.424],[9.663,-2.53,g+.424])
  stop([0,11.434,p],[0,16.968,p])
  stop([0,3.652,p],[0,8.923,p])
  stop([0,-3.48,plenary+.451],[0,-10.219,plenary+.451])
  stop([0,-5.43,p],[0,-5.43,2.587])
  stop([0,-3.48,plenary+5],[0,-3.48,18.412])
  lift()
  stairs()
})

import {commission} from '../src/world/venues.ts'
import {eca,upper,officeY,marbleY,colonnade} from '../src/world/commission.ts'
import {secretariat} from '../src/world/design/africaHall.ts'
import {secretariatInterior} from '../src/world/design/secretariat.ts'
import {framework,cutEntrances} from '../src/world/design/access.ts'
import {Fabric} from '../src/world/design/fabric.ts'
import {verifyGrades} from '../src/world/venues.ts'
import {relief} from '../scripts/world/sample.mjs'
import {sightAcrossFloor} from '../src/world/roomSight.ts'

test('Conference visitors on opposite sides of the concrete plate are occluded except at the landings',()=>{
  const point=(u:number,y:number,v:number)=>{
    const [x,z]=hall.at(u,v)
    return {x,y:y+assembly.base,z}
  }
  function visible(x:number,z:number){
    const sight=sightAcrossFloor(assembly,0,point(x,1.61,z))!
    const p=point(x,plenary+.674,z)
    return sight(p.x,p.y,p.z,.61,.68)
  }
  assert.equal(visible(0,1.38),false)
  assert.equal(visible(assembly.stair!.x,assembly.stair!.z),true)
  assert.equal(visible(assembly.car!.x,assembly.car!.z),true)
})

test('The Secretariat lobby, upper wings, lift, stairs and bridge connect without resetting the camera',()=>{
  assert.ok(verifyGrades(relief).find(g=>g.key==='secretariat')!.pad>0)
  const {fly,insert,stop,stairs,lift}=walkthrough(commission,secretariatInterior,secretariat,[eca.x,officeY,eca.z,eca.a],[0,1,8])
  lift()
  stairs()
  const grounds:[Fabric,Fabric,Fabric]=[new Fabric(),new Fabric(),new Fabric()]
  hallSteps(relief)(...grounds)
  for(const m of grounds)insert(m.place(hall.x,level,hall.z,hall.a))
  fly([4.309,22.475,1.652],[4.309,19.74,1.653],[4.309,15.064,1.611],[4.309,9.227,1.611],
      [4.309,3.612,1.611],[8.572,3.612,1.611],[8.572,-2.779,1.47])
  fly([-8.684,5.448,1.71],[2.313,5.448,1.71],[3.97,2.392,1.71],[11.444,2.392,1.71],
       [54.647,2.392,1.71])
  stop([2.516,10.537,1.612],[.682,14.215,1.612])
  // Include the neighbouring building and its real skin on the same BVH list.
  const exterior:[Fabric,Fabric,Fabric]=[new Fabric(),new Fabric(),new Fabric()]
  africaHall(...exterior)
  for(const part of exterior){
    part.place(hall.x,level,hall.z,hall.a)
    cutEntrances(assembly.site,part)
    insert(part)
  }
  const frame=new Fabric()
  framework(frame,assembly)
  assemblyInterior(frame,assembly)
  insert(frame.place(hall.x,assembly.base,hall.z,hall.a))
  const {exitX:u,low,z0,z1,high,rise}=colonnade
  const p=upper+1.542,q=p+rise
  fly([8.572,-2.757,p],[8.572,2.141,p],[u,2.141,p],[u,12,p],[u,z0-low+12.586,p],[u,z1-low+12.586,q],
      [u,high-low+12.586,q],[u,27.596,q],[-12.338,27.596,q],[-12.338,47.29,q])
  assert.ok(Math.abs(q+marbleY-assembly.base-plenary-1.542)<1e-7)
})
