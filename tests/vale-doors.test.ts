import assert from 'node:assert/strict'
import test from 'node:test'
import {Vector3} from 'three'
import {relief} from '../scripts/world/sample.mjs'
import {Airspace} from '../src/flight/airspace.ts'
import {commercialBank} from '../src/world/venues.ts'
import {financialTowers} from '../src/world/financialPlan.ts'
import {bankInterior} from '../src/world/design/bankInterior.ts'
import {financialStreet} from '../src/world/design/financialStreet.ts'
import {headquarters} from '../src/world/design/headquarters.ts'
import {cbe} from '../src/world/design/banks.ts'
import {approachFlight} from '../src/world/arrivals.ts'
import {Walker,neutral} from '../src/vale/motor.ts'
import {Footing} from '../src/vale/ground.ts'
import {walkthrough} from './tour.ts'

for(const site of [commercialBank,...financialTowers]){
  test('Adrian can walk in and back out at '+site.title,()=>{
    const {frame:f}=site
    const world=new Airspace()
    if(site===commercialBank)walkthrough(site,headquarters,cbe,[f.x,146.726,f.z,f.a],[0],world)
    else walkthrough(site,bankInterior,financialStreet(site,relief),[f.x,site.tower.datum,f.z,f.a],[0],world)
    const ground=new Footing(world,relief)
    const g=approachFlight(site,0,relief)
    const distance=g.length+g.depth+.827
    const [x,z]=g.f.at(0,distance)
    const stand=ground.stand(x,g.base+1.463-g.rise,z)
    assert(stand,'No room on lower approach')
    const w=new Walker(ground)
    w.spawn(stand,Math.PI-g.f.a)
    const input={...neutral(),forward:1,heading:g.f.a,slow:true}
    const p=w.position
    const v=()=>g.f.v(p.x,p.z)
    for(let i=0;i<1240&&v()>-1.66;i++)w.update(1/60,input)
    assert(v()<-1.57,'blocked at '+v()+' y '+p.y)
    assert(Math.abs(p.y-g.base)<.16,'landing height '+p.y)
    input.forward=-1
    for(let i=0;i<1240&&v()<distance;i++)w.update(1/60,input)
    assert(v()>distance-.22,'blocked on exit at '+v())
  })
}
