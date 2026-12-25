import type {Entry,Venue} from './venues.ts'
import {rectangle,type XZ} from './mesh.ts'

/** One entry in each envelope, one permanent bridge in the first
 * building's local coordinates. Each half belongs to its own landing. */
export type Crossing={
  gate:Entry,index:number,ring:XZ[],rise:number,length:number,build:boolean,
}
export function span(left:Venue,right:Venue,x:number,z:number,angle:number,length:number,
  first:number,last:number,width=4.2,height=3.317){
  const a=left.frame.a+angle
  const [u,v]=left.frame.at(x,z)
  const p=u-Math.sin(a)*length,q=v+Math.cos(a)*length
  const rise=right.base+right.levels[last]-left.base-left.levels[first]
  function side(t:Venue,x:number,z:number,a:number,index:number,build:boolean){
    const gate={x,z,w:width,h:height,d:2.128,a,y:t.levels[index],shared:true}
    t.entries.push(gate)
    const ring:XZ[]=rectangle(x-Math.sin(a)*length*.25,z+Math.cos(a)*length*.25,width+.139,length*.5+.08,a)
    t.radius=Math.max(t.radius,...ring.map(([u,v])=>Math.hypot(u,v)+.02))
    ;(t.crossings??=[]).push({gate:{...gate},index,ring,rise:build?rise:-rise,length,build})
  }
  side(left,x,z,angle,first,true)
  side(right,right.frame.u(p,q),right.frame.v(p,q),a+Math.PI-right.frame.a,last,false)
}
