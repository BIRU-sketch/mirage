import * as T from 'three'
import type {GeometryPacket} from '../world/mesh.ts'

type Sector={mesh:T.Mesh,regions:Float32Array,indices:Uint16Array|Uint32Array,mask:Uint8Array}

/** Hide small detail patches out of view within a cell. A broad safety
 * margin keeps their contact shadows and the edges of a turning camera.
 * Only the active part of the index buffer is sent on a visibility change.
 */
export class DetailGroups {
  private readonly shadowRadius:number
  constructor(shadowRadius=79){this.shadowRadius=shadowRadius}
  private cells=new Set<Sector>()
  private lens=0
  private range=0
  private eye=new T.Vector3(1e5,0,0)
  private rotation=new T.Quaternion()
  private frustum=new T.Frustum()
  private pv=new T.Matrix4()
  private dirty=false
  connect(mesh:T.Mesh,packet:Pick<GeometryPacket,'regions'|'indices'>){
    if(!packet.regions)return
    const {indices,regions}=packet
    const sector={mesh,indices,regions,mask:new Uint8Array(regions.length/6).fill(1)}
    this.cells.add(sector)
    const g=mesh.geometry
    g.setIndex(new T.BufferAttribute(indices.slice(),1).setUsage(T.DynamicDrawUsage))
    g.addEventListener('dispose',()=>this.cells.delete(sector))
    this.dirty=true
  }
  update(camera:T.PerspectiveCamera,range:number){
    const p=camera.projectionMatrix.elements
    const lens=p[0]+p[5]
    if(!this.dirty&&Math.abs(lens-this.lens)<.009&&range===this.range&&
      this.eye.distanceToSquared(camera.position)<17&&Math.abs(camera.quaternion.dot(this.rotation))>.99985)return
    this.lens=lens;this.range=range;this.dirty=false
    this.eye.copy(camera.position)
    this.rotation.copy(camera.quaternion)
    this.pv.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)
    this.frustum.setFromProjectionMatrix(this.pv,camera.coordinateSystem,camera.reversedDepth)
    const planes=this.frustum.planes
    for(const cell of this.cells){
      const {mesh,indices,regions:r,mask}=cell
      const g=mesh.geometry
      let changed=false
      for(let i=0,j=0;i<r.length;i+=6,j++){
        const x=r[i],y=r[i+1],z=r[i+2],radius=r[i+3]
        const d2=(x-this.eye.x)**2+(y-this.eye.y)**2+(z-this.eye.z)**2
        let wanted=1
        if(d2>(range+radius)**2)wanted=0
        else if(d2>(radius+this.shadowRadius)**2){
          const edge=-(radius+5.8+.05*Math.sqrt(d2))
          for(let k=0;k<6;k++){
            const {normal:n,constant}=planes[k]
            if(n.x*x+n.y*y+n.z*z+constant<edge){wanted=0;break}
          }
        }
        if(mask[j]!==wanted){mask[j]=wanted;changed=true}
      }
      if(!changed)continue
      const index=g.index!
      let count=0
      for(let i=0,j=0;i<r.length;i+=6,j++){
        if(!mask[j])continue
        const offset=r[i+4],length=r[i+5]
        index.array.set(indices.subarray(offset,offset+length),count)
        count+=length
      }
      if(count){
        index.clearUpdateRanges()
        index.addUpdateRange(0,count)
        index.needsUpdate=true
      }
      g.setDrawRange(0,count)
    }
  }
}

