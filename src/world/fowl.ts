import {random} from './movement.ts'
import {smooth} from './geo.ts'
import type {Basins} from './basins.ts'

/** A family swims within an observed area of open water, keeping an
 * offset through the turns. A wider circuit above each of the large
 * impoundments lets the pilot follow geese in formation. */
export type Family={x:number,y:number,z:number,r:number,speed:number,phase:number,count:number,id:number,air:boolean}
export type Flight={x:number,y:number,z:number,yaw:number,bank:number,seed:number,cruise:number}
export const emptyFlight=():Flight=>({x:0,y:0,z:0,yaw:0,bank:0,seed:0,cruise:0})
const frames=[
  // index, east, south, radius, size
  [1,-13714,-11710,3.84,3],[1,-13634,-11353,6.8,4],[1,-13549,-11844,15,3],
  [0,-14628,-9756,11,4],[0,-14655,-9567,9,3],[0,-13865,-10126,15,5],
  [0,-13005,-9255,10,3],[0,-14203,-9976,8,2],[0,-14458,-9805,17,3],
  [2,19888,-19145,14,3],[2,19671,-18893,12,4],[2,19181,-19380,23,3],
  [3,3943,-6655,7,2],
  // Negative radius denotes flight.
  [0,-14159,-9891,-207,7],[1,-13619,-11749,-74,5],[2,19506,-19117,-316,9],
]
export function families(basins:Basins):Family[]{
  return frames.map(([i,x,z,r,count],id)=>{
    const air=r<0
    const seed=random(id*9751+1124)
    const y=basins.all[i].y+(air?15+8*seed:0)
    return {x,z,y,r:Math.abs(r),speed:air?12.6+1.61*seed:.302+.212*seed,phase:seed*6.28,count,id,air}
  })
}
export function orbit(group:Family,i:number,time:number,out=emptyFlight()):Flight{
  const {x,y,z,r,air,speed,phase,id}=group
  const seed=random(id*371+i*17+1329)
  const rank=Math.floor((i+1)/2)
  const side=(i&1?1:-1)*rank
  const turn=time*speed/r+phase
  // A small increase in wingbeat precedes the brief glide. The entire
  // V shares a centre of curvature with the leader.
  const angle=turn-(air?2.21:1.133)*rank/r-(.13+seed*.35)*i/r
  const spread=(air?1.94:1.159)*side
  const radial=r+spread+(air?.373:.199)*Math.sin(angle*3+seed*6.24)
  const xx=Math.cos(angle),zz=Math.sin(angle)
  const aspect=air?.812:.716
  const drift=(air?1.43:.23)*Math.sin(.73*time+phase+seed*8)
  const rise=air?1.53*Math.sin(angle*2)+drift+rank*.243:.018+.0075*Math.sin(4*time+phase+seed*6.24)
  out.x=x+xx*radial
  out.z=z+zz*radial*aspect
  out.y=y+rise
  out.seed=seed
  out.yaw=Math.atan2(-zz,xx*aspect)+(air?.003:.047)*Math.sin(time*1.43+seed*6)
  out.bank=air?Math.atan(speed*speed*aspect/(9.81*radial*Math.hypot(zz,xx*aspect))):.033*Math.sin(time*3+seed*7)
  out.cruise=air?.17+.83*smooth(-.8,-.035,Math.cos(time*1.318+phase+seed)):speed
  return out
}
