import {Matrix4,type Camera} from 'three'

type Record={x:number,y:number,z:number,frame:number}
export const invalidMotion=240/255
const step=.0003
function symbol(n:number){
  return 7+Math.sign(n)*Math.round(Math.sqrt(Math.abs(n)/step))
}

/** The raw scene is opaque. Pack backwards motion in its spare byte, in
 * fractions of viewport height. 15 x 15 codes give finer precision near
 * zero, leaving space for untracked motion and an opaque static sample.
 * The temporal pass already corrects for camera motion separately. */
export function encodeFlow(du:number,dv:number){
  if(!(Math.abs(du)<.01685&&Math.abs(dv)<.01685))return invalidMotion
  return (symbol(du)+15*symbol(dv))/255
}

export class MotionField{
  private previous=new Matrix4()
  private current=new Matrix4()
  private lastAspect=1
  private aspect=1
  private index=new Map<number,Record>()
  private frame=0
  update(camera:Camera){
    this.frame++
    this.previous.copy(this.current)
    this.lastAspect=this.aspect
    const projection=camera.projectionMatrix
    this.aspect=projection.elements[5]/projection.elements[0]
    this.current.multiplyMatrices(projection,camera.matrixWorldInverse)
    if(this.frame%45===0){
      for(const [id,p] of this.index)if(p.frame<this.frame-1)this.index.delete(id)
    }
  }
  /** Both points use the previous view, exactly as in the reconstruct pass.
   * A first sighting, cut, teleport or clipped point gets no history. */
  at(id:number,x:number,y:number,z:number){
    const p=this.index.get(id),frame=this.frame
    if(!p){
      this.index.set(id,{x,y,z,frame})
      return invalidMotion
    }
    const dx=p.x-x,dy=p.y-y,dz=p.z-z,gap=frame-p.frame
    p.x=x;p.y=y;p.z=z;p.frame=frame
    if(gap!==1||dx*dx+dy*dy+dz*dz>13**2)return invalidMotion
    if(dx===0&&dy===0&&dz===0)return 112/255
    const m=this.previous.elements
    const w=m[3]*x+m[7]*y+m[11]*z+m[15]
    const dw=m[3]*dx+m[7]*dy+m[11]*dz
    if(w<.1||w+dw<.1)return invalidMotion
    const f=.5/(w+dw)
    const u=(m[0]*x+m[4]*y+m[8]*z+m[12])/w
    const v=(m[1]*x+m[5]*y+m[9]*z+m[13])/w
    const du=(m[0]*dx+m[4]*dy+m[8]*dz-u*dw)*f
    const dv=(m[1]*dx+m[5]*dy+m[9]*dz-v*dw)*f
    return encodeFlow(du*this.lastAspect,dv)
  }
}
