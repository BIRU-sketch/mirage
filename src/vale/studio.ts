import * as T from 'three'
import {brand,cap,el,icon} from '../ui/icons.ts'
import type {FlightDeck} from '../ui/deck.ts'
import {dress} from './surface.ts'
import {clamp,lag,smooth,wrap} from './stride.ts'
import {Rehearsal} from './rehearsal.ts'
import {light,type Suit} from './wardrobe.ts'
import {Crop,PlaybackDetail} from './crop.ts'
import type {Part} from './asset.ts'
import {KeyLight} from './keylight.ts'
import {stage,Print} from './stage.ts'
import './studio.css'

const shots=[
  {name:'Portrait',at:[0,1.714,.041],size:.515,yaw:-18,pitch:3.8,lens:17},
  {name:'Full length',at:[0,.807,.023],size:2.598,yaw:-19,pitch:3.8,lens:23},
  {name:'Suit',at:[0,1.374,.057],size:.831,yaw:23,pitch:6.1,lens:19},
  {name:'Watch',at:[.309,.917,.039],size:.198,yaw:69,pitch:-5.1,lens:18},
  {name:'Oxfords',at:[0,.128,.055],size:.427,yaw:42,pitch:14.8,lens:23},
  {name:'Eyes',at:[.003,1.790,.101],size:.127,yaw:2,pitch:1,lens:14},
]
const lamps=[
  {name:'Studio',paper:[.031,.057,.072],light:[.258,.303,.315],key:[-.747,.658,.896],rgb:[1.061,.936,.843],
    edge:[.89,.461,-.85],rim:[.703,.845,.992],fill:[.357,.402,.473]},
  {name:'Golden hour',paper:[.077,.036,.028],light:[.486,.318,.202],key:[.844,.245,.665],rgb:[1.52,.863,.466],
    edge:[-.78,.63,-.53],rim:[1.041,.709,.437],fill:[.28,.267,.326]},
  {name:'Nocturne',paper:[.018,.036,.086],light:[.132,.235,.374],key:[-.969,.382,.134],rgb:[.273,.583,1.189],
    edge:[1.,.161,-.221],rim:[1.32,.419,.132],fill:[.127,.161,.255]},
  {name:'City light',paper:[.041,.067,.071],light:[.296,.301,.252]},
]
const rad=Math.PI/180
function toolbar(){
  return `
    <div class="study-tools">
      <header><div class="study-brand"><i>${brand}</i> MIRAGE <span> / </span> <span>INSPECTION</span></div>
        <button type="button" data-action="close" class="study-return">${icon('back',16)} Return ${cap('Esc')}</button>
      </header>
      <aside class="study-id">
        <div class="study-rule"><i></i> 01 &nbsp; / &nbsp; CIVILIAN</div>
        <h1>Adrian<br>Vale</h1>
        <p>Criminal detective</p>
        <div class="study-bio">26 YEARS <i></i> 190 CM</div>
      </aside>
      <div class="study-motion" aria-label="Movement preview">
        <div role="group" aria-label="Choose movement">
          <button data-action="previous" aria-label="Previous movement" title="Previous movement (Shift + M)">${icon('back',14)}</button>
          <button data-action="motion" aria-label="Next movement" title="Next movement (M)">${icon('steps',14)} <span aria-live="polite">Idle</span></button>
          <button data-action="next" aria-label="Next movement" title="Next movement (M)">${icon('next',14)}</button>
        </div>
        <button data-action="rate" aria-label="Change playback speed" title="Change playback speed (L)">1×</button>
        <button data-action="step" aria-label="Advance one frame" title="Advance one frame (.)">${icon('play',11)}<i></i></button>
      </div>
      <aside class="study-light" aria-label="Lighting">
        <b>LIGHTING</b>
        ${lamps.map((l,i)=>`<button data-light="${i}" aria-pressed="${i===0}"><span>${l.name}</span><i></i></button>`).join('')}
      </aside>
      <footer>
        <nav aria-label="Camera views">${shots.map((p,i)=>`<button data-view="${i}" aria-pressed="${i===0}"><i>0${i+1}</i>${p.name}</button>`).join('')}</nav>
        <div class="study-bar">
          <div class="study-control"><button data-action="hold" title="Pause motion (Space)">${icon('pause',15)} Pause</button>
            <button data-action="spin" title="Turntable (R)" aria-pressed="false">${icon('reset',15)} Rotate</button></div>
          <div class="study-help">${icon('mouse',15)} Drag to orbit <i></i> Right drag to pan <i></i> Scroll to zoom</div>
          <div class="study-control"><button data-action="save" title="Save a portrait (K)">${icon('photo',16)} Save</button>
            <button data-action="hide" title="Toggle controls (H)">${icon('hide',15)} Hide ${cap('H')}</button></div>
        </div>
      </footer>
    </div>`
}

