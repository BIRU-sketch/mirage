import earcut from 'earcut'
import {Fabric,stone,timber,metal,iron,ivory,brass,light,rectangle,type Surface,type XZ} from './fabric.ts'
import {stairs} from './stairs.ts'
import {SiteFrame} from '../siteFrame.ts'
import {degrees} from '../geo.ts'
import type {Geometry} from '../mesh.ts'
import type {RoomBounds} from '../floorplan.ts'

export type Lift={frame:SiteFrame,levels:number[],width:number,depth:number,id:string,height:number,panorama?:boolean,ground?:number}
export type Core={stair?:{x:number,z:number,w:number,d:number},car?:{x:number,z:number,w:number,d:number},room:RoomBounds}
export const edgeThickness=.105
const lining=stone(0xa99c8c),brushed=metal(0x888688,.63),lamp=light(0xffe7bd,1.42,.57)

/** A single prebuilt service along one side leaves the centre from
 * the door free. Tiny historic lots get a short, narrower stair. */
export function homeCore(r:RoomBounds,count:number):Core{
  const room={left:r.left,right:r.right,depth:r.depth}
  const span=r.right-r.left,d=r.depth
  if(count<2||span<2.21||d<3.28)return {room}
  const side=Math.abs(r.left)>Math.abs(r.right)?-1:1
  const outer=side===1?r.right:r.left
  const width=Math.min(1.334,Math.max(.862,span*.251))
  const stair={x:outer-side*(.139+.5*width),z:-d/2,w:width,d:Math.min(d-1.726,5.05)}
  const combo=span>=5.32&&d>=4
  const behind=!combo&&d>8.27
  const car=combo||behind?{x:outer-side*(behind?1.132:width+1.353),z:-d+1.225,w:1.878,d:1.94}:undefined
  if(behind){
    stair.x=outer-side*1.138
    stair.z=-d/2+1.457
    stair.d=Math.min(4.261,d-4.659)
  }
  const reserve=car?(behind?2.22:width+2.49):width+.29
  if(side>0)room.right-=reserve
  else room.left+=reserve
  return {stair,car,room}
}

export function landingCutouts(core:Core){
  const holes:XZ[][]=[]
  if(core.stair){
    const {x,z,w,d}=core.stair
    holes.push(rectangle(x,z,w+.021,d+.02,0))
  }
  if(core.car){
    const {x,z,w,d}=core.car
    holes.push(rectangle(x,z,w,d,0))
  }
  return holes
}
export function slab(m:Geometry,perimeter:XZ[],holes:XZ[][],y:number,mat:Surface,reverse=false){
  if(!holes.length){m.cap(perimeter,y,mat,reverse);return}
  const base=m.data.length/12
  const p:number[]=[],cuts:number[]=[]
  for(const ring of [perimeter,...holes]){
    if(ring!==perimeter)cuts.push(p.length>>1)
    for(const [x,z] of ring){
      p.push(x,z)
      m.push([x,y,z],[0,reverse?-1:1,0],x,z,mat)
    }
  }
  const indices=earcut(p,cuts)
  if(!reverse)indices.reverse()
  for(const j of indices)m.indices.push(base+j)
}
export function coreStairs(m:Fabric,stair:NonNullable<Core['stair']>,base:number,rise:number,top:boolean){
  const {x,z,w,d}=stair
  stairs(m,{from:[x,z+d*.5],to:[x,z-d*.5],base,rise,width:w})
  for(const side of [-1,1]){
    const u=x+side*(w/2+.024)
    m.box(u,base+rise-.124,z,.034,.165,d,ivory)
    if(top){
      m.box(u,base+rise+.94,z,.057,.062,d,timber(0x77513a))
      for(let j=0;j<=6;j++)m.box(u,base+rise,z+(j/6-.5)*d,.032,.95,.032,iron)
    }
  }
  if(top){
    m.box(x,base+rise+.94,z+d/2,w,.057,.063,brushed)
    for(let j=-1;j<=1;j++)m.box(x+w*.33*j,base+rise,z+d/2,.03,.95,.03,iron)
  }
}
export function liftSpec(parent:SiteFrame,x:number,z:number,a:number,levels:number[],id:string,width=2.46,depth=2.42,height=2.35):Lift{
  const [u,v]=parent.at(x,z)
  return {frame:new SiteFrame(u,v,parent.angle+a*degrees),levels,id,width,depth,height}
}
export function liftGap(car:Lift){return Math.min(1.438,car.width*.568)}
/** Shaft surrounds, lintels and call stations are fixed. The cabin and
 * the leaves on each landing are handled by the same live controller. */
