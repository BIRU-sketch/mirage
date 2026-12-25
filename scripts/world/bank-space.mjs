/** Spatial lookup for the bank generator. Keep only 32 m squares touched
 * by a stream. Index the real road capsules and nearby building boxes
 * instead of reserving the larger setbacks used by motor courts. */
import {net,parts,reserved,hash,bounds,region} from './clearance.mjs'
import {Way} from '../../src/world/network.ts'
import {sidewalk} from '../../src/world/streets.ts'
import {distanceToEdge} from '../../src/world/movement.ts'
import {fromCell,cellId} from '../../src/world/packets.ts'
import {mappedParcels} from '../../src/world/parcels.ts'

const step=32
const largest=2.1
class Square{
  water=[]
  roads=[]
  buildings=[]
  planted=[]
}

export class BankSpace{
  grid=new Map()
  get(x,z){return this.grid.get(hash(x,z))}
  constructor(){
    for(const route of net.routes)if(route.kind===Way.Water)this.segment(route,true)
    for(const route of net.routes)if(route.kind!==Way.Water)this.segment(route,false)
    for(const id of parts){
      const {blocks:b}=region(id)
      for(let k=0;k<16;k++){
        const [x,z]=fromCell(cellId(id,k))
        for(let i=b.readUInt32LE(k*4);i<b.readUInt32LE(k*4+4);i+=16+b[i+15]*4){
          const X=x+b.readUInt16LE(i)/32,Z=z+b.readUInt16LE(i+2)/32
          const w=b.readUInt16LE(i+4)/16,d=b.readUInt16LE(i+6)/16
          this.register(bounds(X,Z,w+.67,d+.67,b.readInt16LE(i+8)*Math.PI/32768))
        }
      }
    }
    for(const p of mappedParcels)this.register(bounds(p.x,p.z,p.w+1,p.d+1,p.a))
    for(const [,x,z,r] of reserved)this.register(bounds(x,z,r*2,r*2,0))
  }
  segment(r,water){
    const p=r.points
    const w=r.width*.5+(water?0:sidewalk(r)+.45)
    // Add the half-diagonal so a diagonally crossing segment reaches
    // every cell. Long segments only occupy a strip near their centre.
    const ext=w+(water?26:largest),diameter=ext+step*Math.SQRT1_2
    for(let i=0;i<p.length-3;i+=3){
      const x0=Math.floor((Math.min(p[i],p[i+3])-ext)/step),x1=Math.floor((Math.max(p[i],p[i+3])+ext)/step)
      const z0=Math.floor((Math.min(p[i+1],p[i+4])-ext)/step),z1=Math.floor((Math.max(p[i+1],p[i+4])+ext)/step)
      const segment={r,i,w}
      for(let u=x0;u<=x1;u++)for(let v=z0;v<=z1;v++){
        const key=u+2048*v
        let square=this.grid.get(key)
        if(!water&&!square)continue
        if(distanceToEdge((u+.5)*step,(v+.5)*step,p,i)>diameter*diameter)continue
        if(water){
          if(!square)this.grid.set(key,square=new Square())
          square.water.push(segment)
        }else square.roads.push(segment)
      }
    }
  }
  register(b){
    const {x,z,ex,ez}=b
    const x0=Math.floor((x-ex-largest)/step),x1=Math.floor((x+ex+largest)/step)
    const z0=Math.floor((z-ez-largest)/step),z1=Math.floor((z+ez+largest)/step)
    for(let j=z0;j<=z1;j++)for(let i=x0;i<=x1;i++)this.grid.get(i+2048*j)?.buildings.push(b)
  }
  space(x,z,radius){
    if(Math.max(Math.abs(x),Math.abs(z))>=20480)return false
    if(radius>largest)throw Error('Plant exceeds clearance index')
    const cell=this.get(x,z)
    if(!cell)return false
    for(const p of cell.roads){
      if(distanceToEdge(x,z,p.r.points,p.i)<(p.w+radius)**2)return false
    }
    for(const b of cell.buildings){
      const dx=x-b.x,dz=z-b.z
      if(Math.abs(dx*b.c+dz*b.s)<b.w+radius&&Math.abs(dz*b.c-dx*b.s)<b.d+radius)return false
    }
    for(const p of cell.planted){
      if((p.x-x)**2+(p.z-z)**2<(p.radius+radius)**2)return false
    }
    return true
  }
  place(x,z,radius){
    const plant={x,z,radius}
    const d=radius+largest
    for(let u=Math.floor((x-d)/step);u<=Math.floor((x+d)/step);u++){
      for(let v=Math.floor((z-d)/step);v<=Math.floor((z+d)/step);v++)this.grid.get(u+2048*v)?.planted.push(plant)
    }
  }
}
