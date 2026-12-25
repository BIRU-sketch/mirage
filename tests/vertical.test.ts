import test from 'node:test'
import assert from 'node:assert/strict'
import {checkTower} from './towers.ts'
import {walkthrough} from './tour.ts'
import {Airspace} from '../src/flight/airspace.ts'
import {relief} from '../scripts/world/sample.mjs'
import {towers} from '../src/world/verticalPlan.ts'
import {skyInterior} from '../src/world/design/skyInterior.ts'
import {verticalStreet} from '../src/world/design/verticalStreet.ts'
import {interiorAt} from '../src/world/venues.ts'
import type {Tower} from '../src/world/towerPlan.ts'

for(const v of towers)test(v.title+' street portals, landings, rotating plates and crown',()=>{
  const samples=[0,v.tower.podium,v.levels.length-1]
  checkTower(v,skyInterior,verticalStreet(v,relief),samples)
})

test('both Weavers skybridges have continuous floor and headroom in each direction',()=>{
  const world=new Airspace(),west=towers[1],east=towers[2]
  const [a,b]=[west,east].map(v=>{
    const {frame:f,tower:{datum}}=v
    return walkthrough(v,(m,site,i)=>skyInterior(m,site as Tower,i),verticalStreet(v,relief),
      [f.x,datum,f.z,f.a],v.crossings!.map(c=>c.index),world)
  })
  for(const c of west.crossings!){
    const start=c.gate.x,end=start+c.length
    for(const z of [-1.178,0,1.178]){
      const h=c.gate.y!+1.451
      const from:[number,number,number]=[start-.313,z,h]
      const to:[number,number,number]=[end+.313,z,h]
      a.fly(from,to)
      a.fly(to,from)
      for(let u=start;u<end;u+=.361){
        const [x,q]=west.frame.at(u,z)
        assert.ok(interiorAt(x,west.base+h,q),'missing occupied space at '+u)
      }
    }
    for(const [i,v] of [west,east].entries()){
      const t=i?b:a,g=v.crossings!.find(item=>item.index===c.index)!.gate
      const h=g.y!+1.472
      t.fly([v.car.x,v.car.z+3,h],[v.car.x,2.964,h],[g.x,2.964,h],[g.x,0,h])
      t.stop([g.x,0,h],[g.x,0,h-2.174])
    }
  }
})
