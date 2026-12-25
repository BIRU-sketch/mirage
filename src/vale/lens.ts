import {Vector3, type PerspectiveCamera} from 'three'
import {radians} from '../world/geo.ts'
import {clamp,lag,mix,smooth} from './stride.ts'
import type {Walker} from './motor.ts'
import type {Drone} from '../flight/drone.ts'

/** Independent orbit, free to face the detective. A two-part boom handles
 * the shoulder offset before the pull-back, even in a narrow doorway. */
export class Chase {
  distance=3.37
  shoulder=1
  private actual=0
  private height=0
  private takeoff=0
  private offset=0
  private side=.308
  private ready=false
  private focus=new Vector3()
  private pivot=new Vector3()
  private ray=new Vector3()
  private target=new Vector3()
  get close(){return this.actual}
  zoom(delta:number){this.distance=clamp(this.distance*Math.exp(clamp(delta,-160,160)*.00174),1.21,8.6)}
  reset(){this.ready=false}
  update(d:Pick<Drone,'pitch'|'heading'|'fov'>,cam:PerspectiveCamera,actor:Walker,dt:number){
    const f=actor.motion
    const fast=smooth(3,7,actor.speed)
    const close=smooth(3.31,1.21,this.distance)
    const focus=mix(1.179,1.559,close)
    // Let a jump cross the frame instead of attaching the horizon
    // to the pelvis. Keep following the terrain, falls and lifts as
    // usual. A short boom or long lens leaves less room above the head.
    if(!this.ready||!f.leap)this.takeoff=f.y
    const span=Math.tan(cam.fov*radians*.5)
    const half=this.actual*span
    const crown=2.025 // groom plus room for toe extension and camera lag
    const aim=Math.max(focus,crown-.701*this.distance*span)
    const free=clamp(.8*half+aim-crown,0,.64)
    // A jump can finish on a higher surface. Settle the remaining
    // offset over several frames rather than lifting the full boom
    // on the first grounded sample.
    if(!this.ready)this.offset=0
    else if(f.leap)this.offset=free*clamp(f.y-this.takeoff)
    else if(this.offset>0)this.offset=this.offset<.0001?0:lag(this.offset,0,8.5,dt)
    const y=f.y+aim-.437*f.crouch-this.offset
    const ground=actor.ground
    const yaw=d.heading*radians,pitch=clamp(d.pitch,-68,54)*radians
    const sn=Math.sin(yaw),cs=Math.cos(yaw)
    this.side=lag(this.side,this.shoulder*(.32+.082*close)*(1-.42*fast),11.5,dt)
    const rate=f.grounded?14:f.leap?mix(20,14,smooth(.66,1.35,half)):18
    this.height=this.ready?lag(this.height,y,rate,dt):y
    this.focus.set(f.x,this.height,f.z)
    this.pivot.set(f.x+this.side*cs,this.height,f.z+this.side*sn)
    this.pivot.lerpVectors(this.focus,this.pivot,ground.clearance(this.focus,this.pivot))
    this.ray.set(-sn*Math.cos(pitch),-Math.sin(pitch),cs*Math.cos(pitch))
    const length=this.distance+.35*fast
    const allowed=length*ground.clearance(this.pivot,this.target.copy(this.pivot).addScaledVector(this.ray,length),.133)
    this.actual=this.ready?Math.min(allowed,lag(this.actual,allowed,8.47,dt)):allowed
    const centered=smooth(.59,1.43,this.actual)
    this.pivot.lerp(this.focus,.82*(1-centered))
    this.target.copy(this.pivot).addScaledVector(this.ray,this.actual)
    if(centered<1)this.actual*=ground.clearance(this.pivot,this.target,.132)
    cam.position.copy(this.pivot).addScaledVector(this.ray,this.actual)
    cam.rotation.set(pitch,-yaw,0,'YXZ')
    const lens=clamp(d.fov-6+fast*6+9*(1-centered),36,81)
    const zoom=this.ready?lag(cam.fov,lens,6,dt):lens
    if(Math.abs(cam.fov-zoom)>.005){cam.fov=zoom;cam.updateProjectionMatrix()}
    cam.updateMatrixWorld()
    this.ready=true
  }
}
