import {CompressedTexture,RGBA_BPTC_Format,RepeatWrapping,type WebGLRenderer} from 'three'
import {sheetSize} from './sheetIndex.ts'
import {KTXLoader} from 'three/addons/loaders/KTXLoader.js'

/** Native BC7 avoids transcoding and driver mipmap construction. On the
 * network the smaller source files usually win, so limit the large KTX
 * sheets to local installs and keep every ordinary bitmap as fallback. */
export function nativeSheets(renderer:WebGLRenderer){
  if(import.meta.env.DEV&&new URLSearchParams(location.search).get('textures')==='source')return false
  const local=location.protocol==='mirage:'||['localhost','127.0.0.1','[::1]'].includes(location.hostname)
  return local&&renderer.capabilities.maxTextureSize>=4096&&renderer.extensions.has('EXT_texture_compression_bptc')
}

export function decodeSheet(buffer:ArrayBuffer,repeat:boolean,aniso:number,name:string){
  if(buffer.byteLength<64)throw Error('Truncated texture header')
  const k=new KTXLoader().parse(buffer,true)
  if(k.format!==RGBA_BPTC_Format||k.isCubemap||k.width<1||k.height<1||k.width%4||k.height%4||
    k.mipmaps.length!==1+Math.floor(Math.log2(Math.max(k.width,k.height))))throw Error('Invalid BC7 mip chain')
  let total=64
  for(const level of k.mipmaps){
    const size=16*Math.ceil(level.width/4)*Math.ceil(level.height/4)
    if(level.data.byteLength!==size)throw Error('Wrong BC7 level size')
    total+=4+size
  }
  if(total!==buffer.byteLength)throw Error('Unexpected texture metadata')
  const t=new CompressedTexture(k.mipmaps,k.width,k.height,RGBA_BPTC_Format)
  t.name=name
  if(repeat)t.wrapS=t.wrapT=RepeatWrapping
  t.anisotropy=aniso
  // Immutable, shared sheets are uploaded once into the flight's
  // single WebGL context. Keep dimensions for sampling introspection,
  // then drop views of the large KTX buffer once the upload has copied
  // the bytes. The context-loss path reloads the complete flight.
  t.userData.gpuBytes=k.mipmaps.reduce((sum,level)=>sum+level.data.byteLength,0)
  t.onUpdate=()=>{
    const empty=new Uint8Array()
    for(const level of t.mipmaps)level.data=empty
    t.onUpdate=null
  }
  t.needsUpdate=true
  return t
}
export async function gpuSheet(name:string,repeat:boolean,aniso:number){
  const url='/gpu/'+name+'.ktx'
  const response=await fetch(url)
  if(!response.ok)throw Error('Missing '+url)
  const t=decodeSheet(await response.arrayBuffer(),repeat,aniso,url)
  const [w,h]=sheetSize[name]
  if(t.image.width!==w||t.image.height!==h)throw Error('Unexpected dimensions of '+url)
  return t
}
