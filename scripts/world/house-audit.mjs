import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {layer} from './layer.mjs'
import {Yards} from '../../src/world/yards.ts'
import {fromCell,cellId} from '../../src/world/packets.ts'
import {Relief} from '../../src/world/geo.ts'
import {readBuilding} from '../../src/world/building.ts'
import {planHome} from '../../src/world/floorplan.ts'
import {homeCore} from '../../src/world/design/circulation.ts'
import {replaced} from '../../src/world/parcels.ts'
import {directory} from './addresses.mjs'
import {tiers} from '../../src/world/massing.ts'

const bytes=name=>{
  const v=gunzipSync(readFileSync(layer(name+'.bin.gz')))
  return v.buffer.slice(v.byteOffset,v.byteOffset+v.byteLength)
}
const terrain=new Relief(bytes('relief')),yards=new Yards(bytes('yards'))
const parts=JSON.parse(readFileSync(layer('structure.json'),'utf8')).parts
const kinds=Array.from({length:13},(_,kind)=>({kind,total:0,plans:0,small:0,stair:0,lift:0,multi:0,porch:0,yards:0,stepped:0,raised:0,noHeadroom:0}))
let pending=0,omitted=0
const t=performance.now()
const failures=[]
for(const id of parts){
  const a=bytes('blocks/'+id),view=new DataView(a),index=new Uint32Array(a,0,17)
  for(let k=0;k<16;k++){
    const cell=cellId(id,k),[x,z]=fromCell(cell)
    for(let i=index[k];i<index[k+1];i+=16+view.getUint8(i+15)*4){
      const kind=view.getUint8(i+12)
      if(kind>12)continue
      const b=readBuilding(terrain,view,i,x,z,true)
      if(replaced(b.x,b.z,b.w,b.d,b.a)){omitted++;continue}
      const row=kinds[kind]
      row.total++
      if(tiers(b))row.stepped++
      const q=yards.find(cell,i-index[k])
      if(q)row.yards++
      const plan=planHome(b,terrain,q,undefined,directory.get(cell+'-'+(i-index[k])))
      if(!plan){
        if(b.h<1.82)row.noHeadroom++
        if(failures.length<14)failures.push([b.x,b.z,b.w,b.d,b.h,b.kind,b.ring.length])
        continue
      }
      const core=plan.decks?.core??homeCore(plan,plan.floors)
      row.plans++
      if(plan.porch)row.porch++
      if(plan.base-b.y>.24)row.raised++
      if(plan.floors>1)row.multi++
      if(core.stair)row.stair++
      if(core.car)row.lift++
      if(core.room.right-core.room.left<2.316||plan.depth<2.79)row.small++
    }
  }
  if(++pending%40===0)console.log('checked',pending,'/',parts.length)
}
const totals={kind:'all'}
for(const k of Object.keys(kinds[0]).slice(1))totals[k]=kinds.reduce((s,r)=>s+r[k],0)
console.table([...kinds,totals])
console.log({omitted,failures,seconds:(performance.now()-t)/1000})
