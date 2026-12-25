import type {Building} from './massing.ts'
import type {Geometry,XZ,Surface} from './mesh.ts'
import {random} from './movement.ts'

type Home=Pick<Building,'kind'|'seed'|'x'|'z'|'h'|'roof'|'w'|'d'>
const rows=[[0,6,0,5,3,6],[1,4,4,0,1,7],[5,2,7,6,5,2],[3,0,6,3,4,7]]
export function housePattern(b:Home){
  const key=Math.round(b.x*32)^Math.round(b.z*32)*721^b.seed
  if(b.h>=5){
    const fine=b.kind===2||b.w*b.d>123||b.roof===2
    const t=random(key+1543)
    if(!fine&&t<.72)return 10
    if(fine&&t>.72)return 8
    return t>.49?11:9
  }
  return rows[b.kind][Math.floor(random(key+472)*6)]
}
export const blockSeed=(b:Home)=>b.kind<4?b.seed+256*housePattern(b):b.seed
const doors=[[.37,.897],[.499],[.5],[.263,.937],[.5],[.5],[.5],[.5],[.5],[.5],[.5],[.5]]
/** Keep the mullions of a short return wall at the same human scale.
 * A long terrace is divided into whole bays. Values are in wall metres
 * at a reference width of twelve, including atlas-specific door offsets. */
export function bays(width:number,id:number){
  const count=Math.max(1,Math.floor(width/(id>=8?12.4:10.67)+.5))
  const narrow=width<7.24
  const span=narrow?Math.max(.03,width/8.9):count
  const start=narrow?(id===0?.37:id===3?.263:.5)-span*.5:0
  return {start,span,count}
}
export function thresholdAt(width:number,offset:number,space:number,id:number){
  const {start,span,count}=bays(width,id)
  let best:undefined|number
  for(let i=0;i<count;i++)for(const at of doors[id]){
    const u=width*(.5-(i+at-start)/span)-offset
    if(Math.abs(u)>space*.5-.92)continue
    if(best===undefined||Math.abs(u)<Math.abs(best))best=u
  }
  return best
}
export function homeWalls(m:Geometry,b:Building,ring:XZ[],s:Surface){
  const pattern=housePattern(b)
  const style:Surface=[s[0],s[1],b.seed+pattern*256,s[3]]
  const low=b.y-b.sink,top=b.y+b.h
  for(let i=0;i<ring.length;i++){
    const [x,z]=ring[i],[u,v]=ring[(i+1)%ring.length]
    const length=Math.hypot(x-u,z-v)
    if(length<.04)continue
    const {span,start}=bays(length,pattern)
    m.quad([x,low,z],[x,top,z],[u,top,v],[u,low,v],style,12*span,top-low,12*start,-b.sink)
  }
}
