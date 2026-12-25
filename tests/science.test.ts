import test from 'node:test'
import assert from 'node:assert/strict'
import {walkthrough} from './tour.ts'
import {interiorAt,laboratory,landingOf,verifyGrades} from '../src/world/venues.ts'
import {science} from '../src/world/design/scienceCampus.ts'
import {scienceGallery} from '../src/world/design/scienceGallery.ts'
import {disc,rotundaZ,ringY,roofY,galleryY,capY} from '../src/world/sciencePark.ts'
import {suspended,roofExit} from '../src/world/observatory.ts'
import {position,bays,fanBay,globeBay} from '../src/world/labPlan.ts'
import {radial} from '../src/world/design/radial.ts'
import {relief} from '../scripts/world/sample.mjs'

test('Open court, gallery and lantern have different indoor boundaries',()=>{
  assert.ok(verifyGrades(relief).find(r=>r.key==='science')!.pad>.31)
  for(const [u,v,y,inside] of [[0,0,2,0],[0,27,9,0],[0,42,3,1],[0,-62,9,1],[0,-52,13,0],[0,50,13,1],[0,50,capY+.04,0]]){
    const [x,z]=disc.at(u,v)
    assert.equal(interiorAt(x,ringY+y,z),inside?laboratory:undefined)
  }
  assert.equal(landingOf(laboratory,ringY+galleryY+.41),1)
  assert.equal(landingOf(laboratory,ringY+roofY+.41),2)
  for(const [x,y,z,r] of suspended){
    assert.ok(Math.hypot(x,z)+r<10.48)
    assert.ok(y+r<capY-galleryY-.5)
  }
})

test('Continuous drone routes through Science Museum gates, stairs, lift and roof',()=>{
  const {fly,stop,stairs,lift}=walkthrough(laboratory,scienceGallery,science,[disc.x,ringY,disc.z,disc.a])
  const h=1.516,u=galleryY+h,t=roofY+h
  stairs()
  lift()
  fly([0,76,h],[0,63,h],[0,rotundaZ,h],[0,26,h],[0,-27,h],[0,-48,h],[0,-75,h])
  fly([0,rotundaZ,h],[0,rotundaZ,galleryY+1.6])
  stop([0,rotundaZ,h],[0,rotundaZ,roofY+3.31])
  stop([0,64,u],[0,70,u])
  stop([0,37,u],[0,27,u])
  stop([0,63,t],[0,73,t])
  fly([0,37.881,t],[0,33,t])
  stop([0,33,roofY+1.13],[0,30.34,roofY+1.13])
  fly([0,33,t+.393],[0,30.34,t+.393])
  fly([0,61,h],[-6.473,56.846,h],[-8.237,54.097,h],[-12.349,56.041,h])
  fly([0,61,h],[6.473,56.846,h],[8.237,54.097,h],[12.478,54,h])
  for(const side of [-1,1]){
    const exit=(r:number):[number,number,number]=>[side*r*Math.sin(roofExit),rotundaZ+r*Math.cos(roofExit),t]
    fly(exit(12.511),exit(17.523))
  }
  // A second circuit alongside the outer windows and a third
  // through the full sequence of exhibits between the bays.
  for(const y of [h,u])for(const r of [49.64,62.831]){
    const point=(a:number):[number,number,number]=>[...radial(r,a),y]
    for(let j=0;j<143;j++)fly(point(.348+.039*j),point(.348+.039*(j+1)))
  }
  for(const [i,a] of bays.entries()){
    const p=(r:number):[number,number,number]=>[...radial(r,a),h]
    fly(p(47.69),p(51.453))
    if(i===globeBay)stop(p(49.61),p(43.41))
    if(i===fanBay)stop(p(49.61),p(56))
  }
  // Each gallery has a full circuit along its glazed inner curtain.
  for(const y of [h,u])for(let j=0;j<72;j++){
    const point=(a:number):[number,number,number]=>[...radial(35.751,a),y]
    fly(point(j*Math.PI/36),point((j+1)*Math.PI/36))
  }
})
