import {Vector3} from 'three'
import {channels,tracks} from './tracks.ts'

import {clamp,gravity,lag,mix,smooth,wrap} from './math.ts'
import {trackFoot,trackLift,trackPitch} from './running.ts'
import {Leap} from './leap.ts'
export {TAU,clamp,lag,mix,smooth,wrap} from './math.ts'

export type Underfoot=(x:number,z:number,near:number)=>number
export interface Motion {
  /** Origin beneath the pelvis, in metres. Yaw zero faces south (+Z). */
  x:number,y:number,z:number,yaw:number
  vx:number,vy:number,vz:number,grounded:boolean,crouch:number
  floor?:Underfoot
  /** Requested jump. Load fraction, seconds to push-off, seconds aloft
   * and the fraction of a frame spent on the ground after impact. */
  load?:number,push?:number,leap?:number,impactTime?:number
  effort?:number,stopping?:boolean,braking?:boolean,stairs?:number,tread?:number,riser?:number,touchdown?:number,datum?:number
  /** Local heading and elevation of the object of attention, in radians. */
  focus?:number,elevation?:number,wind?:number
  /** Desired turn and the previous support leg's freedom to pivot. */
  bearing?:number
  mobility?:{negative:number,positive:number}
}
export const rest=():Motion=>({x:0,y:0,z:0,yaw:0,vx:0,vy:0,vz:0,grounded:true,crouch:0})

function read(track:Int16Array,phase:number,k:number){
  const n=phase*48
  const i=Math.floor(n)
  return mix(track[i%48*channels+k],track[(i+1)%48*channels+k],n-i)*.001
}

/** The ankle and toe move around the *same* contact, including while the
 * body changes bearing. Keep the contact in world space, IK in body space. */
