import {buildings,relief} from './world/sample.mjs'
import {frontages,commercial} from '../src/world/storefront.ts'
import {rectangle} from '../src/world/mesh.ts'
import {roofPlan} from '../src/world/rooftop.ts'
const clearances=[],former=[],units={}
let lots=0,doors=0,irregular=0,retaining=0
for(const b of buildings()){
  lots++
  for(const u of roofPlan(b)){
    units[u.type]=(units[u.type]||0)+1
    if(b.ring.length)irregular++
  }
  if(!commercial(b))continue
  const {x,z,w,d}=b,points=b.ring.length?b.ring:rectangle(x,z,w,d,b.a)
  const y=relief.at(x,z)
  const old=y+.38*(Math.abs(relief.at(x-w*.36,z-d*.36)-y)+Math.abs(relief.at(x+w*.36,z-d*.36)-y))
  for(let i=0;i<points.length;i++){
    const start=points[i],end=points[(i+1)%points.length]
    if(Math.hypot(start[0]-end[0],start[1]-end[1])<3.61)continue
    for(const f of frontages(b,start,end,relief)){
      if(f.ceiling-f.threshold<1.93){retaining++;continue}
      doors++
      former.push(old+.164-f.ground)
      clearances.push(f.threshold-f.ground)
    }
  }
}
function run(arr){
  arr.sort((a,b)=>a-b)
  return {q01:arr[Math.floor(.01*doors)],median:arr[Math.floor(.5*doors)],q99:arr[Math.floor(.99*doors)],buried:arr.filter(x=>x<0).length,tall:arr.filter(x=>x>.65).length}
}
console.log({lots,doors,retaining,former:run(former),updated:run(clearances),units,irregular})
