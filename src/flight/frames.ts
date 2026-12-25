import {belowGrade} from '../world/venues.ts'
import {EXTENT,wrap} from '../world/geo.ts'
import {categories,skyStops,type Frame,type Location,type Gazetteer} from '../world/gazetteer.ts'
import {weather} from '../world/weather.ts'
import type {Climate} from '../render/climate.ts'
import type {Light} from '../world/scenes.ts'
import type {Drone} from './drone.ts'

const inRange=(x:number,min:number,max:number)=>Number.isFinite(x)&&x>=min&&x<=max
const inside=(x:number,z:number)=>inRange(x,-EXTENT,EXTENT)&&inRange(z,-EXTENT,EXTENT)
const image=/^data:image\/(jpeg|webp);base64,[a-z0-9+/]+=*$/i
export const maxSaved=128
export const maxFrames=48

/** Accept old place-only lists and skip malformed data individually. */
export function validPlace(p:Location|undefined):p is Location{
  if(!p||typeof p!=='object'||!inside(p.x,p.z)||typeof p.name!=='string'||!p.name.trim()||
     typeof p.type!=='string'||!Object.hasOwn(categories,p.type)||
     p.am!==undefined&&typeof p.am!=='string')return false
  if(p.kinf!==undefined){
    const gate=skyStops[p.kinf]
    if(!Number.isInteger(p.kinf)||!gate||p.x!==gate.x||p.z!==gate.z||p.type!=='transit'||p.frame)return false
  }
  if(p.view!==undefined){
    if(!Array.isArray(p.view)||p.view.length!==5)return false
    const [x,z,y,yaw,pitch]=p.view
    if(!inside(x,z)||!inRange(y,belowGrade(x,z)?-36:0,10000)||!inRange(yaw,-1440,1440)||!inRange(pitch,-90,90))return false
  }
  if(p.visit!==undefined){
    if(p.frame||!p.visit||typeof p.visit.id!=='string'||!/^\d+-\d+$/.test(p.visit.id))return false
    const v=p.visit.view
    if(!Array.isArray(v)||v.length!==5||!inside(v[0],v[1])||!inRange(v[2],0,1500)||
      !inRange(v[3],-1440,1440)||!inRange(v[4],-90,90))return false
  }
  if(p.frame===undefined)return true
  const f=p.frame
  if(!f||!p.view||p.x!==p.view[0]||p.z!==p.view[1]||typeof f.id!=='string'||!/^[-a-z0-9]{8,64}$/i.test(f.id))return false
  if(!inRange(f.lens,20,90)||!inRange(f.day,1,366)||!inRange(f.hour,0,24)||
    typeof f.preset!=='string'||!Object.hasOwn(weather,f.preset))return false
  return f.preview===undefined||typeof f.preview==='string'&&f.preview.length<=72000&&image.test(f.preview)
}

export function frameTime(f:Pick<Light,'hour'>){
  const m=Math.floor(f.hour*60+.00001)
  return String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0')
}

function thumbnail(canvas:HTMLCanvasElement){
  // Sample the game buffer during its render tick. The overlay is a
  // separate DOM layer, so no labels or controls are baked into the image.
  const preview=document.createElement('canvas')
  preview.width=400;preview.height=225
  const g=preview.getContext('2d',{alpha:false})
  if(!g)return
  g.imageSmoothingQuality='high'
  const k=Math.min(canvas.width/400,canvas.height/225)
  g.drawImage(canvas,(canvas.width-400*k)/2,(canvas.height-225*k)/2,k*400,k*225,0,0,400,225)
  const image=preview.toDataURL('image/jpeg',.75)
  if(image.length<=72000)return image
}

export function saveView(d:Drone,c:Climate,gaz:Gazetteer):Location{
  const {x,z}=d.position
  const nearby=gaz.nearby(d.position,690)
  const title=nearby?.name||gaz.district(d.position)?.name||'Highlands'
  const id=crypto.randomUUID?.()??Date.now().toString(36)+'-'+Math.round(performance.now())
  let preview
  try{preview=thumbnail(d.canvas)}catch{/* A blocked canvas can still save a pose. */}
  return {type:'pin',name:title,x,z,view:[x,z,d.altitude,wrap(d.heading,360),d.pitch],
    frame:{id,day:c.day,hour:c.hour,preset:c.preset,lens:d.fov,preview}}
}

export function recall(frame:Light,c:Climate,d:Drone){
  c.rate=0;c.hour=frame.hour;c.day=frame.day;c.preset=frame.preset
  c.update(0,true)
  d.setFov(frame.lens)
}

