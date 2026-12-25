import {finishPlan,floorAt,type TowerStack} from './storeys.ts'
import {occupancy,type Address,type Tenant,type Occupancy} from './business.ts'
import {degrees,inside,type Relief} from './geo.ts'
import {type Building,storeys} from './massing.ts'
import {rectangle,type XZ} from './mesh.ts'
import {housePattern,thresholdAt} from './house.ts'
import {frameAt,point,threshold,type Yard} from './yards.ts'
import {SiteFrame} from './siteFrame.ts'
import {commercial,frontages} from './storefront.ts'
import type {Void} from './design/openings.ts'

/** Local +z faces the street. The threshold is the origin and all room
 * dimensions are in metres. A rectangle traced inside this particular
 * footprint bounds the reusable furniture and stair layout. */
export type RoomBounds={left:number,right:number,depth:number}
export type HomePlan=RoomBounds&{
  frame:SiteFrame,ring:XZ[],entry:Void,edge:number,base:number,pitch:number,
  floors:number,b:Building,door:number,score:number,porch:boolean,grade:number,
  decks?:TowerStack,use:Occupancy,tenant?:Tenant|Address,offset:number,
}

/** Intersect the intervals facing the entrance. Test immediately above
 * and below every vertex too, so the sides don't cut across a return in
 * the wall between two sample heights. This works on U and L plans. */
export function clearRoom(ring:XZ[]):RoomBounds{
  let left=-Infinity,right=Infinity,score=0
  let best={left:0,right:0,depth:0}
  const rows=[.035]
  let limit=0
  for(const [,z] of ring)if(z<-.04){
    limit=Math.max(limit,-z)
    rows.push(-z-.003,-z+.003)
  }
  for(let i=1;i<Math.ceil(Math.min(limit,32));i++)rows.push(i)
  rows.sort((a,b)=>a-b)
  const crossings:number[]=[]
  for(const depth of rows){
    const z=-depth
    crossings.length=0
    let last=ring[ring.length-1]
    for(const p of ring){
      if((last[1]>z)!==(p[1]>z))crossings.push(p[0]+(last[0]-p[0])*(z-p[1])/(last[1]-p[1]))
      last=p
    }
    crossings.sort((a,b)=>a-b)
    let l=0,r=0,width=0
    for(let i=0;i<crossings.length;i+=2){
      const x=Math.max(left,crossings[i]),u=Math.min(right,crossings[i+1])
      if(u-x>width&&(depth>1.2||x<=0&&u>=0)){l=x;r=u;width=u-x}
    }
    if(width<.7)break
    left=l;right=r
    const merit=width*depth*Math.min(1,width/3,depth/3)
    if(merit>score){score=merit;best={left,right,depth}}
  }
  return best
}

