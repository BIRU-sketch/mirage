import * as T from 'three'
import type {GeometryPacket} from '../world/mesh.ts'
import type {Instances} from '../world/packets.ts'
import {fromCell} from '../world/packets.ts'

export function surfaceGeometry(packet:GeometryPacket){
  const geom=new T.BufferGeometry()
  if(packet.lights)geom.userData.lights=packet.lights
  const v=new T.InterleavedBuffer(packet.data,12)
  geom.setAttribute('position',new T.InterleavedBufferAttribute(v,3,0))
  geom.setAttribute('normal',new T.InterleavedBufferAttribute(v,3,3))
  geom.setAttribute('uv',new T.InterleavedBufferAttribute(v,2,6))
  geom.setAttribute('style',new T.InterleavedBufferAttribute(v,4,8))
  geom.setIndex(new T.BufferAttribute(packet.indices,1))
  if(packet.sphere){
    const [x,y,z,r]=packet.sphere
    geom.boundingSphere=new T.Sphere(new T.Vector3(x,y,z),r)
  }
  return geom
}

// Ten wall and four roof triangles per low-detail building. Form the
// gable at the ends by independently moving each side's centre point.
function prototype(view=false){
  const pos:number[]=[],norm:number[]=[],tex:number[]=[],indices:number[]=[]
  const corners=[[-.5,-.5],[.5,-.5],[.5,.5],[-.5,.5]]
  for(let i=0;i<(view?2:4);i++){
    const [x,z]=corners[i],[a,b]=corners[(i+1)%4]
    const k=pos.length/3
    pos.push(x,0,z, x,1,z, a,1,b, a,0,b)
    tex.push(0,0,0,1,1,1,1,0)
    for(let j=0;j<4;j++)norm.push(b-z,0,x-a)
    indices.push(k,k+1,k+2,k,k+2,k+3)
    if(i%2){
      pos.push((x+a)/2,2,0);tex.push(.5,1);norm.push(b-z,0,x-a)
      indices.push(k+1,k+4,k+2)
    }
  }
  // The wall height comes from position.y. Mark the spare vertical UV
  // on the two view-facing walls so the vertex shader can rotate them.
  if(view)for(let j=1;j<tex.length;j+=2)tex[j]=-1
  for(const side of [-1,1]){
    const k=pos.length/3,d=side*.5
    pos.push(d,1,d,d,2,0,-d,2,0,-d,1,d)
    tex.push(0,0,0,1,1,1,1,0)
    for(let i=0;i<4;i++)norm.push(0,1,side)
    indices.push(k,k+1,k+2,k,k+2,k+3)
  }
  return {pos,norm,tex,indices}
}
const full=prototype(),facing=prototype(true)
export function walls(geom:T.InstancedBufferGeometry,view:boolean){
  const shell=view?facing:full
  geom.setAttribute('position',new T.Float32BufferAttribute(shell.pos,3))
  geom.setAttribute('normal',new T.Float32BufferAttribute(shell.norm,3))
  geom.setAttribute('uv',new T.Float32BufferAttribute(shell.tex,2))
  geom.setIndex(shell.indices)
}
export function instances(b:Instances,view=false){
  const geom=new T.InstancedBufferGeometry()
  walls(geom,view)
  const v=new T.InstancedInterleavedBuffer(b.data,12)
  geom.setAttribute('center',new T.InterleavedBufferAttribute(v,4,0))
  geom.setAttribute('shape',new T.InterleavedBufferAttribute(v,4,4))
  geom.setAttribute('style',new T.InterleavedBufferAttribute(v,4,8))
  geom.instanceCount=b.counts[3]
  const [x,z]=fromCell(b.id)
  let lo=Infinity,hi=-Infinity,r=0
  for(let i=0;i<b.data.length;i+=12){
    lo=Math.min(lo,b.data[i+1]-Math.floor(b.data[i+11]/16))
    hi=Math.max(hi,b.data[i+1]+b.data[i+3]+b.data[i+11]%16)
    r=Math.max(r,Math.hypot(b.data[i]-x-256,b.data[i+2]-z-256)+Math.hypot(b.data[i+4],b.data[i+5])*.5)
  }
  geom.boundingSphere=new T.Sphere(new T.Vector3(x+256,(lo+hi)/2,z+256),Math.hypot(r,(hi-lo)/2)+25)
  return geom
}
