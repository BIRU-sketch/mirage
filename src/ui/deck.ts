import './hud.css'
import './atlas.css'
import './panels.css'
import {Atlas} from './atlas.ts'
import type {Cartography} from './cartography.ts'
import {Panels,type Page} from './panels.ts'
import {Instruments} from './instruments.ts'
import {type Settings,store,settingsKey} from '../flight/settings.ts'
import type {Drone} from '../flight/drone.ts'
import type {FrameBudget} from '../render/performance.ts'
import type {Photograph} from '../render/photograph.ts'
import type {Climate} from '../render/climate.ts'
import type {Light} from '../world/scenes.ts'
import type {Location} from '../world/gazetteer.ts'
import {clamp,EXTENT,degrees} from '../world/geo.ts'
import {Way} from '../world/network.ts'
import {saveView,recall} from '../flight/frames.ts'

type Screen='flight'|'map'|Page
export class FlightDeck{
  readonly atlas:Atlas
  readonly hud:Instruments
  readonly panels:Panels
  readonly notice=document.createElement('div')
  private timeout=0
  private hidden=false
  private takePhoto=false
  private largePhoto=false
  private exposure?:AbortController
  private encoding=false
  get exposing(){return !!this.exposure}
  captureQueued=false
  inspecting=false
  character?:(intent:'deploy'|'inspect',below?:boolean,point?:{x:number,z:number})=>void
  screen:Screen='flight'
  constructor(
    app:HTMLElement,readonly chart:Cartography,readonly drone:Drone,
    readonly climate:Climate,readonly budget:FrameBudget,readonly settings:Settings,
    private print:Photograph,
  ){
    const close=()=>this.show('flight')
    this.notice.className='notice'
    this.notice.setAttribute('role','status')
    this.notice.hidden=true
    this.atlas=new Atlas(chart,drone,(p,m,light)=>this.jump(p,m,light),close,text=>this.toast(text),()=>this.captureQueued=true)
    this.panels=new Panels(settings,climate,budget,close,()=>this.apply(),()=>this.fullscreen())
    this.hud=new Instruments(drone,chart,climate,budget,settings)
    app.append(this.hud.root,this.atlas.root,this.panels.root,this.notice)
    this.hud.root.addEventListener('click',e=>{
      const b=(e.target as HTMLElement).closest<HTMLButtonElement>('button')
      if(!b)return
      const action=b.dataset.ui||b.dataset.act
      b.blur()
      if(action==='deploy'||action==='inspect')this.character?.(action,e.shiftKey)
      else if(action==='settings')this.show('graphics')
      else if(action==='plan')this.hud.floorPlan()
      else if(action==='door')this.drone.enter()
      else if(action==='hud')this.toggle()
      else if(action==='profiler')this.profile()
      else if(action)this.show(action as Screen)
    })
    window.addEventListener('keydown',e=>this.key(e))
    this.apply()
  }
  private apply(){
    const s=this.settings,d=this.drone
    d.setFov(s.lens)
    d.invert=s.invert;d.bank=s.bank;d.sensitivity=s.sensitivity
    d.stepAssist=s.stepAssist;d.level=s.level;d.damping=s.damping
    this.hud.refresh()
  }
  private profile(){
    this.settings.performance=!this.settings.performance
    this.hud.refresh()
    store(settingsKey,this.settings)
  }
  private toggle(){
    this.hidden=!this.hidden
    this.hud.root.hidden=this.hidden
    this.hud.refresh()
  }
  toast(text:string){
    window.clearTimeout(this.timeout)
    this.notice.textContent=text
    this.notice.hidden=false
    this.timeout=window.setTimeout(()=>this.notice.hidden=true,2400)
  }
  show(screen:Screen){
    if(this.exposing)return
    const flying=screen==='flight'
    this.drone.enabled=flying
    this.drone.clear()
    if(document.pointerLockElement)document.exitPointerLock()
    if(document.activeElement instanceof HTMLElement)document.activeElement.blur()
    this.hud.root.hidden=!flying||this.hidden
    this.atlas.root.hidden=screen!=='map'
    this.panels.root.hidden=screen==='map'||flying
    this.screen=screen
    if(screen==='map')this.atlas.open()
    else if(!flying){
      this.settings.lens=this.drone.fov
      this.panels.open(screen)
    }else{
      this.hud.refresh()
      this.budget.reset()
    }
  }
  private async fullscreen(){
    try{
      if(document.fullscreenElement)await document.exitFullscreen()
      else await document.documentElement.requestFullscreen()
    }catch{this.toast('Full screen is unavailable in this window')}
  }
  private key(e:KeyboardEvent){
    if(this.inspecting)return
    if(this.exposure){
      if(e.code==='Escape')this.exposure.abort()
      return
    }
    if(e.ctrlKey||e.metaKey||e.altKey)return
    if(this.screen==='map'){
      if(!e.repeat||e.code.startsWith('Arrow'))this.atlas.key(e)
      return
    }
    if(e.repeat)return
    const flight=this.screen==='flight'
    if(flight&&e.code==='Escape'&&this.hud.planOpen&&!this.hidden){this.hud.floorPlan();return}
    if(e.code==='Escape'&&!document.pointerLockElement){this.show(flight?'graphics':'flight');return}
    if(e.code==='KeyF'){void this.fullscreen();return}
    if(e.code==='KeyM'){this.show('map');return}
    if(e.code==='KeyT'){this.show(this.screen==='world'?'flight':'world');return}
    if(e.code==='Slash'){this.show(this.screen==='help'?'flight':'help');return}
    if(!flight)return
    if(e.code==='KeyJ')this.character?.('deploy',e.shiftKey)
    if(e.code==='KeyO')this.character?.('inspect')
    if(e.code==='KeyH')this.toggle()
    if(e.code==='KeyP'){
      if(this.hidden)this.toggle()
      this.profile()
    }
    if(e.code==='KeyK'){
      if(e.shiftKey)this.largePhoto=true
      else this.takePhoto=true
    }
    if(e.code==='KeyI'){
      if(!this.drone.section){this.toast('Floor plans are available inside buildings');return}
      if(this.hidden)this.toggle()
      this.hud.floorPlan()
    }
    if(e.code==='KeyV')this.drone.enter()
    if(e.code==='KeyB')this.captureQueued=true
    if(e.code==='KeyX'&&this.atlas.nav){this.atlas.clear();this.toast('Waypoint cleared')}
  }
  private jump(p:Location,mode:'view'|'street'|'overhead'|'entrance'|'visit',light?:Light){
    const d=this.drone
    if(mode==='visit'&&p.visit){
      const {id,view:[x,z,h,heading,pitch]}=p.visit
      d.set({x,z,y:h+d.terrain.at(x,z),heading,pitch})
      this.atlas.afterJump()
      this.show('flight')
      d.visit(id)
      this.toast('Approaching '+p.name)
      return
    }
    if(mode==='entrance'||mode==='visit'){
      const g=d.doors.forPlace(p)
      if(g){
        d.set(d.doors.pose(g))
        this.atlas.afterJump()
        this.show('flight')
        if(mode==='visit')d.visit(g)
        return
      }
    }
    let [x,z,alt,heading,pitch]=mode==='view'&&p.view?p.view:[p.x,p.z,p.type==='district'?480:255,d.heading,-54]
    if(p.kinf!==undefined&&mode!=='street'){
      const gate=this.chart.service.line.stops[p.kinf]
      alt=gate.y-d.terrain.at(x,z)+(mode==='overhead'?96:8.2)
      if(mode==='overhead')pitch=-86
    }
    if(mode==='street'){
      const match=this.chart.network.closest(x,z,260,Way.Local,Way.Highway)??this.chart.network.closest(x,z,550,Way.Service,Way.Highway)
      if(match){
        const {route,dx,dz}=match
        x=match.x-dz*route.width*.22
        z=match.z+dx*route.width*.22
        heading=Math.atan2(dx,-dz)*degrees
        pitch=3
        alt=this.chart.network.streetHeight(d.terrain,x,z)-d.terrain.at(x,z)+3.28
      }else{this.toast('No nearby street. Arriving overhead.');alt=134}
    }
    x=clamp(x,-EXTENT,EXTENT);z=clamp(z,-EXTENT,EXTENT)
    d.set({x,y:d.terrain.at(x,z)+alt,z,heading,pitch})
    const source=p.frame??light
    if(mode==='view'&&source){
      recall(source,this.climate,d)
      this.settings.lens=d.fov
    }
    this.atlas.afterJump()
    this.show('flight')
    if(this.notice.hidden)this.toast(p.name)
  }
  private photo(){
    this.takePhoto=false
    const {canvas}=this.drone
    canvas.toBlob(blob=>this.download(blob),'image/png')
  }
  private download(blob:Blob|null,size=''){
    if(!blob){this.toast('Photo could not be saved');return}
    const link=document.createElement('a')
    const url=URL.createObjectURL(blob)
    link.download='MIRAGE-'+new Date().toISOString().replaceAll(':','-').slice(0,19)+'.png'
    link.href=url;link.click()
    window.setTimeout(()=>URL.revokeObjectURL(url),12000)
    this.toast('Photo captured'+(size?'  ·  '+size:''))
  }
  private async expose(){
    this.largePhoto=false
    if(this.encoding||this.screen!=='flight')return
    const controller=this.exposure=new AbortController()
    this.drone.enabled=false
    this.drone.clear()
    try{
      const shot=await this.print.expose(this.drone.camera,this.budget,this.settings,controller.signal,text=>this.toast(text))
      const {pixels}=shot
      const canvas=document.createElement('canvas')
      canvas.width=pixels.width
      canvas.height=pixels.height
      const ctx=canvas.getContext('2d',{alpha:false})
      if(!ctx)throw Error('No image encoder')
      ctx.putImageData(pixels,0,0)
      this.encoding=true
      canvas.toBlob(blob=>{
        this.encoding=false
        canvas.width=canvas.height=1
        this.download(blob,shot.name)
      },'image/png')
    }catch(e){
      this.encoding=false
      if(controller.signal.aborted)this.toast('Photo cancelled')
      else{
        console.warn('Photo failed',e)
        this.toast('Photo failed. Try a smaller size under Flight.')
      }
    }finally{
      this.drone.enabled=true
      this.exposure=undefined
      this.budget.reset()
    }
  }
  tick(now:number){
    if(this.captureQueued){
      this.captureQueued=false
      this.atlas.addView(saveView(this.drone,this.climate,this.chart.gaz))
    }
    if(this.takePhoto)this.photo()
    if(this.largePhoto)void this.expose()
    if(this.screen==='flight')this.hud.update(now,this.atlas.nav)
    else if(this.screen==='world')this.panels.tick()
  }
}
