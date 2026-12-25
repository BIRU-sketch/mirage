import {KTXLoader} from 'three/addons/loaders/KTXLoader.js'
import * as T from 'three'
export function decode(buffer:ArrayBuffer,source:T.Texture){
  const k=new KTXLoader().parse(buffer,true)
  const format=k.format as T.CompressedPixelFormat
  const t=new T.CompressedTexture(k.mipmaps,k.width,k.height,format)
  t.name=source.name
  t.anisotropy=source.anisotropy
  t.wrapS=source.wrapS;t.wrapT=source.wrapT
  t.needsUpdate=true
  return t
}
