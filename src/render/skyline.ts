import * as T from 'three'
import {instances} from './geometry.ts'
import {fromCell,type Instances} from '../world/packets.ts'

type Region={id:number,bounds:T.Sphere,data:Float32Array}

/** A single instance stream for the sparse city at long range. Near cells
 * supersede individual ranges as they arrive. Repack only on changes to
 * the visible set, never for a mere change in sunlight or time of day. */
export class Skyline{
  private regions:Region[]=[]
  private projection=new T.Matrix4()
  private frustum=new T.Frustum()
  private selected:Region[]=[]
  private candidates:Region[]=[]
  private buffer:T.InstancedInterleavedBuffer
  readonly mesh:T.Mesh<T.InstancedBufferGeometry,T.ShaderMaterial>
  readonly active=new Set<number>()
  private dirty=true
  private eye=new T.Vector3(1e6,1e6,1e6)
  private rotation=new T.Quaternion()
  private lastLens=0
  constructor(blocks:Instances[],material:T.ShaderMaterial){
    let length=0
    for(const b of blocks){
      if(!b.data.length)continue
      const [x,z]=fromCell(b.id)
      let low=1e4,high=-1e4
      for(let i=0;i<b.data.length;i+=12){
        low=Math.min(low,b.data[i+1])
        high=Math.max(high,b.data[i+1]+b.data[i+3])
      }
      const bounds=new T.Sphere(new T.Vector3(x+256,(low+high)*.5,z+256),Math.hypot(480,(high-low)*.5))
      this.regions.push({bounds,id:b.id,data:b.data})
      length+=b.data.length
    }
    const geometry=instances({id:0,data:new Float32Array(length),counts:[0,0,0,0]},true)
    this.buffer=(geometry.attributes.center as T.InterleavedBufferAttribute).data as T.InstancedInterleavedBuffer
    this.buffer.setUsage(T.DynamicDrawUsage)
    this.mesh=new T.Mesh(geometry,material)
    this.mesh.frustumCulled=false
    this.mesh.name='Skyline'
    this.mesh.visible=false
  }
  enable(id:number,active:boolean){
    if(active===this.active.has(id))return
    if(active)this.active.add(id)
    else this.active.delete(id)
    this.dirty=true
  }
  update(camera:T.PerspectiveCamera){
    const p=camera.projectionMatrix.elements
    const lens=p[0]+p[5]
    if(!this.dirty&&Math.abs(lens-this.lastLens)<.002&&
      this.eye.distanceToSquared(camera.position)<24**2&&
      Math.abs(this.rotation.dot(camera.quaternion))>.999995)return
    this.dirty=false;this.lastLens=lens
    this.eye.copy(camera.position);this.rotation.copy(camera.quaternion)
    this.projection.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)
    this.frustum.setFromProjectionMatrix(this.projection,camera.coordinateSystem,camera.reversedDepth)
    const candidates=this.candidates
    candidates.length=0
    for(const r of this.regions){
      if(!this.active.has(r.id)||!this.frustum.intersectsSphere(r.bounds))continue
      candidates.push(r)
    }
    if(candidates.length===this.selected.length&&candidates.every((r,i)=>r===this.selected[i]))return
    this.candidates=this.selected
    this.selected=candidates
    this.mesh.visible=candidates.length>0
    let offset=0
    for(const r of candidates){
      this.buffer.array.set(r.data,offset)
      offset+=r.data.length
    }
    this.mesh.geometry.instanceCount=offset/12
    if(offset){
      this.buffer.clearUpdateRanges()
      this.buffer.addUpdateRange(0,offset)
      this.buffer.needsUpdate=true
    }
  }
}

