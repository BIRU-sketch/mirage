/** Fictional compound details keyed to the actual footprint edge. The
 * index is cell-local, so the simulation never needs a parcel database
 * or any ownership or population data. U follows the wall, V points out. */
import {rectangle,type XZ} from './mesh.ts'
import type {Building} from './massing.ts'
import {random} from './movement.ts'

export const Form={Shared:0,Sheet:1,Lime:2,Rock:3,Terrace:4,Veranda:5} as const
export type Form=typeof Form[keyof typeof Form]
export type Yard={edge:number,offset:number,width:number,depth:number,form:Form}
export type Frame={x:number,z:number,a:number,c:number,s:number,width:number}
export type Threshold=Frame&Yard&{seed:number,facade:number}
export const stride=7
export const header=6401*4
export const point=(f:Frame,u:number,v:number):XZ=>[f.x+u*f.c-v*f.s,f.z+u*f.s+v*f.c]
export function frameAt(ring:XZ[],index:number):Frame{
  const p=ring[index],q=ring[(index+1)%ring.length]
  const u=p[0]-q[0],v=p[1]-q[1],width=Math.hypot(u,v)
  return {x:(p[0]+q[0])*.5,z:(p[1]+q[1])*.5,a:Math.atan2(v,u),c:u/width,s:v/width,width}
}
export function threshold(b:Building,q:Yard):Threshold{
  const pts=b.ring.length?b.ring:rectangle(b.x,b.z,b.w,b.d,b.a)
  const face=frameAt(pts,q.edge)
  const [x,z]=point(face,q.offset,0)
  const seed=(Math.abs(Math.round(b.x*32)^Math.round(b.z*32)*2371^((b.seed+1)*1357)))+197
  return {...face,...q,x,z,seed,facade:face.width}
}
export function opening({width,form,seed,depth}:Threshold){
  const wide=(form===Form.Rock||form===Form.Terrace)&&width>=7.25
  const size=wide?Math.min(width*.52,3.6+.83*random(seed+23)):1.33+1.11*random(seed+267)
  const bias=(random(seed+57)-.5)*1.62
  const u=bias*(width*.5-size*.5-.77)
  const tint=seed%3
  const style=(form===Form.Sheet||form===Form.Lime&&seed%7<3)?tint:form===Form.Terrace?6+tint:3+tint
  const open=random(seed+239)<(form===Form.Terrace?.215:.469)&&depth>=size*.5+.94
  return {u,size,wide,style,open}
}

export class Yards{
  private index:Uint32Array
  private view:DataView
  constructor(bytes:ArrayBuffer){
    this.index=new Uint32Array(bytes,0,6401)
    this.view=new DataView(bytes)
    if(this.index[0]!==header||this.index[6400]!==bytes.byteLength)throw Error('Invalid compound directory')
  }
  find(cell:number,offset:number):Yard|undefined{
    const d=this.view,start=this.index[cell]
    let l=0,r=(this.index[cell+1]-start)/stride-1
    while(l<=r){
      const n=(l+r)>>1,i=start+n*stride
      const at=d.getUint16(i,true)*4
      if(offset<at)r=n-1
      else if(offset>at)l=n+1
      else return {edge:d.getUint8(i+2),offset:d.getInt8(i+3)*.25,width:d.getUint8(i+4)*.125,
        depth:d.getUint8(i+5)*.125,form:d.getUint8(i+6) as Form}
    }
    return undefined
  }
}
