import {mapSymbols} from './indoorMap.ts'
import {aligned} from '../flight/entrances.ts'
import {Vector3} from 'three'
import type {Drone} from '../flight/drone.ts'
import type {Settings} from '../flight/settings.ts'
import type {FrameBudget} from '../render/performance.ts'
import {type Climate,weather} from '../render/climate.ts'
import {DATUM,clamp,wrap,radians,degrees} from '../world/geo.ts'
import {coords,distance,metric,type Location} from '../world/gazetteer.ts'
import {brand,button,icon,cap,el} from './icons.ts'
import {resizeCanvas,type Cartography} from './cartography.ts'

const pad=(n:number)=>String(wrap(Math.round(n),360)).padStart(3,'0')+'°'
const cardinals=['N','NE','E','SE','S','SW','W','NW']
const hint=(key:string,text:string,act:string)=>`<button data-ui="${act}">${cap(key)} ${text}</button>`
function compass(canvas:HTMLCanvasElement,heading:number,waypoint?:number){
  const ctx=resizeCanvas(canvas)
  if(!ctx)return
  const {g,w,h}=ctx
  g.clearRect(0,0,w,h);g.textAlign='center';g.textBaseline='middle'
  g.shadowColor='#0a0e1590';g.shadowBlur=4;g.shadowOffsetY=1
  const step=Math.min(3.36,w/125)
  const n=Math.floor(heading/5)*5
  for(let a=n-70;a<=n+70;a+=5){
    const x=w*.5+(a-heading)*step
    const weight=clamp((Math.min(w-x,x)-1)/40,0,1)*clamp((Math.abs(x-w*.5)-26)/11,0,1)
    if(weight<.01)continue
    const major=a%45===0
    g.globalAlpha=weight*(major?1:.76)
    g.fillStyle=major&&a%360===0?'#ffc87d':'#f6f7f1'
    const extent=a%15===0?10:5
    g.fillRect(Math.round(x)+.5,26-extent,major?1.8:1,extent)
    if(major){
      g.font='800 11px Manrope'
      g.fillText(cardinals[wrap(a/45,8)],x,7)
    }
  }
  g.globalAlpha=1
  g.fillStyle='#ffbd66'
  g.beginPath();g.moveTo(w/2-3.5,3);g.lineTo(w/2,8);g.lineTo(w/2+3.5,3);g.fill()
  if(waypoint!==undefined){
    const x=w*.5+step*(wrap(waypoint-heading+180,360)-180)
    g.save();g.translate(x,31);g.rotate(.78539);g.fillRect(-3,-3,6,6);g.restore()
  }
}
const reticle=`<svg viewBox="-24 -24 48 48" fill="none" stroke="currentColor" stroke-width="1.25" aria-hidden="true">
  <circle r="2" fill="currentColor" stroke="none"/><path d="M-18 0H-10 M10 0H18 M0 -18V-10 M0 10V18"/>
</svg>`
const bar=Array.from({length:29},(_,i)=>`<i style="--n:${i}"></i>`).join('')
export class Instruments{
  readonly root=document.createElement('section')
  private markers=new Map<string,HTMLElement>()
  private vector=new Vector3()
  private tutorialEnd=0
  private tick=0
  private place=0
  private prevHeading=1e5
  private miniKey=''
  private navKey=''
  private weatherKey=''
  private compass:HTMLCanvasElement
  private mapped?:Drone['section']
  private panel:HTMLElement
  private drawing:HTMLCanvasElement
  private radar:HTMLCanvasElement
  private graph:HTMLCanvasElement
  private lastW=0
  constructor(readonly drone:Drone,readonly chart:Cartography,readonly climate:Climate,readonly budget:FrameBudget,readonly settings:Settings){
    this.root.id='telemetry'
    this.root.innerHTML=`
      <div class="signature">
        <div class="monogram">${brand}</div>
        <div class="sig-type"><b>MIRAGE</b><span>ADDIS ABABA <i></i> 2057</span></div>
      </div>
      <div class="identity-switch" aria-label="Character">
        <button data-ui="deploy" title="Deploy at your aim (J) or directly below (Shift + J)"><span id="switchIcon">${icon('steps',15)}</span><span id="switchLabel">Deploy</span>${cap('J')}</button>
        <button data-ui="inspect" title="Inspect Adrian Vale (O)">${icon('vale',15)} Inspect ${cap('O')}</button>
      </div>
      <div class="course" aria-label="Compass"><canvas></canvas><b id="angle"></b></div>
      <div class="top-tools">
        <button class="clock" data-ui="world" title="Time and weather (T)"><span id="condition"></span><b id="hour"></b><em>EAT</em></button>
        <i></i>
        <button class="rate" data-ui="profiler" title="Performance (P)"><span id="signal">${icon('signal',17,2.2)}</span><b id="fps">—</b> FPS</button>
        ${button('settings','settings','Settings (Esc)')}
      </div>
      <div class="aim">${reticle}</div>
      <button class="marker" hidden data-ui="map"><i></i><span id="targetName"></span><small id="remaining"></small></button>
      <button class="locator" data-ui="map" title="Open city atlas (M)">
        <div class="radar"><canvas></canvas><span>N</span><i class="northtick"></i></div>
        <div class="local">
          <div>${icon('pin',14,2)}<b id="area"></b></div>
          <span id="location"></span>
          <span id="position"></span>
          <span id="floorLink" hidden>${cap("I")} Floor plan <b id="floorLevel"></b></span>
        </div>
      </button>
      <aside class="floor-plan pane" hidden aria-label="Current floor">
        <header><div><div class="eyebrow">${icon('layers',14)} Floor plan <span id="planLevel"></span></div>
          <h2 id="planName"></h2></div>${button('plan','close','Close floor plan (I)')}</header>
        <canvas></canvas><footer>${mapSymbols}</footer>
      </aside>
      <div class="instruments">
        <div class="drone-mode"><span id="pilotGlyph">${icon('drone',18)}</span> <b id="mode">FREE FLIGHT</b><i></i><em id="cruise"></em></div>
        <div class="gauge-grid">
          <div class="agl"><small id="altLabel">ALTITUDE</small><div><b id="alt"></b> m</div><span id="asl"></span></div>
          <div class="velocity"><small>SPEED</small><div><b id="vel"></b> m/s</div><span id="velocityBar">${bar}</span></div>
        </div>
      </div>
      <div class="shortcuts">
        ${hint('M','Map','map')}${hint('T','World','world')}${hint('?','Controls','help')}${hint('H','Hide HUD','hud')}
      </div>
      <button class="approach pane" data-ui="door" hidden title="Line up in front of the entrance">
        <svg class="door-needle" width="14" height="14" viewBox="-8 -8 16 16" aria-hidden="true"><path d="M0 -7 6 6 0 3 -6 6Z" fill="currentColor"/></svg><b id="doorTarget"></b><span id="doorDist"></span>${cap('V')} <span id="doorAction">Entrance</span>
      </button>
      <div class="tip">
        <div class="tip-keys">${cap('W')}${cap('A')}${cap('S')}${cap('D')}</div> Fly <i></i>${icon('mouse',15)} Drag to look <i></i> ${cap('Space')}${cap('Q')} Rise / descend <i></i>${cap('Shift')} Boost
      </div>
      <aside id="profile" class="pane" hidden>
        <div class="eyebrow">${icon('perf',14)} Performance ${cap('P')}</div>
        <strong id="times"></strong><canvas></canvas>
        <div id="res"></div><div id="draws"></div><div id="quality"></div>
      </aside>
    `
    this.compass=el(this.root,'.course canvas')
    this.radar=el(this.root,'.radar canvas')
    this.panel=el(this.root,'.floor-plan')
    this.drawing=el(this.panel,'canvas')
    this.graph=el(this.root,'#profile canvas')
    this.root.querySelectorAll<HTMLElement>('[id]').forEach(x=>this.markers.set(x.id,x))
    this.refresh()
  }
  private put(id:string,text:string){
    const node=this.markers.get(id)!
    if(node.textContent!==text)node.textContent=text
  }
  beginTips(){
    const pilot=!!this.drone.pilot
    const tip=el(this.root,'.tip')
    tip.innerHTML=pilot?`<span>${cap('W')} Walk</span><span>${cap('Z')} Jog</span><span>${cap('Shift')} Run / sprint</span><span>${cap('Space')} Jump</span><span>${cap('C')} Crouch</span>`:
      `<div class="tip-keys">${cap('W')}${cap('A')}${cap('S')}${cap('D')}</div> Fly <i></i>${icon('mouse',15)} Drag to look <i></i> ${cap('Space')}${cap('Q')} Rise / descend <i></i>${cap('Shift')} Boost`
    tip.style.animation='none'
    void tip.offsetWidth
    tip.style.animation=''
    this.tutorialEnd=performance.now()+11000
    el(this.root,'.tip').hidden=!this.settings.assist
  }
  refresh(){
    const pilot=!!this.drone.pilot
    this.root.classList.toggle('on-foot',pilot)
    this.put('switchLabel',pilot?'Drone':'Deploy')
    this.put('altLabel',pilot?'CAMERA':'ALTITUDE')
    el(this.root,'#switchIcon').innerHTML=icon(pilot?'drone':'steps',15)
    el(this.root,'#pilotGlyph').innerHTML=icon(pilot?'vale':'drone',18)
    el(this.root,'[data-ui="deploy"]').title=pilot?'Return to the drone (J)':'Deploy at your aim (J) or directly below (Shift + J)'
    this.tick=this.place=this.lastW=0
    this.miniKey=''
    this.markers.get('profile')!.hidden=!this.settings.performance
    el(this.root,'.radar').hidden=!this.settings.minimap
    el(this.root,'.local').hidden=!this.settings.labels
    el(this.root,'.tip').hidden=!this.settings.assist||performance.now()>this.tutorialEnd
  }
  get planOpen(){return !this.panel.hidden}
  floorPlan(){
    this.panel.hidden=this.planOpen||!this.drone.section
    this.miniKey=''
    this.tick=0
    if(this.planOpen&&document.pointerLockElement)document.exitPointerLock()
  }
  private floorInfo(){
    const {interior,section:s}=this.drone
    if(!s&&!this.drone.riding)this.panel.hidden=true
    const link=this.markers.get('floorLink')!
    link.hidden=!s
    this.markers.get('position')!.hidden=!!s
    const b=el(this.root,'.locator')
    b.dataset.ui=s?'plan':'map'
    b.title=s?'Floor plan (I) · City atlas (M)':'Open city atlas (M)'
    if(!s)return
    this.put('floorLevel',s.level)
    this.put('planLevel',s.level)
    this.put('planName',interior===s.label?interior:interior+' · '+s.label)
    const toggles={exit:s.gates.some(e=>!e.shared),link:s.bridges.length,lift:s.car,stair:s.stairs}
    for(const [key,has] of Object.entries(toggles))el(this.panel,'.key-'+key).hidden=!has
  }
  private plot(){
    const c=resizeCanvas(this.graph)
    if(!c)return
    const {g,w,h}=c,b=this.budget
    g.clearRect(0,0,w,h)
    const count=b.history.length
    for(let i=0;i<count;i++){
      const ms=b.history[(b.cursor+i)%count]
      const a=Math.min(h*.94,h*ms/58)
      g.fillStyle=ms<21?'#8fdbc2':ms<38?'#ffc575':'#fb8768'
      g.fillRect(i*w/count,h-a,Math.max(1,w/count-.21),a)
    }
    g.fillStyle='#fff9'
    g.fillRect(0,h-h*16.666/58,w,.72)
    this.put('times',b.frameMs.toFixed(1)+' ms   ·   p95 '+b.p95.toFixed(1)+' ms')
    const screen=this.drone.canvas
    const pixels=b.sampleWidth+' × '+b.sampleHeight
    this.put('res',pixels+(b.reconstruct?'  →  '+screen.width+' × '+screen.height:'    '+Math.round(b.ratio/devicePixelRatio*100)+'%  '+(this.settings.adaptive?'AUTO':'FIXED')))
    this.put('draws',b.calls+' draws    '+Math.round(b.triangles/1000).toLocaleString('en')+'k triangles')
    this.put('quality',b.software?'Software rendering':this.settings.preset.toUpperCase()+(b.reconstruct?'   ·   Temporal upscale':b.fastLens?'   ·   Fast AA':'   ·   WebGL 2'))
  }
  update(now:number,pin?:Location){
    if(this.root.hidden)return
    const d=this.drone,p=d.position,c=this.climate
    const waypoint=pin?Math.atan2(pin.x-p.x,p.z-pin.z)*degrees:undefined
    const key=pin?keyOfNav(pin):''
    const resized=this.lastW!==innerWidth
    if(Math.abs(this.prevHeading-d.heading)>.075||this.navKey!==key||resized||pin&&now>this.tick){
      this.prevHeading=d.heading
      this.lastW=innerWidth;this.navKey=key
      this.put('angle',pad(d.heading))
      compass(this.compass,d.heading,waypoint)
    }
    const flag=el(this.root,'.marker')
    flag.hidden=!pin
    if(pin){
      const gate=pin.kinf===undefined?undefined:this.chart.service.line.stops[pin.kinf]
      const u=this.vector.set(pin.x,gate?gate.y+2:d.terrain.at(pin.x,pin.z)+6,pin.z)
      u.project(d.camera)
      const margin=innerWidth<680?74:125
      const delta=wrap(waypoint!-d.heading+180,360)-180
      const x=Math.abs(delta)>94?(delta<0?margin:innerWidth-margin):clamp((u.x+1)*innerWidth*.5,margin,innerWidth-margin)
      const y=Math.abs(delta)>94?innerHeight*.48:clamp((1-u.y)*innerHeight*.5,105,innerHeight-158)
      flag.style.transform='translate('+x.toFixed(1)+'px,'+y.toFixed(1)+'px) translate(-50%,-50%)'
      this.put('targetName',pin.name)
      const range=gate?Math.hypot(gate.y-p.y,gate.x-p.x,gate.z-p.z):distance(pin,p)
      this.put('remaining',gate&&range<210?this.chart.service.info(gate.index).status:metric(range))
    }
    if(now<this.tick&&!resized)return
    this.tick=now+93
    const hint=el(this.root,'.approach'),entrance=d.doors.nearest
    hint.hidden=!entrance||d.riding||!!d.interior||!this.settings.labels||d.speed>61
    if(entrance&&!hint.hidden){
      const distance=Math.hypot(p.x-entrance.f.x,p.z-entrance.f.z,p.y-entrance.base-1.44)
      const ready=d.doors.crossing===entrance&&aligned(entrance,d.pose)
      this.put('doorTarget',entrance.label)
      this.put('doorDist',Math.ceil(distance)+' m')
      const pending=ready&&!d.doors.ready(entrance)
      this.put('doorAction',pending?(d.entering?'Preparing…':'Approach'):d.entering?'Stop':ready?d.pilot?'Walk in':'Fly inside':'Entrance')
      hint.title=d.entering?'Stop approach':ready?d.pilot?'Walk through the entrance':'Fly through the entrance':'Line up in front of the entrance'
      const pointer=el(hint,'.door-needle')
      pointer.style.transform='rotate('+(Math.atan2(entrance.f.x-p.x,p.z-entrance.f.z)*degrees-d.heading)+'deg)'
      pointer.style.color=ready?'#7ff1c1':'var(--gold)'
    }
    const section=d.section,changed=this.mapped!==section
    if(changed||!this.miniKey||this.planOpen&&!section&&!d.riding)this.floorInfo()
    this.mapped=section
    if(this.settings.minimap||this.planOpen){
      const precision=section?10:1/3
      const miniKey=[Math.round(p.x*precision),Math.round(p.z*precision),Math.round(d.altitude/8),Math.round(d.heading),key,innerWidth,innerHeight].join('_')
      if(changed||this.miniKey!==miniKey){
        this.miniKey=miniKey
        if(this.planOpen&&section)this.chart.floor(this.drawing,d,true)
        else if(this.settings.minimap)this.chart.mini(this.radar,d,pin)
      }
    }
    if(now>this.place){
      this.place=now+420
      const district=this.chart.gaz.district(p),near=this.chart.gaz.nearby(p,620)
      this.put('area',district?.name??'Oromia')
      this.put('location',d.interior||near?.name||district?.am||'Highlands')
      if(this.settings.performance)this.plot()
      this.put('fps',this.budget.fps?String(Math.round(this.budget.fps)):'—')
      this.markers.get('signal')!.style.color=this.budget.fps>=48?'#8de5be':this.budget.fps>25?'#ffd08b':'#fe9678'
    }
    this.put('position',coords(p,4))
    this.put('mode',d.riding?'IN LIFT':d.pilot?'ADRIAN VALE':d.boost?'BOOST':d.interior?'INDOORS'+(d.levelIndex>0?' · L'+d.levelIndex:d.levelIndex<0?' · B'+(-d.levelIndex):' · G'):'FREE FLIGHT')
    this.put('cruise',d.pilot?d.pilot.pace:d.enclosed&&!d.boost?'LIMIT '+Math.min(d.cruise,4.72).toFixed(1)+' m/s':'SET '+Math.round(d.cruise)+' m/s')
    this.put('alt',d.pilot?d.pilot.distance.toFixed(1):Math.round(d.altitude).toLocaleString('en'))
    this.put('asl',d.pilot?'Q · SHOULDER':Math.round(p.y+DATUM).toLocaleString('en')+' m ASL')
    this.put('vel',d.speed<99.95?d.speed.toFixed(1):String(Math.round(d.speed)))
    const tick=Math.round(clamp(d.speed/(d.pilot?7.23:d.cruise),0,1)*29)
    const gauge=this.markers.get('velocityBar')!
    if(gauge.dataset.level!==String(tick)){
      gauge.dataset.level=String(tick)
      Array.from(gauge.children).forEach((x,i)=>x.classList.toggle('lit',i<tick))
    }
    this.put('hour',c.timeLabel)
    const id=c.uniforms.uNight.value>.56&&c.preset==='clear'?'night':c.uniforms.uNight.value>.56&&c.preset==='broken'?'dark':c.preset
    if(id!==this.weatherKey){
      this.markers.get('condition')!.innerHTML=icon(id,19)
      el(this.root,'.clock').title=weather[c.preset].label+'  ·  World controls (T)'
      this.weatherKey=id
    }
  }
}
const keyOfNav=(p:Location)=>p.x+'/'+p.z
