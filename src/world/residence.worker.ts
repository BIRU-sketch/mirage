import {SiteFrame} from './siteFrame.ts'
import {dwelling} from './design/dwelling.ts'
import type {HomePlan} from './floorplan.ts'
import {bounded} from './mesh.ts'
import {partition} from './facing.ts'
import {walls} from './occluders.ts'
import {hullIndex} from '../flight/hull.ts'
import {illuminate} from './roomLight.ts'
import {exposureField} from './interiorLight.ts'
import {fixtures} from './fixtures.ts'

export type BuildRequest={id:string,plan:HomePlan,focus:number}
function build({id,plan,focus}:BuildRequest){
  const start=performance.now()
  plan.frame=Object.assign(Object.create(SiteFrame.prototype),plan.frame)
  const {m,lift,first,last,band}=dwelling(plan,id,focus)
  const packet=bounded(fixtures(m.packet(),'shop'))
  const bounds=hullIndex(packet)
  const home=plan.use==='flat'
  const opaque=packet.indices.length
  const compass=opaque>=14000?partition(packet,opaque>185000?3.325:2.328):undefined
  const panels=compass?walls(packet,opaque):[]
  const field=exposureField(packet,home?.119:.154,home?282000:387000,
    [plan.frame.x,plan.base+1.29,plan.frame.z],210,plan.floors>2?band:undefined)
  if(!home)illuminate(field,packet,3)
  return {id,focus,first,last,compass,panels,opaque,index:focus,packet,lift,field,bounds,elapsed:performance.now()-start}
}
export type Furnished=ReturnType<typeof build>
self.onmessage=({data}:MessageEvent<BuildRequest>)=>{
  const result=build(data)
  const {packet:p,bounds,field,compass}=result
  self.postMessage(result,{transfer:[p.indices.buffer,p.data.buffer,...compass?[compass.ids.buffer,compass.cuts.buffer]:[],...p.lights?[p.lights.buffer]:[],bounds.buffer,field.access.buffer,field.lights.buffer]})
}
