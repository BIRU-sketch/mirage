import * as T from 'three'
import {sectorStride} from '../world/district.ts'
import type {StreetSight} from '../world/visibility.ts'
import {instances} from './geometry.ts'

export type Tier={
  mesh:T.Mesh<T.InstancedBufferGeometry,T.ShaderMaterial>
  counts:number[]
  data:Float32Array
  bounds:Float32Array
  mask:Uint8Array
  covered?:boolean
}

/** Pack only the visible ranges into a single camera draw. Keep the
 * complete originals on a sun-only layer. The reflection camera takes
 * its own proxies from those originals, including the streets behind us. */
export class DistrictDraw {
  private view=new T.Frustum()
  private matrix=new T.Matrix4()
  private origin=new T.Vector3()
  private rotation=new T.Quaternion()
  private lens=0
  private cells=new Set<Tier>()
  private dirty=true
  private packed:T.InstancedInterleavedBuffer
  readonly mesh:T.Mesh<T.InstancedBufferGeometry,T.ShaderMaterial>
  private layer=1
  enabled=true
  ranges=0
  occluded=0
  kept=0
  submitted=0
  constructor(material:T.ShaderMaterial){
    const g=this.storage(16384)
    this.mesh=new T.Mesh(g,material)
    this.packed=this.buffer(g)
    this.mesh.name='District'
    this.mesh.frustumCulled=false
    this.mesh.visible=false
  }
  private storage(count:number){
    return instances({id:0,data:new Float32Array(count*12),counts:[0,0,0,0]},true)
  }
  private buffer(g:T.InstancedBufferGeometry){
    const v=(g.attributes.center as T.InterleavedBufferAttribute).data as T.InstancedInterleavedBuffer
    v.setUsage(T.DynamicDrawUsage)
    return v
  }
  select(cell:Tier,count:number){
    if(!count){
      if(this.cells.delete(cell))this.dirty=true
    }else if(!this.cells.has(cell)){
      this.cells.add(cell)
      cell.mesh.layers.set(this.layer)
      this.dirty=true
    }else if(count!==cell.mesh.geometry.instanceCount)this.dirty=true
    cell.mesh.visible=count>0
    cell.mesh.geometry.instanceCount=count
  }
  update(camera:T.PerspectiveCamera,sight:StreetSight){
    const layer=this.enabled?1:0
    if(layer!==this.layer){
      this.layer=layer
      for(const c of this.cells)c.mesh.layers.set(layer)
      this.dirty=true
    }
    if(!layer){this.mesh.visible=false;return}
    const lens=camera.projectionMatrix.elements[0]+camera.projectionMatrix.elements[5]
    const step=sight.loaded?1.62:7.8
    if(!this.dirty&&this.origin.distanceToSquared(camera.position)<step*step&&
      Math.abs(this.rotation.dot(camera.quaternion))>.999999925&&this.lens===lens&&sight.serial===this.serial)return
    this.origin.copy(camera.position)
    this.rotation.copy(camera.quaternion)
    this.lens=lens
    this.serial=sight.serial
    const view=this.view
    view.setFromProjectionMatrix(this.matrix.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse),camera.coordinateSystem,camera.reversedDepth)
    let total=0,changed=this.dirty
    this.ranges=this.occluded=this.kept=0
    for(const cell of this.cells){
      const {bounds:g,mask,mesh}=cell
      const limit=mesh.geometry.instanceCount
      const cover=view.intersectsSphere(mesh.geometry.boundingSphere!)
      if(cell.covered!==cover){changed=true;cell.covered=cover}
      if(!cover)continue
      for(let j=0,i=0;i<g.length&&g[i+6]<limit;i+=sectorStride,j++){
        const x=g[i],y=g[i+1],z=g[i+2],rx=g[i+3],ry=g[i+4],rz=g[i+5]
        let show=cover?1:0
        if(show){
          for(let k=0;k<6;k++){
            const {normal:p,constant:b}=view.planes[k]
            const edge=p.x*x+p.y*y+p.z*z+b+Math.abs(p.x)*rx+Math.abs(p.y)*ry+Math.abs(p.z)*rz
            // Leave enough room for a sub-pixel temporal offset at 5 km.
            if(edge< -19){show=0;break}
          }
          if(show&&sight.hidden(x,y-ry,z,Math.sqrt(rx*rx+rz*rz),ry*2,step)){
            this.occluded++;show=0
          }
        }
        this.ranges++
        if(mask[j]!==show){mask[j]=show;changed=true}
        if(show){total+=g[i+7];this.kept++}
      }
    }
    if(!changed)return
    this.dirty=false
    if(total>this.packed.count){
      this.mesh.geometry.dispose()
      this.mesh.geometry=this.storage(2**Math.ceil(Math.log2(total)))
      this.packed=this.buffer(this.mesh.geometry)
    }
    this.submitted=total
    this.mesh.visible=total>0
    this.mesh.geometry.instanceCount=total
    if(!total)return
    let write=0
    const out=this.packed.array
    for(const cell of this.cells){
      if(!cell.covered)continue
      const {bounds:g,mask,data,mesh}=cell
      const limit=mesh.geometry.instanceCount
      for(let j=0,i=0;i<g.length&&g[i+6]<limit;i+=sectorStride,j++){
        if(!mask[j])continue
        const start=g[i+6]*12,end=start+g[i+7]*12
        for(let k=start;k<end;k++)out[write++]=data[k]
      }
    }
    this.packed.clearUpdateRanges()
    this.packed.addUpdateRange(0,write)
    this.packed.needsUpdate=true
  }
  private serial=-1
}
