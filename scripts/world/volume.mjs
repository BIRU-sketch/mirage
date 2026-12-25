/** Project authored roof silhouettes onto the district reflection and
 * skylight height field. This is an offline pass. The browser only needs
 * the same single-channel texture it uses for ordinary buildings. */
import {readFileSync,writeFileSync} from 'node:fs'
import {CitySites} from '../../src/world/sites.ts'
import {reservedGarden} from '../../src/world/gardens.ts'
import {replaced} from '../../src/world/parcels.ts'
import {reservedHall} from '../../src/world/africaHall.ts'
import {clearPalace} from '../../src/world/jubilee.ts'
import {landmarkGarden} from '../../src/world/churchill.ts'
import {stadiumGrounds} from '../../src/world/arenasite.ts'
import {relief} from './sample.mjs'

const n=6144,across=4,step=5/across
const local=k=>5*(k-n/2+.5)
const px=x=>Math.floor(x/5+n/2)
const sample=x=>x/step+n*across/2-.5
const world=i=>(i+.5-n*across/2)*step
function clear(field,x,z,r,predicate){
  for(let j=px(z-r);j<=px(z+r);j++)for(let i=px(x-r);i<=px(x+r);i++){
    if(predicate(local(i),local(j)))field[j*n+i]=0
  }
}

// Interpolate elevation at a fixed 4 by 4 set of subpixel locations.
// The covered samples at one texel can come from several different
// triangles. This preserves courtyards, setbacks and curved seats.
export function cast(roofs,packet){
  const g=packet.data,idx=packet.indices
  for(let k=0;k<idx.length;k+=3){
    const a=idx[k]*12,b=idx[k+1]*12,c=idx[k+2]*12
    const x=sample(g[a]),z=sample(g[a+2])
    const u=sample(g[b]),v=sample(g[b+2]),p=sample(g[c]),q=sample(g[c+2])
    const x0=Math.ceil(Math.min(x,u,p)),x1=Math.floor(Math.max(x,u,p))
    if(x1<x0)continue
    const z0=Math.ceil(Math.min(z,v,q)),z1=Math.floor(Math.max(z,v,q))
    if(z1<z0)continue
    const denom=(u-x)*(q-z)-(p-x)*(v-z)
    if(Math.abs(denom)<1e-5)continue
    for(let j=z0;j<=z1;j++)for(let i=x0;i<=x1;i++){
      const w=((i-x)*(q-z)-(j-z)*(p-x))/denom
      const r=((j-z)*(u-x)-(i-x)*(v-z))/denom
      if(w< -1e-6||r< -1e-6||w+r>1.000001)continue
      const y=g[a+1]*(1-w-r)+g[b+1]*w+g[c+1]*r-relief.at(world(i),world(j))
      if(y<.1)continue
      const key=(j>>2)*n+(i>>2)
      let aa=roofs.get(key)
      if(!aa)roofs.set(key,aa=new Float32Array(16))
      const slot=(j&3)*across+(i&3)
      aa[slot]=Math.max(aa[slot],y)
    }
  }
}

function build(field){
  if(field.length!==n*n)throw Error('Expected 6144 x 6144 mass file')
  const reserved=JSON.parse(readFileSync('scripts/world/sites.json','utf8'))
  const transit=JSON.parse(readFileSync('public/world/transit.json','utf8'))
  const {layers}=new CitySites(relief,transit)
  // The offline footprint builder reserves these circles for authoring.
  // Empty space inside them must be open to the sky.
  for(const [,x,z,r] of reserved)clear(field,x,z,r+2.5,(u,v)=>(u-x)**2+(v-z)**2<(r+1.95)**2)
  const roofs=new Map()
  const free=(x,z)=>replaced(x,z)||clearPalace(x,z)||reservedHall(x,z)||reservedGarden(x,z)||landmarkGarden(x,z)||stadiumGrounds(x,z)
  for(const {packet,tier} of layers){
    if(tier===0){
      const [x,,z,r]=packet.sphere
      clear(field,x,z,r+8,free)
    }
    if(tier<2)cast(roofs,packet)
  }
  let covered=0
  for(const [key,aa] of roofs){
    // Four out of sixteen samples cover at least a quarter of the
    // cell. Do not turn aerials and light poles into solid walls.
    const y=aa.sort()[12]
    if(y<1.85)continue
    field[key]=Math.max(field[key],Math.min(255,Math.round(Math.sqrt(y)*12)))
    covered++
  }
  console.log(layers.length,'site layers,',roofs.size,'sampled cells,',covered,'occupied cells')
}
if(import.meta.main){
  const file=process.argv[2]
  if(file==='--terrain'){
    writeFileSync(process.argv[3],Buffer.from(relief.samples.buffer))
  }else{
    const raw=readFileSync(file)
    build(raw)
    writeFileSync(file,raw)
  }
}
