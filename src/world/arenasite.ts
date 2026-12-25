import {atRank} from './taxi.ts'
import {radians,inside} from './geo.ts'
import type {XZ} from './mesh.ts'

// OSM 160652427. Leave a lane between the two banks of parking and
// protect the service entrance joining the west stand from the south.
export const parkingRing:XZ[]=[
  [-587,-3747],[-590,-3742],[-567,-3716],[-553,-3701],[-527,-3661],
  [-497,-3679],[-497,-3721],[-497,-3734],[-493,-3747],[-488,-3760],
  [-482,-3769],[-482,-3777],
]
const slope=-16*radians
const C=Math.cos(slope),S=Math.sin(slope)
export const parkingAt=(u:number,v:number):XZ=>[-536+C*u-S*v,-3732+S*u+C*v]
const bayRows=[[-23,-39,29],[-11,-34,25],[-4,-33,22],[8,-27,19],[15,-23,16],[27,-19,8],[34,-15,7],[46,-11,7],[53,-8,7]]
export const bays=bayRows.flatMap(([v,start,total],j)=>Array.from({length:total},(_,i)=>{
  const u=start+i*2.78
  const [x,z]=parkingAt(u,v)
  const dir=j%2===0?1:-1
  return {x,z,u,v,id:j*17011+i*37,dx:-S*dir,dz:C*dir}
}).filter(({u,v})=>[-1,1].every(a=>[-1,1].every(b=>inside(...parkingAt(u+1.31*a,v+2.81*b),parkingRing)))))

// OSM 51001219, the separately fenced practice lot next to Stadium station.
export const courtOrigin={x:-242.83,z:-3601.16,y:142.68,a:-42.19*radians}
const q=Math.cos(courtOrigin.a),p=Math.sin(courtOrigin.a)
export function practiceLot(x:number,z:number,edge=0){
  const u=x-courtOrigin.x,v=z-courtOrigin.z
  return Math.abs(q*u+p*v)<49.6+edge&&Math.abs(q*v-p*u)<29.27+edge
}
export function stadiumGrounds(x:number,z:number){
  if(x< -596||x> -165||z< -3833||z> -3533)return false
  return atRank(x,z)||practiceLot(x,z,2.46)||inside(x,z,parkingRing)
}

export const arenaWalks:XZ[][]=[
  [[-499,-3567.99],[-487,-3567.99],[-451,-3568.1],[-435,-3568.11]],
  [[-516,-3684],[-505,-3672],[-482,-3646],[-465,-3628],[-444,-3603],[-424,-3591]],
  [[-288,-3704],[-273,-3689],[-251,-3664],[-234,-3645]],
  [[-299,-3565],[-319,-3579],[-343,-3572],[-376,-3574],[-399,-3575]],
  [[-533,-3675],[-513,-3657],[-508,-3637],[-499,-3612],[-475,-3592],[-456,-3584],[-434,-3576]],
  [[-480,-3776],[-460,-3789],[-428,-3799],[-408,-3796],[-387,-3787],[-365,-3769]],
]
