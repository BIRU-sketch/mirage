import test from 'node:test'
import assert from 'node:assert/strict'
import {walkthrough} from './tour.ts'
import {mandela,auFoyer,auCommission,auWing,auArchive,verifyGrades,interiorAt} from '../src/world/venues.ts'
import {archiveInterior} from '../src/world/design/memoryHouse.ts'
import {oldCommission} from '../src/world/design/archives.ts'
import {meetingRooms} from '../src/world/design/summitWing.ts'
import {auOffice} from '../src/world/design/unionTower.ts'
import {auGallery} from '../src/world/design/unionFoyer.ts'
import {auDome,auPortico,auTower,auWing as wingFacade} from '../src/world/design/union.ts'
import {forecourt} from '../src/world/design/unionGarden.ts'
import {mandelaInterior} from '../src/world/design/summitChamber.ts'
import {congress,congressY,mandelaRise,crossing,rotundaR} from '../src/world/unionCampus.ts'
import {ringLandings,tierSpecs} from '../src/world/summit.ts'
import {radial} from '../src/world/design/radial.ts'
import {seatAt} from '../src/world/auditorium.ts'
import {relief} from '../scripts/world/sample.mjs'

const anchor:[number,number,number,number]=[congress.x,congressY,congress.z,congress.a]
test('The circular rows reproduce the published 1,040 + 679 + 786 places',()=>{
  const rows=mandela.seating!.rows
  const counts=[0,0,0]
  for(const r of rows){
    counts[r.y<5?0:r.y<10?1:2]+=r.n
    assert.ok(r.pitch>.63&&r.pitch<.88)
    for(let j=0;j<r.n;j++){
      const {x,z,a}=seatAt(congress,r,j)
      assert.ok(Math.abs(Math.hypot(x-congress.x,z-congress.z)-r.radius!)<.001)
      assert.ok(Math.abs(congress.x-x-Math.sin(a)*r.radius!)<.001)
      assert.ok(Math.abs(congress.z-z+Math.cos(a)*r.radius!)<.001)
    }
  }
  assert.deepEqual(counts,[1040,679,786])
  assert.deepEqual(tierSpecs.map(t=>t.n),counts)
})

test('AU venue perimeters, lift/stair holes and curved aisles remain clear',()=>{
  for(const site of [mandela,auFoyer,auCommission,auWing,auArchive]){
    assert.ok(verifyGrades(relief).find(row=>row.key===site.key)!.pad>.24)
  }
  const {lift,stairs,fly,stop}=walkthrough(mandela,mandelaInterior,auDome,anchor)
  lift()
  stairs()
  for(const y of ringLandings)fly([24.01,0,y+1.511],[27.56,0,y+1.511])
  for(let i=0;i<3;i++){
    const h=ringLandings[i],y=h+(i===0?2.388:1.152)
    const r=i===0?23.817:23.434
    fly([0,r,y],[0,i?16.486:6.789,y-(i===0?.836:i===1?1.613:2.184)])
    stop([0,26,h+1.3],[0,26,h-1])
  }
  fly([0,8,2.75],[0,0,2.61],[0,0,22.309])
  stop([0,0,22.309],[0,0,28])
  stop([0,28,2],[0,32,2])
})

test('Paved forecourt to the foyer, up the six steps and through both hall entries',()=>{
  const tour=walkthrough(auFoyer,auGallery,(...layers)=>{
    auPortico(...layers);forecourt(relief)(...layers)
  },anchor)
  const {fly,stop,world}=tour
  walkthrough(mandela,mandelaInterior,auDome,anchor,[0],world)
  const h=1.521
  for(const x of [0,-4.663,4.663])fly([x,52,.825],[x,43.632,.825],[x,41.55,h],[x,34.963,h])
  stop([0,35.347,h],[0,29.415,h])
  for(const s of [-1,1]){
    const a=crossing*s
    const p=(r:number,y=h+mandelaRise):[number,number,number]=>[...radial(r,a),y]
    fly([0,34.963,h],p(35.423,h),p(34.221,h),p(31.677),p(26.224))
    for(const [d,v] of [[1,auFoyer],[-1,mandela]] as const){
      const [x,z]=congress.at(...radial(rotundaR+d,a))
      assert.equal(interiorAt(x,congressY+h+mandelaRise,z)?.key,v.key)
    }
  }
  fly([-74.381,16.494,h],[-67,16.494,h])
  stop([-74.381,20,h],[-67,20,h])
})

test('Commission Tower joins the portico across frames and serves all 20 landings',()=>{
  const {world,fly}=walkthrough(auFoyer,auGallery,auPortico,anchor)
  const f=auCommission.frame
  const route=walkthrough(auCommission,auOffice,auTower,[f.x,auCommission.base,f.z,f.a],undefined,world)
  route.lift()
  route.stairs()
  assert.equal(auCommission.levels.length,20)
  const g=auFoyer.entries[3]
  const p=(d:number):[number,number,number]=>[g.x-d*Math.sin(g.a!),g.z+d*Math.cos(g.a!),1.68]
  fly(p(-5.649),p(4.087))
  const end=p(4.087)
  const [x,z]=congress.at(end[0],end[1])
  route.fly([f.u(x,z),f.v(x,z),end[2]],[-12.4,4.997,1.68],[-5.011,4.753,1.68],[11.462,2.611,1.68],[11.462,-1.913,1.68])
})

test('The ground-floor meeting gallery opens to both the foyer and the west steps',()=>{
  const {world,fly}=walkthrough(auFoyer,auGallery,auPortico,anchor)
  const wing=walkthrough(auWing,meetingRooms,wingFacade,anchor,undefined,world)
  wing.lift()
  wing.stairs()
  const h=1.571
  fly([-47.251,4.778,h],[-47.251,-2.202,h],[-42.334,-2.202,h],[-42.334,-7.065,h],[-40.891,-7.062,h])
  fly([0,-71.291,h],[0,-57.109,h],[0,-42.375,h],[0,-38,h])
  for(const y of auWing.levels){
    const point=(a:number):[number,number,number]=>[...radial(42.475,a),h+y]
    for(let i=0;i<80;i++)fly(point(1.889+i*.034),point(1.889+(i+1)*.034))
  }
})

test('Five-floor archive lift, stair, recordings gallery and reading-room doors',()=>{
  const {frame:f,base}=auArchive
  const {fly,stairs,lift,stop}=walkthrough(auArchive,archiveInterior,oldCommission,[f.x,base,f.z,f.a])
  stairs()
  lift()
  const h=1.65
  fly([9.72,45.38,h-5.143],[9.72,35.61,h],[9.72,19.42,h])
  fly([-48.52,-21.453,h-1.135],[-45.634,-21.453,h],[-38.32,-21.453,h],[7,-21.453,h],[7,2.652,h],[9.407,8.472,h],[13,7.041,h],[13,4.252,h])
  stop([9.722,21.018,h],[9.722,13.957,h])
  stop([24.14,19.519,2.647],[24.14,19.519,.433])
})
