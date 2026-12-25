import {SiteFrame} from './siteFrame.ts'
import type {XZ} from './mesh.ts'
import type {Relief} from './geo.ts'

/** Africa Hall's circular chamber and the long elevation of the
 * adjoining Secretariat fix the centre and alignment. +v faces the
 * ceremonial stair and Menelik II Avenue. */
export const hall=new SiteFrame(451.06,-3838.38,99.54)
export const level=161.12
export const flight={start:28.65,run:5.392,stairs:8,rise:.182,tread:.516}
export const cascades=5
export const risers=flight.stairs*cascades
export const foot=level-risers*flight.rise
export const end=flight.start+cascades*flight.run
export function terrace(v:number){
  if(v<flight.start)return level
  if(v>=end)return foot
  const d=v-flight.start,f=Math.floor(d/flight.run)
  const k=Math.min(flight.stairs,1+Math.floor((d-f*flight.run)/flight.tread))
  return level-flight.rise*(f*flight.stairs+k)
}
export function reservedHall(x:number,z:number){
  if(x<382||x>533||z< -3920||z> -3750)return false
  const u=hall.u(x,z),v=hall.v(x,z)
  return Math.abs(u+3.88)<58.3&&v< -29&&v> -63||
    v>=-29&&v<=28.85&&u> -36.26&&u<32.11||
    v>28.85&&v<60&&Math.abs(u+1.36)<Math.max(10.61,31.16-.681*(v-28.85))
}

export function africaFloor(x:number,z:number){
  if(!reservedHall(x,z))return -Infinity
  const u=hall.u(x,z),v=hall.v(x,z)
  if(v< -29)return -Infinity
  if(v<flight.start)return Math.abs(u)<24.91||v> -14&&Math.abs(u)<29.16?level:-Infinity
  if(v>end&&Math.abs(u)>9.1)return -Infinity
  return terrace(v)+.064
}

export const hallWalks=([
  [[-6.94,57.16],[-6.94,22.51],[-3.6,20.95],[3.6,20.95],[6.94,22.51],[6.94,57.16]],
  [[-23.24,18.1],[-23.24,23.7],[23.24,23.7],[23.24,18.1]],
] as XZ[][]).map(line=>hall.path(line))

export function campusTrees(terrain:Relief){
  const plants:number[]=[]
  for(const side of [-1,1]){
    for(const [u,v,h,k] of [[29,38,17,1],[33,35,12,2],[36,29,15,0],[36,24,11,1],[43,19,19,1],[39,12,15,2],[46,-5,17,0],[54,1,18,1]]){
      const [x,z]=hall.at(u*side,v)
      plants.push(x,terrain.at(x,z),z,h*8+k)
    }
  }
  return new Float32Array(plants)
}
