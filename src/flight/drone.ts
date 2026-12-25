import type {Section} from '../world/sectionMap.ts'
import {Entrances,followSteps,aligned,type Approach} from './entrances.ts'
import {belowGrade} from '../world/venues.ts'
import type {Airspace} from './airspace.ts'
import { PerspectiveCamera, Vector3 } from 'three'
import {africaFloor} from '../world/africaHall.ts'
import {palaceFloor} from '../world/jubilee.ts'
import {practiceLot,courtOrigin} from '../world/arenasite.ts'
import {arenaFloor} from '../world/arena.ts'
import {sportsFloor} from '../world/sportPark.ts'
import {gardenGround} from '../world/gardens.ts'
import {forecourt} from '../world/design/cityHall.ts'
import {adwaFloor} from '../world/arada.ts'
import {mosqueFloor} from '../world/merkato.ts'
import {clamp, EXTENT, radians, wrap, type Relief} from '../world/geo.ts'
export type Pose={x:number,y:number,z:number,heading:number,pitch:number}
/** The city, lift and map follow a pilot anchor, which need not coincide
 * with the lens. Without an attached pilot the drone remains independent. */
export interface GroundPilot {
  position:Vector3
  pace:string
  distance:number
  approaching:boolean
  drive(dt:number,right:number,forward:number,keys:ReadonlySet<string>,pad?:Gamepad):void
  wheel(delta:number):void
  clear():void
  leave():void
  enter():void
}
export class Drone {
  pilot?:GroundPilot
  readonly camera = new PerspectiveCamera(59, 1, .058, 90000)
  space?:Airspace
  readonly doors:Entrances
  stepAssist=true
  private readonly previous=new Vector3()
  readonly velocity = new Vector3()
  private readonly desired=new Vector3()
  private keys=new Set<string>()
  // Retain one-frame actions even when a press and release both land
  // between GPU submissions. Continuous flight input remains unlatched.
  private taps=new Set<string>()
  private mouseX=0
  private mouseY=0
  private drag=-1
  private entry?:Approach
  private requested?:string
  private preparing=0
  private roll=0
  fov=59
  private gamepad=false
  private targetHeading=0
  private targetPitch=0
  heading=0
  pitch=0
  cruise=32
  sensitivity=1
  invert=false
  bank=true
  level=false
  damping=1
  enabled=true
  enclosed=false
  interior=''
  levelIndex=-1
  section?:Section
  liftDestination?:{id:string,index:number}
  riding=false
  carSpeed=0
  get position(){return this.pilot?.position??this.camera.position}
  waterline?:(x:number,z:number,onlyWater?:boolean)=>number|undefined
  get ground(){
    const {x,z}=this.position
    return this.waterline?.(x,z)??this.terrain.at(x,z)
  }
  get altitude(){return this.position.y-this.ground}
  get speed(){return this.riding?this.carSpeed:this.velocity.length()}
  get boost(){return this.keys.has('ShiftLeft')||this.keys.has('ShiftRight')}
  get pose():Pose{
    const {x,y,z}=this.position
    return {x,y,z,heading:this.heading,pitch:this.pitch}
  }
  constructor(readonly terrain:Relief, readonly canvas: HTMLCanvasElement){
    this.doors=new Entrances(terrain)
    const isFlight=()=>this.enabled && !document.hidden
    window.addEventListener('keydown',e=>{
      if(!isFlight()||e.ctrlKey||e.metaKey||e.altKey)return
      if(['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','PageUp','PageDown'].includes(e.code))e.preventDefault()
      this.keys.add(e.code)
      if(this.pilot&&!e.repeat&&['Space','KeyC','KeyQ'].includes(e.code))this.taps.add(e.code)
    })
    window.addEventListener('keyup',e=>this.keys.delete(e.code))
    window.addEventListener('blur',()=>this.clear())
    document.addEventListener('visibilitychange',()=>this.clear())
    canvas.addEventListener('pointerdown',e=>{
      if(!isFlight()||e.defaultPrevented)return
      if(e.button===2){this.lock();return}
      canvas.setPointerCapture(e.pointerId)
      this.drag=e.pointerId
    })
    canvas.addEventListener('lostpointercapture',()=>{this.drag=-1})
    canvas.addEventListener('contextmenu',e=>e.preventDefault())
    document.addEventListener('mousemove',e=>{
      if(!isFlight() || (document.pointerLockElement!==canvas && this.drag===-1)) return
      this.mouseX+=e.movementX
      this.mouseY+=e.movementY
    })
    canvas.addEventListener('wheel',e=>{
      if(!isFlight())return
      e.preventDefault()
      if(this.pilot&&!e.altKey){this.pilot.wheel(e.deltaY);return}
      if(e.altKey) this.fov=clamp(this.fov+Math.sign(e.deltaY)*4,24,88)
      else this.cruise=clamp(this.cruise*Math.exp(-clamp(e.deltaY,-125,125)*.0025),2,320)
    },{passive:false})
    window.addEventListener('gamepadconnected',()=>this.gamepad=true)
    window.addEventListener('gamepaddisconnected',()=>this.gamepad=false)
  }
  lock(){
    if(document.pointerLockElement)document.exitPointerLock()
    else this.canvas.requestPointerLock?.()?.catch(()=>{})
  }
  /** A click on the aligned hint holds a short approach, with ordinary
   * velocity and collision response. Any pilot input instantly takes over. */
  enter(){
    if(this.pilot){this.pilot.enter();return}
    if(this.entering){this.clear();return}
    const gate=this.doors.nearest
    if(!gate||this.riding||this.interior)return
    if(gate!==this.doors.crossing||!aligned(gate,this.pose)){
      this.set(this.doors.pose(gate))
      return
    }
    this.visit(gate)
  }
  /** A map visit begins outside the threshold. Parcels are addressed by
   * id so that another door loading first cannot redirect the flight. */
  visit(gate:Approach|string){
    this.clear()
    this.preparing=0
    if(typeof gate==='string'){this.requested=gate;return}
    this.entry=gate
    this.targetHeading=this.heading+wrap(gate.f.angle-this.heading+180,360)-180
    this.targetPitch=0
  }
  get entering(){return !!this.entry||!!this.requested||!!this.pilot?.approaching}
  clear(){
    this.pilot?.clear()
    this.requested=this.entry=undefined
    this.drag=-1
    this.keys.clear();this.taps.clear()
    this.mouseX=this.mouseY=0
    this.velocity.set(0,0,0)
  }
  setFov(value:number){this.fov=value}
  aim(heading:number,pitch:number){
    this.targetHeading=this.heading=heading
    this.targetPitch=this.pitch=pitch
    this.roll=0
  }
  set(p:Pose){
    this.pilot?.leave()
    this.clear()
    this.position.set(p.x,p.y,p.z)
    this.aim(p.heading,p.pitch)
    this.orient()
  }
  private orient(){
    this.camera.rotation.set(this.pitch*radians,-this.heading*radians,this.roll,'YXZ')
    this.camera.updateMatrixWorld()
  }
  update(dt:number){
    if(!this.enabled)return
    this.doors.update(this.position,this.interior,this.heading)
    if(this.requested){
      const g=this.doors.local.get(this.requested)??this.doors.nearby.get(this.requested)
      if(g&&aligned(g,this.pose)){
        this.entry=g
        this.requested=undefined
        this.targetPitch=0
      }else if((this.preparing+=dt)>16)this.requested=undefined
    }
    const approach=this.entry??this.doors.crossing
    if(approach)this.enclosed=true
    const down=(key:string)=>+this.keys.has(key)
    let right=down('KeyD')-down('KeyA')
    let forward=down('KeyW')-down('KeyS')
    let rise=Number(this.keys.has('Space')||this.keys.has('KeyE'))-Number(this.keys.has('KeyQ')||this.keys.has('KeyC'))
    let pan=down('ArrowRight')-down('ArrowLeft'),tilt=down('ArrowUp')-down('ArrowDown')
    let pad:Gamepad|undefined
    if(this.gamepad){
      pad=navigator.getGamepads().find(g=>g?.connected)??undefined
      if(pad){
        const axis=(v:number)=>Math.sign(v||0)*Math.pow(Math.max(0,(Math.abs(v||0)-.12)/.88),1.5)
        right+=axis(pad.axes[0]);forward-=axis(pad.axes[1]);pan+=axis(pad.axes[2]);tilt-=axis(pad.axes[3])
        rise+=(pad.buttons[7]?.value||0)-(pad.buttons[6]?.value||0)
      }
    }
    if(this.entering&&(right||forward||rise||pan||tilt||this.mouseX||this.mouseY||this.boost||down('KeyZ')||this.riding))this.requested=this.entry=undefined
    const flip=this.invert?-1:1
    this.targetHeading+=pan*78*dt+this.mouseX*.135*this.sensitivity
    this.targetPitch=clamp(this.targetPitch+tilt*65*dt-this.mouseY*.135*this.sensitivity*flip,-89.9,89.9)
    if(this.pilot)this.targetPitch=clamp(this.targetPitch,-68,54)
    this.mouseX=this.mouseY=0
    const snap=1-Math.exp(-dt*28)
    this.heading+=(this.targetHeading-this.heading)*snap
    this.pitch+=(this.targetPitch-this.pitch)*snap
    if(this.pilot){
      const input=this.taps.size?new Set([...this.keys,...this.taps]):this.keys
      this.taps.clear()
      this.pilot.drive(dt,right,forward,input,pad)
      return
    }
    const bearing=this.heading*radians, slope=this.level?0:this.pitch*radians
    // WASD is camera-relative. Space / Q always use the world vertical.
    const dx=Math.sin(bearing),dz=-Math.cos(bearing)
    this.desired.set(dx*forward*Math.cos(slope)-dz*right,Math.sin(slope)*forward+rise,dz*forward*Math.cos(slope)+dx*right)
    if(this.entry&&!this.doors.ready(this.entry)){
      this.preparing+=dt
      if(this.preparing>16)this.entry=undefined
    }else if(this.entry){
      const {f,h,base}=this.entry,p=this.position
      const u=f.u(p.x,p.z),v=f.v(p.x,p.z)
      const speed=clamp((v+(this.entry.site?2.53:1.474))*.641,0,1)
      const center=clamp(-.65*u,-.41,.41)
      const vertical=v<.63?clamp(.54*(base+Math.min(1.461,h-.516)-p.y),-.418,.418):0
      if(speed<.115)this.entry=undefined
      else this.desired.set(f.s*speed+f.c*center,vertical,-f.c*speed+f.s*center)
    }
    const scale=this.boost?4:down('KeyZ')?.14:1
    if(this.riding)this.desired.set(0,0,0)
    const limit=this.enclosed&&!this.boost?(down('KeyZ')?1.18:4.72):Infinity
    this.desired.clampLength(0,1).multiplyScalar(Math.min(limit,this.cruise*scale))
    if(this.enclosed&&!this.boost)this.velocity.clampLength(0,6)
    const decay=1-Math.exp(-dt*this.damping*(this.desired.lengthSq()>0?6.2:8.2))
    this.velocity.lerp(this.desired,decay)
    if(this.velocity.lengthSq()<.0001)this.velocity.set(0,0,0)
    this.previous.copy(this.position)
    this.position.addScaledVector(this.velocity,dt)
    this.position.x=clamp(this.position.x,-EXTENT,EXTENT)
    this.position.z=clamp(this.position.z,-EXTENT,EXTENT)
    const hall=africaFloor(this.position.x,this.position.z)
    const palace=palaceFloor(this.position.x,this.position.z,this.terrain)
    const garden=gardenGround(this.position.x,this.position.z)
    const civic=forecourt(this.position.x,this.position.z)
    const memorial=adwaFloor(this.position.x,this.position.z)
    const mosque=mosqueFloor(this.position.x,this.position.z)
    const courts=practiceLot(this.position.x,this.position.z)?courtOrigin.y+.165:-Infinity
    const excavated=belowGrade(this.position.x,this.position.z)
    this.position.y=clamp(this.position.y,Math.max(hall,palace,courts,sportsFloor(this.position.x,this.position.z),garden,civic,memorial,mosque,arenaFloor(this.position.x,this.position.z),excavated?.base??this.ground)+1.35,9500)
    if(this.stepAssist&&approach&&!this.boost&&!rise&&!down('KeyZ')&&Math.abs(this.pitch)<21)
      followSteps(approach,this.previous,this.position)
    this.space?.move(this.previous,this.position,this.velocity)
    if(this.entry&&this.doors.ready(this.entry)&&this.space?.contacts&&dt>.001&&this.previous.distanceToSquared(this.position)<dt*dt*.09)this.entry=undefined
    const bank=this.bank?clamp(-right*.036-(this.targetHeading-this.heading)*.004,-.1,.1):0
    this.roll+=(bank-this.roll)*(1-Math.exp(-dt*6))
    if(Math.abs(this.camera.fov-this.fov)>.01){
      this.camera.fov+=(this.fov-this.camera.fov)*(1-Math.exp(-dt*9))
      this.camera.updateProjectionMatrix()
    }
    if(Math.abs(this.heading)>720){
      const shift=this.heading-wrap(this.heading,360)
      this.heading-=shift;this.targetHeading-=shift
    }
    this.orient()
  }
}
