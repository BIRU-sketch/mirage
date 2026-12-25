import * as T from 'three'
import type {Drone} from '../flight/drone.ts'
import {Car} from '../flight/lift.ts'
import {hull} from '../flight/hull.ts'
import {liftCar,liftGap,type Lift} from '../world/design/circulation.ts'
import {Fabric,brass,metal} from '../world/design/fabric.ts'
import type {City} from './blocks.ts'
import type {Residences} from './residences.ts'
import {surfaceGeometry} from './geometry.ts'
import {publicSites,liftAt} from '../world/venues.ts'
import {libraryCar} from '../world/library.ts'

const face=metal(0x928b7e,.537)
import {numberAt,destination} from '../world/destinations.ts'
import {LiftDirectory} from '../ui/liftDirectory.ts'
type Part={offset:number,end:number,side:number,floor:number}

function animate(car:Car,city:City,material:T.ShaderMaterial){
  const {frame:f,width,depth,levels,height,id}=car.spec
  const m=new Fabric(),g=liftGap(car.spec)
  liftCar(m,car.spec)
  const parts:Part[]=[{offset:0,end:m.data.length,side:0,floor:0}]
  for(const [floor,y] of levels.entries())for(const side of [-1,1]){
    const offset=m.data.length
    const z=depth/2-.053
    m.box(side*g*.25,y+.016,z,g*.503,height-.064,.049,face,0,true)
    m.box(side*.013,y+.024,z+.03,.021,height-.086,.017,brass)
    m.box(side*g*.25,y+.062,z+.029,g*.48,.033,.016,brass)
    m.shelter(offset)
    parts.push({offset,end:m.data.length,side,floor})
  }
  m.place(f.x,0,f.z,f.a)
  const packet=m.packet(),source=packet.data.slice()
  const geom=surfaceGeometry(packet),mesh=new T.Mesh(geom,material)
  const buffer=(geom.getAttribute('position') as T.InterleavedBufferAttribute).data
  buffer.setUsage(T.DynamicDrawUsage)
  const h=levels.at(-1)!+height-levels[0]
  geom.boundingSphere=new T.Sphere(new T.Vector3(f.x,levels[0]+h*.5,f.z),.5*h+width+depth)
  mesh.name='Elevator · '+id
  city.group.add(mesh)
  let off=()=>{}
  function update(){
    const p=packet.data
    for(const {offset,end,side,floor} of parts){
      const u=side&&floor===car.level?g*side*.529*car.doors:0
      for(let j=offset;j<end;j+=12){
        p[j]=source[j]+u*f.c
        p[j+1]=source[j+1]+(side?0:car.height)
        p[j+2]=source[j+2]+u*f.s
      }
    }
    buffer.needsUpdate=true
    off()
    off=city.space.add(hull(packet))
  }
  function dispose(){
    off()
    city.group.remove(mesh)
    geom.dispose()
  }
  update()
  return {car,update,dispose}
}
type Mechanism=ReturnType<typeof animate>

