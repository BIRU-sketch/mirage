import {readFile,writeFile,mkdir} from 'node:fs/promises'
import {gzipSync} from 'node:zlib'
import {createHash} from 'node:crypto'

const archive='https://pds-geosciences.wustl.edu/lro/lro-l-lola-3-rdr-v1/lrolol_1xxx/data/lola_gdr/cylindrical/float_img/ldam_4_float.img'
const raw='.cache/raw/ldam_4_float.img'
const checksum='465c537edeb21b5cbbd2084a4f9b3f798d25b3750219998a0b4c80120768b6bd'
const valid=data=>data?.length===4147200&&createHash('sha256').update(data).digest('hex')===checksum
let bytes=await readFile(raw).catch(()=>null)
if(!valid(bytes)){
  const res=await fetch(archive)
  if(!res.ok)throw Error('PDS LDAM_4_FLOAT not available')
  bytes=Buffer.from(await res.arrayBuffer())
  if(!valid(bytes))throw Error('Unexpected calibration file')
  await mkdir('.cache/raw',{recursive:true})
  await writeFile(raw,bytes)
}
// 4 samples per degree, cylindrical projection, east 0° at column zero.
// Average into one-degree cells. Rescale the infrared albedo for display.
const moon=new Uint8Array(360*180)
for(let z=0;z<180;z++)for(let x=0;x<360;x++){
  let sum=0
  for(let v=0;v<4;v++)for(let u=0;u<4;u++)sum+=bytes.readFloatLE(4*((4*z+v)*1440+4*x+u))
  moon[z*360+x]=Math.min(255,Math.max(0,Math.round((sum/16-.121)*926)))
}
await writeFile('public/world/moon.bin.gz',gzipSync(moon,{level:9}))

