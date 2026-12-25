import {clamp,EXTENT,TILE} from './geo.ts'
import {StreetSpace} from './rightOfWay.ts'
import type {Relief} from './geo.ts'
export const Way={Path:0,Service:1,Local:2,Collector:3,Arterial:4,Highway:5,Tram:6,Rail:7,Water:8,Runway:9,Taxiway:10} as const
export type Way=typeof Way[keyof typeof Way]
// Flags retain the transport bits only. The high half-byte of the
// record holds a surface class and its independent provenance bit.
export const Finish={Unknown:0,Asphalt:1,Concrete:2,Setts:3,Blocks:4,Earth:5,Gravel:6,Paved:7} as const
export type Finish=typeof Finish[keyof typeof Finish]
export type Route={kind:Way,flags:number,finish?:Finish,inferred?:boolean,width:number,lanes:number,name:number,length:number,points:Float32Array}
export type OnRoute={x:number,z:number,dx:number,dz:number}
export type Segment={index:number,i:number}
export const size=80
export function keyAt(x:number,z:number){
  return clamp(Math.floor((z+EXTENT)/TILE),0,79)*80+clamp(Math.floor((x+EXTENT)/TILE),0,79)
}
export function positionAlong(route:Route,distance:number,side=0):OnRoute{
  const p=route.points,off=clamp(distance,0,route.length)
  let a=0,b=p.length/3-1
  while(a<b-1){
    const m=(a+b)>>1
    if(p[m*3+2]<off)a=m
    else b=m
  }
  a*=3;b*=3
  const length=Math.max(.001,p[b+2]-p[a+2])
  const dx=(p[b]-p[a])/length,dz=(p[b+1]-p[a+1])/length,t=off-p[a+2]
  return {x:p[a]+dx*t-dz*side,z:p[a+1]+dz*t+dx*side,dx,dz}
}
export function deck(route:Route,distance:number){
  if(route.kind===Way.Tram)return 8.35
  if(route.kind===Way.Rail)return .25
  if(route.kind===Way.Water || !(route.flags&1))return 0
  const rise=Math.min(route.length*.034,5.8)
  return rise*Math.max(0,Math.min(1,distance/(rise*10+1),(route.length-distance)/(rise*10+1)))
}

export class Network{
  readonly space=new StreetSpace(this)
  routes:Route[]=[]
  tiles:Segment[][]=Array.from({length:6400},()=>[])
  constructor(raw:ArrayBuffer){
    const view=new DataView(raw)
    let offset=0
    while(offset<view.byteLength){
      const n=view.getUint16(offset+4,true)
      const kind=view.getUint8(offset)
      if(kind>Way.Taxiway||n<2||offset+8+n*8>view.byteLength)throw new Error('Invalid transport record at byte '+offset)
      const bits=view.getUint8(offset+1)
      const route:Route={
        kind:kind as Way,flags:bits&15,finish:((bits>>4)&7) as Finish,inferred:!!(bits&128),width:view.getUint8(offset+3)/4,
        lanes:view.getUint8(offset+2),name:view.getUint16(offset+6,true),length:0,
        points:new Float32Array(n*3),
      }
      offset+=8
      const index=this.routes.length
      const p=route.points
      for(let v=0;v<n;v++,offset+=8){
        const i=v*3,x=view.getInt32(offset,true)*.1,z=view.getInt32(offset+4,true)*.1
        p[i]=x;p[i+1]=z
        if(i){
          const dx=x-p[i-3],dz=z-p[i-2]
          route.length+=Math.sqrt(dx*dx+dz*dz)
          this.tiles[keyAt(x-dx*.5,z-dz*.5)].push({index,i:i-3})
        }
        p[i+2]=route.length
      }
      this.routes.push(route)
    }
  }
  nearby(x:number,z:number,r:number,visit:(route:Route,index:number)=>void){
    const seen=new Set<number>()
    const a=keyAt(x-r,z-r),b=keyAt(x+r,z+r)
    for(let j=Math.floor(a/80);j<=Math.floor(b/80);j++)for(let i=a%80;i<=b%80;i++){
      for(const {index} of this.tiles[j*80+i]){
        if(seen.has(index))continue
        seen.add(index)
        visit(this.routes[index],index)
      }
    }
  }
  closest(x:number,z:number,r:number,min=1,max=5){
    let best=r*r
    let match:{x:number,z:number,d:number,route:Route,dx:number,dz:number}|null=null
    const a=keyAt(x-r-60,z-r-60),b=keyAt(x+r+60,z+r+60)
    for(let j=Math.floor(a/80);j<=Math.floor(b/80);j++)for(let c=a%80;c<=b%80;c++){
      for(const {index,i} of this.tiles[j*80+c]){
        const route=this.routes[index]
        if(route.kind<min||route.kind>max) continue
        const p=route.points,dx=p[i+3]-p[i],dz=p[i+4]-p[i+1]
        const n=dx*dx+dz*dz
        const t=clamp(((x-p[i])*dx+(z-p[i+1])*dz)/(n||1),0,1)
        const xx=p[i]+dx*t,zz=p[i+1]+dz*t,d2=(x-xx)**2+(z-zz)**2
        if(d2<best){
          const length=Math.sqrt(n)||1
          best=d2
          match={x:xx,z:zz,d:p[i+2]+length*t,route,dx:dx/length,dz:dz/length}
        }
      }
    }
    return match
  }
  streetHeight(terrain:Relief,x:number,z:number){
    const route=this.closest(x,z,16)
    if(!route||Math.hypot(route.x-x,route.z-z)>route.route.width*.5+2)return terrain.at(x,z)
    return terrain.at(x,z)+deck(route.route,route.d)+.12
  }
}
