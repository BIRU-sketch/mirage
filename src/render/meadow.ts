import * as T from 'three'
import type {Climate} from './climate.ts'
import atmosphere from './atmosphere.glsl?raw'
import {meadowStep,meadowRange,bedSize,stride,type Scatter} from '../world/meadow.ts'

import vertex from './meadow.vert.glsl?raw'
import fragment from './meadow.glsl?raw'

export class Meadow{
  readonly mesh:T.Mesh<T.InstancedBufferGeometry,T.ShaderMaterial>
  private buffer=new T.InstancedInterleavedBuffer(new Float32Array(11000*stride),stride).setUsage(T.DynamicDrawUsage)
  private points:Float32Array=new Float32Array()
  private mask=new T.DataTexture(new Uint8Array(bedSize*bedSize),bedSize,bedSize,T.RedFormat)
  private lastEye=new T.Vector3(Infinity,0,0)
  private lastQ=new T.Quaternion()
  private lastZoom=0
  private lastAspect=0
  private x=Infinity
  private z=Infinity
  private last=-1
  private pending=false
  constructor(private worker:Worker,private climate:Climate,t:T.Texture){
    const g=new T.InstancedBufferGeometry()
    const corners:number[]=[],index:number[]=[]
    for(let plane=0;plane<4;plane++){
      const start=corners.length/3
      corners.push(-.5,0,plane,.5,0,plane,.5,1,plane,-.5,1,plane)
      index.push(start,start+1,start+2,start,start+2,start+3)
    }
    g.setAttribute('position',new T.Float32BufferAttribute(corners,3))
    g.setAttribute('root',new T.InterleavedBufferAttribute(this.buffer,4,0))
    g.setAttribute('tilt',new T.InterleavedBufferAttribute(this.buffer,2,4))
    this.mask.minFilter=this.mask.magFilter=T.LinearFilter
    this.mask.needsUpdate=true
    climate.uniforms.uClumps.value=this.mask
    g.setIndex(index)
    g.instanceCount=0
    const m=new T.ShaderMaterial({
      uniforms:{...climate.uniforms,uMeadow:{value:t},uGrassDensity:{value:1}},
      vertexShader:vertex,fragmentShader:atmosphere+fragment,side:T.DoubleSide
    })
    this.mesh=new T.Mesh(g,m)
    this.mesh.name='Meadow'
    this.mesh.frustumCulled=false
    this.mesh.renderOrder=14
    this.mesh.visible=false
  }
  attach({patch,x,z,points,bed}:Scatter){
    this.pending=false
    this.last=patch
    this.x=x
    this.z=z
    this.points=points
    this.lastEye.x=Infinity
    this.mask.image.data=bed
    this.mask.needsUpdate=true
  }

  // Leave a margin around the last frustum, including for the top of
  // the tallest blades. Reuse its short instance list on slow pans.
  private select(camera:T.PerspectiveCamera,pos:T.Vector3){
    if(this.lastEye.distanceToSquared(pos)<1.44&&this.lastQ.angleTo(camera.quaternion)<.039&&this.lastZoom===camera.fov&&this.lastAspect===camera.aspect)return
    this.lastEye.copy(pos)
    this.lastQ.copy(camera.quaternion)
    this.lastZoom=camera.fov
    this.lastAspect=camera.aspect
    const view=camera.matrixWorldInverse.elements,proj=camera.projectionMatrix.elements
    const limitX=1/proj[0],limitY=1/proj[5],points=this.points
    let used=0
    for(let i=0;i<points.length;i+=stride){
      const dx=points[i]-pos.x,dy=points[i+1]-pos.y,dz=points[i+2]-pos.z
      if(dx*dx+dy*dy+dz*dz>44*44)continue
      const ahead=-(dx*view[2]+dy*view[6]+dz*view[10])
      if(ahead< -4.5)continue
      const side=dx*view[0]+dy*view[4]+dz*view[8]
      if(Math.abs(side)>limitX*(ahead+4.5)+4.5)continue
      const up=dx*view[1]+dy*view[5]+dz*view[9]
      if(Math.abs(up)>limitY*(ahead+4.5)+4.5)continue
      for(let j=0;j<stride;j++)this.buffer.array[used++]=points[i+j]
    }
    this.mesh.geometry.instanceCount=used/stride
    if(used){
      this.buffer.clearUpdateRanges()
      this.buffer.addUpdateRange(0,used)
      this.buffer.needsUpdate=true
    }
  }
  update(pos:T.Vector3,alt:number,revision:number,density:number,camera:T.PerspectiveCamera){
    const low=alt<46&&density>.17
    const x=Math.round(pos.x/meadowStep)*meadowStep,z=Math.round(pos.z/meadowStep)*meadowStep
    if(low&&revision>0&&!this.pending&&(this.last!==revision||x!==this.x||z!==this.z)){
      this.worker.postMessage({x,z,patch:revision})
      this.pending=true
    }
    this.mesh.material.uniforms.uGrassDensity.value=Math.min(1,density*1.24)
    const inRange=low&&Math.max(Math.abs(this.x-x),Math.abs(this.z-z))<36
    if(inRange)this.select(camera,pos)
    this.mesh.visible=inRange&&this.mesh.geometry.instanceCount>0
    this.climate.uniforms.uBed.value.set(this.x,this.z,.5/meadowRange,this.mesh.visible?Math.min(1,density):0)
  }
}