export class Studio {
  readonly scene=new T.Scene()
  readonly camera=new T.PerspectiveCamera(17,1,.0018,55)
  readonly root=document.createElement('section')
  readonly rehearsal=new Rehearsal()
  get pose(){return this.rehearsal.pose}
  private set=stage()
  private print=new Print()
  private keyLight?:KeyLight
  private crop?:Crop
  private playback?:PlaybackDetail
  private step=0
  private deck:FlightDeck
  private renderer:T.WebGLRenderer
  private held=false
  private spin=false
  private id=0
  private lamp=0
  private drag=-1
  private pan=false
  private dirty=true
  private nextPhoto=false
  private sampling=1
  private span=0
  private frames=0
  private recovered=0
  private wasHidden=false
  private yaw=0
  private pitch=0
  private size=0
  private floorLock=0
  private panAt=new T.Vector3()
  private aim=new T.Vector3()
  private offset=new T.Vector3()
  private pins=new Map<number,T.Vector2>()
  private target={yaw:0,pitch:0,size:1,lens:17,at:new T.Vector3()}
  suit?:Suit
  get opened(){return !this.root.hidden}
  constructor(deck:FlightDeck,renderer:T.WebGLRenderer){
    this.deck=deck;this.renderer=renderer
    this.root.id='vale-studio'
    this.root.setAttribute('aria-label','Inspect Adrian Vale')
    this.root.hidden=true
    this.root.innerHTML=toolbar()
    deck.hud.root.parentElement!.append(this.root)
    this.scene.add(this.set)
    this.controls()
  }
  prepare(suit:Suit,wide?:()=>Promise<Part[]>){
    if(wide)this.playback=new PlaybackDetail(suit.group,wide)
    this.suit=suit
    this.scene.add(suit.group)
    this.keyLight=new KeyLight(suit.group,suit.u)
    this.crop=new Crop(suit.group)
  }
  open(){
    if(!this.suit)return
    this.wasHidden=!!this.deck.hud.root.hidden
    this.deck.inspecting=true
    this.deck.drone.enabled=false
    this.deck.drone.clear()
    this.deck.hud.root.hidden=true
    this.deck.notice.hidden=true
    this.deck.budget.reset()
    if(document.pointerLockElement)document.exitPointerLock()
    this.root.hidden=false
    this.root.classList.remove('clean')
    if(this.held)this.act('hold')
    if(this.spin)this.act('spin')
    this.sampling=1;this.frames=this.span=this.recovered=0
    this.rehearsal.reset()
    this.floorLock=0
    this.step=0
    this.rehearsal.advance(1/60)
    this.updateMotion()
    this.framing(0,true)
    this.lighting(this.lamp)
    this.dirty=true
  }
  close(){
    this.root.hidden=true
    this.pins.clear()
    this.drag=-1
    this.deck.inspecting=false
    this.deck.drone.enabled=true
    this.deck.hud.root.hidden=this.wasHidden
    this.deck.budget.resize(true)
    this.deck.hud.refresh()
    this.print.release()
    this.keyLight?.release()
  }
  private framing(i:number,snap=false){
    this.id=i
    const shot=shots[i],target=this.target
    target.at.fromArray(shot.at)
    target.yaw=this.yaw+wrap(shot.yaw*rad-this.yaw)
    target.pitch=shot.pitch*rad
    target.size=shot.size
    if(i===1&&this.root.classList.contains('clean')){target.at.y=.933;target.size=2.109}
    target.lens=shot.lens
    this.panAt.set(0,0,0)
    if(snap){
      this.yaw=target.yaw;this.pitch=target.pitch
      this.size=target.size;this.camera.fov=target.lens
      this.aim.copy(target.at)
    }
    this.root.querySelectorAll('[data-view]').forEach((b,n)=>b.setAttribute('aria-pressed',String(i===n)))
    this.dirty=true
  }
  private lighting(i:number){
    this.lamp=i
    this.root.querySelectorAll('[data-light]').forEach((b,n)=>b.setAttribute('aria-pressed',String(i===n)))
    const l=lamps[i],u=this.suit!.u,back=this.set.material.uniforms
    back.paper.value.fromArray(l.paper)
    back.light.value.fromArray(l.light)
    const c=this.deck.climate
    u.uWetness.value=0
    u.uWatchHour.value=c.hour
    if(l.key){
      u.uKey.value.fromArray(l.key).normalize()
      u.uKeyRGB.value.fromArray(l.rgb)
      u.uEdge.value.fromArray(l.edge).normalize()
      u.uEdgeRGB.value.fromArray(l.rim)
      u.uFill.value.fromArray(l.fill)
    }else{
      light(u,c,false,1,c.uniforms.uRain.value)
      back.light.value.multiplyScalar(.29+.74*c.uniforms.uDay.value)
    }
    this.dirty=true
  }
  private updateMotion(){
    el(this.root,'[data-action="motion"] span').textContent=this.rehearsal.name
    el(this.root,'[data-action="rate"]').textContent=this.rehearsal.rate+'×'
  }
  private act(action:string){
    this.dirty=true
    if(action==='close')this.close()
    if(action==='hold'){
      this.held=!this.held
      el(this.root,'[data-action="hold"]').innerHTML=this.held?icon('play',15)+' Resume':icon('pause',15)+' Pause'
    }
    if(action==='motion'||action==='previous'||action==='next'){
      this.rehearsal.select(action==='previous'?-1:1)
      this.updateMotion()
      if(this.held)this.act('hold')
      if(this.id===0&&this.rehearsal.name!=='Idle')this.framing(1)
    }
    if(action==='step'){
      if(!this.held)this.act('hold')
      this.step+=1/60
    }
    if(action==='rate'){
      this.rehearsal.rate=this.rehearsal.rate===.25?1:this.rehearsal.rate*.5
      this.updateMotion()
    }
    if(action==='spin'){
      this.spin=!this.spin
      el(this.root,'[data-action="spin"]').setAttribute('aria-pressed',String(this.spin))
    }
    if(action==='hide'){
      this.root.classList.toggle('clean')
      if(this.id===1)this.framing(this.id)
    }
    if(action==='save')this.nextPhoto=true
  }
  private controls(){
    const root=this.root
    root.onclick=e=>{
      const button=(e.target as HTMLElement).closest('button')
      if(!button)return
      button.blur()
      const {action,view,light}=button.dataset
      if(view!==undefined)this.framing(+view)
      if(light!==undefined)this.lighting(+light)
      if(action)this.act(action)
    }
    const zoom=(scale:number)=>{
      this.target.size=clamp(this.target.size*scale,.052,3.52)
      this.dirty=true
    }
    root.oncontextmenu=e=>e.preventDefault()
    root.onwheel=e=>{
      e.preventDefault()
      zoom(Math.exp(.00159*clamp(e.deltaY,-236,236)))
    }
    root.onpointerdown=e=>{
      if((e.target as HTMLElement).closest('button'))return
      root.setPointerCapture(e.pointerId)
      this.pins.set(e.pointerId,new T.Vector2(e.clientX,e.clientY))
      this.drag=e.pointerId
      this.pan=e.button!==0||e.shiftKey
      if(this.spin)this.act('spin')
      root.classList.add('dragging')
    }
    root.onlostpointercapture=e=>{
      this.pins.delete(e.pointerId)
      if(e.pointerId===this.drag)this.drag=-1
      if(!this.pins.size)root.classList.remove('dragging')
    }
    root.onpointermove=e=>{
      const old=this.pins.get(e.pointerId)
      if(!old)return
      const dx=e.clientX-old.x,dy=e.clientY-old.y
      const other=this.pins.size>1?[...this.pins.values()].find(p=>p!==old):null
      if(other){
        const d=old.distanceTo(other)
        old.set(e.clientX,e.clientY)
        zoom(clamp(d/Math.max(1,old.distanceTo(other)),.72,1.38))
        return
      }
      old.set(e.clientX,e.clientY)
      if(e.pointerId===this.drag){
        if(this.pan){
          const s=this.size/innerHeight
          this.panAt.add(this.offset.set(-dx*s,dy*s,0).applyQuaternion(this.camera.quaternion))
        }else{
          this.target.yaw-=dx*.0061
          this.target.pitch=clamp(this.target.pitch+dy*.0054,-1.563,1.563)
        }
        this.dirty=true
      }
    }
    root.ondblclick=e=>{
      if(this.root.classList.contains('clean'))this.act('hide')
      else if(!(e.target as HTMLElement).closest('button'))this.framing(this.id)
    }
    window.addEventListener('keydown',e=>{
      if(!this.opened||e.ctrlKey||e.metaKey||e.altKey)return
      const action:Record<string,string>={KeyO:'close',Escape:'close',Space:'hold',KeyH:'hide',KeyR:'spin',KeyK:'save',KeyM:e.shiftKey?'previous':'motion',KeyL:'rate',Period:'step'}
      const k=e.code
      if(e.repeat&&k!=='Period'&&!k.startsWith('Arrow'))return
      if(k in action)this.act(action[k])
      else if(/^Digit[1-6]$/.test(k))this.framing(Number(k.slice(-1))-1)
      else if(k==='BracketLeft'||k==='BracketRight')this.lighting((this.lamp+(k==='BracketLeft'?3:1))%4)
      else if(k==='ArrowLeft'||k==='ArrowRight')this.target.yaw+=k==='ArrowLeft'?-.128:.128
      else if(k==='ArrowUp'||k==='ArrowDown')this.target.pitch=clamp(this.target.pitch+(k==='ArrowUp'?.09:-.09),-1.563,1.563)
      else if(k==='Equal'||k==='Minus')zoom(k==='Minus'?1.13:.885)
      else if(k==='Digit0')this.framing(this.id)
      this.dirty=true
      e.preventDefault()
      e.stopImmediatePropagation()
    },true)
  }

