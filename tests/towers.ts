import assert from 'node:assert/strict'
import {walkthrough} from './tour.ts'
import {relief} from '../scripts/world/sample.mjs'
import {floorPlate,interiorAt,liftAt,verifyGrades} from '../src/world/venues.ts'
import {approachFlight,lobbyRoute} from '../src/world/arrivals.ts'
import {inside} from '../src/world/geo.ts'
import type {Tower} from '../src/world/towerPlan.ts'
import type {Draft,Fabric} from '../src/world/design/fabric.ts'

export function checkTower(v:Tower,interior:(m:Fabric,s:Tower,i:number)=>void,street:Draft,samples?:number[]){
  const {frame:f,tower:{datum},levels}=v
  assert.ok(verifyGrades(relief).find(g=>g.key===v.key)!.pad>.163)
  assert.equal(liftAt(v)?.levels.length,levels.length)
  for(let i=0;i<levels.length;i++){
    for(const s of [v.car,v.stair])for(const sign of [-1,1])for(const dir of [-1,1]){
      const x=s.x+sign*s.w/2,z=s.z+dir*s.d/2
      assert.ok(inside(x,z,floorPlate(v,i)),v.key+' '+i+' opening '+[x,z])
    }
  }
  const {fly,stop,lift,stairs}=walkthrough(v,(m,site,i)=>interior(m,site as Tower,i),street,[f.x,datum,f.z,f.a],samples)
  for(let j=0;j<v.entries.length;j++){
    const g=v.entries[j]
    if(g.shared)continue
    const {rise,length,depth}=approachFlight(v,j,relief)
    const c=Math.cos(g.a??0),s=Math.sin(g.a??0)
    const pin=(u:number,p:number,h=1.464):[number,number,number]=>[g.x+c*u-s*p,g.z+s*u+c*p,h+(g.y??0)]
    const [x,z,h]=pin(0,-1.5),[a,b]=f.at(x,z)
    assert.equal(interiorAt(a,h+v.base,b)?.key,v.key)
    for(const u of [-.91,0,.91]){
      const route=[pin(u,length+depth+.824,1.464-rise),pin(u,depth),pin(u,-2.17)]
      fly(...route)
      fly(...route.reverse())
    }
    for(const y of [1.432,.808]){
      const path=lobbyRoute(v,j).map(([x,z]):[number,number,number]=>[x,z,y])
      fly(...path);fly(...path.reverse())
    }
    stop(pin(0,-1.74),pin(0,-1.74,-.631))
    stop(pin(g.w*.5+1.037,1.07),pin(g.w*.5+1.037,-.976))
  }
  lift()
  stairs()
}
