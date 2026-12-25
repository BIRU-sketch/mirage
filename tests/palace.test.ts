import test from 'node:test'
import assert from 'node:assert/strict'
import {walkthrough} from './tour.ts'
import {estate,interiorAt} from '../src/world/venues.ts'
import {court,plinth} from '../src/world/jubilee.ts'
import {ceremonial,apartments,south,north,terraceDoor} from '../src/world/centenary.ts'
import {palace} from '../src/world/design/jubilee.ts'
import {palaceInterior} from '../src/world/design/palaceInterior.ts'
import {relief} from '../scripts/world/sample.mjs'

test('National Palace respects the exposed lower gallery and both one-storey returns',()=>{
  for(const [x,z,level,yes] of [[55,-27,0,1],[-42,7,0,0],[-89,2,1,1],[-89,2,2,0],[77,3,1,1],[77,3,2,0],[-33,.4,2,1]]){
    const [u,v]=estate.frame.at(x,z)
    assert.equal(interiorAt(u,estate.base+estate.levels[level]+.8,v)===estate,!!yes)
  }
})

test('Both porticoes, Palace Museum, state rooms and apartments form one continuous visit',()=>{
  const {fly,stop,lift,stairs}=walkthrough(estate,palaceInterior,palace(relief),[court[0],plinth,court[1],estate.frame.a])
  const g=ceremonial+1.562,t=apartments+1.562
  lift()
  stairs()
  for(const x of [north,south]){
    fly([x,24.124,g],[x,10.413,g],[x+2.373,10.413,g],[x+2.373,6.08,g],[x+3.754,4.315,g])
    stop([x+2.437,9.983,g],[x+2.437,15,g])
    stop([x,8.353,g+.34],[x,8.353,ceremonial-.12])
  }
  // Check movement past the stair standards, through the banqueting
  // hall, and around the roped exhibits in the museum wing.
  fly([-97.221,4.137,g],[-32.532,4.137,g],[-25.74,4.137,g],[25.74,4.137,g],
      [54.391,4.137,g],[56.02,2.828,g],[56.02,-7.931,g],[58.007,-11.788,g],
      [58.007,-18.431,g],[66.474,-19.721,g],[66.474,-24.826,g])
  fly([-59.945,4.217,g],[-59.945,8.473,g],[-65.593,8.473,g])
  fly([-44.532,4.217,g],[-44.532,10.977,g])
  stop([-63.71,9.551,g],[-73.291,9.551,g])
  stop([0,4.13,g],[0,6.92,ceremonial+.642])
  for(const s of [-1,1]){
    const u=south+s*3.645
    fly([south,4.313,g],[south,2.954,g],[south,-5.294,g+3.56],[south,-6.799,g+3.56],
        [u,-6.799,g+3.56],[u,-5.294,g+3.56],[u,3.11,t],[u,5.638,t])
  }
  fly([south-3.645,5.638,t],[-32.614,3.698,t],[-57.39,3.698,t],[-57.39,11.16,t],[-54.01,11.16,t])
  fly([south,6.292,t],[16.693,6.292,t],[18.169,4.813,t],[33.197,4.813,t],[34.528,6.292,t],[55.789,6.292,t],[55.789,-16.13,t],[66.474,-17.811,t],[66.474,-24.829,t])
  fly([terraceDoor,-36.019,1.264],[terraceDoor,-31.561,1.358],[terraceDoor,-20.595,1.358],
      [65.737,-21.475,1.358],[66.474,-24.436,1.358])
})