  draw(dt:number){
    if(!this.suit)return
    const {u}=this.suit,cam=this.camera,renderer=this.renderer
    const w=innerWidth,h=innerHeight
    // Keep the 4x edge resolve. A held frame or saved photograph
    // gets both the original mesh and full output resolution.
    const settings=this.deck.settings
    const adaptive=settings.adaptive&&!this.held&&!this.nextPhoto
    if(adaptive&&dt>0){
      this.span+=dt
      this.frames++
      if(this.span>=.568){
        const target=Math.min(60,settings.target)
        const fps=this.frames/this.span
        if(fps<target*.845){
          this.sampling=Math.max(.731,this.sampling-(fps<target*.647?.177:.089))
          this.recovered=0
        }else if(fps>target*.961){
          this.recovered+=this.span
          if(this.recovered>2.4){
            this.sampling=Math.min(1,this.sampling+.089)
            this.recovered=0
          }
        }else this.recovered=0
        this.span=this.frames=0
      }
    }
    const ratio=Math.min(devicePixelRatio,Math.sqrt(2260000/(w*h)),4096/w,4096/h)*(adaptive?this.sampling:1)
    if(renderer.domElement.width!==Math.floor(w*ratio)||renderer.domElement.height!==Math.floor(h*ratio)){
      renderer.setDrawingBufferSize(w,h,ratio)
      this.dirty=true
    }
    if(!this.dirty&&this.held&&!this.spin)return
    this.rehearsal.advance(this.held?this.step:dt*this.rehearsal.rate)
    this.step=0
    dress(u,this.pose)
    const t=this.target
    if(this.spin)t.yaw+=dt*.336
    this.yaw=lag(this.yaw,t.yaw,16,dt)
    this.pitch=lag(this.pitch,t.pitch,16,dt)
    this.size=lag(this.size,t.size,13.7,dt)
    this.offset.copy(t.at).add(this.panAt)
    if(this.id===0||this.id===5){
      this.offset.add(this.pose.eye).sub(new T.Vector3(0,1.790,.101))
    }else if(this.id===3){
      const centre=this.offset.copy(t.at).applyMatrix4(this.pose.bones[7])
      this.offset.copy(centre).add(this.panAt)
    }
    const active=this.rehearsal.name!=='Idle'
    if(active&&this.id===1)this.offset.y-=.192*this.pose.stride.landing
    if(active&&this.id===4)this.offset.z+=.095*this.pose.stride.move
    this.aim.lerp(this.offset,-Math.expm1(-(active&&this.id!==1?37:16)*dt))
    const residual=this.aim.distanceTo(this.offset)
    cam.aspect=w/h
    cam.fov=lag(cam.fov,t.lens,12,dt)
    // In a jump the floor stays put. Follow the actor at close range
    // or when inspecting an individual part of the suit.
    const leapView=this.id===1&&(this.rehearsal.jumping||this.rehearsal.elevation>.001)
    const floorTarget=leapView?smooth(1.41,2.07,t.size):0
    this.floorLock=lag(this.floorLock,floorTarget,13.7,dt)
    const height=(this.size+1.04*this.floorLock)*Math.max(1,(this.id===1?.39:.74)/cam.aspect)
    const distance=height*.5/Math.tan(cam.fov*rad*.5)
    const look=this.offset.copy(this.aim)
    look.y+=(.403-this.rehearsal.elevation)*this.floorLock
    cam.position.setFromSphericalCoords(distance,Math.PI*.5-this.pitch,this.yaw).add(look)
    cam.lookAt(look)
    cam.updateProjectionMatrix()
    cam.updateMatrixWorld()
    const bg=this.set.material.uniforms
    this.offset.set(0,-this.rehearsal.elevation,0).project(cam)
    bg.ground.value.set(.5+.5*this.offset.x,.5+.5*this.offset.y,cam.position.y/distance)
    bg.angle.value=this.yaw
    const {left,right}=this.pose.stride
    const contact=(foot:typeof left,v:T.Vector3)=>{
      const p=foot.ankle
      v.set(p.x,-p.z-.048,Math.exp(-Math.abs(p.y-.086)*9))
    }
    contact(left,bg.left.value)
    contact(right,bg.right.value)
    bg.strength.value=Math.exp(-this.rehearsal.elevation*1.92)
    bg.aspect.value=cam.aspect
    bg.view.value=smooth(.91,1.64,height)
    bg.scale.value=height
    const limited=adaptive&&settings.target>30&&(this.deck.budget.compact||this.sampling<.93)
    if(this.playback?.update(limited,renderer.domElement.height/height)){
      this.crop=new Crop(this.suit.group)
      this.keyLight?.refit()
    }
    this.crop?.set(this.camera,u)
    this.keyLight?.render(renderer,this.aim,height,this.deck.budget.compact?1024:1536)
    this.print.render(renderer,this.scene,cam)
    // Pausing a newly selected jump freezes the actor immediately,
    // while the camera still needs to finish making room for the arc.
    this.dirty=Math.abs(this.size-t.size)+Math.abs(this.yaw-t.yaw)+Math.abs(this.pitch-t.pitch)+
      Math.abs(cam.fov-t.lens)+Math.abs(this.floorLock-floorTarget)+residual>.00006
    if(this.nextPhoto){
      this.nextPhoto=false
      renderer.domElement.toBlob(blob=>{
        if(!blob)return
        const a=document.createElement('a')
        a.href=URL.createObjectURL(blob)
        a.download='MIRAGE · Adrian Vale · '+shots[this.id].name+'.png'
        a.click()
        window.setTimeout(()=>URL.revokeObjectURL(a.href),12000)
      })
    }
  }
}
