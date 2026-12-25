/** Short rows of street furniture on the building side of the footway.
 * Local U runs along the row, V toward the aisle or public pavement. */
import {fromCell} from './packets.ts'
import {random} from './movement.ts'
import type {XZ} from './mesh.ts'

export const Court={Mapped:0,Frontage:1,Garden:2,Terrace:3} as const
export type CourtType=typeof Court[keyof typeof Court]
export const moduleWidth=2.8
export const rowSize=10
export const halfDepth=(type:CourtType)=>type<=Court.Frontage?2.78:1.92
export type Row={x:number,z:number,a:number,c:number,s:number,type:CourtType,count:number,seed:number}
export const center=(row:Row,i:number)=>moduleWidth*(i+.5-.5*row.count)
export const spot=(row:Row,u:number,v:number):XZ=>[row.x+row.c*u-row.s*v,row.z+row.s*u+row.c*v]
export const cellSeed=(row:Row,i:number)=>row.seed*17291+i*839+row.count
export const parking=(type:CourtType)=>type===Court.Mapped||type===Court.Frontage
export const planted=(row:Row,i:number)=>{
  // Keep the central approach through the garden open. Cars use
  // occasional islands at the ends or between long runs.
  if(parking(row.type))return row.count>5&&(i===0||(i===row.count-1&&row.count>=9))
  return i%3===0&&i!==Math.floor(row.count*.5)
}
export const charger=(row:Row,i:number)=>!planted(row,i)&&(i+row.seed)%5===0
export function shadePlants(row:Row,emit:(x:number,z:number,packed:number)=>void){
  for(let i=0;i<row.count;i++){
    if(!planted(row,i))continue
    const id=cellSeed(row,i)
    const [x,z]=spot(row,center(row,i),parking(row.type)?-.93:-.16)
    const choice=random(row.seed+67)
    const type=choice<.49?1:choice<.74?2:3
    const half=Math.round((type===2?19:12)+random(id+5)*6)
    emit(x,z,half*4+type)
  }
}
export type Bay={x:number,z:number,dx:number,dz:number,id:number}
export function places(row:Row){
  const result:Bay[]=[]
  if(parking(row.type))for(let i=0;i<row.count;i++){
    if(planted(row,i))continue
    const seed=cellSeed(row,i)
    const [x,z]=spot(row,center(row,i)+.17*(random(seed+1)-.5),.138+.26*(random(seed+2)-.5))
    result.push({x,z,dx:-row.s,dz:row.c,id:seed})
  }
  return result
}

export type Lot={id:number,tile:number,x:number,z:number,w:number,d:number,a:number,ring:XZ[],entry?:[XZ,XZ]}
export class Courts{
  readonly lots=new Map<number,Lot[]>()
  readonly bytes:ArrayBuffer
  private offsets:Uint32Array
  private view:DataView
  constructor(bytes:ArrayBuffer){
    this.bytes=bytes
    this.offsets=new Uint32Array(bytes,0,6401)
    this.view=new DataView(bytes)
    if(this.offsets[0]!==6401*4||this.offsets[6400]>bytes.byteLength)throw Error('Invalid court index')
    if(this.offsets[6400]===bytes.byteLength)return
    const payload=new Uint8Array(bytes,this.offsets[6400])
    for(const lot of JSON.parse(new TextDecoder().decode(payload)) as Lot[]){
      const list=this.lots.get(lot.tile)??[]
      list.push(lot)
      this.lots.set(lot.tile,list)
    }
  }
  occupied(id:number){return this.offsets[id+1]>this.offsets[id]||this.lots.has(id)}
  rows(id:number){
    const [x,z]=fromCell(id)
    const list:Row[]=[],d=this.view
    for(let i=this.offsets[id];i<this.offsets[id+1];i+=rowSize){
      const a=d.getInt16(i+4,true)*Math.PI/32768
      const type=d.getUint8(i+6) as CourtType
      list.push({x:x+d.getUint16(i,true)/32,z:z+d.getUint16(i+2,true)/32,
        a,c:Math.cos(a),s:Math.sin(a),type,count:d.getUint8(i+7),seed:d.getUint16(i+8,true)})
    }
    return list
  }
}

export type Bench={x:number,z:number,dx:number,dz:number,id:number}
export const hasBench=(row:Row,i:number)=>!parking(row.type)&&i%3===1&&i!==Math.floor(row.count*.5)
export function benches(row:Row){
  const result:Bench[]=[]
  for(let i=0;i<row.count;i++)if(hasBench(row,i)){
    const [x,z]=spot(row,center(row,i),-.82)
    result.push({x,z,dx:-row.s,dz:row.c,id:cellSeed(row,i)})
  }
  return result
}
export function seatUse(id:number,hour:number,night:number,rain:number,pop:number){
  const day=Math.floor(hour*2)
  const lunch=Math.max(0,1-Math.abs(hour-13)*.48)
  const probability=pop*(.39+.21*lunch)*(1-.91*night)*(1-.968*rain)
  const visitors=random(id+5253+7381*day)
  return visitors<probability*.278?2:visitors<probability?1:0
}
