import {radians,wrap} from './geo.ts'

export const HOURS=365*24,STRIDE=12
/** Local sky directions in the same east, up, south space as the drone.
 * Hermite interpolation on XYZ avoids azimuth wrap and a singularity
 * near the two passes of the Sun through zenith. */
export class Almanac{
  private data:Int16Array
  private output=new Float64Array(STRIDE)
  constructor(buffer:ArrayBuffer){
    if(buffer.byteLength!==(HOURS+3)*2*STRIDE)throw new Error('Sky calendar has the wrong length')
    this.data=new Int16Array(buffer)
  }
  at(day:number,hour:number){
    const time=wrap((day-1)*24+hour,HOURS),entry=Math.floor(time)
    const k=entry*STRIDE,t=time-entry,values=this.data,temp=this.output
    for(let i=0;i<STRIDE;i++){
      const j=k+i
      const a=values[j],b=values[j+STRIDE],c=values[j+2*STRIDE],d=values[j+3*STRIDE]
      const value=b+.5*t*((c-a)+t*((2*a-5*b+4*c-d)+t*(3*(b-c)+d-a)))
      temp[i]=value*(i===3||i===7?1/5000000:i===8||i===9?radians/2048:1/32767)
    }
    return temp
  }
}

