/** Offline spatial index shared by streetside gardens and compounds.
 * Recycled in 2,048 m work areas with a halo for cross-tile clearance.
 * The in-game mesh workers only have to read the compressed decisions.
 */
import {readFileSync} from 'node:fs'
import {layer} from './layer.mjs'
import {gunzipSync} from 'node:zlib'
import {Network,Way,keyAt} from '../../src/world/network.ts'
import {sidewalk} from '../../src/world/streets.ts'
import {fromCell,cellId,bundleId} from '../../src/world/packets.ts'
import {Relief} from '../../src/world/geo.ts'
import {mappedParcels,replaced} from '../../src/world/parcels.ts'
import {stadiumGrounds} from '../../src/world/arenasite.ts'
import {riversideWalk} from '../../src/world/promenade.ts'
import {landmarkGarden} from '../../src/world/churchill.ts'
import {reservedGarden} from '../../src/world/gardens.ts'
import {marketZone} from '../../src/world/trades.ts'
const original=base=>gunzipSync(readFileSync(layer(base+'.bin.gz')))
const binary=base=>{
  const b=original(base)
  return b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength)
}
const net=new Network(binary('streets'))
const terrain=new Relief(binary('relief'))
const land=JSON.parse(readFileSync('.cache/city/plots.json'))
const reserved=JSON.parse(readFileSync('scripts/world/sites.json'))
const parts=new Set(JSON.parse(readFileSync(layer('structure.json'))).parts)
const round=v=>Math.round(v*32)/32
const rotate=r=>((Math.round(r*32768/Math.PI)+32768)&65535)-32768
const blocked=(x,z)=>
  (x>1600&&x<9300&&Math.abs(z+x*.245-1260)<830)|| // Bole airfield
  (x>3580&&x<4480&&z> -770&&z< -200)||
  (x>-262&&x<518&&z> -3650&&z< -3394)|| // Meskel
  (x>-218&&x<172&&z> -4045&&z< -3640)|| // Ghion gardens
  (x>1345&&x<1764&&z> -3936&&z< -3490)|| // Sports park
  (x>64&&x<278&&z> -6535&&z< -6386)||
  (x> -1092&&x< -895&&z> -6138&&z< -5914)||
  (x> -995&&x< -829&&z> -4016&&z< -3891)||
  marketZone(x,z)||replaced(x,z)||stadiumGrounds(x,z)||landmarkGarden(x,z)||
  reservedGarden(x,z)||riversideWalk(x,z)
const hash=(x,z)=>Math.floor(x/32)+2048*Math.floor(z/32)
const home=(x,z)=>bundleId(keyAt(x,z))
const bounds=(x,z,w,d,a)=>{
  const c=Math.cos(a),s=Math.sin(a)
  return {x,z,w:w*.5,d:d*.5,c,s,ex:(w*Math.abs(c)+d*Math.abs(s))*.5,ez:(d*Math.abs(c)+w*Math.abs(s))*.5}
}
// Separating axis test for oriented walls, verges, trees and adjacent rows.
function clash(a,b){
  const x=a.x-b.x,z=a.z-b.z
  if(Math.abs(x)>a.ex+b.ex||Math.abs(z)>a.ez+b.ez)return false
  const u=Math.abs(a.c*b.c+a.s*b.s),v=Math.abs(a.s*b.c-a.c*b.s)
  return Math.abs(a.c*x+a.s*z)<a.w+b.w*u+b.d*v&&Math.abs(a.c*z-a.s*x)<a.d+b.w*v+b.d*u&&
    Math.abs(b.c*x+b.s*z)<b.w+a.w*u+a.d*v&&Math.abs(b.c*z-b.s*x)<b.d+a.w*v+a.d*u
}
const grid=new Map()
function record(b,extra=10){
  const right=Math.floor((b.x+b.ex+extra)/32),bottom=Math.floor((b.z+b.ez+extra)/32)
  for(let i=Math.floor((b.x-b.ex-extra)/32);i<=right;i++){
    for(let j=Math.floor((b.z-b.ez-extra)/32);j<=bottom;j++){
      const k=i+2048*j
      let cell=grid.get(k)
      if(!cell){cell=[];grid.set(k,cell)}
      cell.push(b)
    }
  }
}
const archive=new Map()
function region(id){
  if(archive.has(id))return archive.get(id)
  const blocks=parts.has(id)?original('blocks/'+id):Buffer.alloc(68)
  const trees=original('trees/'+id)
  archive.set(id,{blocks,trees})
  if(archive.size>46)archive.delete(archive.keys().next().value)
  return {blocks,trees}
}