export function planHome(b:Building,ground:Relief,yard?:Yard,blocked?:(x:number,z:number)=>boolean,tenant?:Tenant|Address){
  if(b.kind>12||b.level||b.h<1.82)return
  const use=occupancy(b,tenant),publicEntry=use!=='flat'
  const polygon=b.ring.length?b.ring:rectangle(b.x,b.z,b.w,b.d,b.a)
  let pad=b.y+.036
  // The terrain clipmap remains visible indoors. Terrace above the
  // highest sample on the lot, including the midpoints of long edges.
  for(let i=0;i<polygon.length;i++){
    const a=polygon[i],q=polygon[(i+1)%polygon.length]
    for(let j=0;j<3;j++)pad=Math.max(pad,ground.at(a[0]+(q[0]-a[0])*j/3,a[1]+(q[1]-a[1])*j/3)+.091)
  }
  const pattern=b.kind<4?housePattern(b):0
  let winner:HomePlan|undefined
  function trial(edge:number,offset:number,porch:boolean,apron?:number){
    const f=frameAt(polygon,edge)
    if(!Number.isFinite(f.c)||f.width<1.05)return
    const [x,z]=point(f,offset,0)
    const frame=new SiteFrame(x,z,f.a*degrees)
    const ring=polygon.map(([u,v]):XZ=>[frame.u(u,v),frame.v(u,v)])
    const room=clearRoom(ring)
    const width=room.right-room.left
    if(width<.85||room.depth<.76)return
    const wide=publicEntry?Math.min(use==='residence'?2.372:3.226,Math.max(1.236,f.width*.288),width*.72):1.283
    const door=Math.min(wide,2*(f.width*.5-Math.abs(offset)-.092))
    if(door<.716)return
    const grade=frame.ground(ground,0,.69)
    const base=Math.max(Math.min(pad,b.y+b.h-2.1),b.y+.036,grade+.138,apron??-Infinity)
    const available=b.y+b.h-base
    if(available<1.776)return
    const floors=Math.max(1,Math.min(68,Math.floor(available/2.504),b.kind<4?(b.h>=5?Math.max(2,storeys(b.h)):1):storeys(b.h)))
    const pitch=available/floors
    const h=Math.min(publicEntry?2.731:2.277,pitch-.215)
    const entry:Void={x,y:base-.018,z,a:f.a,w:door,h:h+.018,d:.259}
    const free=!(blocked?.(...frame.at(0,.58))||blocked?.(...frame.at(0,1.29))||
      publicEntry&&(blocked?.(...frame.at(0,2.34))||blocked?.(...frame.at(.43*door,1.591))||blocked?.(...frame.at(-.43*door,1.591))))
    const score=Math.min(90,width*room.depth)*Math.min(1,width/4,room.depth/4)
      +Math.min(f.width,13)*.86-(Math.abs(base-grade)*4)+(porch?187:0)-(free?0:397)+(publicEntry?door*9+.07*Math.min(273,width*room.depth):0)
    if(!winner||winner.score<score)winner={...room,offset,use,tenant,frame,ring,entry,edge,base,pitch,floors,b,door,score,porch,grade}
  }
  if(tenant&&'edge' in tenant&&tenant.edge<polygon.length){
    const k=tenant.edge
    const bays=frontages(b,polygon[k],polygon[(k+1)%polygon.length],ground)
    const q=bays.find(t=>Math.abs(t.u+tenant.offset-frameAt(polygon,k).width/2)<.041)
    trial(k,tenant.offset,false,q?.threshold)
    if(winner)return finishPlan(winner)
  }
  if(yard&&!publicEntry&&b.kind<4){
    const q=threshold(b,yard)
    const u=thresholdAt(q.facade,q.offset,q.width,pattern)
    if(u!==undefined)trial(q.edge,q.offset+u,true)
    if(winner&&winner.score>188&&winner.depth>2.56&&winner.right-winner.left>2.81)return finishPlan(winner)
  }
  const order=polygon.map((_,edge)=>({edge,length:frameAt(polygon,edge).width})).sort((a,b)=>b.length-a.length)
  for(const {edge,length} of order.slice(0,12)){
    if(length<1.06)continue
    if(commercial(b)){
      const fronts=frontages(b,polygon[edge],polygon[(edge+1)%polygon.length],ground)
      const midpoint=Math.floor(fronts.length*.5)
      const order=blocked&&fronts.length>1?[midpoint,...fronts.map((_,i)=>i).filter(k=>k!==midpoint)]:[midpoint]
      for(const k of order){
        const f=fronts[k]
        if(f)trial(edge,length*.5-f.u,false,f.threshold)
        if(winner&&winner.score>104)break
      }
    }else{
      const u=!publicEntry&&b.kind<4?thresholdAt(length,0,length,pattern):0
      trial(edge,u??0,false)
      if(u!==undefined&&Math.abs(u)>.8&&(!winner||winner.score<13))trial(edge,0,false)
    }
  }
  // A short facade or a notch opposite its centre may rule out the
  // atlas door. Slide the entrance along that same edge before excluding
  // the parcel. Retain a metre of clear passage beyond each candidate.
  if(!winner||winner.right-winner.left<1.76||winner.depth<2.24){
    for(const {edge,length} of order){
      if(length<1.25)continue
      for(const sign of [-1,1])for(const f of [.48,.84]){
        trial(edge,sign*f*(length/2-.581),false)
      }
    }
  }
  return finishPlan(winner)
}
export function homeContains(p:HomePlan,x:number,y:number,z:number,grace=.2){
  return y>=p.base-grace&&y<=p.b.y+p.b.h+grace&&inside(p.frame.u(x,z),p.frame.v(x,z),p.decks?.plates[floorAt(p,y)]??p.ring)
}
