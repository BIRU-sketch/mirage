import test from 'node:test'
import assert from 'node:assert/strict'
import {walkthrough} from './tour.ts'
import {relief} from '../scripts/world/sample.mjs'
import {financialTowers} from '../src/world/financialPlan.ts'
import {bankInterior} from '../src/world/design/bankInterior.ts'
import {financialStreet} from '../src/world/design/financialStreet.ts'
import {interiorAt} from '../src/world/venues.ts'
import {inside} from '../src/world/geo.ts'
import type {Tower} from '../src/world/towerPlan.ts'

import {checkTower} from './towers.ts'
for(const v of financialTowers)test(v.title+' has open street approaches, stairs and a lift at every landing',()=>checkTower(v,bankInterior,financialStreet(v,relief)))

import {Airspace} from '../src/flight/airspace.ts'
import {galleria,conferenceCentre} from '../src/world/financialPlan.ts'
import {auditoriumAt} from '../src/world/venues.ts'

test('CBE first-floor skywalk is traversable from lift to lift with both shells loaded',()=>{
  const world=new Airspace()
  const tools=[galleria,conferenceCentre].map(v=>{
    const {frame:f,tower:{datum}}=v
    return walkthrough(v,(m,site,i)=>bankInterior(m,site as Tower,i),financialStreet(v,relief),[f.x,datum,f.z,f.a],[1],world)
  })
  const link=galleria.crossings![0]
  const {gate:{x,z,y},length:d,rise}=link
  for(const offset of [-1.31,0,1.31]){
    for(let j=0;j<=10;j++){
      const [u,v]=galleria.frame.at(x+j*d/10,z+offset)
      assert.ok(interiorAt(u,galleria.base+y!+rise*j/10+1.413,v),'Missing part of a span')
    }
    for(const [i,v] of [galleria,conferenceCentre].entries()){
      const {gate:g}=v.crossings![0]
      const s=i?-1:1,h=v.levels[1]+1.466
      tools[i].fly([g.x-1.704*s,g.z+offset,h],[g.x+s*(d+1.704),g.z+offset,h+rise*s])
    }
  }
  const a=galleria.levels[1]+1.446,b=conferenceCentre.levels[1]+1.446
  tools[0].fly([14.606,-7.174,a],[14.606,z,a],[30,z,a])
  tools[1].fly([-27.722,-z,b],[-18.048,-z,b],[-18.048,1.222,b],[14.606,1.222,b],[14.606,-7.174,b])
})

test('CBE conference centre and cinemas have distinct, physically supported seat banks',()=>{
  const capacity=(v:Tower,i:number)=>auditoriumAt(v,i)!.rows.reduce((r,a)=>r+a.n,0)
  assert.equal(capacity(conferenceCentre,5)+capacity(conferenceCentre,6),2000)
  for(const i of [7,8])assert.equal(capacity(galleria,i),360)
  for(const v of [conferenceCentre,galleria]){
    for(const {rows,floor:i} of Object.values(v.auditoria!)){
      for(const r of rows)for(const s of [-1,1]){
        const x=r.x+s*r.n*r.pitch*.5
        assert.ok(inside(x,r.z,v.perimeter),v.key+' row outside '+x+'/'+r.z)
        if(i===6)assert.ok(!inside(x,r.z,v.atrium!.ring))
      }
    }
  }
})
