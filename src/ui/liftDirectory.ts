import {destination,numberAt} from '../world/destinations.ts'
import {publicSites} from '../world/venues.ts'
import type {HomePlan} from '../world/floorplan.ts'
import type {Drone} from '../flight/drone.ts'
import type {Car} from '../flight/lift.ts'
import {icon} from './icons.ts'

/** The panel is local to an open cabin. Choosing a row operates its
 * normal door cycle and the same moving car as the single-step keys. */
export class LiftDirectory{
  private readonly panel:HTMLElement
  private readonly list:HTMLElement
  private readonly drone:Drone
  private car?:Car
  private buttons:HTMLButtonElement[]=[]
  private selected=-1
  private digits=''
  private last=0
  constructor(drone:Drone,hud:HTMLElement){
    this.drone=drone
    const box=this.panel=document.createElement('section')
    box.hidden=true
    box.className='lift-list pane'
    box.setAttribute('aria-label','Lift destinations')
    box.innerHTML=`<header>
      <div><div class="eyebrow">${icon('layers',14)} Floor directory</div><h2></h2></div>
      <button type="button" aria-label="Close directory" class="square">${icon('close',15)}</button>
    </header><div class="stop-list" role="group"></div>
    <footer><span><kbd>↑</kbd><kbd>↓</kbd> or type floor</span><span><kbd>Enter</kbd> Go</span></footer>`
    this.list=box.querySelector('.stop-list')!
    hud.append(box)
    box.querySelector('header button')!.addEventListener('click',()=>this.hide())
    window.addEventListener('keydown',e=>this.input(e),{capture:true})
  }
  get opened(){return !!this.car}
  hide(){
    this.panel.hidden=true
    this.car=undefined
    this.selected=-1
    this.digits=''
  }
  validate(car?:Car){
    if(this.car&&(this.car!==car||car.stage!=='idle'||!this.drone.enabled||this.panel.parentElement?.hidden))this.hide()
  }
  show(car:Car,plan?:HomePlan){
    if(car.stage!=='idle'||this.panel.parentElement?.hidden)return
    const {spec,level}=car
    const site=publicSites.find(s=>s.key===spec.id)
    this.drone.clear()
    if(document.pointerLockElement)document.exitPointerLock()
    this.car=car
    this.panel.querySelector('h2')!.textContent=site?.title??(this.drone.interior||'Lift')
    this.buttons=spec.levels.map((_,i)=>{
      const b=document.createElement('button')
      b.type='button'
      const here=i===level
      const label=numberAt(i-(spec.ground??0))
      b.innerHTML=`<b>${label}</b><span></span>${here?'<em>Here</em>':icon('next',14)}`
      b.querySelector('span')!.textContent=destination(spec,i,site,plan)
      if(here)b.setAttribute('aria-current','location')
      b.addEventListener('click',()=>this.go(i))
      return b
    })
    this.list.replaceChildren(...this.buttons.slice().reverse())
    this.panel.hidden=false
    this.select(level)
  }
  private go(index:number){
    if(this.car&&this.drone.enabled&&this.car.call(index,true))this.drone.clear()
    this.hide()
  }
  private select(index:number){
    if(index<0||index>=this.buttons.length)return
    this.buttons[this.selected]?.classList.remove('chosen')
    this.selected=index
    const b=this.buttons[index]
    b.classList.add('chosen')
    b.focus({preventScroll:true})
    b.scrollIntoView({block:'nearest'})
  }
  private input(e:KeyboardEvent){
    if(!this.car||e.ctrlKey||e.metaKey||e.altKey)return
    const {code}=e
    const high=this.buttons.length-1,ground=this.car.spec.ground??0
    if(!this.drone.enabled){this.hide();return}
    if(['KeyM','KeyH','KeyP','KeyT','Slash'].includes(code)){
      this.hide();return
    }
    e.preventDefault()
    e.stopImmediatePropagation()
    if(code==='Escape'||code==='KeyR'){this.hide();return}
    if(code==='Enter'||code==='NumpadEnter'||code==='Space'){this.go(this.selected);return}
    if(/^\d$/.test(e.key)){
      const now=performance.now()
      const n=(now-this.last<1330?this.digits:'')+e.key
      this.last=now
      this.digits=+n+ground<=high?n:e.key
      this.select(+this.digits+ground)
      return
    }
    this.digits=''
    if(code==='Home'||code==='KeyG')this.select(ground)
    if(code==='End')this.select(high)
    if(code==='ArrowDown'||code==='BracketLeft')this.select(this.selected-1)
    if(code==='ArrowUp'||code==='BracketRight')this.select(this.selected+1)
    if(code==='PageUp')this.select(Math.min(high,this.selected+6))
    if(code==='PageDown')this.select(Math.max(0,this.selected-6))
    if(code==='Tab')this.select((this.selected+(e.shiftKey?1:high))%(high+1))
  }
}
