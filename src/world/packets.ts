import type {Gathering} from './atHome.ts'
import type {GeometryPacket} from './mesh.ts'
export type Request =
  | {op:'start'; samples:Float32Array}
  | {op:'bundle'; id:number}
  | {op:'detail'; id:number}
  | {op:'yards'; id:number}
  | {op:'facades'; id:number}
  | {op:'drop'; id:number}
export type Reply =
  | {op:'overview'; blocks:Instances[]}
  | {op:'bundle'; id:number; blocks:Instances[]}
  | {op:'detail'; id:number; buildings:GeometryPacket; walls:Float32Array; hull:Float32Array; rows:Uint32Array; source:ArrayBuffer}
  | {op:'yards'; id:number; details:GeometryPacket; visits:Gathering[]; plots:Float32Array}
  | {op:'facades'; id:number; details:GeometryPacket}
  | {op:'error'; message:string; id:number; kind?:Request['op']}
export type Instances={id:number; data:Float32Array; counts:number[];bounds?:Float32Array}
export function fromCell(id:number){return [(id%80-40)*512,(Math.floor(id/80)-40)*512]}
export function bundleId(id:number){
  return Math.floor(id%80/4)+20*Math.floor(id/320)
}
export function cellId(bundle:number,k:number){
  return (Math.floor(bundle/20)*4+Math.floor(k/4))*80+bundle%20*4+k%4
}
