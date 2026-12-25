// Near-field material atlas. Work only on a small patch of the city, using
// actual road segments and building axes. Coordinates are metres. The worker
// keeps this CPU rasterization out of the flight input/rendering path.
import {Basins} from './basins.ts'
import {Relief,clamp} from './geo.ts'
import {seedMeadow,impressions,type Understory} from './meadow.ts'

type Patch={x:number,z:number,size:number,span:number,entries:Float32Array}
let terrain:Relief,basins:Basins,understory:Understory|undefined,revision=0
type Request=Patch|{heights:Float32Array,lakes:ArrayBuffer}|{patch:number,x:number,z:number}
self.onmessage=({data}:MessageEvent<Request>)=>{
  if('heights' in data){
    basins=new Basins(data.lakes)
    terrain=Object.assign(Object.create(Relief.prototype),{samples:data.heights})
    return
  }
  if('patch' in data){
    const {x,z}=data
    const points=understory?seedMeadow(terrain,understory,x,z,basins):new Float32Array()
    const bed=impressions(x,z,points)
    self.postMessage({x,z,patch:revision,points,bed},{transfer:[points.buffer,bed.buffer]})
    return
  }
  const {x,z,size,span,entries:a}=data
  revision++
  const occupied=new Uint8Array(size*size)
  understory={x,z,size,span,occupied}
  const out=new Uint8Array(size*size*4)
  const scale=span/size
  const ox=x-span/2,oz=z-span/2
  for(let i=0;i<a.length;i+=9){
    const cx=a[i]-ox,cz=a[i+1]-oz,c=a[i+2],s=a[i+3],w=a[i+4],d=a[i+5]
    const ao=a[i+6],pave=a[i+7],margin=a[i+8]
    const ex=Math.abs(c)*w+Math.abs(s)*d+margin+1
    const ez=Math.abs(s)*w+Math.abs(c)*d+margin+1
    const l=Math.max(0,Math.floor((cx-ex)/scale)),r=Math.min(size,Math.ceil((cx+ex)/scale))
    const t=Math.max(0,Math.floor((cz-ez)/scale)),b=Math.min(size,Math.ceil((cz+ez)/scale))
    for(let j=t;j<b;j++){
      const rz=(j+.5)*scale-cz
      for(let k=l;k<r;k++){
        const rx=(k+.5)*scale-cx
        const u=Math.abs(rx*c+rz*s)-w,v=Math.abs(rz*c-rx*s)-d
        const h=Math.max(0,u),q=Math.max(0,v)
        const dist=Math.sqrt(h*h+q*q)
        if(dist>margin)continue
        const index=(j*size+k)*4
        const clear=ao===-2?margin:ao<0?.74:ao>0?1.59:margin
        if(dist<=clear)occupied[index>>2]=1
        if(ao===-2)continue
        if(ao>0)out[index]=Math.max(out[index],ao/(1+dist*dist*1.38+dist*.8))
        const rim=clamp((margin-dist)/Math.min(2.5,margin*.55),0,1)
        out[index+1]=Math.max(out[index+1],pave*rim)
        out[index+2]=Math.max(out[index+2],rim*255)
        if(ao<0)out[index+3]=Math.max(out[index+3],255*clamp(1.-dist*.95,0,1))
      }
    }
  }
  self.postMessage({x,z,out},{transfer:[out.buffer]})
}
