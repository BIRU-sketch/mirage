import {clamp,DATUM} from './geo.ts'

/** Signed metres from the open-water boundary. Positive lies within
 * a reservoir. Source samples are at the centres of cells. */
export type Basin={
  x:number, z:number, width:number, height:number, y:number, kind:number,
  step:number, distance:Uint8Array, right:number, bottom:number,
}
export function distanceAt(b:Basin,x:number,z:number){
  if(x<b.x||z<b.z||x>b.right||z>b.bottom)return -64
  const u=clamp((x-b.x)/b.step-.5,0,b.width-1.001)
  const v=clamp((z-b.z)/b.step-.5,0,b.height-1.001)
  const col=u|0,row=v|0,i=col+row*b.width,t=u-col,h=v-row
  const field=b.distance
  const a=field[i]+t*(field[i+1]-field[i])
  const lo=i+b.width
  const c=field[lo]+t*(field[lo+1]-field[lo])
  return (a+(c-a)*h-128)*.5
}
export class Basins{
  readonly all:Basin[]=[]
  constructor(bytes:ArrayBuffer){
    const data=new DataView(bytes)
    if(data.byteLength<8||data.getUint32(0,false)!==0x4d52574c||data.getUint16(4,true)!==1)throw Error('Unknown basin data')
    let i=8
    for(let k=0;k<data.getUint16(6,true);k++){
      if(i+16>bytes.byteLength)throw Error('Incomplete lake header')
      const x=data.getInt16(i,true),z=data.getInt16(i+2,true)
      const width=data.getUint16(i+4,true),height=data.getUint16(i+6,true)
      const y=data.getFloat32(i+8,true)-DATUM,kind=data.getUint8(i+12),step=data.getUint8(i+13)
      i+=16
      if(!(width>1&&height>1&&step>0&&i+width*height<=bytes.byteLength&&Number.isFinite(y)))throw Error('Invalid shore field')
      const distance=new Uint8Array(bytes,i,width*height)
      this.all.push({x,z,y,width,height,kind,step,distance,right:x+width*step,bottom:z+height*step})
      i+=width*height
    }
    if(i!==bytes.byteLength)throw Error('Basin data length mismatch')
  }
  floor(x:number,z:number,margin=0){
    for(const b of this.all)if(x>=b.x&&x<=b.right&&z>=b.z&&z<=b.bottom&&distanceAt(b,x,z)>=-margin)return b.y
  }
  overlap(x:number,z:number,r:number){
    return this.all.some(b=>x+r>b.x&&x-r<b.right&&z+r>b.z&&z-r<b.bottom)
  }
}

/** Submit a sparse list of wet cells. A narrow inlet only needs a few
 * triangles. Its edge is resolved per pixel in the distance texture. */
export function lakeGrid(b:Basin){
  const n=b.width/8,m=b.height/8
  const positions:number[]=[],indices:number[]=[]
  const used=new Map<number,number>()
  const point=(i:number,j:number)=>{
    const cell=i+j*(n+1),saved=used.get(cell)
    if(saved!==undefined)return saved
    const index=positions.length/3
    used.set(cell,index)
    positions.push(b.x+i*8*b.step,b.y,b.z+j*8*b.step)
    return index
  }
  for(let j=0;j<m;j++)for(let i=0;i<n;i++){
    const first=(j*b.width+i)*8
    let touched=false
    for(let v=0;v<8&&!touched;v++)for(let u=0;u<8;u++){
      if(b.distance[first+b.width*v+u]>=114){touched=true;break}
    }
    if(!touched)continue
    const x=point(i,j),y=point(i,j+1),z=point(i+1,j+1),w=point(i+1,j)
    indices.push(x,z,w,x,y,z)
  }
  return {positions:new Float32Array(positions),indices:new Uint16Array(indices)}
}

/** A second, reusable grid for the first 96 metres. Keeping its outer
 * vertices on the undisplaced mean level makes the hand-over watertight.
 * The grid follows whole metres in world space, never the camera yaw. */
export const waveRadius=48
export function waveGrid(){
  // Half-metre samples in the inner 32 m square, then one metre up to
  // the outer edge. Both pitches divide the centre snap exactly. A
  // single index buffer gives the two bands a shared ring of vertices.
  const half=waveRadius+16,side=half*2,stride=side+1
  const axis=(k:number)=>Math.abs(k)<=32?k*.5:k-Math.sign(k)*16
  const positions=new Float32Array(stride*stride*3)
  const indices=new Uint16Array(side*side*6)
  let k=0
  for(let r=0;r<=side;r++)for(let c=0;c<=side;c++){
    const i=c+r*stride
    positions[3*i]=axis(c-half)
    positions[3*i+2]=axis(r-half)
    if(c===side||r===side)continue
    indices[k++]=i;indices[k++]=i+stride;indices[k++]=i+1
    indices[k++]=i+1;indices[k++]=i+stride;indices[k++]=i+stride+1
  }
  return {positions,indices}
}

/** Buoyancy uses the same three gravity modes and finite-amplitude
 * correction as gravity.glsl. The outer grid returns to mean level. */
export function waveHeight(x:number,z:number,eye:{x:number,z:number},t:number,cloud:number,rain:number){
  const r=Math.max(Math.abs(eye.x-x),Math.abs(eye.z-z))
  const p=clamp((r-29)/17,0,1),fade=1-p*p*(3-2*p)
  const a=.467+.201*cloud+.356*rain
  const h=a*(.058*Math.sin(.654*x+.267*z-2.633*t)+.031*Math.sin(.782*x-.928*z-3.45*t)+.014*Math.sin(1.628*x+1.473*z-4.64*t))
  return (h+2.29*h*h-.00518*a*a)*fade
}
