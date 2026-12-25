import {hullIndex} from '../flight/hull.ts'
import {loadDirectory} from './business.ts'
import {planHome} from './floorplan.ts'
import {commercial} from './storefront.ts'
import {Yards} from './yards.ts'
import {compound} from './design/homes.ts'
import {blockSeed} from './house.ts'
import {readBuilding} from './building.ts'
import {extrude,extrudeTiers} from './design/blocks.ts'
import {dress,markAddress} from './design/facades.ts'
import {replaced} from './parcels.ts'
import {Fabric} from './design/fabric.ts'
import {binary} from './binary.ts'
import {Geometry,bounded} from './mesh.ts'
import {bundleId,cellId,fromCell,type Reply,type Request,type Instances} from './packets.ts'
import {Relief} from './geo.ts'
import {cluster} from './clusters.ts'
import {tiers,type Building} from './massing.ts'
import {sectorAt,sectors} from './district.ts'
import {fixtures} from './fixtures.ts'

let relief:Relief
let yards:Promise<Yards>|undefined
const bundles=new Map<number,ArrayBuffer>()
const send=(message:Reply,transfer:Transferable[]=[])=>self.postMessage(message,{transfer})
function instances(id:number,rows:Building[],group=false):Instances{
  const priority=(b:Building)=>b.h>=23?0:b.h>10||b.w*b.d>430?1:b.h>=5||b.w*b.d>120?2:3
  rows.sort((a,b)=>priority(a)-priority(b)||(group?sectorAt(a.x,a.z)-sectorAt(b.x,b.z):0))
  const counts=[0,0,0,0]
  const forms:Building[]=[]
  for(const row of rows){
    const upper=tiers(row)
    if(upper)forms.push(...upper)
    else forms.push(row)
    // Keep each stack together even when its podium alone is below
    // the height threshold for the current level of detail.
    counts[priority(row)]=forms.length
  }
  for(let m=1;m<4;m++)counts[m]=Math.max(counts[m],counts[m-1])
  const data=new Float32Array(forms.length*12)
  forms.forEach((b,k)=>{
    const i=k*12
    data[i]=b.x; data[i+1]=b.y; data[i+2]=b.z; data[i+3]=b.h
    data[i+4]=b.w; data[i+5]=b.d; data[i+6]=Math.cos(b.a); data[i+7]=Math.sin(b.a)
    data[i+8]=b.kind; data[i+9]=b.level?-b.level:b.roof; data[i+10]=blockSeed(b); data[i+11]=b.pitch+16*Math.ceil(b.sink)
  })
  return {id,data,counts,bounds:group?sectors(data,counts):undefined}
}
function unpack(id:number){
  const buffer=bundles.get(bundleId(id))!
  const index=(Math.floor(id/80)%4)*4+id%4
  const header=new Uint32Array(buffer,0,17),view=new DataView(buffer)
  const [x,z]=fromCell(id)
  return {begin:header[index],end:header[index+1],x,z,view}
}

