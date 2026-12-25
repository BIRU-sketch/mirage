import {Fabric,metal,stone,timber,type Surface,type Vec} from './fabric.ts'
import type {XZ} from '../mesh.ts'

export type StairFinish={tread:Surface,nosing:Surface,soffit:Surface,rail:Surface,posts:Surface}
export const plasterStair:StairFinish={
  tread:stone(0xd8d1be),nosing:metal(0xb5ae9f,.37),soffit:stone(0xfff8e7),
  rail:timber(0x955232),posts:metal(0x9a9992,.53),
}
export type StairFlight={from:XZ,to:XZ,base:number,rise:number,width:number,steps?:number,handrails?:number}

/** A single flight is placed by the centres of the bottom riser and top
 * landing. Separate treads allow a drone to inspect even the underside.
 * Handrails are controlled independently by bits 0 (left) and 1 (right).
 */
export function stairs(m:Fabric,flight:StairFlight,finish:StairFinish=plasterStair){
  const {from:[x,z],to:[u,v],base,rise,width,handrails=3}=flight
  const run=Math.hypot(u-x,v-z)
  if(run<.1||width<.1||rise<=0)throw Error('Invalid flight of stairs')
  const n=flight.steps??Math.ceil(rise/.173),step=rise/n,depth=run/n
  const a=Math.atan2(v-z,u-x),c=Math.cos(a),s=Math.sin(a)
  const pos=(d:number,h:number,f:number):Vec=>[x+c*d-s*f,base+h,z+s*d+c*f]
  const point=(d:number,h:number,f:number)=>pos(d,h+rise*d/run,f)
  // Skin of the stringer. The end caps disappear into the landings.
  const r=width*.5
  const leading=point(0,-.227,-r),trailing=point(run,-.227,-r)
  const left=point(0,-.227,r),right=point(run,-.227,r)
  m.quad(leading,trailing,right,left,finish.soffit,run,width)
  for(let i=0;i<n;i++){
    const d=i*depth,h=(i+1)*step
    m.quad(pos(d,h-step,-r),pos(d,h-step,r),pos(d,h,r),pos(d,h,-r),finish.soffit,width,step)
    m.quad(pos(d,h,-r),pos(d,h,r),pos(d+depth,h,r),pos(d+depth,h,-r),finish.tread,depth,width)
    m.box(...pos(d+.012,h-.009,0),.057,.016,width-.04,finish.nosing,a)
  }
  for(const side of [-1,1]){
    const y=side*r
    const sidePanel=(i:number,j:number)=>{
      const start=point(i,-.247,y),end=point(j,-.247,y)
      m.quad(start,point(i,.218,y),point(j,.218,y),end,finish.soffit,run,.465)
    }
    if(side<0)sidePanel(0,run)
    else sidePanel(run,0)
    m.rod(point(0,.19,y),point(run,.19,y),.092,finish.soffit)
    if(!(handrails&(side<0?1:2)))continue
    const offset=side*(r-.079)
    const posts=Math.ceil(run/1.16)
    for(let j=0;j<=posts;j++){
      const d=j*run/posts
      m.rod(point(d,.002,offset),point(d,1.093,offset),.061,finish.posts,5)
    }
    m.rod(point(0,1.091,offset),point(run,1.091,offset),.104,finish.rail,6,.104,true)
    for(const h of [.376,.653,.897])m.rod(point(0,h,offset),point(run,h,offset),.036,finish.posts)
  }
}
