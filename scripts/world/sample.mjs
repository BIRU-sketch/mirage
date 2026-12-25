import {readFileSync,existsSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {readBuilding} from '../../src/world/building.ts'
import {Relief} from '../../src/world/geo.ts'
import {grade} from '../../src/world/gardens.ts'
import {replaced} from '../../src/world/parcels.ts'
import {fromCell,cellId} from '../../src/world/packets.ts'
import {tiers} from '../../src/world/massing.ts'

function binary(file){
  const raw=gunzipSync(readFileSync(file))
  return raw.buffer.slice(raw.byteOffset,raw.byteOffset+raw.byteLength)
}
export const relief=new Relief(binary('public/world/relief.bin.gz'))
grade(relief)

export function* buildings(parts=[147,148,149,150,151,152,167,168,169,170,171,172,189,190,191,209,210,211]){
  for(const id of parts){
    const path='public/world/blocks/'+id+'.bin.gz'
    if(!existsSync(path))continue
    const raw=binary(path),index=new Uint32Array(raw,0,17),v=new DataView(raw)
    for(let k=0;k<16;k++){
      const [x,z]=fromCell(cellId(id,k))
      for(let i=index[k];i<index[k+1];i+=16+v.getUint8(i+15)*4){
        const b=readBuilding(relief,v,i,x,z,true)
        if(replaced(b.x,b.z,b.w,b.d,b.a))continue
        const storeys=tiers(b)
        if(storeys)yield*storeys
        else yield b
      }
    }
  }
}