self.onmessage=async (ev:MessageEvent<Request>)=>{
  const msg=ev.data
  try{
    if(msg.op==='start'){
      relief=Object.assign(Object.create(Relief.prototype),{samples:msg.samples})
      const overview=new DataView(await binary('/world/overview.bin.gz'))
      const sets=new Map<number,Building[]>()
      for(let i=0;i<overview.byteLength;i+=18){
        const id=overview.getUint16(i,true),[x,z]=fromCell(id)
        let rows=sets.get(id)
        if(!rows)sets.set(id,rows=[])
        const b=readBuilding(relief,overview,i+2,x,z,false)
        if(!replaced(b.x,b.z,b.w,b.d,b.a))rows.push(b)
      }
      const blocks=Array.from(sets,([id,rows])=>instances(id,rows))
      send({op:'overview',blocks},blocks.map(b=>b.data.buffer))
    }else if(msg.op==='bundle'){
      const id=msg.id
      const raw=await binary('/world/blocks/'+id+'.bin.gz')
      bundles.set(id,raw)
      const blocks:Instances[]=[]
      for(let k=0;k<16;k++){
        const cid=cellId(id,k),{view,x,z,begin,end}=unpack(cid),rows:Building[]=[]
        for(let i=begin;i<end;i+=16+view.getUint8(i+15)*4){
          const b=readBuilding(relief,view,i,x,z,false)
          if(!replaced(b.x,b.z,b.w,b.d,b.a))rows.push(b)
        }
        blocks.push(instances(cid,rows,true))
      }
      send({op:'bundle',id,blocks},blocks.flatMap(b=>[b.data.buffer,b.bounds!.buffer]))
    }else if(msg.op==='detail'){
      const id=msg.id
      const {view,x,z,begin,end}=unpack(id)
      const shape=new Geometry(),edges:number[]=[],homes:number[]=[]
      for(let i=begin;i<end;i+=16+view.getUint8(i+15)*4){
        const b=readBuilding(relief,view,i,x,z,true)
        if(replaced(b.x,b.z,b.w,b.d,b.a))continue
        const levels=tiers(b),start=shape.indices.length
        if(levels)extrudeTiers(shape,levels,edges,relief)
        else extrude(shape,b,edges,relief)
        if(b.kind<=12)homes.push(i-begin,start,shape.indices.length)
      }
      const buildings=shape.packet(),walls=new Float32Array(edges)
      const hull=hullIndex(buildings)
      const source=view.buffer.slice(begin,end) as ArrayBuffer,rows=new Uint32Array(homes)
      send({op:'detail',id,buildings,walls,hull,rows,source},[buildings.data.buffer,buildings.indices.buffer,walls.buffer,hull.buffer,source,rows.buffer])
    }else if(msg.op==='yards'){
      const id=msg.id>>4
      const {view,x,z,begin,end}=unpack(id)
      yards??=binary('/world/yards.bin.gz').then(bytes=>new Yards(bytes))
      const [directory,tenants]=await Promise.all([yards,loadDirectory()])
      const visits=[],reservations:number[]=[]
      const shape=new Fabric()
      for(let i=begin;i<end;i+=16+view.getUint8(i+15)*4){
        const page=(view.getUint16(i,true)>>12)+4*(view.getUint16(i+2,true)>>12)
        if(page!==(msg.id&15)||view.getUint8(i+12)>3)continue
        const q=directory.find(id,i-begin)
        if(!q||tenants.has(id+'-'+(i-begin)))continue
        const b=readBuilding(relief,view,i,x,z,true)
        if(replaced(b.x,b.z,b.w,b.d,b.a))continue
        const place=compound(shape,b,relief,q,reservations)
        if(place)visits.push(place)
      }
      const details=bounded(cluster(fixtures(shape.packet(),'shop'),19))
      const transfer=[details.data.buffer,details.indices.buffer,...details.lights?[details.lights.buffer]:[]]
      if(details.regions)transfer.push(details.regions.buffer)
      const plots=new Float32Array(reservations)
      transfer.push(plots.buffer)
      send({op:'yards',id:msg.id,details,visits,plots},transfer)
    }else if(msg.op==='facades'){
      const id=msg.id>>2
      const {view,x,z,begin,end}=unpack(id)
      const shape=new Fabric(),tenants=await loadDirectory()
      for(let i=begin;i<end;i+=16+view.getUint8(i+15)*4){
        const quadrant=(view.getUint16(i,true)>=8192?1:0)+(view.getUint16(i+2,true)>=8192?2:0)
        if(quadrant!==(msg.id&3))continue
        const tenant=tenants.get(id+'-'+(i-begin))
        if(!tenant&&shape.indices.length>117000)continue
        const b=readBuilding(relief,view,i,x,z,true)
        if(replaced(b.x,b.z,b.w,b.d,b.a))continue
        const levels=tiers(b)
        const door=tenant||commercial(b)?planHome(b,relief,undefined,undefined,tenant):undefined
        if(tenant&&door)markAddress(shape,door)
        if(shape.indices.length>117000)continue
        if(levels)for(const piece of levels)dress(shape,piece,relief,door)
        else dress(shape,b,relief,door)
      }
      const details=bounded(cluster(fixtures(shape.packet(),'shop'),36))
      send({op:'facades',id:msg.id,details},[details.data.buffer,details.indices.buffer,...details.lights?[details.lights.buffer]:[]])
    }else if(msg.op==='drop') bundles.delete(msg.id)
  }catch(e){send({op:'error',kind:msg.op,message:String(e),id:msg.op==='start'?-1:msg.id})}
}
