import {SiteFrame} from './siteFrame.ts'
import {threshold} from './arrivals.ts'
import {publicSites} from './venues.ts'
import {loadDirectory} from './business.ts'

/** Reserve only the paths between sidewalk and door. The street mesh,
 * trees and vendors are separate streams and must agree about a setback.
 * Keep lookups constant time over the entire metropolitan area. */
type Passage={f:SiteFrame,w:number,depth:number}
const cells=new Map<number,Passage[]>()
const key=(x:number,z:number)=>Math.floor(x/32)+Math.floor(z/32)*4096
function reserve(f:SiteFrame,w:number,depth:number){
  const row={f,w,depth}
  const size=Math.max(w,depth)+8
  const lo=Math.floor((f.x-size)/32),hi=Math.floor((f.x+size)/32)
  for(let i=lo;i<=hi;i++)for(let j=Math.floor((f.z-size)/32);j<=Math.floor((f.z+size)/32);j++){
    const k=i+4096*j
    let group=cells.get(k)
    if(!group){group=[];cells.set(k,group)}
    group.push(row)
  }
}
for(const v of publicSites)for(const [i,g] of v.entries.entries()){
  if(!g.shared&&(g.y??0)<=(v.levels[v.ground??0]+2.47))
    reserve(threshold(v,i),g.w*.5+(v.tower||v.key==='headquarters'?1.838:.397),v.tower?19.9:16.2)
}
let extended:Promise<void>|undefined
export function addressPaths(){
  return extended??=loadDirectory().then(map=>{
    for(const {gps,view} of map.values())
      reserve(new SiteFrame(gps[0],gps[1],view[3]),2.232,Math.hypot(gps[0]-view[0],gps[1]-view[1])+1.367)
  })
}
export function isEntrance(x:number,z:number,extra=0){
  const group=cells.get(key(x,z))
  if(group)for(const {f,w,depth} of group){
    if(Math.abs(f.u(x,z))>w+extra)continue
    const d=f.v(x,z)
    if(d> -1.252-extra&&d<depth+extra)return true
  }
  return false
}
