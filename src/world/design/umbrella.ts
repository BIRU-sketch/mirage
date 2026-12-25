import {Fabric,type Vec,type Surface,TAU} from './fabric.ts'
import {random} from '../movement.ts'

// A light, eight-gore rain umbrella. Pivot is the grip in the right
// palm. Bias the upper stem toward the shoulder to cover the head.
const black:Surface=[5,0x26242a,0,8],nickel:Surface=[5,0xb0aca5,0,8]
const main:Surface=[10,0,1,8],alternate:Surface=[11,0,1,8]
const binding:Surface=[10,0,2,8]

export function umbrella(lod:number){
  const m=new Fabric(),close=lod===0,far=lod===2
  const hub:Vec=[-.217,.781,-.154]
  const collar:Vec=[-.17,.617,-.12]
  const arcs=close?4:far?1:2
  const rows=close?[0,.261,.521,.775,.972,1]:far?[0,1]:[0,.62,1]
  const drop=far?.176:.218
  function point(r:number,corner:number):Vec{
    const t=TAU*corner/8
    const panel=Math.sin(Math.PI*(corner%1))
    const radius=.574*r*(1.-panel*.041*r)
    const y=hub[1]-drop*(.139*r+.861*r*r)-.025*r*panel
    return [hub[0]+Math.cos(t)*radius,y,hub[2]+Math.sin(t)*radius]
  }
  function surface(a:Vec,b:Vec,c:Vec,s:Surface){
    m.triangle(a,b,c,s)
    m.triangle(c,b,a,s)
  }
  for(let i=0;i<8;i++){
    for(let j=0;j<arcs;j++){
      const u=i+j/arcs,v=u+1/arcs
      for(let k=1;k<rows.length;k++){
        const r0=rows[k-1],r1=rows[k]
        const a=point(r0,u),b=point(r0,v),c=point(r1,v),d=point(r1,u)
        const cloth=r0>.96?binding:i%2===0?main:alternate
        if(k!==1)surface(a,b,c,cloth)
        surface(a,c,d,cloth)
      }
    }
    if(close){
      const span=point(.521,i)
      m.rod(collar,span,.006,nickel,3)
      for(let k=1;k<rows.length-1;k++){
        m.rod(point(rows[k-1],i),point(rows[k],i),.008,black,3)
      }
      m.rod(point(.972,i),point(1.017,i),.016,black,4,.01,true)
    }
  }
  if(!far){
    m.rod([0,0,0],hub,.014,nickel,close?6:4)
    m.rod([.024,-.087,.017],[-.017,.063,-.012],.033,black,6,.034,true)
    if(close){
      m.rod(collar,[-.179,.648,-.126],.029,black,5)
      m.rod(hub,[-.228,.815,-.161],.041,black,6,.016,true)
      // Hook curls back towards the wrist.
      const bend=(t:number):Vec=>[.024+.032*Math.sin(t),-.087-.032*Math.sin(t),.017+.032*(1-Math.cos(t))]
      for(let i=0;i<7;i++)m.rod(bend(Math.PI*i/7),bend(Math.PI*(i+1)/7),.02,black,5,.021,i===6)
    }
  }
  return m
}
const dye=[
  [0x1f2430,0x222731],[0x172641,0x202d42],[0x90273f,0xbf3251],
  [0x6e4f87,0x573972],[0x29436a,0x305890],[0xd63e3c,0xcb3d3d],
  [0x487285,0x365c78],[0x212126,0x272725],[0xc9c9bd,0x58423c],
  [0x227975,0x20756f],[0xe2a356,0xdf6554],[0x332947,0x3a2e54],
  [0x115c8c,0x1587b8],[0x272b35,0x303039],[0x923525,0xb24336],
]
export const panels=(id:number)=>dye[Math.floor(random(id+187)*dye.length)]
// Each walker has a stable threshold, so a sudden shower produces
// a staggered response even as the density and view distance change.
export const carries=(id:number,rain:number)=>rain>.12+1.347*random(id+10503)