export function liftWell(m:Fabric,car:Lift,face:Surface=lining,compact=false){
  const {width:w,depth:d,levels,frame,height}=car
  const g=liftGap(car),k=m.data.length,H=levels.at(-1)!+height+.25-levels[0],front=d*.5
  for(const s of [-1,1])m.box((w*.5-.04)*s,0,0,.08,H,d,face)
  if(!car.panorama)m.box(0,0,-front+.04,w,.08+H,.08,face)
  else for(const s of [-1,1])m.box(s*(w/2-.11),0,-front+.044,.137,H,.091,brushed)
  m.box(0,H-.083,0,w,.083,d,face,0,true)
  if(compact){
    // Continuous shaft piers. Detailed controls on the streamed
    // landings replace hundreds of hidden floor-indicator meshes.
    for(const s of [-1,1])m.box(s*(w+g)*.25,0,front-.04,(w-g)*.5,H,.086,face)
  }
  for(const [i,floor] of levels.entries()){
    const floorY=floor-levels[0],h=i+1<levels.length?levels[i+1]-floor:H-floorY
    if(compact){
      m.box(0,floorY+height-.059,front-.027,g,h-height+.059,.11,face,0,true)
      continue
    }
    const span=(w-g)*.5
    for(const s of [-1,1]){
      const x=s*(g+span)*.5
      m.box(x,floorY,front-.04,span,h,.086,face)
      m.box((g*.5+.032)*s,floorY,front+.006,.064,height,.084,brushed)
    }
    m.box(0,floorY+height-.059,front-.027,g,h-height+.059,.11,face,0,true)
    m.box(0,floorY+height-.084,front+.031,g+.161,.085,.091,brushed)
    m.box(0,floorY-.039,front-.069,g,.049,.247,brushed)
    const x=w*.466-.081
    m.box(x,floorY+.944,front+.015,.124,.277,.037,iron)
    for(const u of [1.018,1.139])m.box(x,floorY+u,front+.037,.041,.047,.012,lamp)
    m.box(0,floorY+height+.009,front+.034,.458,.099,.031,iron)
    for(let j=0;j<Math.min(levels.length,10);j++)m.box((j-(Math.min(levels.length,10)-1)*.5)*.038,floorY+height+.043,front+.06,.021,.031,.013,j===i%10?lamp:brass)
  }
  m.shelter(k)
  m.place(frame.x,levels[0],frame.z,frame.a,1,k)
}
export function liftCar(m:Fabric,car:Lift){
  const w=car.width-.245,d=car.depth-.236,h=car.height-.061
  const rails=timber(0x80553c)
  m.box(0,-.064,0,w,.069,d,stone(0xe2d9c4,.61),0,true)
  m.box(0,h-.046,0,w,.058,d,brushed,0,true)
  m.box(0,h-.061,0,w-.21,.018,d-.31,lamp,0,true)
  for(const s of [-1,1]){
    m.box(s*(w/2-.014),0,0,.029,h,d,brushed)
    m.box(s*(w/2-.051),.89,0,.087,.067,d*.87,rails)
    m.box(s*(w/2-.035),.074,0,.027,.035,d,lamp)
  }
  if(car.panorama){
    m.box(0,0,-d/2+.018,w,.171,.047,brushed)
    m.box(0,h-.218,-d/2+.018,w,.219,.047,brushed)
    // The back pane is front-sided. From the car, the moving city is
    // visible between the rails. The same pane still stops the drone.
    m.quad([-w/2,0,-d/2],[-w/2,h,-d/2],[w/2,h,-d/2],[w/2,0,-d/2],iron)
    for(const s of [-1,1])m.box(s*w*.442,0,-d/2+.066,.034,h,.059,lamp)
  }else{
    m.box(0,0,-d/2+.018,w,h,.039,brushed)
    m.box(0,.145,-d/2+.055,w-.127,h-.279,.035,timber(0xab7752,true))
  }
  m.box(0,.89,-d/2+.104,w-.211,.064,.074,brass)
  m.box(w/2-.049,1.021,.46,.052,.423,.192,iron)
  for(let j=0;j<Math.min(10,car.levels.length);j++)m.box(w/2-.078,1.371-.071*Math.floor(j/2),.426+.073*(j%2),.021,.033,.037,lamp)
  m.shelter()
}
