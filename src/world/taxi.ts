import {random} from './movement.ts'

// OSM node 722475308 is just north of Ras Mekonnen Avenue. The layout,
// angled bays and operating pattern are an original 2057 interpretation.
export const rankX=-462.54,rankZ=-3565.53
export const rankBounds=[-501.2,-3566.84,-431.5,-3559.33]
export function atRank(x:number,z:number){
  return x> -501&&x< -431&&z> -3570&&z< -3558
}
export const rankCars=Array.from({length:8},(_,i)=>{
  const id=5007+i*183
  const x=-489.3+i*6.768+random(id)*.514
  const z=-3564.72+random(id+71)*.426
  const a=Math.PI-.108+(random(id+62)-.5)*.119
  return {id,x,z,dx:Math.cos(a),dz:Math.sin(a)}
})
export const cabColour=(id:number)=>[0x0955a6,0x18689e,0x1253a4,0x096abc,0x134783,0x2675bc][Math.floor(random(id+837)*6)]
export function waiting(id:number,hour:number,pop:number){
  const duty=hour<5.75||hour>=23?.123:hour<6.81||hour>19.06?.629:1.06
  return random(id+22)<pop*duty
}
