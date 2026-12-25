import * as T from 'three'

type Region={x:number,z:number,r:number,offset:number,visible:boolean}
const radius=40,side=radius*2+1
const group=10,nIndices=group*group*6
const levels=7
/** CPU clip test for a single draw. Every patch carries its own slice of
 * indices. The vertex shader moves and stitches the rings as usual.
 * Keep an extra 2 cells for the lens jitter and inter-frame movement.
 */
export class Clipmap extends T.BufferGeometry{
  private regions:Region[]=[]
  private original:Uint16Array
  private packed:T.BufferAttribute
  private frustum=new T.Frustum()
  private pv=new T.Matrix4()
  private eye=new T.Vector3(1e6,1e6,1e6)
  private rotation=new T.Quaternion()
  private lens=0
  private bounds=new T.Box3()
  private cut=new T.Vector3()
  private shift=true
  private originX=0
  private originZ=0
  private high=false
  // A complete near-field terrain patch arrives from the transport worker.
  // Swap all covered cells at once, preserving the rest of the clipmap.
  replace(x:number,z:number,radius:number){
    if(this.cut.x===x&&this.cut.y===z&&this.cut.z===radius)return
    this.cut.set(x,z,radius)
    this.shift=true
  }
  constructor(){
    super()
    const vertices:number[]=[],index:number[]=[]
    for(let level=0;level<levels;level++){
      const scale=32<<level
      const base=vertices.length/3
      for(let j=-radius;j<=radius;j++)for(let i=-radius;i<=radius;i++)vertices.push(i,scale,j)
      for(let z=-radius;z<radius;z+=group)for(let x=-radius;x<radius;x+=group){
        if(level&&x>=-radius/2&&x<radius/2&&z>=-radius/2&&z<radius/2)continue
        this.regions.push({x:x*scale,z:z*scale,r:scale,offset:index.length,visible:true})
        for(let j=z;j<z+group;j++)for(let i=x;i<x+group;i++){
          const a=base+(j+radius)*side+(i+radius)
          index.push(a,a+side+1,a+1,a,a+side,a+side+1)
        }
      }
    }
    this.original=new Uint16Array(index)
    this.packed=new T.BufferAttribute(this.original.slice(),1)
    this.packed.setUsage(T.DynamicDrawUsage)
    this.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
    this.setIndex(this.packed)
    this.setDrawRange(0,index.length)
    this.bands((2*radius/group)**2*nIndices,index.length)
  }
  /** The first ring extends 1280 metres. Even after snapping to the
   * nearest 32 m cell the other six rings are at least 1264 m away.
   * Reuse one index stream. There is no skirt, overlap or extra copy. */
  private bands(inner:number,total:number){
    this.clearGroups()
    if(inner)this.addGroup(0,inner,0)
    if(inner<total)this.addGroup(inner,total-inner,1)
  }
  select(camera:T.PerspectiveCamera){
    const p=camera.projectionMatrix.elements
    const lens=p[0]+p[5]
    const x=Math.floor(camera.position.x/32+.5)*32,z=Math.floor(camera.position.z/32+.5)*32
    const high=camera.position.y>2510
    if(this.high!==high){this.high=high;this.shift=true}
    if(this.cut.z>0&&(x!==this.originX||z!==this.originZ))this.shift=true
    if(!this.shift&&Math.abs(this.lens-lens)<.003&&this.eye.distanceToSquared(camera.position)<12*12&&
      Math.abs(this.rotation.dot(camera.quaternion))>.99998)return
    this.eye.copy(camera.position);this.rotation.copy(camera.quaternion);this.lens=lens
    this.pv.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)
    this.frustum.setFromProjectionMatrix(this.pv,camera.coordinateSystem,camera.reversedDepth)
    this.originX=x
    this.originZ=z
    const box=this.bounds
    let changed=this.shift
    this.shift=false
    for(const patch of this.regions){
      const a=x+patch.x,b=z+patch.z,k=patch.r
      // The playable relief is between -312 m and +1179 m relative to
      // the local datum. The mirrored extension has the same bounds.
      box.min.set(a-k*2,-356,b-k*2)
      box.max.set(a+k*(group+2),1220,b+k*(group+2))
      const want=this.frustum.intersectsBox(box)
      if(want!==patch.visible){patch.visible=want;changed=true}
    }
    if(!changed)return
    const data=this.packed.array
    let count=0,inner=this.high?0:-1
    for(const patch of this.regions)if(patch.visible){
      if(inner<0&&patch.r>32)inner=count
      const cut=this.cut
      if(cut.z>0&&patch.r===32){
        const u=x+patch.x,v=z+patch.z
        const x0=Math.max(0,(cut.x-cut.z-u)/32),x1=Math.min(group,(cut.x+cut.z-u)/32)
        const z0=Math.max(0,(cut.y-cut.z-v)/32),z1=Math.min(group,(cut.y+cut.z-v)/32)
        if(x0<x1&&z0<z1){
          let start=patch.offset
          for(let row=z0;row<z1;row++){
            const left=patch.offset+(row*group+x0)*6
            data.set(this.original.subarray(start,left),count)
            count+=left-start
            start=left+(x1-x0)*6
          }
          data.set(this.original.subarray(start,patch.offset+nIndices),count)
          count+=patch.offset+nIndices-start
          continue
        }
      }
      data.set(this.original.subarray(patch.offset,patch.offset+nIndices),count)
      count+=nIndices
    }
    if(count){
      this.packed.clearUpdateRanges()
      this.packed.addUpdateRange(0,count)
      this.packed.needsUpdate=true
    }
    this.setDrawRange(0,count)
    this.bands(inner<0?count:inner,count)
  }
}

