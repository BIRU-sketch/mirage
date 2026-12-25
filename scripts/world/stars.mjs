import * as A from 'astronomy-engine'
import {readFile,writeFile,mkdir} from 'node:fs/promises'
import {gzipSync} from 'node:zlib'
import {createHash} from 'node:crypto'
import {radians} from '../../src/world/geo.ts'

const origin='https://raw.githubusercontent.com/ofrohn/d3-celestial/master/data/stars.6.json'
const raw='.cache/raw/star-stars.6.json'
const hash='0297b8fa3adfbce1dc26566f61c4abcc1df4f29c6a28729ca06b56d1c6d25602'
const valid=bytes=>bytes&&createHash('sha256').update(bytes).digest('hex')===hash
let bytes=await readFile(raw).catch(()=>null)
if(!valid(bytes)){
  const res=await fetch(origin)
  bytes=Buffer.from(await res.arrayBuffer())
  if(!valid(bytes))throw Error('Unexpected bright star catalogue')
  await mkdir('.cache/raw',{recursive:true})
  await writeFile(raw,bytes)
}
// Rotate from the J2000 catalogue frame to a common mid-2057 equator.
// Annual proper motion, aberration and atmospheric refraction are omitted.
const date=new A.AstroTime(new Date('2057-07-01T00:00Z'))
const rot=A.Rotation_EQJ_EQD(date)
const stars=JSON.parse(bytes).features
const result=new Int16Array(stars.length*5)
let i=0
for(const {properties,geometry} of stars){
  const [ra,dec]=geometry.coordinates.map(x=>x*radians)
  const point=new A.Vector(Math.cos(ra)*Math.cos(dec),Math.sin(ra)*Math.cos(dec),Math.sin(dec),date)
  const {x,y,z}=A.RotateVector(rot,point)
  result[i++]=Math.round(x*32767)
  result[i++]=Math.round(y*32767)
  result[i++]=Math.round(z*32767)
  result[i++]=Math.round(properties.mag*1000)
  result[i++]=Math.round((parseFloat(properties.bv)||0)*1000)
}
await writeFile('public/world/stars.bin.gz',gzipSync(result,{level:9}))

