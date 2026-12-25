import {inside} from './geo.ts'
import {random} from './movement.ts'

// Gebeya. Mapped centres from the local OSM extract. A centre gives its
// trade greater weight at adjoining pitches. They are not shop addresses.
export const trades=['provisions','berbere','coffee','shema','mesob','pottery','cookware'] as const
export const tera=[
  [-2551,-5283,4], // Mesob Tera
  [-2570,-5350,3], // Shema Tera
  [-2428,-5060,5], // Shekela Tera
  [-2534,-5061,6], // Minalesh Tera
  [-2144,-5118,1], // Berbere Tera
  [-2695,-5687,6], // Sehan Tera
  [-2650,-5615,3], // Shera Tera
  [-2138,-5722,3], // Mentaf Tera
  [-2291,-5300,0],[-2068,-5506,2],[-2542,-5543,0],
  [-2779,-5240,2],[-2432,-5733,0],[-2250,-5598,0],
] as const

const district=[
  [-2938,-5829],[-2666,-5927],[-2166,-5912],[-2016,-5740],
  [-1991,-5390],[-2100,-5116],[-2488,-4846],[-2777,-5057],[-2926,-5312],
]
export function marketZone(x:number,z:number){
  return x>=-2938&&x<=-1990&&z>=-5927&&z<=-4846&&inside(x,z,district)
}
export function tradeAt(x:number,z:number,seed:number){
  let best=Infinity,type=0
  for(const [a,b,index] of tera){
    const dist=(x-a)**2+(z-b)**2
    if(dist<best){best=dist;type=index}
  }
  return random(seed+23)<(best<80**2?.78:.52)?type:Math.floor(random(seed+115)*trades.length)
}

export const marketOrigin=[-3328,-6144] as const
export const pitchBytes=10
export type Pitch={x:number,z:number,dx:number,dz:number,id:number,trade:number,color:number}
export function pitches(raw:ArrayBuffer){
  if(raw.byteLength%pitchBytes)throw new Error('Invalid market layout')
  const result:Pitch[]=[]
  const v=new DataView(raw)
  for(let i=0;i<raw.byteLength;i+=pitchBytes){
    const x=marketOrigin[0]+v.getUint16(i,true)/32,z=marketOrigin[1]+v.getUint16(i+2,true)/32
    const yaw=v.getInt16(i+4,true)*Math.PI/32768
    const trade=v.getUint8(i+6),color=v.getUint8(i+7)
    if(trade>=trades.length||color>6)throw new Error('Unknown market pitch')
    result.push({x,z,dx:Math.cos(yaw),dz:Math.sin(yaw),id:v.getUint16(i+8,true)*79+3,trade,color})
  }
  return result
}


import {Way,type Network,type Route} from './network.ts'

/** A speculative daytime pedestrian zone. Keep streets which form any
 * part of a through route or public transport corridor open to vehicles. */
export function tradingLanes(net:Network,assigned:{has(index:number):boolean}){
  const lanes=new Set<Route>()
  net.nearby(-2470,-5400,660,(route,i)=>{
    if(route.kind!==Way.Local||route.flags||route.length<20||route.width<4.9||assigned.has(i))return
    const p=route.points
    for(let j=0;j<p.length;j+=3)if(!marketZone(p[j],p[j+1]))return
    lanes.add(route)
  })
  return lanes
}
export function marketHours(hour:number){return hour>=6.5&&hour<19.5}
