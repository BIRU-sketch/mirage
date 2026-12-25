import * as T from 'three'
import {radians} from '../world/geo.ts'
import type {FlightDeck} from '../ui/deck.ts'
import type {GroundPilot} from '../flight/drone.ts'
import {aligned,type Approach} from '../flight/entrances.ts'
import type {Streets} from '../render/streets.ts'
import {Footing} from './ground.ts'
import {Performance} from './pose.ts'
import {Walker,neutral} from './motor.ts'
import {PoseFlow} from './flow.ts'
import {Chase} from './lens.ts'
import {dress,look} from './surface.ts'
import type {Part} from './asset.ts'
import {Wardrobe,light,type Suit} from './wardrobe.ts'
import {Contact} from './shade.ts'
import {clamp,lag,smooth} from './stride.ts'
import {Studio} from './studio.ts'

export class Adrian implements GroundPilot {
  readonly wardrobe=new Wardrobe()
  readonly ground:Footing
  readonly walker:Walker
  readonly lens=new Chase()
  readonly position=new T.Vector3()
  readonly pose=new Performance()
  private shade=new Contact()
  readonly studio:Studio
  private flow:PoseFlow
  private street?:Suit
  private detail=-1
  private meshes=new Map<number,Part[]>()
  private pending=new Set<number>()
  private mirror?:T.Group
  get reflection(){return this.onFoot?this.mirror:undefined}
  get lod(){return this.detail}
  private scene:T.Scene
  private deck:FlightDeck
  private auto?:Approach
  private lastQ=false
  private time=0
  private test=0
  private sun=1
  private exposure=1
  private wet=0
  private inCar=false
  private ray=new T.Vector3()
  private wait=0
  get onFoot(){return this.deck.drone.pilot===this}
  get inspecting(){return this.studio.opened}
  get approaching(){return !!this.auto}
  get pace(){return this.walker.pace}
  get distance(){return this.lens.distance}
  constructor(deck:FlightDeck,scene:T.Scene,streets:Streets,renderer:T.WebGLRenderer){
    this.scene=scene
    this.deck=deck
    const d=deck.drone
    this.ground=new Footing(d.space!,{at:(x,z)=>d.waterline?.(x,z)??d.terrain.at(x,z)},streets,(x,z)=>d.waterline?.(x,z,true))
    this.walker=new Walker(this.ground)
    this.flow=new PoseFlow(renderer.capabilities.maxVertexUniforms)
    this.studio=new Studio(deck,renderer)
  }
  private spawn(p:T.Vector3,heading:number,pitch:number){
    const {drone:d,hud}=this.deck
    d.clear()
    d.pilot=this
    d.aim(heading,clamp(pitch,-19,13))
    this.position.copy(p);this.position.y+=1.32
    this.walker.spawn(p,Math.PI-heading*radians)
    this.pose.reset()
    this.lens.reset()
    this.flow.reset()
    this.street!.group.visible=this.shade.mesh.visible=true
    this.time=this.test=0
    this.inCar=false
    this.draw(0)
    hud.refresh()
  }
  async deploy(direction?:T.Vector3,below=false){
    const {drone:d}=this.deck
    if(this.onFoot){this.leave();return}
    if(d.riding){this.deck.toast('Wait until the lift opens');return}
    if(!this.street){
      this.street=await this.wardrobe.suit(-1)
      const {parts,u}=this.street
      this.meshes.set(-1,parts)
      this.flow.enable(this.street.group)
      // The mirror shares the live skeleton, texture set and compact geometry.
      // Draw it fully opaque even if the chase camera has retracted.
      this.mirror=look(parts,{...u,uFade:{value:1},uReactive:{value:0},uFlowAspect:{value:0}})
      this.street.group.visible=this.shade.mesh.visible=false
      this.scene.add(this.street.group,this.shade.mesh)
    }
    if(!d.enabled||d.riding||this.inspecting)return
    const aim=below||(!direction&&(d.pitch> -7||d.altitude<4.25||!!d.interior))?d.position.clone():
      this.ground.pick(d.position,direction??d.camera.getWorldDirection(this.ray))
    const p=this.ground.deploy(aim)
    if(!p){this.deck.toast('No clear footing here. Aim at a pavement or an open roof.');return}
    const broad=!direction&&!below&&!d.interior&&d.altitude>16
    this.spawn(broad?this.ground.approach(p,d.heading*radians):p,d.heading,Math.min(-7,d.pitch))
    this.deck.hud.beginTips()
    d.canvas.setAttribute('aria-label','Adrian Vale · third-person camera in Addis Ababa')
  }
  async inspect(){
    if(this.inspecting){this.studio.close();return}
    if(!this.studio.suit)this.studio.prepare(await this.wardrobe.suit(1),()=>this.wardrobe.geometry(0))
    const d=this.deck.drone
    if(!d.enabled||this.deck.screen!=='flight')return
    this.studio.open()
  }
  leave(){
    if(!this.onFoot)return
    const {drone:d,hud}=this.deck
    this.street!.group.visible=this.shade.mesh.visible=false
    this.auto=undefined
    this.ground.release()
    d.pilot=undefined
    d.set({x:this.position.x,y:this.position.y+(d.riding?0:.264),z:this.position.z,heading:d.heading,pitch:d.pitch})
    d.canvas.setAttribute('aria-label','Free-flight drone over Addis Ababa')
    hud.refresh()
    hud.beginTips()
  }
  enter(){
    if(this.auto){this.auto=undefined;return}
    const {drone:d}=this.deck
    const g=d.doors.nearest
    if(!g||d.interior||d.riding)return
    if(g!==d.doors.crossing||!aligned(g,d.pose)){
      const view=d.doors.pose(g)
      const pos=this.ground.deploy(new T.Vector3(view.x,view.y,view.z),2.13)
      if(!pos){this.deck.toast('Move closer to the entrance');return}
      this.spawn(pos,view.heading,-6.5)
      return
    }
    d.aim(g.f.angle,-7)
    this.auto=g
    this.wait=0
  }
  wheel(delta:number){this.lens.zoom(delta)}
  clear(){
    this.auto=undefined
    this.lastQ=false
    this.walker.stationary()
  }
  drive(dt:number,right:number,forward:number,keys:ReadonlySet<string>,pad?:Gamepad){
    const {drone:d}=this.deck
    const w=this.walker
    const swap=keys.has('KeyQ')||!!pad?.buttons[4]?.pressed
    if(swap&&!this.lastQ)this.lens.shoulder*=-1
    this.lastQ=swap
    const intent=neutral()
    intent.heading=d.heading*radians;intent.pitch=d.pitch*radians
    intent.jump=keys.has('Space')||!!pad?.buttons[0]?.pressed
    intent.crouch=keys.has('KeyC')||!!pad?.buttons[1]?.pressed
    intent.fast=d.boost||!!pad?.buttons[7]?.pressed
    intent.slow=!intent.fast&&!keys.has('KeyZ')&&!pad?.buttons[6]?.pressed
    intent.forward=forward;intent.right=right
    if(forward||right||intent.jump||intent.crouch||d.riding)this.auto=undefined
    if(this.auto){
      const gate=this.auto,{f}=gate,p=w.position
      const v=f.v(p.x,p.z),u=f.u(p.x,p.z)
      this.wait+=dt
      if(v<-(gate.site?2.14:1.25)||this.wait>13+gate.length*1.47)this.auto=undefined
      else if(d.doors.ready(gate)){
        intent.heading=f.angle*radians
        intent.forward=1
        intent.right=clamp(-u*1.38,-.5,.5)
        intent.slow=true
      }
    }
    const elapsed=dt
    if(d.riding){
      w.position.copy(this.position);w.position.y-=1.32
      if(!this.inCar){this.pose.reset();w.stationary()}
      const motion=w.motion
      motion.x=w.position.x;motion.y=w.position.y;motion.z=w.position.z
      motion.datum=motion.y;motion.vy=0;motion.grounded=true
      this.pose.stride.left.valid=this.pose.stride.right.valid=false
    }else{
      // Solve the body and its contacts together. A long GPU frame can
      // otherwise skip over a toe release, turn, or an entire stair edge.
      const steps=Math.max(1,Math.ceil(dt*60-1e-6))
      dt/=steps
      for(let i=1;i<steps;i++){
        w.update(dt,intent)
        this.pose.update(w.motion,dt)
      }
      w.update(dt,intent)
      d.velocity.copy(w.velocity)
      this.position.copy(w.position);this.position.y+=1.32
    }
    this.inCar=d.riding
    this.draw(elapsed,dt)
  }
  private level(){
    // Approximate projected standing height in shaded pixels. Hysteresis
    // keeps a moving camera and adaptive resolution from chattering.
    const {budget,drone}=this.deck
    const pixels=.93*budget.sampleHeight/(Math.max(.85,this.lens.close)*Math.tan(drone.camera.fov*radians*.5))
    const quality=pixels*budget.detail
    const detail=quality>(this.detail===1?1250:1560)&&!budget.compact&&budget.detail>1?1:
      quality>(this.detail>=0?382:492)?0:-1
    if(this.detail===detail)return
    const parts=this.meshes.get(detail)
    if(parts){
      for(const [i,o] of this.street!.group.children.entries())(o as T.Mesh).geometry=parts[i].geometry
      this.detail=detail
    }else if(!this.pending.has(detail)){
      this.pending.add(detail)
      // A failed optional upgrade leaves the current model playable.
      this.wardrobe.geometry(detail).then(p=>this.meshes.set(detail,p)).catch(e=>console.warn('Vale detail',e))
    }
  }
  private draw(dt:number,poseStep=dt){
    const {drone:d,climate}=this.deck
    const w=this.walker,m=w.motion,pose=this.pose
    const {u,group}=this.street!
    const inside=!!d.interior||d.riding
    m.wind=inside?.015:.46+climate.uniforms.uRain.value*.631
    this.time+=dt
    this.test-=dt
    if(this.test<=0){
      const sun=climate.uniforms.uSun.value
      this.sun=inside?1:!d.space?.probe(this.position,this.ray.copy(sun).multiplyScalar(68),.053).hit?1:.077
      this.test=.086
    }
    this.exposure=lag(this.exposure,this.sun,12,dt)
    this.wet=lag(this.wet,inside?0:climate.uniforms.uRain.value,inside?.033:.37,dt)
    pose.update(m,poseStep)
    dress(u,pose)
    light(u,climate,inside,this.exposure,this.wet)
    this.lens.update(d,d.camera,w,dt)
    this.level()
    u.uFade.value=smooth(.257,.799,this.lens.close)
    u.uReactive.value=.58+.42*smooth(0,1,w.speed)
    group.visible=u.uFade.value>.001
    group.rotation.y=m.yaw
    group.position.set(m.x,m.y,m.z)
    group.updateMatrixWorld(true)
    const {budget,settings}=this.deck
    this.flow.update(u,group,d.camera,!!settings.effects&&budget.reconstruct&&!budget.software)
    this.mirror!.position.copy(group.position)
    this.mirror!.quaternion.copy(group.quaternion)
    this.shade.update(w,pose)
  }
}