export class Elevators{
  readonly active=new Map<string,Mechanism>()
  readonly permanent:Lift[]=[libraryCar]
  private directory:LiftDirectory
  private text=''
  private panel:HTMLElement
  private city:City
  private drone:Drone
  private residences:Residences
  private material:T.ShaderMaterial
  private command=''
  constructor(city:City,drone:Drone,residences:Residences,material:T.ShaderMaterial,hud:HTMLElement){
    this.city=city;this.drone=drone;this.material=material;this.residences=residences
    for(const venue of publicSites){const spec=liftAt(venue);if(spec)this.permanent.push(spec)}
    this.panel=document.createElement('aside')
    this.panel.className='lift-controls pane'
    this.panel.hidden=true
    hud.append(this.panel)
    this.directory=new LiftDirectory(drone,hud)
    this.panel.addEventListener('click',e=>{
      if(e.target instanceof Element&&e.target.closest('button'))this.command='KeyR'
    })
    window.addEventListener('keydown',e=>{
      if(e.repeat||!drone.enabled||e.altKey||e.ctrlKey||e.metaKey)return
      if(!['PageUp','PageDown','KeyR','Home','End','BracketRight','BracketLeft'].includes(e.code))return
      e.preventDefault()
      this.command=e.code
    })
  }
  private waitingForFloor(car:Car){
    if(!car.riding||car.stage!=='open'||car.doors>0)return false
    const id=car.spec.id
    if(this.residences.active.has(id))return !this.residences.ready(id,car.target)
    const floorReady=this.drone.doors.floorReady
    return !!floorReady&&publicSites.some(v=>v.key===id)&&!floorReady(id,car.target)
  }
  update(dt:number){
    const drone=this.drone
    drone.riding=false
    drone.liftDestination=undefined
    drone.carSpeed=0
    if(!drone.enabled){this.command='';this.directory.hide();return}
    const {x,y,z}=drone.position
    const seen=new Set<string>()
    const show=(s:Lift)=>{
      if(Math.abs(s.frame.x-x)>74||Math.abs(s.frame.z-z)>74)return
      seen.add(s.id)
      if(!this.active.has(s.id)){
        const c=new Car(s,s.ground??0)
        if(Math.hypot(x-s.frame.x,z-s.frame.z)<1){
          c.height=s.levels[c.level=c.target=c.nearest(y-1.35)]
        }
        this.active.set(s.id,animate(c,this.city,this.material))
      }
    }
    for(const s of this.permanent)show(s)
    for(const room of this.residences.active.values())if(room.lift)show(room.lift)
    let text='',inside:Car|undefined
    for(const [id,device] of this.active){
      if(!seen.has(id)){device.dispose();this.active.delete(id);continue}
      const {car}=device,{frame:f,width,depth,height,levels}=car.spec
      const u=f.u(x,z),v=f.v(x,z)
      const level=car.nearest(y-1.26)
      const cabin=Math.abs(u)<width/2&&Math.abs(v)<depth/2-.29&&y>=car.height&&y<=car.height+height
      const landing=Math.abs(u)<width*.725&&v>=depth/2-.29&&v<depth/2+2.64&&Math.abs(y-levels[level]-1.26)<1.201
      if(car.riding&&(!cabin||Math.abs(y-car.height)>height))car.riding=false
      if(cabin||landing||car.riding){
        drone.enclosed=true
        const cmd=this.command,highest=levels.length-1,ground=car.spec.ground??0
        const label=(i:number)=>numberAt(i-ground)
        if(car.stage==='idle'){
          if(cabin){
            const dest=cmd==='PageUp'||cmd==='BracketRight'?car.level+1:
              cmd==='PageDown'||cmd==='BracketLeft'?car.level-1:cmd==='Home'?ground:cmd==='End'?highest:car.level
            if(cmd==='KeyR')this.directory.show(car,this.residences.active.get(id)?.plan)
            else if(car.call(dest,true))drone.clear()
          }else if(cmd==='KeyR')car.call(level,false)
        }
        if(cabin)inside=car
        const sign='<b>LIFT &nbsp; '+label(car.riding?car.nearest(car.height):cabin?car.level:level)+'</b>'
        if(this.waitingForFloor(car))text=sign+'<span>Preparing floor…</span>'
        else if(car.stage!=='idle')text=sign+'<span>'+ (car.stage==='close'?'Doors closing':car.stage==='open'?'Doors opening':car.riding?label(car.target)+' · '+destination(car.spec,car.target,publicSites.find(v=>v.key===id),this.residences.active.get(id)?.plan):'Calling car')+'</span>'
        else if(cabin){
          text=sign+'<button><kbd>R</kbd> Floors</button>'+(car.level>0?'<kbd>[</kbd> Down':'')+(car.level<highest?'<kbd>]</kbd> Up':'')
          if(highest>1)text+=' <span class="shortcut">'+ (car.level===highest?'Home · G':'End · '+label(highest))+'</span>'
        }else text=sign+(car.level===level?drone.pilot?'<span>Step inside</span>':'<span>Fly inside</span>':'<button><kbd>R</kbd> Call</button>')
      }
      const before=car.height
      if(!this.waitingForFloor(car)&&car.advance(dt))device.update()
      if(car.riding){
        const t=1-Math.exp(-dt*9)
        drone.position.set(x+(f.x-x)*t,car.height+1.32+(y-car.height-1.32)*(car.stage==='close'?1-t:0),z+(f.z-z)*t)
        drone.riding=true
        drone.liftDestination={id,index:car.target}
        drone.carSpeed=dt>0?Math.abs(car.height-before)/dt:0
        drone.velocity.set(0,0,0)
      }
    }
    this.directory.validate(inside)
    this.command=''
    if(text!==this.text){
      this.panel.innerHTML=text
      this.panel.hidden=!text
      this.text=text
    }
  }
}
