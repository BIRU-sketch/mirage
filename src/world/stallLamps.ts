import {smooth,type Relief} from './geo.ts'
import {pitch} from './fixtures.ts'
import {random} from './movement.ts'
import type {Pitch} from './trades.ts'

export const awningBulb={x:-.33,y:2.092,z:1.29} as const
export const floorLift=.048
export const stallShade=(id:number)=>random(id+18)
const radius=5.92

/** Fixed bulb positions follow the per-stall height and slope of the
 * fabric in moving.vert.glsl. Work from the whole market, including
 * fixtures outside the camera frustum which illuminate the near pavement.
 * An advancing clock requantizes the curtain schedule only during trading
 * transitions. Geometry, colour and orientation remain fixed. */
export class StallLamps{
  private fixtures:Float32Array
  private shades:Float32Array
  private on:Float32Array
  private state=-1
  private enabled=0
  constructor(sites:Pitch[],terrain:Pick<Relief,'at'>){
    const p=sites.length
    this.fixtures=new Float32Array(p*pitch)
    this.on=new Float32Array(p*pitch)
    this.shades=new Float32Array(p)
    const b=awningBulb
    for(let j=0;j<p;j++){
      const {x,z,dx,dz,id}=sites[j]
      const h=this.shades[j]=stallShade(id)
      const amount=smooth(1.5,2.6,b.y)
      const rise=amount*(.48*(h-.373)+b.x*.025*(.72-h))
      const power=.623+random(id+721)*.337
      this.fixtures.set([x+dx*b.x-dz*b.z,terrain.at(x,z)+floorLift+b.y+rise,z+dz*b.x+dx*b.z,
        radius,power,power*.614,power*.286,.872],j*pitch)
    }
  }
  phase(x:number,z:number,hour:number){
    if(x< -3310||x> -1610||z< -6300||z> -4470)return -1
    // Clamp the long fully-open and fully-closed parts of the cycle.
    return Math.max(520,Math.min(654,Math.round(Math.abs(hour-12.68)*100)))
  }
  lights(state:number){
    if(state!==this.state){
      this.state=state
      this.enabled=0
      if(state>=0&&state<654){
        const src=this.fixtures,out=this.on
        for(let j=0;j<this.shades.length;j++){
          const level=1-smooth(5.2,5.68,state*.01-this.shades[j]*.86)
          if(level<.003)continue
          const i=j*pitch,k=this.enabled
          for(let v=0;v<pitch;v++)out[k+v]=src[i+v]
          for(let v=4;v<7;v++)out[k+v]*=level
          this.enabled+=pitch
        }
      }
    }
    return this.on.subarray(0,this.enabled)
  }
}
