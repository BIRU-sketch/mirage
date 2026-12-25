import {Matrix4,type Object3D,type PerspectiveCamera} from 'three'
import type {ValeUniforms} from './surface.ts'

/** Backward motion relative to the camera-only reprojection. Each pose is
 * transformed with the same previous view. Multiplying on the CPU retains
 * sub-millimetre differences several kilometres from the world origin. */
export class PoseFlow {
  private projection=new Matrix4()
  private transform=new Matrix4()
  private last:Array<Matrix4>=Array.from({length:49},()=>new Matrix4())
  private aspect=0
  private tracked=false
  private capable:boolean
  constructor(limit:number){this.capable=limit>=448}
  enable(group:Object3D){
    if(!this.capable)return
    for(const child of group.children){
      if('material' in child){
        const {defines}=child.material as {defines:Record<string,number>}
        defines.VALE_FLOW=1
      }
    }
  }
  reset(){this.tracked=false}
  update(u:Pick<ValeUniforms,'uBind'|'uLastBind'|'uFlowAspect'|'uIntoLast'>,group:Object3D,camera:PerspectiveCamera,enabled:boolean){
    u.uFlowAspect.value=enabled?-1:0
    if(!this.capable||!enabled||!group.visible){this.reset();return}
    if(this.tracked){
      u.uIntoLast.value.multiplyMatrices(this.projection,group.matrixWorld)
      u.uFlowAspect.value=this.aspect
    }
    const scratch=u.uLastBind.value
    u.uLastBind.value=this.last
    this.last=scratch
    this.projection.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)
    this.transform.multiplyMatrices(this.projection,group.matrixWorld)
    for(let i=0;i<this.last.length;i++)this.last[i].multiplyMatrices(this.transform,u.uBind.value[i])
    this.aspect=camera.aspect
    this.tracked=true
  }
}
