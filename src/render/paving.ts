import * as T from 'three'
import {halfDepth,moduleWidth,parking} from '../world/courts.ts'
import {Meadow} from './meadow.ts'
import {Network,keyAt,Way} from '../world/network.ts'
import {sidewalk} from '../world/streets.ts'
import type {City} from './blocks.ts'
import type {Climate} from './climate.ts'
import sites from '../../scripts/world/sites.json'

const size=1024,span=512,rows=128
const empty=new Uint8Array(size*size*4)
function surface(){
  const t=new T.DataTexture(empty,size,size)
  t.minFilter=t.magFilter=T.LinearFilter
  t.needsUpdate=true
  return t
}

/** Contact shade, paving, walked earth and the road verge, in RGBA. The
 * material mask is transferred on crossing a cell, never per frame. */
export class Paving {
  private worker=new Worker(new URL('../world/paving.worker.ts',import.meta.url),{type:'module'})
  readonly meadow:Meadow
  private revision=0
  private active=false
  private x=Infinity
  private z=Infinity
  private lastCells: (Float32Array|undefined)[]=[]
  private timer=0
  private mask=surface()
  private next=surface()
  private stripe=new T.DataTexture(null,size,rows)
  private offset=new T.Vector2()
  private sample?:Uint8Array
  private line=0
  constructor(private city:City,private network:Network,private climate:Climate,private renderer:T.WebGLRenderer){
    this.worker.postMessage({heights:city.assets.terrain.samples,lakes:city.assets.basins.all[0].distance.buffer})
    this.meadow=new Meadow(this.worker,climate,city.assets.meadow)
    climate.uniforms.uStreetscape.value=this.mask
    this.worker.onmessage=({data})=>{
      if('patch' in data)return this.meadow.attach(data)
      this.sample=data.out
      this.line=0
    }
  }
  prepare(){
    this.renderer.initTexture(this.mask)
    this.renderer.initTexture(this.next)
  }
  // Copy the mask in 512 KiB strips. The driver never has to replace a
  // four-megabyte image while the previous frame is still reading it.
  private upload(){
    const data=this.sample!
    this.stripe.image.data=data.subarray(this.line*size*4,(this.line+rows)*size*4)
    this.renderer.copyTextureToTexture(this.stripe,this.next,null,this.offset.set(0,this.line))
    this.line+=rows
    if(this.line<size)return
    const last=this.mask
    this.mask=this.next
    this.next=last
    const u=this.climate.uniforms
    u.uStreetscape.value=this.mask
    u.uPatch.value.set(this.x,this.z,span)
    this.sample=undefined
    this.active=false
  }
  update(pos:T.Vector3,altitude:number,dt:number,density:number,camera:T.PerspectiveCamera){
    this.meadow.update(pos,altitude,this.revision,density,camera)
    this.timer-=dt
    if(this.sample)this.upload()
    if(altitude>405||this.timer>0||this.active)return
    this.timer=.19
    const x=Math.round(pos.x/96)*96,z=Math.round(pos.z/96)*96
    const cells=[]
    const start=keyAt(x-324,z-324),end=keyAt(x+324,z+324)
    for(let j=start/80|0;j<=Math.floor(end/80);j++)for(let k=start%80;k<=end%80;k++){
      cells.push(this.city.footprints(j*80+k))
    }
    if(x===this.x && z===this.z && cells.every((v,k)=>v===this.lastCells[k]))return
    this.lastCells=cells
    this.x=x;this.z=z
    const entries:number[]=[]
    const inRange=(u:number,v:number,pad:number)=>Math.max(Math.abs(u-x),Math.abs(v-z))<span*.5+pad
    for(const a of cells)if(a)for(let i=0;i<a.length;i+=12){
      if(a[i+9]<0)continue
      const u=a[i],v=a[i+2],w=a[i+4]*.5,d=a[i+5]*.5
      if(!inRange(u,v,w+d+10))continue
      const market=u>-3100&&u<-1820&&v<-4640&&v>-5950
      const tall=a[i+3]>9
      entries.push(u,v,a[i+6],a[i+7],w,d,197,market?208:tall?235:a[i+10]%2?107:68,tall?6.3:3.6)
    }
    for(let j=start/80|0;j<=Math.floor(end/80);j++)for(let k=start%80;k<=end%80;k++){
      for(const row of this.city.assets.courts.rows(j*80+k)){
        const {x:u,z:v,c,s,type,count}=row,w=count*moduleWidth*.5
        if(!inRange(u,v,w+12))continue
        const aisle=parking(type)?1.91:0
        entries.push(u-s*aisle,v+c*aisle,c,s,w,halfDepth(type)+aisle,0,239,3.05)
      }
    }
    for(const lots of this.city.assets.courts.lots.values())for(const lot of lots){
      if(!inRange(lot.x,lot.z,(lot.w+lot.d)*.5+24))continue
      entries.push(lot.x,lot.z,Math.cos(lot.a),Math.sin(lot.a),lot.w*.5,lot.d*.5,0,226,1.21)
      if(lot.entry){
        const [[x,z],[u,v]]=lot.entry,angle=Math.atan2(v-z,u-x)
        entries.push(.5*(x+u),.5*(z+v),Math.cos(angle),Math.sin(angle),Math.hypot(v-z,u-x)*.5,2.78,0,239,1.74)
      }
    }
    for(const row of sites){
      const [,u,v,r]=row as [string,number,number,number,number]
      if(!inRange(u,v,r+15))continue
      entries.push(u,v,1,0,r*.54,r*.54,123,236,r*.7+4)
    }
    if(inRange(-749,-3282,102))entries.push(-749,-3282,.99255,.12187,58,22,0,241,1.72)
    this.network.nearby(x,z,410,r=>{
      if(r.kind>Way.Highway&&r.kind<Way.Water||r.flags&1)return
      const p=r.points
      const major=r.kind>=Way.Collector
      const margin=r.width*.5+sidewalk(r)
      const pave=r.flags&4?13:major?237:r.kind>=Way.Local?176:61
      for(let i=0;i<p.length-3;i+=3){
        const len=p[i+5]-p[i+2]
        const cx=(p[i]+p[i+3])*.5,cz=(p[i+1]+p[i+4])*.5
        if(len<.04||!inRange(cx,cz,len*.5+margin+8))continue
        entries.push(cx,cz,(p[i+3]-p[i])/len,(p[i+4]-p[i+1])/len,len*.5,margin,r.kind===Way.Water?-2:-1,pave,r.kind===Way.Water?4.33:major?5.7:3.75)
      }
    })
    const data=new Float32Array(entries)
    this.active=true
    this.revision++
    this.worker.postMessage({x,z,span,size,entries:data},[data.buffer])
  }
}
