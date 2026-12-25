import test from 'node:test'
import assert from 'node:assert/strict'
import {frontages} from '../src/world/storefront.ts'
import {buildings,relief} from '../scripts/world/sample.mjs'
import {roofPlan,supported} from '../src/world/rooftop.ts'
import {inside} from '../src/world/geo.ts'
import {rectangle,type XZ,Geometry} from '../src/world/mesh.ts'
import {extrude} from '../src/world/design/blocks.ts'
import {dress} from '../src/world/design/facades.ts'
import {Fabric} from '../src/world/design/fabric.ts'

test('a notch between supported corners cannot carry equipment',()=>{
  const p:XZ[]=[[-6,-4],[6,-4],[6,4],[1.5,4],[1.5,-1.6],[1,-1.6],[1,4],[-6,4]]
  for(const [x,z] of rectangle(0,0,5,4,0))assert.ok(inside(x,z,p))
  assert.ok(!supported(p,0,0,5,4))
  assert.ok(supported(p,-2.9,.23,4.28,2.75))
  assert.ok(!supported(p,5,0,2.2,2.3))
})

test('equipment footprints have support without overlapping each other on actual parcels',()=>{
  let checked=0,irregular=0
  for(const b of buildings([148,149,169,170])){
    const units=roofPlan(b)
    if(b.terrace||b.pitch)assert.equal(units.length,0)
    if(!units.length)continue
    const c=Math.cos(b.a),s=Math.sin(b.a)
    const points=b.ring.length?b.ring:rectangle(b.x,b.z,b.w,b.d,b.a)
    for(const [i,u] of units.entries()){
      checked++
      if(b.ring.length)irregular++
      const x=b.x+c*u.u-s*u.v,z=b.z+s*u.u+c*u.v
      const ring=rectangle(x,z,u.w+.312,u.d+.312,b.a)
      for(const [k,p] of ring.entries()){
        const q=ring[(k+1)%4]
        for(let j=0;j<4;j++){
          if(!inside(p[0]+(q[0]-p[0])*j/4,p[1]+(q[1]-p[1])*j/4,points))assert.fail('unsupported '+u.type)
        }
      }
      for(const v of units.slice(i+1))assert.ok(Math.abs(v.u-u.u)>.5*(u.w+v.w)+.35||Math.abs(v.v-u.v)>.5*(u.d+v.d)+.35)
    }
  }
  assert.ok(checked>6000&&irregular>3400)
})

test('shop thresholds follow terrain and both geometry passes use finite vertices',()=>{
  let steps=0,detailed=0
  for(const b of buildings([148,149])){
    const points=b.ring.length?b.ring:rectangle(b.x,b.z,b.w,b.d,b.a)
    for(let j=0;j<points.length;j++){
      const bays=frontages(b,points[j],points[(j+1)%points.length],relief)
      for(const bay of bays){
        if(bay.ceiling-bay.threshold<1.93)continue
        const dy=bay.threshold-bay.ground
        if(dy<=.063||dy>.65)assert.fail('invalid entry for '+b.x+', '+b.z)
        steps++
      }
    }
    if(detailed<305&&b.x> -2683&&b.x< -2223&&b.z> -5800&&b.z< -5100){
      const shape=new Geometry(),detail=new Fabric(),edges:number[]=[]
      extrude(shape,b,edges,relief)
      dress(detail,b,relief)
      assert.ok(shape.data.every(Number.isFinite)&&detail.data.every(Number.isFinite)&&edges.every(Number.isFinite))
      detailed++
    }
  }
  assert.ok(steps>9400&&detailed>=240)
})
