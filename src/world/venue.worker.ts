import {prepare,type Request} from './walkable.ts'
import {chunks,precomputed,galleryPath,decode} from './galleryFile.ts'
import {binary} from './binary.ts'
export type {Room,Request} from './walkable.ts'

async function load(data:Request){
  if(precomputed(data)){
    const start=performance.now()
    try{
      const bytes=await binary(galleryPath(data))
      const room=decode(bytes,data)
      room.elapsed=performance.now()-start
      return room
    }catch(error){
      // A live edit invalidates an old packet. Author and fly the new
      // room immediately, even before the next production build.
      if(!import.meta.env.DEV)console.warn('Procedural gallery fallback',error)
    }
  }
  return prepare(data)
}
self.onmessage=async({data}:MessageEvent<Request>)=>{
  const result=await load(data)
  self.postMessage(result,{transfer:[...new Set(chunks(result).map(v=>v.buffer as ArrayBuffer))]})
}
