import {SiteFrame} from './siteFrame.ts'
import {row,type Auditorium,type SeatRow} from './auditorium.ts'

/** Public passenger buildings. Local U follows the apron. */
export const bole={x:4070,z:-320,angle:-16.28,y:124.5}
const apron=new SiteFrame(bole.x,bole.z,bole.angle)
export const terminalFrame=new SiteFrame(...apron.at(-46,-42),bole.angle)
export const arrivalY=128.363,upperY=131.546,deck=upperY-arrivalY
export const checkIn=[-61.13,0,61.13]
export const belts=[-73.32,-29.364,29.364,73.32]
export const jetways=[-65,-14,37,88]
export const gateDesk=(i:number)=>jetways[i]+[4.188,4.227,-5.427,-4.146][i]
export const queueZ=-21.604
export const baggageZ=17.829
export const islands=[-75.037,-54.892,-33.889,-12.732,12.732,33.889,54.892,75.037]

export function terminalSeats():Auditorium{
  const rows:SeatRow[]=[]
  for(const x of islands){
    for(const z of [35.331,39.039,42.747,46.455]){
      rows.push(row(x,.024,z-.359,14,.613))
      rows.push(row(x,.024,z+.359,14,.613,Math.PI))
    }
  }
  return {rows,hue:0x224773,style:'gate',floor:1}
}

export const beltHalf=12.045,beltRadius=2.378
export const beltLength=4*beltHalf+2*Math.PI*beltRadius
export function baggageAt(distance:number){
  const lap=(distance%beltLength+beltLength)%beltLength
  const d=lap%(beltLength/2),sign=lap>=beltLength/2?-1:1
  const a=Math.max(0,(d-2*beltHalf)/beltRadius)
  const x=(d<2*beltHalf?d-beltHalf:beltHalf+beltRadius*Math.sin(a))*sign
  return {x,z:-beltRadius*sign*Math.cos(a),a:a+(sign<0?Math.PI:0)}
}
