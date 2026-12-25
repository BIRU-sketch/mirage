/** Check nearby mapped parcels in a building's own coordinate frame.
 * This catches neighbouring facades over a landing before GPU QA. */
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {layer} from './layer.mjs'
import {fromCell,cellId,bundleId} from '../../src/world/packets.ts'
import {readBuilding} from '../../src/world/building.ts'
import {relief} from './sample.mjs'
import {replaced} from '../../src/world/parcels.ts'
import {rectangle} from '../../src/world/mesh.ts'
import {publicSites} from '../../src/world/venues.ts'
import {inside} from '../../src/world/geo.ts'
import {approachFlight} from '../../src/world/arrivals.ts'
export function nearby(f,r=120){
  const cache=new Map(),items=[]
  const a=Math.floor(f.x/512)+40,b=Math.floor(f.z/512)+40
  for(let u=a-1;u<=a+1;u++)for(let v=b-1;v<=b+1;v++){
    const id=u+v*80,bundle=bundleId(id)
    if(!cache.has(bundle)){
      const data=gunzipSync(readFileSync(layer('blocks/'+bundle+'.bin.gz')))
      cache.set(bundle,data.buffer.slice(data.byteOffset,data.byteOffset+data.byteLength))
    }
    const data=cache.get(bundle),view=new DataView(data),index=new Uint32Array(data,0,17)
    const [x,z]=fromCell(id)
    const k=u%4+v%4*4
    for(let i=index[k];i<index[k+1];i+=16+view.getUint8(i+15)*4){
      const q=readBuilding(relief,view,i,x,z,true)
      if(Math.hypot(q.x-f.x,q.z-f.z)>r||replaced(q.x,q.z,q.w,q.d,q.a))continue
      const ring=q.ring.length?q.ring:rectangle(q.x,q.z,q.w,q.d,q.a)
      items.push({b:q,ring,id:id+'-'+(i-index[k])})
    }
  }
  return items
}
if(import.meta.main)for(const key of process.argv.slice(2)){
  const site=publicSites.find(v=>v.key===key)
  const {frame:f,perimeter}=site
  const items=nearby(f,site.radius+104)
  const hit=(x,z)=>items.find(t=>inside(x,z,t.ring))
  if(!process.env.SILENT){
    console.log(key)
    const w=Math.ceil(Math.max(...perimeter.map(p=>Math.abs(p[0])))+18),d=Math.ceil(Math.max(...perimeter.map(p=>Math.abs(p[1])))+18)
    const pos=(x,z)=>site.entries.some(g=>Math.hypot(x-g.x,z-g.z)<1.313)?'G':inside(x,z,perimeter)?'·':hit(...f.at(x,z))?'#':'.'
    for(let z=-d;z<=d;z+=2)console.log(String(z).padStart(3,' '),Array.from({length:2*w+1},(_,i)=>pos(i-w,z)).join(''))
  }
  for(const [i,gate] of site.entries.entries()){
    if(gate.shared)continue
    const entry=approachFlight(site,i,relief),blocks=new Set()
    for(let x=-gate.w/2-.48;x<=gate.w/2+.48;x+=.263)for(let z=0;z<=entry.depth+entry.length+5.5;z+=.174){
      const parcel=hit(...entry.f.at(x,z))
      if(parcel)blocks.add(parcel.id)
    }
    if(blocks.size)console.log('blocked',key,i,...blocks)
  }
}
