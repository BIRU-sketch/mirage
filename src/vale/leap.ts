import type {Motion,Step,Stride} from './stride.ts'
import {clamp,gravity,mix,smooth} from './math.ts'

const newAnchor=()=>({x:NaN,z:0,h:0,offset:0,fromX:0,fromZ:0,fromY:0,ground:0,step:false})

/** Two-foot countermovement jump. Separate the capsule's ballistic
 * path from the posture inside it. Both shoes read the same time,
 * independently of the leg that happened to be in front on approach.
 * Ordinary falls still use the airborne part of the stride. */
export class Leap {
  preparing=0
  influence=0
  height=1
  liftOffset=0
  lean=0
  hips=0
  shoulder=0
  elbow=0
  spread=0
  tuck=0
  private airborne=false
  landed=false
  private anchors=[newAnchor(),newAnchor()]
  private launch=false
  get inFlight(){return this.airborne}
  private contact=Infinity
  private drive=0
  private pace=0
  private power=0
  reset(){
    this.airborne=false
    this.contact=Infinity
    this.preparing=this.influence=this.tuck=0
    this.landed=this.launch=false
    for(const p of this.anchors){p.x=NaN;p.step=false}
  }
  update(f:Motion,s:Stride,dt:number){
    this.liftOffset=0
    const load=f.load??0
    this.landed=false
    if(load>0&&this.preparing===0)for(const p of this.anchors){p.x=NaN;p.step=false}
    this.preparing=load
    const flying=f.leap??0
    this.tuck=0
    if(load>0){
      this.contact=Infinity
      this.airborne=false
      const brisk=smooth(.4,5.5,s.speed)
      this.pace=smooth(0,1.36,s.speed)
      this.influence=smooth(.0,.405,load)
      // Reach back during the dip. The arms reverse before the
      // knees extend, contributing to the upward impulse.
      const sweep=smooth(.244,1.29,load)
      this.drive=smooth(.732,1.,load)
      const dip=smooth(-.075,.598,load)
      const rise=clamp((load-.578)/.422)
      const depth=.193-.052*brisk
      const base=.995-.042*this.pace
      this.height=mix(base,.995-depth,dip)+(.047+depth-.039*brisk)*rise**1.71
      this.hips=mix(-.018,-.126+.051*brisk,dip)+.127*rise*rise
      this.lean=.078*brisk+.479*dip-.45*rise*rise
      this.shoulder=mix(-.665,1.117,sweep)
      this.elbow=.526+.573*sweep
      this.spread=.213+.046*dip
    }else if(flying){
      this.launch=!this.airborne
      this.airborne=true
      this.influence=1
      const time=flying
      const brace=smooth(.306,.008,f.touchdown??1)
      // A short overhead obstruction can truncate the ascent at
      // any time. Reach down as soon as the actual floor approaches.
      const fold=smooth(.008,.348,time)*smooth(-3.48,-.176,f.vy)*(1-brace)
      this.tuck=fold
      const lift=smooth(.0,.154,time)
      const swing=smooth(.244,1.29,1+time/.222)
      const landing=smooth(1.37,6.27,s.speed)
      this.height=mix(1.042-.039*smooth(.4,5.5,s.speed),.999,lift)-.061*fold-(.037+.029*landing)*brace
      this.hips=-.017-.07*fold+.031*this.pace*lift-(.026-.027*landing)*brace
      this.lean=.025+.104*this.pace+.349*fold+.108*brace
      const clear=smooth(.068,.478,time)
      this.shoulder=mix(-.665,1.117,swing)+.158*lift-1.578*clear-.127*brace
      this.elbow=.526+.573*swing-.15*fold-.52*brace
      this.spread=.259+.338*clear-.032*brace
    }else{
      if(this.airborne){
        this.landed=true
        this.contact=f.impactTime??0
        this.power=clamp(s.impact*Math.exp(8.4*dt)*1.47,.151,1.237)
        this.airborne=false
      }
      const t=this.contact
      this.contact+=dt
      if(t>.436){this.influence=0;return}
      const fast=smooth(1.37,6.27,s.speed)
      const ratio=t/mix(.104,.059,fast)
      const sink=ratio*Math.exp(1-ratio)*this.power
      this.influence=1-smooth(.042,mix(.408,.192,fast),t)
      this.height=.962-.029*fast-(.162-.086*fast)*sink+.031*smooth(.17,.391,t)
      this.hips=-.042+.058*fast-(.079-.042*fast)*sink
      this.lean=.146+.128*this.pace+.316*sink
      this.shoulder=-.43+(.877-.327*fast)*sink
      this.elbow=.576+(.343-.124*fast)*sink
      this.spread=.565-.364*smooth(0,.23,t)
    }
  }
  // A sideways shuffle can land far outside the hips on a normal
  // stride. Keep both feet beneath the body to absorb a jump instead.
  landingX(s:Stride,foot:Step,x:number){
    return mix(x,foot.sign*.128+.110*s.lateral,Math.abs(s.lateral))
  }
  landingZ(s:Stride,foot:Step,z:number){
    return mix(z,-.127+.022*foot.sign,s.backward)-(s.airLead===foot.sign?0:.054*s.move*s.forward)
  }
  private foot(s:Step,progress:number,v:number,forward:number,lateral:number){
    const fast=smooth(.45,4.6,v)
    const heading=.438*progress
    // The push rolls the heel up while the toe stays on the ground.
    const bend=.274*Math.tanh(heading/.274)
    const toe=.132*Math.sin(heading)+.074*Math.cos(heading)
      +.069*Math.sin(heading-bend)+.003*Math.cos(heading-bend)
    const sole=.132*Math.sin(heading)+.074*Math.cos(heading)+.012*Math.cos(heading-bend)
    const advance=.201+.074*Math.sin(heading)-.132*Math.cos(heading)
      +.003*Math.sin(heading-bend)-.069*Math.cos(heading-bend)
    const last=-(.104*this.pace+.099*fast)*forward+.037*s.sign*(1-.47*this.pace)
    return {heading,bend,advance,z:last+advance,y:Math.max(sole,toe),x:s.sign*(.119-.013*fast)-.068*lateral*this.pace}
  }
  collect(foot:Step,f:Motion,s:Stride){
    const phase=this.preparing
    const steps=(f.stairs??0)>.06&&!!f.floor
    const weight=smooth(.012,steps?.742:.624+.079*s.run,phase)
    const aim=this.foot(foot,this.drive,s.speed,s.forward,s.lateral)
    const time=f.push??0
    const distance=Math.min(.515,time*(s.speed+.5*time*s.accel))
    let x=aim.x+distance*s.lateral,z=aim.z+distance*s.forward
    const y=f.y
    const sn=Math.sin(f.yaw),cs=Math.cos(f.yaw)
    const pin=this.anchors[foot.sign<0?1:0]
    if(steps&&!pin.step){
      // During a stair jump, blend from the shoes as they were when
      // the dip started. The interrupted stride may change treads.
      const hit=foot.jumpTread(f,f.x+time*f.vx,f.z+time*f.vz,f.datum??f.y)
      pin.h=hit.y;pin.x=hit.x;pin.z=hit.z
      pin.ground=f.y+foot.sole.y
      const a=foot.ankle
      pin.fromX=f.x+cs*a.x+sn*a.z
      pin.fromZ=f.z-sn*a.x+cs*a.z
      pin.fromY=f.y+a.y
      pin.step=true
    }
    if(steps||weight>.964){
      // Once loaded, trust the actual contact even if input changes
      // between the last flat frame and takeoff.
      if(Number.isFinite(pin.x)){
        x=(pin.x-f.x)*cs-(pin.z-f.z)*sn
        z=(pin.x-f.x)*sn+(pin.z-f.z)*cs+aim.advance
      }else{
        pin.x=f.x+cs*x+sn*(z-aim.advance)
        pin.z=f.z-sn*x+cs*(z-aim.advance)
      }
    }
    const floor=steps?pin.h:f.floor?.(f.x+x*cs+z*sn,f.z-x*sn+z*cs,y)??y
    const support=Math.abs(floor-y)<.363?floor-y:0
    const a=foot.ankle
    const lift=Math.sin(Math.PI*weight)**.89*this.pace*(.048+.02*s.run)
    if(steps){
      const dx=pin.fromX-f.x,dz=pin.fromZ-f.z
      a.set(cs*dx-sn*dz,pin.fromY-f.y,sn*dx+cs*dz)
      foot.sole.y=pin.ground-f.y
    }
    // Lift before travelling across a higher step. When descending,
    // clear the front of the old step before lowering the foot.
    const delta=support-foot.sole.y
    const changed=steps&&Math.abs(delta)>.072
    const early=smooth(0,.556,weight),late=smooth(.462,1,weight)
    const vertical=changed?delta>0?early:late:weight
    const cross=changed?delta>0?late:early:weight
    a.set(mix(a.x,x,cross),mix(a.y,aim.y+support,vertical)+lift,mix(a.z,z,cross))
    foot.pitch=mix(foot.pitch,aim.heading,weight)
    foot.toe=mix(foot.toe,aim.bend,weight)
    foot.roll*=1-weight
    foot.twist*=1-weight
    foot.sole.y=mix(foot.sole.y,support,weight)
    if(f.floor)a.y+=foot.liftNeeded(f)
    if(weight===1)foot.stance=true
  }
  fly(foot:Step,s:Stride,f:Motion,x:number,z:number){
    const a=this.foot(foot,1,s.speed,s.forward,s.lateral)
    const pin=this.anchors[foot.sign<0?1:0]
    const t=f.leap??0
    if(this.launch||!Number.isFinite(pin.x)){
      const origin=(f.datum??f.y)-t*(f.vy+.5*gravity*t)
      pin.offset=pin.step&&Math.abs(pin.h-origin)<.29?pin.h-origin:0
      const sn=Math.sin(f.yaw),cs=Math.cos(f.yaw)
      if(Number.isFinite(pin.x)){
        const u=pin.x-f.x+f.vx*t,w=pin.z-f.z+f.vz*t
        pin.x=u*cs-w*sn;pin.z=u*sn+w*cs+a.advance
      }else{pin.x=a.x;pin.z=a.z}
    }
    const steps=(f.stairs??0)>.06&&!!f.floor
    const load=steps?smooth(.063,.237,t):smooth(-.009,.217,t)
    const delay=steps?t*s.speed:0
    const prepare=smooth(.296,.012,f.touchdown??1)
    const fold=this.tuck
    const y=mix(a.y,.139+.241*fold,load)
    const pitch=mix(a.heading,.576-.267*fold,load)
    const offset=pin.offset*(1-load)
    this.liftOffset+=offset*.5
    const outward=foot.sign*(.119+.019*fold)
    const forward=.037*foot.sign-.098*this.pace+.117*fold
    // Bring both feet under the knees, then reach toward the new
    // point of contact. Keep a small stagger in the fore-aft axis.
    const remaining=f.touchdown??1
    const sweep=remaining<.093?remaining*(1-remaining/.093)**2*s.speed*.72:0
    let dz=this.landingZ(s,foot,z)+sweep*s.forward
    let dx=this.landingX(s,foot,x)+sweep*s.lateral
    if(steps&&prepare>0){
      const h=(f.datum??f.y)+remaining*(f.vy-.5*gravity*remaining)
      const hit=foot.jumpTread(f,f.x+remaining*f.vx,f.z+remaining*f.vz,h)
      const sn=Math.sin(f.yaw),cs=Math.cos(f.yaw)
      const u=hit.x-f.x,w=hit.z-f.z
      dx=cs*u-sn*w;dz=sn*u+cs*w
    }
    foot.ankle.set(mix(mix(pin.x-delay*s.lateral,outward,load),dx,prepare),
      mix(y,.086,prepare)+((f.datum??f.y)-f.y)+offset,mix(mix(pin.z-delay*s.forward,forward,load),dz,prepare))
    foot.pitch=pitch*(1-prepare)
    foot.toe=a.bend*(1-load)
    foot.roll=0
    foot.twist=foot.sign*.04*fold
    foot.sole.y=0
  }
}
