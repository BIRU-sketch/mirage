import test from 'node:test'
import assert from 'node:assert/strict'
import {walkthrough} from './tour.ts'
import {relief} from '../scripts/world/sample.mjs'
import {aradaOffices} from '../src/world/design/aradaOffices.ts'
import {arada,panHall,adwaDrum,verifyGrades} from '../src/world/venues.ts'
import {panRoom} from '../src/world/design/panAfrican.ts'
import {panLanding,ascent,fanPoint,focus,stairStart,stairEnd,stairInside,stairOutside,upperWalk} from '../src/world/victory.ts'
import {adwa} from '../src/world/design/adwa.ts'
import {drumHall,stepPoint} from '../src/world/design/negarit.ts'

test('Adwa drum hall links the northern landing to both return stairs and the upper gallery',()=>{
  const {fly,stop,lift}=walkthrough(adwaDrum,drumHall,adwa(relief))
  lift()
  const eye=1.495
  for(const s of [-1,1]){
    fly([3.019*s,37.571,eye-2.945],[3.019*s,29.181,eye],[3.019*s,16,eye],[3.019*s,3.114,eye])
    const path:[number,number,number][]=[]
    for(let j=-1;j<=64;j++){
      const t=j/62,a=s*(stairEnd+(stairStart-stairEnd)*t)
      path.push([...stepPoint((stairInside+stairOutside)*.5,a),eye+upperWalk*Math.max(0,Math.min(1,t))])
    }
    fly(...path,[s*6.186,-10.091,eye+upperWalk],[0,-11.114,eye+upperWalk])
    stop([s*8.044,0,1.517],[s*11.173,0,1.517])
  }
  fly([0,-28.429,eye-.61],[0,-26.1,eye],[0,-4.287,eye])
  fly([0,4.715,eye],[0,4.715,10.503])
  stop([0,4.715,10.503],[0,4.715,15.468])
  stop([0,4.715,eye],[0,0,eye])
  stop([0,4.715,eye],[0,4.715,-3])
  for(const v of [adwaDrum,panHall,arada]){
    const row=verifyGrades(relief).find(p=>p.key===v.key)!
    assert.ok(row.pad>.24,row.key+' grade '+row.pad)
  }
})

test('Adwa auditorium distributes 2,214 chairs around a common centre and keeps both radial aisles open',()=>{
  const rows=panHall.seating!.rows
  const n=[0,0]
  for(const r of rows){
    const [x,z]=fanPoint(r.radius!,-r.a)
    assert.ok(Math.abs(r.x-x)<.001&&Math.abs(r.z-z)<.001)
    assert.ok(r.pitch>.559&&r.pitch<.671)
    n[r.y<5?0:1]+=r.n
  }
  assert.deepEqual(n,[1514,700])
  const {lift,stairs,fly,stop}=walkthrough(panHall,panRoom,adwa(relief))
  lift();stairs()
  const y=1.581
  for(const g of panHall.entries){
    const d=g.z?1:-1
    fly([g.x,g.z+2.792*d,y],[g.x,g.z-3.159*d,y])
  }
  for(const s of [-1,1]){
    fly([10.037*s,-2.452,y],[10.037*s,10.581,y],[1.042*s,10.53,y+1.059])
    fly([0,13.937,y+.317],[0,focus+62.815,y+ascent(0,27)],[0,focus+70.613,y],[0,focus+79.3,y])
  }
  fly([0,focus+73.411,y+panLanding],[0,focus+68.435,y+panLanding],[0,focus+59.007,ascent(1,0)+y])
  stop([0,30,2.97],[0,30,-1])
  stop([0,30,9],[0,30,17.1])
})

test('The four Piassa arcade doors, two setbacks and all fifteen Arada landings are connected',()=>{
  const {fly,lift,stairs,stop}=walkthrough(arada,aradaOffices,adwa(relief))
  assert.equal(arada.levels.length,15)
  lift()
  stairs()
  for(const x of [-2.23,2.23])fly([x,16.381,.841],[x,13.329,1.6],[x,-13.324,1.6],[x,-15.997,.931])
  stop([7.651,9.884,1.359],[7.651,14.388,1.359])
  const y=arada.levels.at(-1)!+1.457
  fly([9.7,-.768,y],[9.1,2.671,y],[2.041,2.761,y],[2.041,-2.143,y],[0,-5.932,y])
  stop([0,1.438,y],[0,-.956,y])
  stop([0,-5.932,y],[0,-9.314,y])
})
