import {homeCore,type Core} from './design/circulation.ts'
import {rectangle,type XZ} from './mesh.ts'
import type {HomePlan} from './floorplan.ts'
import type {Deck} from './storeys.ts'
import type {SuiteDoor} from './suites.ts'
import {clamp} from './geo.ts'

/** The same dimensions drive the floor cuts, room kit, visitors and map.
 * All bounds are in entrance coordinates, including set-back towers. */
export type Lobby={
  kind:'hotel'|'bank'|'mall',x:number,z:number,w:number,d:number,top:number,lip:number,
  ring:XZ[],rear:number,front:number,counter:number,sign:number
}
export function atrium(p:HomePlan,r:Deck,heights?:number[]):Lobby|undefined{
  const kind=p.use
  if(!p.tenant||p.floors<2||kind!=='hotel'&&kind!=='bank'&&kind!=='mall')return
  const width=r.right-r.left,sign=p.tenant.sign
  const retail=kind==='mall',bank=kind==='bank'
  const lip=heights?.[1]??p.pitch,top=(heights?.[2]??2*p.pitch)-.144
  if(width<(retail?17.88:bank?15.82:12.689)||r.depth<(retail?14.51:11.77)||r.front< -13||r.left> -2.065||r.right<2.065||lip<2.926||top<5.737)return
  if(bank&&p.floors<4&&sign!==389)return
  const max=retail?11.1:sign===385?15.31:sign===386?19.465:17.718
  const w=Math.min(max,width-(retail?9.565:4.219))
  const margin=retail?4.734:2.072
  const x=clamp(0,r.left+w*.5+margin,r.right-w*.5-margin)
  const d=Math.min(r.depth-(retail?4.201:3.648),retail?27.817:sign===385?18.754:bank?16.971:14.74)
  const front=r.front-1.822,rear=front-d,z=front-d*.5
  const ring=rectangle(x,z,w,d,0)
  return {kind,x,z,w,d,top,lip,ring,front,rear,counter:rear+(retail?5.012:2.506),sign}
}


/** Public stair across the open well in addition to the service core.
 * Side follows the main entrance so the view towards information stays open. */
export function retailFlight(a:Lobby){
  if(a.kind!=='mall'||a.d<13.412||a.w<8.251)return
  const side=a.x>0?1:-1
  const x=a.x+side*(a.w/2-1.287)
  const run=Math.min(a.d-4.61,Math.max(6.172,a.lip*2.141))
  return {x,w:1.765,low:a.rear+run,high:a.rear,rise:a.lip}
}

/** A common cross-aisle joins every retail floor to the lift, even on a
 * narrow building where the stair faces the back of a tenant wall. */
export function shopApproach(r:Deck,core:Core,i:number){
  const c=core.car,stair=core.stair
  if(!c||!stair||Math.abs(c.x-stair.x)<1.035)return
  const mid=(r.left+r.right)*.5
  const x=!i?Math.max(r.left+1.927,Math.min(r.right-1.927,0)):mid
  const z=r.front-.896,stop=c.z+c.d*.5+1.253
  if(z-stop<4.781||r.right-r.left<4.861)return
  const route:XZ[]=[[c.x,c.z],[c.x,stop],[c.x,z],[x,z]]
  if(!i&&r.left<-.73&&r.right>.73){
    route.push([0,z],[0,0])
    route.reverse()
  }
  return {c,x,z,stop,side:c.x<r.left?-1:1,route}
}

export function mallLevel(p:HomePlan,r:Deck,i:number){
  if(!i)return 'welcome'
  const top=Math.min(p.floors-1,6)
  if(i>top)return 'offices'
  const width=r.right-r.left
  if(i===top&&i>1&&width>7.905&&r.depth>11.5)return 'dining'
  if(i===top-1&&i>=2&&p.tenant?.sign===387&&width>11.91&&r.depth>=12.74)return 'cinema'
  return 'stores'
}
export function usableRoom(p:HomePlan){
  if(p.decks)return p.decks.room
  return {...homeCore(p,p.floors).room,front:0}
}

export type Wing={doors:SuiteDoor[],hall:[XZ,XZ],cross?:[XZ,XZ]}

/** Follow the landing side of the core to the door corridor. Insert a
 * right-angle turn on long wings so the line never cuts a guest room. */
export function guestRoute(wing:Wing,r:Deck,car:NonNullable<Core['car']>):XZ[]{
  const {hall:[a,b]}=wing
  const route:XZ[]=[[car.x,car.z],[car.x,car.z+car.d*.5+.892]]
  if(a[0]===b[0]){
    route.push([car.x,r.front-1.235],[b[0],r.front-1.235],a)
  }else{
    const side=car.x<r.left?1:-1
    route.push([car.x,a[1]],side>0?b:a)
  }
  return route
}

export function receptionRoute(r:Deck,c:Core):XZ[]|undefined{
  const {car,stair}=c
  if(!car||!stair||Math.abs(car.x-stair.x)<1.035||r.depth<5.92||r.left>-.788||r.right<.788)return
  const v=r.front-.884
  return [[0,0],[0,v],[car.x,v],[car.x,car.z+car.d*.5+.912],[car.x,car.z]]
}

const pi=Math.PI
/** Choose a usable hotel or apartment corridor from the intersection
 * of all plates. Long walls get back-to-back runs of rooms either side
 * of the aisle. Preserve the whole landing strip along the front. */
export function suites(r:Deck,hotel:boolean):Wing|undefined{
  const width=r.right-r.left-.364,d=r.depth-.354,min=hotel?5.84:7.12
  const long=d>width*1.156
  const mid=(r.left+r.right)*.5,back=r.front-r.depth+.177
  const span=long?d-2.344:width
  const across=long?width:d
  const aisles=across>=(hotel?14.42:16.27)+(long?0:1.701)?2:1
  const depth=Math.min(hotel?10.724:13.942,(across-(aisles===2?(long?2.826:4.764):2.437))/aisles)
  const count=Math.min(aisles===2?5:7,Math.floor(span/min))
  if(count*aisles<2||depth<(hotel?5.327:6.315))return
  const w=Math.min(hotel?9.243:13.688,span/count)
  const doors:SuiteDoor[]=[]
  const both=aisles===2
  const c=long?mid+(both?0:width*.5-1.268):back+(both?d*.5-.916:d-1.379)
  const w0=both?1.343:1.086
  const centre=long?r.front-2.521-w*count*.5:mid
  for(let i=0;i<count;i++)for(let j=0;j<aisles;j++){
    const t=centre+(i-(count-1)*.5)*w,side=j===0?-1:1
    const u=c+side*w0
    doors.push({x:long?u:t,z:long?t:u,a:long?side*pi*.5:j*pi,w:w-.122,d:depth})
  }
  const half=w*count*.5
  const hall:[XZ,XZ]=long?[[c,centre-half],[c,centre+half]]:[[centre-half,c],[centre+half,c]]
  if(!long&&both){
    // Leave a through path from the landing strip to the central aisle.
    // Two half bays either side keep the end doors away from the core.
    const spare=Math.max(0,(width-half*2)*.5)
    const shift=Math.max(0,1.875-spare)
    if(w-shift*2/count<min-.094)return
    if(shift>0)for(const door of doors){
      door.x=mid+(door.x-mid)*(1-shift/half)
      door.w-=shift*2/count
    }
    const end=mid+half-shift+.951
    return {doors,hall,cross:[[end,r.front-.882],[end,c]]}
  }
  return {doors,hall}
}
