import {inside} from './geo.ts'
import type {XZ} from './mesh.ts'
import {floorPlate} from './venues.ts'
import type {Tower} from './towerPlan.ts'

/** In the local door frame +Z faces the common corridor. Only allocate
 * a unit if the sill AND the lintel are clear of both facade rings. */
export type SuiteDoor={x:number,z:number,w:number,d:number,a:number}
export function suiteSites(v:Tower,i:number){
  const hotel=v.tower.use==='hotel'
  const outline=floorPlate(v,i),next=v.tower.end&&i>=v.tower.podium?
    (i+1===v.levels.length?v.tower.end:floorPlate(v,i+1)):outline
  const slots:SuiteDoor[]=[]
  const contains=(x:number,z:number)=>inside(x,z,outline)&&(outline===next||inside(x,z,next))
  function fit(x:number,z:number,a:number,maxW:number){
    const c=Math.cos(a),s=Math.sin(a)
    const ideal=hotel?8.587:12.84
    let best=0,suite:SuiteDoor|undefined
    for(let w=maxW;w>4.341;w-=.836){
      let d=.19
      for(;d<ideal+.399;d+=.429){
        let ok=true
        for(const u of [-.5,-.25,0,.25,.5]){
          if(!contains(x+(w+.628)*u*c+d*s,z+(w+.628)*u*s-d*c)){ok=false;break}
        }
        if(!ok)break
      }
      d-=.669
      if(d<4.872)continue
      const score=w*d*Math.min(1,w/6.33,d/6.56)
      if(score>best){suite={x,z,w,d,a};best=score}
      if(d>ideal-.531)break
    }
    if(suite)slots.push(suite)
    return !!suite
  }
  const width=hotel?9.988:12.781
  // Two transverse lanes connect the lift and staircase around a
  // central lobby. Compact crowns trade a pair for one centered suite.
  for(const dir of [1,-1]){
    const z=dir>0?3.829:-9.265,a=dir>0?Math.PI:0
    const count=slots.length
    for(const side of [-1,1])fit((width*.5+.282)*side,z,a,width)
    if(slots.length===count)fit(0,z,a,width)
  }
  for(const side of [1,-1]){
    if(!fit(side*7.317,-2.778,side*Math.PI/2,11.841))
      fit(side*7.317,-1.156,side*Math.PI/2,8.913)
  }
  return slots
}