export {net,terrain,land,parts,reserved,binary,home,hash,blocked,bounds,clash,grid,region,record,round,rotate}

export function indexArea(id,onBuilding,onTile,onLandmark){
  const [ox,oz]=fromCell(cellId(id,0))
  grid.clear()
  const pad=253
  const near=(x,z,r=0)=>x>=ox-pad-r&&x<ox+2048+pad+r&&z>=oz-pad-r&&z<oz+2048+pad+r
  for(let v=-1;v<=4;v++)for(let u=-1;u<=4;u++){
    const x=ox+512*u,z=oz+512*v
    if(Math.max(Math.abs(x+256),Math.abs(z+256))>20480)continue
    const tile=keyAt(x,z)
    const {blocks,trees}=region(bundleId(tile))
    const k=((tile%4)+(Math.floor(tile/80)%4)*4)*4
    const local=u>=0&&v>=0&&u<4&&v<4
    for(let i=blocks.readUInt32LE(k);i<blocks.readUInt32LE(k+4);i+=16+4*blocks[i+15]){
      const X=x+blocks.readUInt16LE(i)/32,Z=z+blocks.readUInt16LE(i+2)/32
      const w=blocks.readUInt16LE(i+4)/16,d=blocks.readUInt16LE(i+6)/16
      if(!near(X,Z,.5*(w+d)))continue
      const a=blocks.readInt16LE(i+8)*Math.PI/32768
      const h=blocks.readUInt16LE(i+10)/10,kind=blocks[i+12]
      const box=bounds(X,Z,w+.86,d+.86,a)
      record(box)
      if(local)onBuilding({x:X,z:Z,a,w,d,h,kind,tile,box,blocks,i,offset:i-blocks.readUInt32LE(k)})
    }
    if(onTile)onTile(tile)
    for(let i=trees.readUInt32LE(k);i<trees.readUInt32LE(k+4);i+=4){
      const packed=trees.readUInt32LE(i)
      const X=x+(packed&1023)*.5,Z=z+((packed>>>10)&1023)*.5
      if(near(X,Z))record(bounds(X,Z,2.26,2.26,0))
    }
    for(const {index,i} of net.tiles[tile]){
      const r=net.routes[index],p=r.points
      const X=.5*(p[i]+p[i+3]),Z=.5*(p[i+1]+p[i+4])
      const length=p[i+5]-p[i+2]
      if(!near(X,Z,length*.5+18))continue
      const w=r.width*.5+sidewalk(r)+(r.kind===Way.Water?8.7:r.kind===Way.Tram?3.62:.68)
      const angle=Math.atan2(p[i+4]-p[i+1],p[i+3]-p[i])
      record({...bounds(X,Z,length+1.13,w*2,angle),road:true,kind:r.kind,permeable:r.kind<=Way.Local})
    }
  }
  for(const p of land){
    const {x,z,w,d,a}=p
    if(!near(x,z,(w+d)/2))continue
    if(w+d>4600){
      // Avoid indexing distant corners of large land-use polygons.
      record({...bounds(ox+1024,oz+1024,2400,2400,0),id:p.id,ring:p.ring})
    }else record({...bounds(x,z,w,d,a),id:p.id,ring:p.ring})
  }
  for(const {x,z,w,d,a} of mappedParcels)if(near(x,z,w+d))record(bounds(x,z,w+2.34,d+2.34,a))
  for(const [i,[,x,z,r,h]] of reserved.entries()){
    if(!near(x,z,r))continue
    record(bounds(x,z,r*2,r*2,0))
    if(home(x,z)===id&&h>94&&onLandmark)onLandmark({x,z,w:2*r,d:2*r,a:0,h,key:i+71,icon:true})
  }
  return near
}
