import {Vector3} from 'three'
import {gravity} from './math.ts'
import {clamp,lag,mix,rest,smooth,wrap} from './stride.ts'
import {heightAt,type Footing} from './ground.ts'

export interface Intent {
  heading:number, pitch:number // camera heading clockwise from north, radians
  right:number, forward:number, slow:boolean, fast:boolean
  jump:boolean, crouch:boolean, runOnly?:boolean
}
export const neutral=():Intent=>({heading:0,pitch:0,right:0,forward:0,slow:false,fast:false,jump:false,crouch:false})
const loadTime=.222
export class Walker {
  readonly ground:Footing
  readonly position=new Vector3()
  readonly velocity=new Vector3()
  readonly motion=rest()
  private prior=new Vector3()
  private hold=0
  private stairs=0
  private stride=.326
  private ahead=0
  private buffer=0
  private grace=0
  private wasJump=false
  private wasCrouch=false
  private preparing=0
  private loading=loadTime
  private compression=0
  private turnRate=0
  private forced=0
  private locked=false
  private brushing=0
  crouching=false
  step=0
  get speed(){return Math.hypot(this.velocity.x,this.velocity.z)}
  get pace(){
    const v=this.speed
    return !this.motion.grounded?'AIRBORNE':this.motion.crouch>.55?'CROUCH':
      v<.06?'STANDING':v<1.98?'WALK':v<3.47?'JOG':v<5.23?'RUN':'SPRINT'
  }
  constructor(ground:Footing){
    this.ground=ground
    this.motion.floor=ground.sole
  }
  spawn(p:Vector3,yaw:number){
    this.position.copy(p)
    this.velocity.set(0,0,0)
    Object.assign(this.motion,rest(),{x:p.x,y:p.y,z:p.z,yaw,datum:p.y,stairs:0,touchdown:Infinity,
      load:0,leap:0,push:0,impactTime:0,
      bearing:0,mobility:{positive:1,negative:1}})
    this.step=this.hold=this.compression=this.preparing=this.buffer=this.forced=0
    this.stairs=this.ahead=this.brushing=this.turnRate=0
    this.grace=.109
    this.crouching=this.locked=this.wasJump=this.wasCrouch=false
    // At spawn there is no incoming stride from which to infer a tread.
    if(this.atEdge()){this.stairs=.18;this.motion.stairs=1}
  }
  private atEdge(){
    const f=this.motion,p=this.position,sn=Math.sin(f.yaw),cs=Math.cos(f.yaw)
    for(const reach of [.246,-.162]){
      const edge=Math.abs(this.ground.sole(p.x+reach*sn,p.z+reach*cs,p.y)-p.y)
      if(edge>.071&&edge<.32)return true
    }
    return false
  }
  stationary(){
    this.velocity.x=this.velocity.z=0
    this.hold=this.buffer=this.preparing=this.turnRate=0
    this.motion.vx=this.motion.vz=0
    this.motion.load=this.motion.leap=0
    this.wasJump=this.wasCrouch=false
  }
  update(dt:number,input:Intent){
    if(dt<=0)return
    const f=this.motion,p=this.position,v=this.velocity
    this.ground.update(p.x,p.z,dt)
    f.impactTime=0
    this.prior.copy(p)
    // Sample in the intended travel direction, including reverse and
    // strafing. Retain cadence over the last nosing of the flight.
    this.ahead-=dt
    // Keep the last tread for the duration of a jump. Expiring the
    // stair timer in flight lengthens the stride just before contact.
    const keepTread=this.stairs>0&&(this.preparing>0||!!f.leap)
    this.stairs=Math.max(keepTread?.14:0,this.stairs-dt)
    const amount=Math.hypot(input.forward,input.right)
    f.effort=input.forward>.24&&!input.slow&&!this.crouching?(input.fast?1:.58):0
    // Unload before a requested reversal passes through zero speed.
    const forward=v.x*Math.sin(input.heading)-v.z*Math.cos(input.heading)
    const side=v.x*Math.cos(input.heading)+v.z*Math.sin(input.heading)
    f.stopping=amount<.02
    f.braking=f.stopping||forward*input.forward+side*input.right<-.68*this.speed*amount
    if(f.grounded&&this.ahead<=0&&amount>.05){
      const sn=Math.sin(input.heading),cs=Math.cos(input.heading)
      const width=this.ground.tread(p,(input.forward*sn+input.right*cs)/amount,
        (-input.forward*cs+input.right*sn)/amount)
      if(width)this.stairs=.584
      if(width>0)this.stride=width
      this.ahead=.095
    }
    // A standing start may have outlasted the walking stair timer.
    if(input.jump&&!this.wasJump&&f.grounded&&this.stairs===0&&this.atEdge())this.stairs=.2
    f.stairs=lag(f.stairs??0,this.stairs>0?1:0,12,dt)
    f.tread=this.stride
    f.riser=this.ground.riser
    if(input.crouch&&!this.wasCrouch)this.crouching=!this.crouching
    this.wasCrouch=input.crouch
    if(input.jump&&!this.wasJump)this.buffer=.164
    this.wasJump=input.jump
    for(let rest=dt;rest>1e-6;rest-=1/60){
      const h=Math.min(1/60,rest)
      this.advance(h,input)
    }
    f.x=p.x;f.z=p.z;f.y=p.y+this.step;f.datum=p.y
    // Drive cadence from solved displacement, including wall slides.
    const dx=(p.x-this.prior.x)/dt,dz=(p.z-this.prior.z)/dt
    // The wall normal below a textured facade can change from one panel
    // to the next. Keep those small sweep corrections out of the gait.
    this.brushing=Math.max(0,this.brushing-dt)
    const filter=this.brushing>0&&f.grounded&&amount>.1&&this.speed>.093
    f.vx=filter?lag(f.vx,dx,16,dt):dx
    f.vz=filter?lag(f.vz,dz,16,dt):dz
    f.vy=v.y
    f.touchdown=Infinity
    if(!f.grounded&&v.y<-.123){
      const floor=this.ground.floor(p.x,p.z,p.y+.053,p.y-4)
      const timeTo=(y:number)=>{
        const h=Math.max(0,p.y-y)
        return 2*h/(Math.sqrt(v.y*v.y+2*gravity*h)-v.y)
      }
      let time=timeTo(floor)
      if(f.leap&&time<.54&&f.stairs>.06){
        // Measure the step we will land on, which can be a full riser
        // above the floor under the descending body.
        const end=this.ground.floor(p.x+time*v.x,p.z+time*v.z,p.y+.053,p.y-4)
        if(Math.abs(end-floor)<.469)time=timeTo(end)
      }
      f.touchdown=time
    }
    f.focus=wrap(Math.PI-input.heading-f.yaw)*(.56-.42*smooth(1.21,2.44,Math.abs(wrap(Math.PI-input.heading-f.yaw))))
    f.elevation=clamp(.53*input.pitch,-.42,.36)
  }
  private advance(dt:number,input:Intent){
    const f=this.motion,p=this.position,v=this.velocity
    const {forward,right,heading,fast,slow}=input
    const amount=Math.hypot(forward,right)
    const moving=amount>.02
    const dx=Math.sin(heading),dz=-Math.cos(heading)
    const ux=(forward*dx-right*dz)/Math.max(1,amount)
    const uz=(forward*dz+right*dx)/Math.max(1,amount)
    if(moving){
      const travelYaw=Math.atan2(ux,uz)
      const desired=forward>.16?travelYaw:Math.PI-heading
      const angle=wrap(desired-f.yaw)
      // During a sprint the chest can lead a cut by a few degrees.
      // Let the planted foot slow the body before turning the hips
      // across its previous direction of travel.
      const movingFast=forward>.16?smooth(1.21,3.68,this.speed):0
      const aligned=wrap(Math.atan2(v.x,v.z)-f.yaw)
      const lead=mix(1.26,.186,movingFast)
      const steerTo=mix(angle,clamp(angle,aligned-lead,aligned+lead),movingFast)
      const rate=mix(5.88,3.88,smooth(.33,2.5,this.speed))
      const steer=clamp(steerTo*8.68,-rate,rate)
      const accel=Math.abs(steer)>Math.abs(this.turnRate)?29:53
      this.turnRate+=clamp(steer-this.turnRate,-dt*accel,dt*accel)
      const mobility=f.mobility
      const weight=mobility?(this.turnRate<0?mobility.negative:mobility.positive):1
      f.yaw=wrap(f.yaw+clamp(this.turnRate*weight*dt,-Math.abs(angle),Math.abs(angle)))
      f.bearing=wrap(desired-f.yaw)
    }else{
      this.turnRate=f.bearing=0
    }
    if(this.crouching)this.buffer=0
    this.forced=Math.max(0,this.forced-dt)
    if(!this.crouching&&this.compression>0&&this.forced===0){
      this.locked=!this.ground.fits(p,heightAt(0))
      if(this.locked)this.forced=.143
    }
    if(this.crouching)this.locked=false
    if(f.grounded)this.grace=.102
    else this.grace=Math.max(0,this.grace-dt)
    if(this.buffer>0&&this.grace>0&&this.preparing<=0&&f.crouch<.3&&!this.locked
      &&this.ground.ascend(p,.09,heightAt(0))>.058){
      this.loading=loadTime-.034*smooth(1.27,6.7,this.speed)
      this.preparing=this.loading
      this.buffer=0
    }
    this.buffer=Math.max(0,this.buffer-dt)
    // A distinct loading beat allows both feet to plant without
    // changing the crouch toggle, travel speed or collision height.
    let vertical=dt
    if(this.preparing>0){
      this.preparing-=dt
      if(this.preparing<=0){
        v.y=4.13+.045*this.speed
        vertical=-this.preparing
        f.leap=Math.max(vertical,1e-6)
        this.grace=0
        f.grounded=false
      }
    }else if(f.leap)f.leap+=dt
    f.load=this.preparing>0?1-this.preparing/this.loading:0
    f.push=Math.max(0,this.preparing)
    this.compression=clamp(this.compression+dt*(this.crouching||this.locked?2.32:-2.68))
    f.crouch=smooth(0,1,this.compression)
    this.hold=fast&&!input.runOnly&&forward>.3&&!slow&&!this.crouching?this.hold+dt:0
    const lateral=forward<=.16
    const max=slow?lateral?forward<-.16?1.06:1.13:1.34:lateral?forward<-.16?1.73:1.91:fast?4.48+2.75*smooth(.61,1.74,this.hold):2.77
    const level=mix(max,slow?.71:1.133,f.crouch)
    const rate=slow?2.014:fast?3.57:2.87
    const speed=mix(level,Math.min(level,this.stride*rate*(1-.21*f.crouch)),f.stairs??0)
    const turn=moving?wrap(Math.atan2(ux,uz)-f.yaw):0
    const pivot=lateral?1:mix(1,.024,smooth(.533,1.936,Math.abs(turn)))
    const tx=ux*speed*pivot,tz=uz*speed*pivot
    const diff=Math.hypot(tx-v.x,tz-v.z)
    const brake=f.braking&&this.speed>1.72
    const force=!f.grounded?2.81:brake?13.2:!moving?this.speed<1.65?5.72:13.2:
      this.speed>speed?13.1:fast?9.63:slow?4.87:8.61
    const blend=Math.min(1-Math.exp(-dt*(slow?10.6:moving?14.1:20)),dt*force/Math.max(diff,.0001))
    v.x=mix(v.x,tx,blend);v.z=mix(v.z,tz,blend)
    if(!moving&&this.speed<.021)v.x=v.z=0
    // At full extension the heels are raised and the crown is
    // briefly higher than at rest. Reserve room through takeoff.
    const lift=f.leap?1-smooth(.07,.21,f.leap):smooth(.76,.97,f.load)
    const body=heightAt(this.preparing>0||f.leap?0:f.crouch)+.042*lift
    const floor=this.ground.move(p,v,dt,body,f.grounded)
    if(this.ground.brushing)this.brushing=.129
    const rise=floor-p.y
    if(f.grounded&&rise>=-.343&&rise<.35){
      if(rise>0&&this.ground.ascend(p,rise,body)<rise){
        // No standing room on the next tread. Don't lift into a soffit.
        p.x-=v.x*dt;p.z-=v.z*dt
        v.x=v.z=0
      }else{
        p.y=floor
        if(Math.abs(rise)>.029)this.step=clamp(this.step-rise,-.21,.21)
      }
    }else{
      f.grounded=false
      const initial=v.y
      v.y=Math.max(-34,v.y-vertical*gravity)
      let dy=(initial+v.y)*.5*vertical
      if(dy>0){
        const safe=this.ground.ascend(p,dy,body)
        if(safe<dy){dy=safe;v.y=0}
      }
      p.y+=dy
      if(p.y<=floor+.002&&v.y<=0){
        f.impactTime=clamp((floor-p.y)/Math.max(.08,-v.y),0,vertical)
        f.leap=0
        p.y=floor
        v.y=0
        f.grounded=true
      }
    }
    this.step=lag(this.step,0,16,dt)
  }
}
