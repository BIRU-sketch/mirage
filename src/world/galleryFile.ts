import {publicSites} from './venues.ts'
import type {Room,Request} from './walkable.ts'
import type {GeometryPacket,Vec} from './mesh.ts'

const format=3
type ArrayUnit=Uint8Array|Float32Array|Uint16Array|Uint32Array
type Header={
  format:number,key:string,index:number,opaque:number,sphere?:GeometryPacket['sphere'],origin:Vec,
  shape:Vec,spacing:number,emitters?:number,glass:Room['glass'],panels:Room['panels'],arrays:[number,number][]
}
export function precomputed({key,index}:Request){
  const tower=publicSites.find(v=>v.key===key)?.tower
  if(tower)return index===0||tower.use==='conference'||tower.use==='mall'
  // Nearly identical office storeys remain procedural and inexpensive.
  if(key==='union-tower')return index===0||index===19
  if(key==='arada')return index<2||index===14
  return key!=='headquarters'||[0,1,46,47,48].includes(index)
}
export function galleryPath({key,index}:Request){return '/galleries/'+key+'-'+index+'.bin.gz'}

export function chunks({packet,bounds,field,compass}:Room):ArrayUnit[]{
  return [packet.data,packet.indices,bounds,field.access,field.lights,...compass?[compass.cuts,compass.ids]:[]]
}

export function encode(room:Room){
  const {key,index,packet,opaque,field,panels,glass}=room
  const arrays=chunks(room)
  const meta:Header={key,index,opaque,sphere:packet.sphere,format,panels,glass,spacing:field.spacing,
    shape:field.shape,origin:field.origin,emitters:field.emitters,
    arrays:arrays.map(a=>[a.length,a.BYTES_PER_ELEMENT])}
  const utf=new TextEncoder().encode(JSON.stringify(meta))
  const align=(n:number)=>(n+3)&~3
  let start=4+align(utf.byteLength)
  const out=new Uint8Array(arrays.reduce((s,v)=>s+align(v.byteLength),start))
  new DataView(out.buffer).setUint32(0,utf.byteLength,true)
  out.set(utf,4)
  for(const a of arrays){
    out.set(new Uint8Array(a.buffer,a.byteOffset,a.byteLength),start)
    start+=align(a.byteLength)
  }
  return out
}

/** Each array views the original decompressed bytes. No JSON vertex
 * parsing, duplicate positions or regeneration of collision bounds. */
export function decode(bytes:ArrayBuffer,request:Request):Room{
  const n=new DataView(bytes).getUint32(0,true)
  if(n>8388608||n+4>bytes.byteLength)throw Error('Unrecognised gallery header')
  const meta:Header=JSON.parse(new TextDecoder().decode(new Uint8Array(bytes,4,n)))
  const {key,index,opaque,sphere,origin,spacing,shape,emitters,panels,glass,arrays}=meta
  if(meta.format!==format||key!==request.key||index!==request.index||(arrays.length!==7&&arrays.length!==5))throw Error('Wrong gallery')
  let start=4+((n+3)&~3)
  const offsets=arrays.map(([count,size])=>{
    if(!Number.isSafeInteger(count)||count<0||count>bytes.byteLength||![1,2,4].includes(size))throw Error('Invalid room column')
    const offset=start
    start+=Math.ceil(count*size/4)*4
    return offset
  })
  if(start!==bytes.byteLength)throw Error('Incomplete gallery')
  const floats=(i:number)=>new Float32Array(bytes,offsets[i],arrays[i][0])
  const octets=(i:number)=>new Uint8Array(bytes,offsets[i],arrays[i][0])
  const integers=(i:number)=>arrays[i][1]===4?new Uint32Array(bytes,offsets[i],arrays[i][0]):new Uint16Array(bytes,offsets[i],arrays[i][0])
  const packet={data:floats(0),indices:integers(1),sphere}
  const bounds=floats(2)
  const field={origin,spacing,shape,emitters,access:octets(3),lights:floats(4)}
  const compass=arrays.length===7?{cuts:floats(5),ids:arrays[6][1]===1?octets(6):integers(6)}:undefined
  if(opaque>packet.indices.length||packet.data.length%12||field.access.length!==shape[0]*shape[1]*shape[2]*4||
     (compass&&compass.ids.length*3!==opaque))throw Error('Invalid gallery dimensions')
  return {key,index,packet,bounds,field,opaque,compass,panels,glass,elapsed:0}
}
