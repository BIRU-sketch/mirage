// Mark source records whose centroids deliberately select hand-built
// sites. Clipping or splitting one of them could undo the replacement.
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {fromCell,cellId} from '../../src/world/packets.ts'
import {replaced} from '../../src/world/parcels.ts'
const directory=process.argv[2]
const {parts}=JSON.parse(readFileSync(directory+'/structure.json'))
const sites={}
for(const id of parts){
  const b=gunzipSync(readFileSync(directory+'/blocks/'+id+'.bin.gz'))
  for(let k=0;k<16;k++){
    const uid=cellId(id,k)
    const [x,z]=fromCell(uid)
    for(let i=b.readUInt32LE(k*4),j=0;i<b.readUInt32LE(k*4+4);i+=16+b[i+15]*4,j++){
      const X=x+b.readUInt16LE(i)/32,Z=z+b.readUInt16LE(i+2)/32
      if(replaced(X,Z,b.readUInt16LE(i+4)/16,b.readUInt16LE(i+6)/16,b.readInt16LE(i+8)*Math.PI/32768))
        (sites[uid]??=[]).push(j)
    }
  }
}
console.log(JSON.stringify({sites}))