export class Step {
  // Contact points persist through a stance and become the last push-off.
  x=0;y=0;z=0;yaw=0;grade=0;bank=0
  phase=0;stance=false;valid=false
  planted=false;flightProgress=0
  readonly ankle=new Vector3()
  readonly sole=new Vector3()
  pitch=0;roll=0;toe=0;twist=0
  readonly sign:number
  private liftPhase=.574
  private starting=false
  private restart=false
  private supportLimit=1
  private lastSupport=false
  private departure=0
  begin(phase:number){
    this.restart=false
    const flat=this.collectSeconds>0&&this.ankle.y-this.sole.y<.103&&Math.abs(this.pitch-this.grade)<.061
    if(this.valid&&!flat&&(!this.stance||this.collectSeconds>0))this.follow()
    else this.recovery=0
    this.stance=true
    this.phase=phase
    this.starting=phase>.5
    this.supportLimit=1;this.departure=0
    this.liftPhase=phase
    this.targeting=false
  }
  private collectFrom=new Vector3()
  private collectTo=new Vector3()
  private collectFloor=0
  private collectAt=0
  private collectSeconds=0
  private followThrough=0
  private prop=false
  private startPitch=0
  private startBank=0
  private startToe=0
  private startYaw=0
  constructor(sign:number){this.sign=sign}
  private recovery=0
  private takeoff=new Vector3()
  private liftAngles=new Vector3()
  leave(){
    this.recovery=0
    this.restart=false
    this.takeoff.copy(this.ankle)
    this.liftAngles.set(this.pitch,this.toe,this.roll)
    this.targeting=this.stance=this.starting=false
  }
  follow(){
    this.leave()
    this.recovery=.126
  }
  resume(){
    this.leave()
    this.restart=true
    this.starting=true
    this.liftPhase=.5
  }
  private target=new Vector3()
  private targeting=false
  get destination(){return this.targeting?this.target.y:this.y}
  /** Resolve a whole shoe to a tread. Keep a little room at the riser.
   * A small overhang on the dropping side is safe. */
  private fit(f:Motion,x:number,z:number,support?:Step){
    const {y,yaw,floor,stairs=0}=f
    const base=floor?.(x,z,y)??y
    const goal=this.target.set(x,Math.abs(base-y)<.512?base:y,z)
    if(!floor||stairs<.057)return goal
    const sn=Math.sin(yaw),cs=Math.cos(yaw)
    const at=(d:number,near=y)=>floor(x+sn*d,z+cs*d,near)
    const expected=support?.valid&&Math.abs(support.y-this.y)>.075&&stairs>.37&&Math.abs(f.riser??0)>.06?
      support.y+(f.riser??0):undefined
    let best=Infinity
    for(const off of [0,-.022,.022,-.043,.043,-.066,.066,-.089,.089,-.113,.113,-.139,.139,-.168,.168,-.193,.193]){
      // Candidates are ordered by offset. No further one can improve
      // on this solution once the distance cost alone exceeds it.
      if(Math.abs(off)*.48>=best)break
      const mid=at(.06+off)
      if(Math.abs(mid-y)>.417)continue
      // A descending toe can be three risers below the capsule. Probe
      // from the proposed tread so it still sees the adjacent edge.
      const heel=at(off-.069,mid)-mid,toe=at(off+.205,mid)-mid
      const miss=expected===undefined?0:Math.min(.32,Math.abs(expected-mid))
      const risk=Math.max(0,heel,toe)*9+(Math.abs(heel)+Math.abs(toe))*.153+Math.abs(off)*.48+miss*.846
      if(risk<best){best=risk;goal.set(x+sn*off,mid,z+cs*off)}
    }
    return goal
  }
  private landingPoint=new Vector3()
  /** Centre a two-foot plant on the step under the body. Find the
   * actual rising edge under each shoe. On short treads the dropping
   * edge can tolerate a small overhang. */
  jumpTread(f:Motion,x:number,z:number,level:number){
    const sn=Math.sin(f.yaw),cs=Math.cos(f.yaw)
    const lateral=this.sign*.114
    x+=lateral*cs;z-=lateral*sn
    const at=(d:number)=>f.floor!(x+d*sn,z+d*cs,level)
    const mid=at(0)
    const h=Math.abs(mid-level)<.362?mid:level
    let along=-.066
    for(const dir of [1,-1]){
      const span=dir>0?.211:.083
      let lo=0,hi=span+along*dir
      if(at(dir*hi)<h+.067)continue
      for(let i=0;i<6;i++){
        const d=(lo+hi)*.5
        if(at(dir*d)<h+.067)lo=d
        else hi=d
      }
      along=(lo-span)*dir
      break
    }
    return this.landingPoint.set(x+sn*along,h,z+cs*along)
  }
  /** The same heel, ball and toe pivots as the two shoe bones. A coarse
   * ankle ray misses the end of a shoe as it swings around a stair edge. */
  private clearance(f:Motion,x:number,z:number,pitch:number,toe:number,roll:number,twist:number){
    const yaw=f.yaw+twist,s=this.sign
    const sy=Math.sin(yaw),cy=Math.cos(yaw),sp=Math.sin(pitch),cp=Math.cos(pitch)
    const st=Math.sin(toe),ct=Math.cos(toe),sr=Math.sin(roll),cr=Math.cos(roll)
    const ground=f.datum??f.y
    const at=(u:number,v:number,w:number)=>{
      const a=u*cr-v*sr,b=u*sr+v*cr,d=b*sp+w*cp
      const h=f.floor!(x+a*cy+d*sy,z-a*sy+d*cy,ground)
      return Math.abs(h-ground)<.5?h-f.y-(b*cp-w*sp):-10
    }
    return Math.max(at(-s*.005,-.086,-.066),
      at(s*.011,-.074-.012*ct-.001*st,.132+.012*st-.001*ct),
      at(s*.007,-.074-.003*ct+.069*st,.132+.003*st+.069*ct))
  }
  liftNeeded(f:Motion){
    const a=this.ankle,sn=Math.sin(f.yaw),cs=Math.cos(f.yaw)
    const x=f.x+a.x*cs+a.z*sn,z=f.z-a.x*sn+a.z*cs
    return Math.max(0,this.clearance(f,x,z,this.pitch,this.toe,this.roll,this.twist)-a.y)
  }
  /** Bring the unweighted shoe home first. Only the foot in the air
   * changes its point of support. A short stop may require just one step. */
  gather(f:Motion,delay:number,dt:number,previousY:number,lead=.044){
    const {x,y,z,yaw,crouch}=f
    const s=this.sign,sn=Math.sin(yaw),cs=Math.cos(yaw)
    this.followThrough=0;this.prop=false
    this.collectFloor=previousY+this.sole.y
    this.collectFrom.set(x+this.ankle.x*cs+this.ankle.z*sn-f.vx*dt,
      previousY+this.ankle.y,z-this.ankle.x*sn+this.ankle.z*cs-f.vz*dt)
    const lateral=s*(.119+.024*crouch),front=s*(.037+.023*crouch)
    let tx=x+lateral*cs+front*sn+f.vx*lead,tz=z-lateral*sn+front*cs+f.vz*lead
    if(Math.hypot(this.x-tx,this.z-tz)<((f.stairs??0)>.1?.138:.055)&&this.stance&&Math.abs(wrap(this.yaw-yaw))<.14){
      tx=this.x;tz=this.z
    }
    this.collectTo.copy(this.fit(f,tx,tz))
    this.targeting=false
    const distance=Math.hypot(this.collectFrom.x-tx,this.collectFrom.z-tz)
    this.startPitch=this.pitch
    this.startBank=this.roll
    this.startToe=this.toe
    this.startYaw=this.twist+yaw
    this.collectAt=delay
    const transition=Math.abs(this.collectFrom.y-.086-this.collectTo.y)
    this.collectSeconds=distance<.008?.049:clamp(.128+distance*.305,.156,.307)
    if((f.stairs??0)>.1&&transition>.073)this.collectSeconds=Math.max(this.collectSeconds,clamp(.247+.704*transition,.319,.464))
    return distance<.008?0:this.collectSeconds*.955
  }
  /** Fold the end of a run into a pair of short steps. The projected
   * rest point replaces the next full running stride, which would be
   * much too far away by the time the foot came back down. */
  brake(f:Motion,dt:number,y:number,second:Step,pace:number){
    const v=Math.min(1.65,pace)
    const stop=v*v/11.44+(pace*pace-v*v)/26.4
    const time=Math.max(0,stop/pace-dt*.5)
    this.gather(f,0,dt,y,time)
    const distance=this.collectTo.distanceTo(this.collectFrom)
    const loaded=second.stance&&Math.abs(second.grade)<.12
    this.followThrough=smooth(.52,.79,this.phase)*smooth(.996,.887,this.phase)
    this.collectSeconds=clamp(.043+distance*.201+Math.max(0,this.ankle.y-.086)*.074,.093,.246)
    if(!loaded)this.collectSeconds*=1-.21*this.followThrough
    if(this.phase>.915&&this.ankle.y<.139){
      // Within a few centimetres of the pavement, finish the present
      // strike. Chasing a new destination here would skate a flat toe.
      const u=smooth(.139,.094,this.ankle.y)
      const x=this.collectFrom.x+f.vx*.016*(1-u)
      const z=this.collectFrom.z+f.vz*.016*(1-u)
      this.collectTo.x=mix(this.collectTo.x,x,u)
      this.collectTo.z=mix(this.collectTo.z,z,u)
      this.collectSeconds=mix(this.collectSeconds,.027,u)
    }
    const delay=loaded?this.collectSeconds*.93:0
    second.gather(f,delay,dt,y,time)
    second.prop=loaded
    second.collectSeconds=loaded?.251:.277
  }
  private finish(f:Motion,time:number){
    const {x,y,z,yaw}=f
    const sn=Math.sin(yaw),cs=Math.cos(yaw)
    const from=this.collectFrom,to=this.collectTo
    if(this.prop){
      // Keep the rear toe at its current support point while rolling
      // through a braking step. Start the recovery at the rolled pose.
      const dz=(from.z-z)*cs+(from.x-x)*sn
      const roll=(a:number)=>.201+.074*Math.sin(a)-.132*Math.cos(a)
        +.003*Math.sin(a-.286*Math.tanh(a/.286))-.069*Math.cos(a-.286*Math.tanh(a/.286))
      const prev=Math.max(0,this.startPitch-this.grade)
      const angle=Math.max(prev,.982*smooth(.19,.577,-dz+roll(prev)))
      if(angle>prev){
        const travel=roll(angle)-roll(prev)
        from.x+=travel*sn;from.z+=travel*cs
        this.startPitch=angle+this.grade
        this.startToe=.286*Math.tanh(angle/.286)
        const toe=angle-this.startToe
        from.y=this.collectFloor+.074*Math.cos(angle)+.132*Math.sin(angle)
          +Math.max(.012*Math.cos(toe),.003*Math.cos(toe)+.069*Math.sin(toe))
      }
      if(time>=this.collectAt)this.prop=false
    }
    const step=clamp((time-this.collectAt)/this.collectSeconds)
    const blend=smooth(0,1,step)
    const up=to.y+.086>from.y
    const changesLevel=(f.stairs??0)>.1&&Math.abs(to.y+.086-from.y)>.073
    const t=changesLevel?smooth(up?.399:0,up?1:.589,step):mix(smooth(.086,.914,step),blend+step*(1-step)**2*1.64,this.followThrough)
    const dx=mix(from.x,to.x,t)-x,dz=mix(from.z,to.z,t)-z
    const distance=Math.hypot(from.x-to.x,from.z-to.z)
    const round=Math.sin(Math.PI*step)
    const arc=changesLevel?.064*round:Math.min(.038,distance*.27)*round**1.65*(1-.794*this.followThrough)
    this.pitch=mix(this.startPitch,this.grade,t)
    this.toe=this.startToe*(1-t)
    this.roll=mix(this.startBank,this.bank,t)
    this.twist=wrap(this.startYaw-yaw)*(1-t)
    const height=changesLevel?smooth(up?0:.477,up?.49:1,step):blend
    let h=mix(from.y,to.y+.086,height)-y+arc
    if(f.floor&&(f.stairs??0)>.1&&step<1){
      h=Math.max(h,this.clearance(f,x+dx,z+dz,this.pitch,this.toe,this.roll,this.twist))
    }
    this.ankle.set(dx*cs-dz*sn,h,dz*cs+dx*sn)
    this.sole.set(this.ankle.x,mix(this.collectFloor,to.y,blend)-y,this.ankle.z)
    this.x=x+dx; this.y=to.y; this.z=z+dz
    this.yaw=yaw+this.twist
    this.stance=step>=1||step===0&&this.stance
    return step<1
  }
  update(frame:Motion,beat:Stride,dt:number){
    const s=this.sign
    this.planted=false
    this.flightProgress=0
    const {x,y,z,yaw,floor,grounded,crouch,stairs=0}=frame
    const {speed,cycle,run,dash,move,forward,lateral,walk}=beat
    const side=s>0?5:12
    const other=s>0?beat.right:beat.left
    const a=beat.accents
    const running=run*(1-stairs)*(1-crouch)*smooth(.6,.96,forward)
    const sin=Math.sin(yaw),cos=Math.cos(yaw)
    const phase=(beat.phase+(s<0?.5:0))%1
    const contact=phase<this.phase-.5
    const start=!this.valid||Math.hypot(this.x-x,this.z-z)>5.25
    if(beat.collecting>=0&&!start&&this.collectSeconds){
      this.phase=phase
      this.finish(frame,beat.collecting)
      return
    }
    this.collectSeconds=0
    // Changing speed must never send a swinging leg back into its own
    // stance or scrub it backwards through an earlier part of the cycle.
    const anchor=Math.hypot(this.x-x,this.z-z)
    // A loaded leg cannot unwind a toe roll because the player released
    // Shift. Keep its last support window and carry that release into
    // the first part of the swing while the other leg takes a short step.
    if(start||contact){this.supportLimit=1;this.departure=0}
    if(this.stance||start||contact){
      if(running>.5)this.supportLimit=Math.min(this.supportLimit,beat.stance)
      this.departure=Math.max(this.departure,running)
    }
    // Once the remaining braking distance fits over the loaded leg,
    // let the other shoe take a final short step before rolling off.
    if(start||contact||!frame.braking||!this.stance)this.lastSupport=false
    if(frame.braking&&this.departure>.65&&forward>.91&&phase<.135&&(this.stance||contact)){
      const remaining=Math.min(1.65,speed)**2/11.44+Math.max(0,speed**2-1.65**2)/26.4
      const ahead=contact?.169:((this.x-x)*sin+(this.z-z)*cos)
      if(remaining-ahead<.494)this.lastSupport=true
    }
    // In a fast shuffle the leading shoe unloads first. The following
    // foot spends more of its cycle pushing the pelvis sideways.
    const leadSide=s*lateral>0
    const shuffle=beat.sidle*(1-stairs)*smooth(.62,.95,Math.abs(lateral))
    const fastSide=shuffle*smooth(.74,1.91,speed)
    const stance=mix(this.lastSupport?.526:Math.min(this.supportLimit,beat.stance),leadSide?.417:.521,fastSide)
    const over=anchor>.495+.087*run+.112*walk
    const landing=phase<stance&&(!this.starting||contact||start)&&(start||contact||this.stance&&(!over||phase<.095))
    if(contact||start)this.starting=false
    if(start&&this.restart)this.starting=true
    if(contact&&!start)this.restart=false
    if(!this.starting&&(landing||start||this.stance))this.liftPhase=start?stance:Math.min(stance,Math.max(.02,phase))
    const swing=landing?0:clamp((phase-this.liftPhase)/(1-this.liftPhase))
    this.planted=contact&&!start
    this.flightProgress=swing
    const inertia=Math.max(0,this.departure-running)*(1-smooth(.059,.393,swing))*(1-stairs)
    const racing=running+inertia
    const stride=speed/Math.max(.7,beat.predict)
    // In a shuffle the trailing boot lands outside the leading one.
    // Keep two lanes even when one full stride is almost a metre wide.
    const crossing=Math.abs(lateral)
    const sidestep=smooth(.51,.97,crossing)*(1-stairs)
    const spread=mix(.119,.065,move)+.003*walk+.045*crouch+Math.min(.242,stride*crossing*.267)
    const signZ=forward<-.1?-1:1
    // This target is for the next landing. The departing foot can
    // still be using its old running contact window after slowing down.
    const nextStance=frame.braking?stance:beat.stance
    const lead=mix(Math.min(.391,stride*nextStance*(mix(.438,.311,run)-.029*walk)),.148+.043*smooth(2.77,4.44,speed)+.024*dash,running)*(1-.13*crouch)
    const idleZ=(.037+.03*crouch)*s
    const pivoting=smooth(.42,3.2,Math.abs(beat.turn))*(1-stairs)
    const lane=.054+.213*stride+.025*crouch
    const width=s*(mix(spread,lane,shuffle)+.018*Math.sin(swing*Math.PI)+.048*pivoting)
    const aimX=width+lateral*lead*(1-.54*pivoting)
    const stagger=(.068-.041*sidestep)*s*crossing+shuffle*(leadSide?-.074:.077)
    const aimZ=forward*(lead+.082*move*beat.backward)*(1-.611*pivoting)+idleZ*(1-move)+stagger*move-.066*stairs
    if(!grounded&&frame.leap){
      beat.leap.fly(this,beat,frame,aimX,aimZ)
      this.stance=false
      this.phase=phase
      return
    }
    if(!grounded){
      // Falls and ledges can be entered mid-step.
      // Stay in the departure pose for the first instant, fold the trailing
      // leg through the apex, then extend the lead leg for the next impact.
      const leadFoot=beat.airLead===s
      const tuck=beat.tuck
      const blend=smooth(0,.219,beat.flight)
      const approach=beat.brace
      const trailing=leadFoot?0:move
      const dx=mix(aimX,width,trailing)
      const dz=mix(aimZ,-.292*forward,trailing)
      const dy=.086+trailing*(.097+run*.264)
      const pitch=mix(.139+tuck*(leadFoot?.08:.834),mix(-.185*move*(1-run),.78,trailing),approach)
      this.ankle.set(
        mix(s*(.133+.038*tuck),dx,approach),
        mix(.113+tuck*(leadFoot?.231:.316),dy,approach),
        mix(leadFoot?.055+.215*tuck:-.108-.245*tuck,dz,approach))
      this.ankle.lerpVectors(this.takeoff,this.ankle,blend)
      this.pitch=mix(this.liftAngles.x,pitch,blend)
      this.toe=this.liftAngles.y*(1-blend)
      this.roll=this.liftAngles.z*(1-blend)
      this.twist*=1-blend
      this.sole.y*=1-blend
      this.stance=false
      this.phase=phase
      return
    }
    const sn=Math.sin(yaw),cs=Math.cos(yaw)
    // Lead a pivot with the free foot. A planted foot stays where it
    // landed as the hip and torso come around above it.
    const anticipation=clamp(beat.turn*.089+clamp(frame.bearing??0,-.47,.47)*.226,-.538,.538)*(1-stairs)*smooth(3.66,1.16,speed)
    const opening=.085*s*walk+s*Math.max(-.105,s*anticipation)+shuffle*lateral*(leadSide?.272:-.02)
    const c=Math.cos(yaw+anticipation),d=Math.sin(yaw+anticipation)
    const endX=x+aimX*c+aimZ*d,endZ=z-aimX*d+aimZ*c
    const sample=(xx:number,zz:number)=>{
      const h=floor?.(xx,zz,y)??y
      return Number.isFinite(h)&&Math.abs(h-y)<.52?h:y
    }
    const plant=()=>{
      // Time of impact falls between frames. Rewind to the actual strike.
      const passed=start?(frame.impactTime??0):Math.min(dt,phase/cycle)
      const targetX=beat.leap.landed?beat.leap.landingX(beat,this,aimX):aimX
      const targetZ=beat.leap.landed?beat.leap.landingZ(beat,this,aimZ):aimZ
      const tx=x+targetX*c+targetZ*d-passed*frame.vx
      const tz=z-targetX*d+targetZ*c-passed*frame.vz
      if((beat.leap.landed||start&&speed<.03)&&stairs>.06&&floor)this.target.copy(this.jumpTread(frame,x,z,frame.datum??y))
      else if(start||!this.targeting)this.fit(frame,tx,tz,other)
      this.x=this.target.x;this.z=this.target.z;this.y=this.target.y
      this.targeting=false
      this.yaw=yaw+opening
      // Keep the outsole flat on a tread. A large discrete elevation
      // change under the toe is not the gradient of a plane.
      const front=sample(this.x+sn*.128,this.z+cs*.128)
      const back=sample(this.x-sn*.065,this.z-cs*.065)
      const across=sample(this.x+cs*.065,this.z-sn*.065)-sample(this.x-cs*.065,this.z+sn*.065)
      this.grade=Math.abs(back-front)>.106?0:Math.atan2(back-front,.193)
      this.bank=Math.abs(across)>.081?0:Math.atan2(across,.13)
      this.valid=true
    }
    if(start||contact)plant()
    if(landing&&pivoting>.1){
      // Roll around the ball as the pelvis comes through a change in
      // bearing. Keep the knee within the opening of the planted foot.
      const twist=wrap(yaw-this.yaw)
      const inside=twist*s>0
      const limit=inside?.225:.59
      const motion=clamp(twist-clamp(twist,-limit,limit),-dt*6,dt*6)
      const pivot=inside?-.052:.112
      this.x+=pivot*(Math.sin(this.yaw)-Math.sin(this.yaw+motion))
      this.z+=pivot*(Math.cos(this.yaw)-Math.cos(this.yaw+motion))
      this.yaw+=motion
    }
    this.phase=phase
    this.stance=landing&&grounded
    // A walking foot rolls over the ball before liftoff. Retain its
    // forward velocity as it leaves the floor, decelerate before strike.
    const t=smooth(0,1,swing)
    const stopping=this.departure*smooth(.02,.877,this.departure-running)
    const coast=this.starting?t:t+walk*swing*(1-swing)**2*(.426-1.17*swing)
    let lx=(this.x-x)*cos-(this.z-z)*sin
    let lz=(this.z-z)*cos+(this.x-x)*sin
    let ly=this.y-y
    const arc=Math.sin(swing*Math.PI)
    const drive=this.starting||landing?0:beat.drive
    const departure=lz+.1345+stride*(phase-this.liftPhase)
    let raceZ=0
    let rise=0
    if(!landing){
      if(start&&!this.restart){
        lx-=stride*phase*lateral
        lz-=stride*phase*forward
        this.x-=frame.vx*phase/cycle;this.z-=frame.vz*phase/cycle
      }
      const travel=stride*(1-this.liftPhase)*(1-swing)
      const tx=endX+travel*(lateral*cs+forward*sn)
      const tz=endZ+travel*(forward*cs-lateral*sn)
      if(stairs>.12||(1-phase)/cycle<.066){
        if(!this.targeting||stairs>.12&&Math.hypot(tx-this.target.x,tz-this.target.z)>.217){
          this.fit(frame,tx,tz,other)
          this.targeting=true
        }
      }else this.targeting=false
      const dx=this.targeting?this.target.x-x:tx-x,dz=this.targeting?this.target.z-z:tz-z
      rise=(this.targeting?this.target.y:sample(endX,endZ))-this.y
      const stepping=stairs*smooth(.04,.13,Math.abs(rise))
      // On the way up, clear the nosing before travelling. On the
      // descent pass over the edge first, then lower to the next tread.
      const pass=rise>0?smooth(.238,.983,swing):smooth(0,.738,swing)
      const climb=rise>0?smooth(0,.566,swing):smooth(.326,1,swing)
      lx=mix(lx,dx*cos-dz*sin,mix(t,pass,stepping))
      const goalZ=dz*cos+dx*sin
      // The lifted knee follows the turning hips while the shoe is
      // suspended. A straight chord between world-space contacts can
      // otherwise put the heel on the wrong side of the other knee.
      const guide=smooth(.01,.348,swing)*smooth(.998,.711,swing)*smooth(.234,.94,Math.max(run,pivoting))
      lx+=s*Math.max(0,.057-lx*s)*guide
      if(drive>0){
        const correction=(departure-trackFoot(0,dash))*(1-smooth(0,.292,swing))
        raceZ=mix(trackFoot(swing,dash)+correction,goalZ-.0025,smooth(.911,1,swing))
      }
      lz=mix(lz,goalZ,mix(coast,pass,stepping))
      ly+=rise*mix(smooth(rise>0?0:.32,rise>0?.68:1,swing),climb,stepping)
      // Ease through the recorded backswing, retain the world anchors at
      // both ends. Running brings the heel up and back beneath the seat.
      const swingZ=a[side+4]*(1+.14*dash)*(1-.37*crouch)*forward
      const capture=this.starting||forward<0?0:(1-smooth(1.38,7,Math.abs(beat.accel)))*(1-stairs)*(1-smooth(.716,.944,swing))
      lz+=clamp(swingZ-lz,-.4,.4)*smooth(0,.61,arc)*move*Math.abs(forward)*capture*(1-walk)*(1-racing)
      if((racing>0||stopping>0)&&!this.starting){
        // A running foot goes past the body, then starts coming back
        // *before* touchdown. Blend in the predicted fixed landing only
        // over the last part of that return. This avoids a late kick.
        const reach=a[side+4]*(.908+.082*dash)
        const finish=smooth(.904,1,phase)
        const approach=mix(reach,goalZ-.0025,finish)
        const arcCarry=stopping*smooth(0,.16,swing)*smooth(.84,.26,swing)
        // Let a turn end the previous forward stroke. Its captured
        // reach would pull the heel back even after changing bearing.
        const follow=mix(1-pivoting,1,running)*smooth(.38,.91,forward)*smooth(.68,1.89,speed)
        lz=mix(lz,approach,Math.max(arcCarry,racing*smooth(0,.19,swing))*follow)
      }
    }
    const grade=this.grade*(1-t)
    const toeOff=smooth((landing?stance:this.liftPhase)*mix(.67,.46,run),landing?stance:this.liftPhase,phase)
    const heel=smooth(.125,0,phase)*(.29-.26*run)
    const inFlight=smooth(0,.17,swing)*smooth(1,.81,swing)
    const lift=Math.max(move,inertia)*(1-.46*crouch)*(1-.73*stairs)
    const direction=Math.abs(forward)
    const push=(.739+.11*run)*toeOff-heel
    const atStrike=-(.29-.26*run)
    const roll=mix(mix(push,atStrike,smooth(.27,1,swing)),a[side+6],inFlight)
    // Separate the pivoting part from free ankle motion. During stance
    // pitch around a fixed heel or ball, even at a low display rate.
    // When turning across the body, a shorter plant can leave the
    // loaded foot a long way behind the hip. Begin the same toe roll
    // earlier, before a straight knee can lever the hips downward.
    const length=clamp((-lz-.131)/(.425+.035*smooth(1.36,1.56,speed)))
    const rollPhase=phase*.608/Math.max(.319,stance)
    const plantAngle=.963*Math.max(clamp((rollPhase-.308)/.30),length)**(2.76-.35*smooth(1.36,1.612,speed))
      -.298*smooth(.106,-.051,phase)/smooth(.106,-.051,0)
    const release=.963+3.59*swing
    const flyAngle=mix(mix(release,a[side+6]*.927,smooth(0,.153,swing)),-.298,smooth(.781,1,swing))
    const walkAngle=landing?plantAngle:flyAngle
    // Through a cut the loaded shoe can be wider than its usual
    // running line. Roll over the toe before the hip reaches the
    // limit of that longer diagonal, even on a shortened support.
    const diagonal=clamp((Math.hypot(lx,lz)-.128)/.454)*smooth(.06,.142,phase)*smooth(-.167,-.349,lz)
    const launch=.963*Math.max(clamp(phase/stance),diagonal)**2.91-.03*smooth(.1,0,phase)
    const airborne=mix(mix(.963+1.92*swing,a[side+6],smooth(.0,.154,swing)),-.03,smooth(.866,1,phase))
    const tilt=mix(mix(roll,walkAngle,walk),landing?launch:mix(airborne,trackPitch(swing,dash),drive),racing)
    // A stride from rest begins with the rear foot already under the
    // hips. It needs neither the last push-off nor a full backswing.
    const startAngle=.396*Math.sin(Math.PI*swing)*smooth(.78,.43,swing)+atStrike*smooth(.429,1,swing)
    const reverse=mix(.148*smooth(.14,0,phase)-.229*toeOff,.148,t)
    const backwards=smooth(-.14,-.824,forward)
    const tiltBack=a[side+6]-.054
    const reverseRoll=landing?(.442*smooth(.131,-.048,phase)-.211*smooth(.456,.629,phase)):tiltBack*.642
    const backAngle=mix(reverse,mix(tiltBack*.661,reverseRoll,.83),beat.backward)
    const lowAngle=mix(tilt,a[side+6]*.93,beat.low)
    const first=mix(startAngle,.397*smooth(.147,1,swing),backwards)+(this.restart?.33*run*arc:0)
    const angle=clamp((this.starting?first:signZ<0?backAngle:lowAngle)*lift*direction,-.47,1.64+.21*drive)
    const pivot=angle<0?-.066:.135
    const pitch=grade+angle+arc*.104*sidestep
    // Roll the shoe about the heel and the ball, splitting at the vamp.
    const rolledY=.086*Math.cos(pitch)+pivot*Math.sin(angle)
    const shift=pivot*(1-Math.cos(angle))+.086*Math.sin(angle)
    // Once the heel rises the forefoot bends to its natural limit,
    // then the whole shoe rotates over the end of the toe. Lock that
    // second pivot as well. It supplies the first part of knee flexion.
    const bend=.286*Math.tanh(Math.max(0,angle)/.286)
    const tipAngle=angle-bend
    const toeRoll=.201+.074*Math.sin(angle)-.132*Math.cos(angle)
      +.003*Math.sin(tipAngle)-.069*Math.cos(tipAngle)
    const pull=landing?(angle<=0?shift:toeRoll):mix(.1345,-.02816,coast)*lift
    const runPull=landing?(angle<=0?shift:toeRoll):.1345*(1-smooth(0,.19,swing))
    const drift=this.starting||signZ<0?shift*(1-inFlight):mix(mix(shift*(1-inFlight),pull,walk),runPull,racing)
    let ax=lx+Math.sin(opening)*drift
    let az=mix(lz+Math.cos(opening)*drift,raceZ,drive)
    const clearance=Math.max(0,a[side+5]-.008)*lift*(1+.37*dash)*(1-.69*crossing)
    const flex=mix(clamp(angle,0,.94)*(1-inFlight),bend*(1-smooth(0,mix(.212,.126,racing),swing)),Math.min(1,walk+racing))
    const ball=.074*Math.cos(pitch)+.132*Math.sin(angle)
    const tip=ball+mix(.07*Math.sin(angle-flex)+.012*Math.cos(angle-flex),
      .069*Math.sin(angle-flex)+.003*Math.cos(angle-flex),Math.min(1,walk+racing))
    const takeoff=(1-crossing)*(.159+(.273+.058*dash)*arc)*smooth(.242,.122,swing)*run*move*(landing?0:1)
    const trail=mix(.1962,.1016,t)
    const recorded=mix(trail,.086+Math.max(0,a[side+5])*.879,inFlight)
    const support=landing?rolledY:Math.max(recorded,tip+.022*arc,rolledY+.027*arc)
    const loft=this.starting||signZ<0?Math.max(rolledY,tip)+arc*(.036+.014*run)*move+(this.restart?.224*run*arc**2:.115*beat.launch*arc**1.52):
      mix(.086+clearance*inFlight,support,walk)
    const releaseY=.1962+swing*(.61+.298*dash)
    const cycleY=.086+Math.max(0,a[side+5])*(.98+.275*dash)
    const drop=mix(cycleY,.088,smooth(.916,1,phase))
    const swingHeight=landing?rolledY:mix(mix(releaseY,drop,smooth(0,.213,swing)),trackLift(swing,dash),drive)
    const normal=Math.max(rolledY,tip,mix(Math.max(loft,this.starting?0:takeoff),swingHeight,this.starting?0:racing),
      .086+arc*(.043+.28*Math.abs(rise))*Math.max(move,this.starting?0:.71))
    const airy=clamp(Math.abs(beat.turn)*.31)
    const clear=Math.max(airy,sidestep)
    const casual=.086+(.055+fastSide*(leadSide?.035:.012))*arc
    const near=mix(normal,Math.max(tip,rolledY,casual),sidestep*(1-run))
    // Retain the recorded heel lift on backward and low steps. Blend
    // only in flight so a planted foot cannot be raised by the capture.
    const otherGait=this.starting?0:Math.max(beat.backward,beat.low)
    const raised=.086+.746*Math.max(0,a[side+5]-.056)*inFlight*move
    const free=mix(near,Math.max(rolledY,tip,raised,.086+.051*arc),otherGait)
    const height=mix(Math.max(free,.086+.039*clear*Math.sqrt(arc)),Math.max(rolledY,tip,.086+arc*(rise>0?.057:.042))+.007*arc,stairs)
    let ay=ly+height
    if(grounded&&floor&&(!landing||stairs>.05||Math.abs(grade)>.04)){
      // A steep ramp or the next tread may be higher than the interpolated
      // flight. Evaluate the two ends of the rolled sole in world space.
      const xx=x+ax*cs+az*sn,zz=z-ax*sn+az*cs
      ay=Math.max(ay,this.clearance(frame,xx,zz,pitch,flex,this.bank*(1-t),wrap(this.yaw-yaw)*(1-t)))
    }
    // Shorten only the free swing at the limit of the leg's reach. The
    // stance still pivots on the contact with the ground.
    const reversing=smooth(.96,.167,speed)*smooth(.15,.43,arc)*(1-crossing)
    if(!landing&&stairs<.05&&(ay>.121||inertia>0||reversing>0)){
      const d=Math.hypot(ax-s*.097,az+.034)
      const limit=Math.sqrt(Math.max(.076,.913**2-Math.max(.025,.909+.069*reversing-.285*crouch-ay)**2))
      const max=ay>.121||inertia>0?limit:mix(d,limit,reversing)
      if(d>max){ax=s*.097+(ax-s*.097)*max/d;az=-.034+(az+.034)*max/d}
    }
    this.sole.set(lx,ly,lz)
    this.ankle.set(ax,ay,az)
    this.pitch=pitch
    this.toe=flex
    this.roll=this.bank*(1-t)
    this.twist=mix(wrap(this.yaw-yaw),opening,t)+s*walk*arc*clamp(a[s>0?22:23]*.052,-.064,.067)
    if(this.recovery>0){
      this.recovery=Math.max(0,this.recovery-dt)
      const fraction=smooth(0,.126,this.recovery)
      this.ankle.lerp(this.takeoff,fraction)
      this.pitch=mix(this.pitch,this.liftAngles.x,fraction)
      this.toe=mix(this.toe,this.liftAngles.y,fraction)
      this.roll=mix(this.roll,this.liftAngles.z,fraction)
    }
  }
}

