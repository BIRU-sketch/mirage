import * as T from 'three'
import {planeStride,selectFaces,packFaces,type Compass} from '../world/facing.ts'
import type {GeometryPacket} from '../world/mesh.ts'

const step=7,guard=step+.35,rotationGuard=.028

type Entry=Compass&{
  source:T.Mesh,face:T.Mesh,mask:Uint8Array,original:GeometryPacket['indices']
}

/** A shadow camera can see the far side of a tower while the player sees
 * its front. Keep the original mesh on the static shadow layer for it, the
 * local reflection probe and map. Share all vertex attributes with the
 * colour and early depth passes, replacing just their triangle lists. */
export class CameraFaces{
  private entries:Entry[]=[]
  private frustum=new T.Frustum()
  private matrix=new T.Matrix4()
  private eye=new T.Vector3()
  private rotation=new T.Quaternion()
  private focalX=0
  private focalY=0
  private version=-1
  private sphere=new T.Sphere()
  attach(source:T.Mesh<T.BufferGeometry,T.ShaderMaterial>,compass:Compass){
    const g=source.geometry
    const original=g.index!.array as GeometryPacket['indices']
    const geometry=new T.BufferGeometry()
    geometry.attributes={...g.attributes}
    geometry.boundingSphere=g.boundingSphere
    geometry.setIndex(new T.BufferAttribute(original.slice(),1).setUsage(T.DynamicDrawUsage))
    geometry.setDrawRange(0,0)
    const face=new T.Mesh(geometry,source.material)
    face.renderOrder=source.renderOrder
    face.name=source.name
    face.matrixAutoUpdate=false
    source.layers.set(1)
    source.add(face)
    this.entries.push({...compass,source,face,original,mask:new Uint8Array(1+compass.cuts.length/planeStride)})
    return face
  }
  update(camera:T.PerspectiveCamera,version:number){
    const p=camera.projectionMatrix.elements
    // The guard angles cover this much movement and the lens jitter.
    if(this.version===version&&this.focalX===p[0]&&this.focalY===p[5]&&
      this.eye.distanceToSquared(camera.position)<step**2&&
      Math.abs(this.rotation.dot(camera.quaternion))>.999968)return
    this.version=version
    this.eye.copy(camera.position)
    this.rotation.copy(camera.quaternion)
    this.focalX=p[0]
    this.focalY=p[5]
    const view=this.frustum
    view.setFromProjectionMatrix(this.matrix.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse),camera.coordinateSystem,camera.reversedDepth)
    for(const {source,face,original,cuts,ids,mask} of this.entries){
      if(!source.visible)continue
      const sphere=this.sphere.copy(source.geometry.boundingSphere!)
      sphere.radius+=guard+rotationGuard*(sphere.center.distanceTo(this.eye)+sphere.radius)
      if(!view.intersectsSphere(sphere))continue
      if(!selectFaces(cuts,mask,this.eye,view.planes,guard,rotationGuard))continue
      const g=face.geometry,index=g.index!
      const n=packFaces(index.array as GeometryPacket['indices'],original,ids,mask)
      index.clearUpdateRanges()
      if(n){
        index.addUpdateRange(0,n)
        index.needsUpdate=true
      }
      face.visible=n>0
      g.setDrawRange(0,n)
    }
  }
}
