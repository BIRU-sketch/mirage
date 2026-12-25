/** Street boundaries are clipped at build time against structures,
 * compounds, roads and sidewalks. Positions use signed 1/32 metres.
 * A point record uses the same four final bytes as a line. */
export const Verge={Hedge:0,Masonry:1,Fence:2,Retaining:3,Rail:4,Kerb:5,Tree:6} as const
export type Border={x:number,z:number,u:number,v:number,type:number,pattern:number,h:number,seed:number}
export const header=6401*4,recordSize=16
export class Edges{
  private offsets:Uint32Array
  private records:DataView
  readonly bytes:ArrayBuffer
  constructor(bytes:ArrayBuffer){
    this.bytes=bytes
    if(bytes.byteLength<header)throw Error('Missing wayside directory')
    this.offsets=new Uint32Array(bytes,0,6401)
    this.records=new DataView(bytes)
    if(this.offsets[0]!==header||this.offsets[6400]!==bytes.byteLength)throw Error('Damaged wayside directory')
  }
  any(cell:number){return this.offsets[cell]<this.offsets[cell+1]}
  forEach(cell:number,call:(p:Border)=>void,trees=false){
    const view=this.records
    for(let i=this.offsets[cell],end=this.offsets[cell+1];i<end;i+=recordSize){
      const type=view.getUint8(i+12)
      if((type===Verge.Tree)!==trees)continue
      const x=view.getInt32(i,true)/32,z=view.getInt32(i+4,true)/32
      call({x,z,u:x+view.getInt16(i+8,true)/32,v:z+view.getInt16(i+10,true)/32,type,pattern:view.getUint8(i+13),h:view.getUint8(i+14)/(trees?2:50),seed:view.getUint8(i+15)})
    }
  }
}