export class Stride {
  readonly leap=new Leap()
  readonly left=new Step(1)
  readonly right=new Step(-1)
  readonly accents=new Float32Array(channels)
  cut=0; steer=0; brake=0
  speed=0; launch=0; recover=0; drive=0; cycle=0; stance=.58; run=0; dash=0; move=0; walk=0
  phase=.036; forward=0; lateral=0
  collecting=-1
  returning=0
  private halted=true
  private departing=0
  get loading(){return smooth(.112,0,this.departing)}
  flight=0; brace=0; air=0; airLead=1; tuck=0; landing=0; impact=0
  turn=0; accel=0
  sidle=0
  backward=0
  low=0
  predict=0
  private previous=0
  private previousY=0
  private initialized=false
  private onGround=true
  private fall=0
  reset(){
    this.leap.reset()
    this.left.valid=this.right.valid=false
    this.initialized=false
    this.phase=.036;this.halted=true;this.collecting=-1;this.returning=this.departing=0;this.speed=this.air=this.tuck=this.landing=this.impact=this.turn=this.accel=0
    this.cut=this.steer=this.brake=0
    this.launch=this.recover=this.predict=this.low=this.backward=this.sidle=this.fall=this.flight=this.brace=0;this.onGround=true
  }
  /** Give the free shoe room around the planted one, using the
   * projected width of both soles. Keep that offset as it lands. */
  private space(f:Motion,foot:Step,other:Step){
    if(foot.stance&&!foot.planted||other.planted)return
    // Across a quick change of direction a toe can release in
    // exactly the frame the other heel lands. Preserve its clearance.
    const handoff=foot.planted&&other.flightProgress<.128
    if(!other.stance&&!handoff)return
    const sign=foot.sign
    const a=foot.ankle,b=other.ankle
    const direction=Math.sin(foot.twist),base=Math.sin(other.twist)
    const separation=a.z-b.z
    const offset=(direction+base)*.5*clamp(separation,-.27,.27)
    const lateral=sign*(a.x-b.x+.062*(direction-base)-offset)
    const pad=.117+.129*Math.abs(direction-base)
    if(lateral>=pad)return
    const range=smooth(.592,.286,Math.abs(separation))*smooth(.364,.164,Math.abs(a.y-b.y))
    const fraction=foot.planted?1:smooth(.002,.381,foot.flightProgress)
    const delta=sign*range*fraction*Math.min(.335,pad-lateral)
    a.x+=delta
    foot.sole.x+=delta
    if(foot.planted){
      foot.x+=Math.cos(f.yaw)*delta
      foot.z-=Math.sin(f.yaw)*delta
    }
  }
  update(f:Motion,dt:number){
    const {vx,vz,yaw,crouch,grounded,vy}=f
    const v=Math.hypot(vx,vz)
    const turn=this.initialized&&dt>0?wrap(yaw-this.previous)/dt:0
    this.turn=lag(this.turn,clamp(turn,-6,6),11,dt)
    this.previous=yaw
    this.accel=lag(this.accel,this.initialized&&dt>0?clamp((v-this.speed)/dt,-12,12):0,9,dt)
    this.speed=v
    const inv=v>1e-4?1/v:0
    this.forward=inv*(vx*Math.sin(yaw)+vz*Math.cos(yaw))
    this.lateral=inv*(vx*Math.cos(yaw)-vz*Math.sin(yaw))
    this.sidle=lag(this.sidle,smooth(.56,.988,Math.abs(this.lateral)),19,dt)
    const straight=1-(f.stairs??0)
    this.backward=lag(this.backward,straight*smooth(-.2,-.94,this.forward)*smooth(3,.49,Math.abs(this.turn)),18,dt)
    this.low=lag(this.low,straight*smooth(.255,.93,crouch)*smooth(.14,.8,this.forward),15,dt)
    const effort=Math.min(1,this.forward+.8)*.5+.5
    const slow=smooth(.01,1.23-.36*crouch,v)
    const jog=smooth(1.58,2.78,v)*effort
    const fast=smooth(2.8,4.17,v)*effort
    this.move=Math.sqrt(slow)
    this.run=jog
    this.dash=smooth(4.4,7.25,v)
    this.drive=fast*straight*(1-crouch)*smooth(.637,.968,this.forward)
    const start=(f.effort??0)*smooth(.02,.48,v)*smooth(.1,3.7,this.accel)*smooth(3.77,1.65,v)
      *straight*(1-crouch)*smooth(.52,.95,this.forward)
    this.launch=lag(this.launch,start,23,dt)
    // The feet cross zero speed in a reversal, but the body is still
    // loaded and the arms are counterbalancing the change of bearing.
    const angle=f.bearing??0
    const intent=smooth(.223,1.44,Math.abs(angle))*straight*(f.effort??0)*(1-crouch)
    const load=intent*(grounded?1:0)*smooth(.22,1.62,v+1.79*this.cut)
    this.cut=lag(this.cut,load,load>this.cut?14.1:6.3,dt)
    this.steer=lag(this.steer,this.cut*clamp(angle/.78,-1,1),16,dt)
    this.recover=Math.max(this.recover*Math.exp(-dt*(f.braking?2.8:10)),jog)
    const braking=f.stopping&&grounded?this.recover*straight*smooth(4.81,2.44,v):0
    this.brake=lag(this.brake,braking,braking>this.brake?19.7:7.14,dt)
    this.cycle=mix(.744+.134*v,1.138+.102*v,jog)+.184*crouch+.252*Math.abs(this.lateral)
    this.cycle+=.097*(1-this.forward)*slow+.79*Math.abs(this.lateral)*slow
    this.cycle+=this.sidle*straight*(.072+.256*smooth(.95,1.91,v))
    this.cycle=mix(this.cycle,.796+.191*v+.178*crouch,this.backward)
    this.cycle=Math.max(this.cycle,-this.forward*v/1.197)
    // Take short steps through a tight pivot instead of twisting a
    // stationary knee through a half turn.
    const aiming=smooth(.091,1.063,Math.abs(f.bearing??0))
    this.cycle=Math.max(this.cycle,Math.min(2.07,Math.abs(this.turn)*.417+1.68*aiming))
    const stairs=f.stairs??0
    this.cycle=mix(this.cycle,clamp(v/(2*(f.tread??.32)),.86,2.51),stairs)
    this.predict=this.initialized&&aiming>.03?lag(this.predict,this.cycle,21,dt):this.cycle
    this.stance=Math.min(mix(.574+.067*crouch,.339-.041*fast-.059*this.dash,jog),
      (.852+(-.22+.123*fast+.073*this.dash)*jog)*this.cycle/Math.max(.01,v))
    this.walk=smooth(.43,1.16,v)*smooth(.61,.98,this.forward)*(1-jog)*(1-crouch)*(1-stairs)
    this.stance=mix(this.stance,.578,this.backward)
    this.stance=mix(this.stance,.613,this.low)
    this.stance=mix(this.stance,.589,stairs)
    this.stance=mix(this.stance,.608,this.walk)
    // A direction reversal passes very briefly through zero speed.
    // A stationary body at a wall still needs to settle onto both feet.
    const runoff=f.stopping&&this.recover>.316&&this.forward>.965&&stairs<.026&&crouch<.1&&!f.load&&this.leap.influence<.008
    // A player holding the opposite direction is changing the lead
    // foot. Starting a full stop here would cancel the current transfer.
    const reversingSide=f.braking&&!f.stopping&&this.sidle>.715
    const remaining=reversingSide?.002:runoff?2.53:f.braking&&stairs<.09?.466:this.halted?.238:f.braking===false?.001:.194
    const lastSwing=this.halted&&this.collecting>0&&this.collecting<.159&&
      Math.max(this.left.ankle.y,this.right.ankle.y)>.098
    this.returning=Math.max(0,this.returning-dt)
    const halt=grounded&&(v<remaining||lastSwing&&v<.44)&&Math.abs(turn)<.27
    if(halt){
      if(!this.halted&&this.onGround&&this.left.valid&&this.right.valid){
        // When braking on stairs, keep the foot on the chosen tread
        // planted and lift the other foot to join it before settling.
        const gatheringStep=stairs>.1&&this.left.stance&&this.right.stance
        const datum=f.datum??f.y
        const leftFirst=gatheringStep?
          Math.abs(this.left.y-datum)>Math.abs(this.right.y-datum):
          !this.left.stance||this.right.stance&&this.left.ankle.y>this.right.ankle.y
        const first=leftFirst?this.left:this.right
        const other=first===this.left?this.right:this.left
        if(runoff&&v>.53){
          const front=this.left.phase>=.5?this.left:this.right
          front.brake(f,dt,this.previousY,front===this.left?this.right:this.left,v)
        }else{
          const delay=first.gather(f,0,dt,this.previousY)
          other.gather(f,other.stance?delay:0,dt,this.previousY)
        }
        this.collecting=0
      }
      if(this.collecting>=0)this.collecting+=dt
      // Keep the same upper-body beat through the slowdown. Resetting
      // here would teleport the wrists mid-swing.
      if(this.collecting<0){this.move=0;this.walk=0;this.phase=.036}
    }else{
      if(this.halted&&this.initialized){
        const resume=this.collecting>=0&&this.collecting<.523&&this.forward>.86&&(v>.53||this.recover>.154)
        this.departing=resume?.112*smooth(1.47,.33,v):.112
        if(resume||this.sidle>.6&&this.collecting>=0)this.returning=.177
        // First stride starts from a short base of support.
        // In a reversal, step first with the foot furthest from
        // its new landing. Use the actual separation to allow a
        // longer swing from the spread stance of a sudden stop.
        const gap=this.left.ankle.z-this.right.ankle.z
        const wide=smooth(.153,.387,Math.abs(gap))*smooth(.57,.946,Math.abs(this.forward))
        const high=this.left.ankle.y-this.right.ankle.y
        const leftFirst=resume&&Math.abs(high)>.033?high>0:
          wide>.16?gap*this.forward<0:this.forward-this.lateral*1.62<0
        const offset=.133+.137*smooth(-.33,-.92,this.forward)
        // If input resumes during a braking step, use the separation
        // of the legs to estimate how close that step is to landing.
        const ahead=gap*(leftFirst?1:-1)
        const close=resume?smooth(.066,.417,ahead):0
        this.phase=(leftFirst?.5:0)+mix(mix(offset,.116,wide),.437,close)
        this.left.begin(this.phase)
        this.right.begin((this.phase+.5)%1)
      }
      this.collecting=-1
      const march=Math.max(smooth(.012,.49,v),smooth(.25,2.6,Math.abs(turn))*.93,aiming*.93)
      this.phase=(this.phase+dt*this.cycle*march*(1-.77*this.air))%1
    }
    this.departing=Math.max(0,this.departing-dt)
    this.halted=halt
    if(!grounded){
      if(this.onGround){
        this.airLead=this.left.ankle.z>=this.right.ankle.z?1:-1
        if(f.leap&&Math.abs(this.lateral)>.61)this.airLead=this.lateral>0?1:-1
        this.left.leave()
        this.right.leave()
      }
      this.flight+=dt
      this.fall=Math.max(this.fall,-vy)
      this.brace=smooth(.231,.009,f.touchdown??Math.max(0,(vy+4.12)/gravity))
    }else{
      if(!this.onGround){
        this.impact=clamp(this.fall/6,.12,1.49)
        this.fall=this.flight=0
        this.left.valid=this.right.valid=false
        this.phase=halt?.036:this.airLead===1?0:.5
        // The unweighted leg is still swinging on the first grounded
        // frame. Continue its airborne curve through the clip change.
        if(!halt){
          const other=this.airLead===1?this.right:this.left
          if(this.leap.inFlight){
            // A two-foot landing starts a new step from the *ground*.
            // The rear shoe has no backswing to inherit from a run.
            this.air=0
            this.phase+=this.cycle*(f.impactTime??0)
            other.resume()
          }else other.follow()
        }
      }
      this.brace=lag(this.brace,0,12,dt)
    }
    this.air=lag(this.air,grounded?0:1-.21*this.brace,grounded?19:13,dt)
    this.landing=lag(this.landing,this.impact,17,dt)
    this.impact*=Math.exp(-8.4*dt)
    this.tuck=lag(this.tuck,grounded?0:smooth(-4.6,-.23,vy)*(1-this.brace),12,dt)
    this.leap.update(f,this,dt)
    this.onGround=grounded
    for(let i=0;i<this.accents.length;i++){
      const walk=read(tracks[0],this.phase,i)
      const jogValue=read(tracks[1],this.phase,i)
      const runValue=read(tracks[2],this.phase,i)
      let value=mix(walk,mix(jogValue,runValue,fast),jog)
      if(this.backward>.002)value=mix(value,read(tracks[3],this.phase,i),this.backward)
      if(this.low>.002)value=mix(value,read(tracks[4],this.phase,i),this.low)
      this.accents[i]=value
    }
    this.left.update(f,this,dt)
    this.right.update(f,this,dt)
    if(grounded&&!halt&&stairs<.075){
      this.space(f,this.left,this.right)
      this.space(f,this.right,this.left)
    }
    if(this.leap.preparing>0){
      this.leap.collect(this.left,f,this)
      this.leap.collect(this.right,f,this)
    }else if(f.leap&&f.floor&&(f.leap<.112||(f.touchdown??1)<.169)){
      // Preserve the matched ankle heights as the toes approach a ramp.
      const lift=Math.max(this.left.liftNeeded(f),this.right.liftNeeded(f))
      this.left.ankle.y+=lift
      this.right.ankle.y+=lift
    }
    if(f.mobility){
      // When both shoes are planted, advance another step before
      // turning the pelvis far enough to cross the knees.
      const contact=f.mobility
      contact.negative=contact.positive=1
      if(!halt&&grounded&&stairs<.2)for(const foot of [this.left,this.right]){
        if(!foot.stance)continue
        const x=foot.sign*foot.ankle.x
        const z=foot.sign*foot.ankle.z
        const fraction=1-.929*smooth(.075,.31,Math.abs(z))*smooth(.121,-.025,x)
        if(z<0)contact.negative=Math.min(contact.negative,fraction)
        if(z>0)contact.positive=Math.min(contact.positive,fraction)
      }
    }
    this.previousY=f.y
    this.initialized=true
  }
}
