import {Vector3} from 'three'
import assert from 'node:assert/strict'
import {Fabric,type Draft} from '../src/world/design/fabric.ts'
import {framework,cutEntrances} from '../src/world/design/access.ts'
import {Airspace} from '../src/flight/airspace.ts'
import {hull} from '../src/flight/hull.ts'
import {liftAt,type Venue} from '../src/world/venues.ts'
import {splitGlazing} from '../src/world/design/exhibition.ts'

type Pin=[u:number,v:number,y:number]
export function walkthrough(site:Venue,dress:(m:Fabric,s:Venue,i:number)=>void,draft?:Draft,anchor?:[number,number,number,number],levels?:number[],world=new Airspace()){
  const {base,frame:f}=site
  const insert=(m:Fabric)=>{
    if(!m.indices.length)return
    const packet=m.packet()
    assert.ok(packet.data.every(Number.isFinite),site.key+' has invalid geometry')
    return world.add(hull(packet))
  }
  if(draft){
    const shell:[Fabric,Fabric,Fabric]=[new Fabric(),new Fabric(),new Fabric()]
    draft(...shell)
    for(const m of shell){
      if(anchor)m.place(...anchor)
      cutEntrances(site.site,m)
      insert(m)
    }
  }
  const structure=new Fabric()
  framework(structure,site)
  insert(structure.place(f.x,base,f.z,f.a))
  for(const i of levels??(site.hall?[0]:site.levels.map((_,i)=>i))){
    const room=new Fabric()
    dress(room,site,i)
    const end=splitGlazing(room)
    assert.ok(end>0&&end<=room.indices.length)
    insert(room.place(f.x,base+site.levels[i],f.z,f.a))
  }
  function point([u,v,y]:Pin){
    const [x,z]=f.at(u,v)
    return new Vector3(x,base+y,z)
  }
  const check=(p:Vector3,q:Vector3,ok=true)=>{
    const goal=q.clone()
    world.move(p,goal,q.clone().sub(p))
    const row=(a:Vector3)=>[f.u(a.x,a.z),f.v(a.x,a.z),a.y-base].map(n=>+n.toFixed(3))
    assert.equal(q.distanceTo(goal)<.009,ok,site.key+' '+row(p)+' to '+row(q)+' stopped at '+row(goal))
  }
  const fly=(...path:Pin[])=>{for(let i=1;i<path.length;i++)check(point(path[i-1]),point(path[i]))}
  const stop=(from:Pin,to:Pin)=>check(point(from),point(to),false)
  const lift=()=>{
    const spec=liftAt(site)!
    const {frame:g,levels:h,depth}=spec
    const pin=(y:number,forward:number)=>{
      const [x,z]=g.at(0,forward)
      return new Vector3(x,y+1.325,z)
    }
    for(const y of h)check(pin(y,depth/2+1.27),pin(y,0))
    check(pin(h[0],0),pin(h.at(-1)!,0))
  }
  const stairs=()=>{
    const {x,z,d}=site.stair!
    for(let i=1;i<site.levels.length;i++){
      const bottom=site.levels[i-1]+1.28,top=site.levels[i]+1.28
      fly([x,z+.5*d+.515,bottom],[x,z+.5*d,bottom],[x,z-.5*d,top],[x,z-.5*d-.563,top])
    }
  }
  return {fly,stop,lift,stairs,insert,world}
}
