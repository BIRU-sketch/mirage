import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {layer} from './layer.mjs'
import {relief} from './sample.mjs'
import {Yards} from '../../src/world/yards.ts'
import {fromCell,bundleId} from '../../src/world/packets.ts'
import {readBuilding} from '../../src/world/building.ts'
import {planHome} from '../../src/world/floorplan.ts'
import {stack} from '../../src/world/storeys.ts'
import {homeEntry,approachPose} from '../../src/flight/entrances.ts'

const bytes=k=>gunzipSync(readFileSync(layer(k+'.bin.gz')))
const y=bytes('yards')
const yards=new Yards(y.buffer.slice(y.byteOffset,y.byteOffset+y.byteLength))
export const directory=new Map(JSON.parse(gunzipSync(readFileSync(layer('directory.json.gz')))).map(r=>[r.id,r]))
const cache=new Map()

export function address(id){
  const [cell,offset]=id.split('-').map(Number),bundle=bundleId(cell),q=cell%4+Math.floor(cell/80)%4*4
  if(!cache.has(bundle)){
    const a=bytes('blocks/'+bundle)
    cache.set(bundle,new DataView(a.buffer,a.byteOffset,a.byteLength))
  }
  const d=cache.get(bundle),[x,z]=fromCell(cell)
  const b=readBuilding(relief,d,d.getUint32(q*4,true)+offset,x,z,true)
  const tenant=directory.get(id)
  const plan=planHome(b,relief,yards.find(cell,offset),undefined,tenant)
  if(!plan)throw new Error('Cannot fit '+id)
  const g=homeEntry(plan,id,tenant?.name??'Home')
  const pose=approachPose(g,relief)
  const {core,heights,room}=plan.decks??stack(plan)
  return {id,plan,pose,g,core,heights,room}
}
if(import.meta.main){
  for(const id of process.argv.slice(2)){
    const {plan:p,pose,core,heights,room}=address(id)
    console.log(id,p.tenant?.name??p.use,p.floors,p.decks?'tier':'straight',p.b.kind,...[p.b.w,p.b.d,p.b.h,p.door,p.entry.h,room.right-room.left,room.depth,p.base-p.grade].map(t=>+t.toFixed(2)),core.car?'lift':'-')
  }
}
