import * as T from 'three'
import {binary} from '../world/binary.ts'

export type Part = {name:string,geometry:T.BufferGeometry}
type Directory = {version:number,parts:[string,number,number][]}

/** Read typed streams in place, including after HTTP or local gzip decoding.
 * No per-vertex JS objects or main-thread skinning. See scripts/vale/workshop.py. */
export function readParts(buffer:ArrayBuffer):Part[]{
  const bytes=new DataView(buffer).getUint32(0,true)
  const directory:Directory=JSON.parse(new TextDecoder().decode(new Uint8Array(buffer,4,bytes)))
  if(directory.version!==1)throw Error('Unsupported Vale mesh revision')
  let offset=4+((bytes+3)&~3)
  function span(size:number){
    const start=offset
    offset+=(size+3)&~3
    return start
  }
  const parts=directory.parts.map(([name,n,k])=>{
    const g=new T.BufferGeometry()
    g.name=name
    g.setAttribute('position',new T.BufferAttribute(new Float32Array(buffer,span(12*n),3*n),3))
    g.setAttribute('normal',new T.BufferAttribute(new Int16Array(buffer,span(6*n),3*n),3,true))
    g.setAttribute('plates',new T.BufferAttribute(new Int16Array(buffer,span(8*n),4*n),4))
    const detail=new Uint16Array(buffer,span(8*n),4*n)
    // The file already contains IEEE binary16 bit patterns. A numeric
    // Float16Array constructor would convert these twice.
    const half=(globalThis as {Float16Array?:typeof Uint16Array}).Float16Array
    const values=half?new half(buffer,detail.byteOffset,detail.length):Float32Array.from(detail,T.DataUtils.fromHalfFloat)
    g.setAttribute('detail',new T.BufferAttribute(values,4))
    g.setAttribute('dye',new T.BufferAttribute(new Uint8Array(buffer,span(4*n),4*n),4,true))
    g.setAttribute('delta',new T.BufferAttribute(new Int16Array(buffer,span(6*n),3*n),3))
    g.setAttribute('joints',new T.BufferAttribute(new Uint8Array(buffer,span(4*n),4*n),4))
    g.setAttribute('weights',new T.BufferAttribute(new Uint8Array(buffer,span(4*n),4*n),4,true))
    const Index=n<65536?Uint16Array:Uint32Array
    g.setIndex(new T.BufferAttribute(new Index(buffer,span(k*Index.BYTES_PER_ELEMENT),k),1))
    return {name,geometry:g}
  })
  if(buffer.byteLength!==offset)throw Error('Truncated Vale mesh')
  return parts
}
export const loadParts=async(file:string)=>readParts(await binary('./vale/'+file+'.bin.gz'))
export async function loadPlates(names:string[]){
  const loader=new T.TextureLoader()
  const list=await Promise.all(names.map(async name=>{
    const t=await loader.loadAsync('./vale/'+name+'.webp')
    t.name='Vale / '+name
    t.flipY=false
    t.anisotropy=4
    t.colorSpace=T.SRGBColorSpace
    return [name,t] as const
  }))
  return Object.fromEntries(list)
}
