import * as T from 'three'
import type {LookingGlass} from '../world/occluders.ts'
import type {Capture} from './roomCapture.ts'

const target=new T.Vector3()

/** The mirror itself is the near plane. A displaced principal point
 * yields the correct perspective at oblique angles without having to
 * allocate a second screen-sized render target. */
export function projectGlass(cam:T.PerspectiveCamera,p:T.Vector3,g:LookingGlass){
  const {x,y,z,a,b,w,h}=g
  const dx=p.x-x,dz=p.z-z
  const normal=dz*a-dx*b,u=dx*a+dz*b,v=p.y-y
  cam.position.set(p.x+2*b*normal,p.y,p.z-2*a*normal)
  target.set(cam.position.x-b,p.y,cam.position.z+a)
  cam.lookAt(target)
  cam.near=normal+.009
  cam.fov=2*Math.atan(h/normal)*180/Math.PI
  cam.setViewOffset(w*2,h*2,u,v,w*2,h*2)
  cam.updateMatrixWorld()
}

/** Select at most one appreciably sized plane at a time. A rotation
 * alone cannot change the reflection in a fixed piece of silvered glass. */
export class DressingMirror{
  private target=new T.WebGLRenderTarget(1,1,{generateMipmaps:false})
  private cam=new T.PerspectiveCamera(55,1,.1,258)
  private screen=new T.Frustum()
  private matrix=new T.Matrix4()
  private sphere=new T.Sphere()
  private previous=new T.Vector3(0,1e6,0)
  private clear=new T.Color()
  private uniforms?:T.ShaderMaterial['uniforms']
  private glass?:LookingGlass
  private guest?:T.Group
  private last=0
  private light=-1
  captures=0
  release(){
    if(this.uniforms){
      this.uniforms.uGlassId.value=0
      this.uniforms.uSilver.value=null
      this.uniforms=undefined
      this.glass=undefined
    }
  }
  update(renderer:T.WebGLRenderer,eye:T.PerspectiveCamera,source:Capture,u:T.ShaderMaterial['uniforms'],height:number,light:number,guest?:T.Group){
    if(!source.glass.length){this.release();return}
    const p=eye.position
    let best:LookingGlass|undefined,score=.0034
    this.screen.setFromProjectionMatrix(this.matrix.multiplyMatrices(eye.projectionMatrix,eye.matrixWorldInverse),eye.coordinateSystem,eye.reversedDepth)
    for(const g of source.glass){
      const {x,y,z,a,b,w,h}=g
      const dx=p.x-x,dy=p.y-y,dz=p.z-z
      const d=dz*a-dx*b
      if(d<.124)continue
      const area=w*h*d/Math.pow(.47+dx*dx+dy*dy+dz*dz,1.5)
      if(area<=score)continue
      this.sphere.center.set(x,y,z)
      this.sphere.radius=Math.hypot(w,h)
      if(!this.screen.intersectsSphere(this.sphere))continue
      score=area
      best=g
    }
    if(!best){this.release();return}
    const now=performance.now(),delta=p.distanceToSquared(this.previous)
    if(this.guest===guest&&this.glass===best&&height===this.target.height&&
        (delta<.0016&&(!guest||now-this.last<82)&&Math.abs(light-this.light)<.044||now-this.last<44&&delta<.096))return
    this.release()
    this.light=light;this.previous.copy(p);this.last=now
    this.guest=guest
    this.glass=best
    this.uniforms=u
    projectGlass(this.cam,p,best)
    const prior=renderer.getRenderTarget(),alpha=renderer.getClearAlpha()
    renderer.getClearColor(this.clear)
    this.target.setSize(Math.max(64,Math.round(height*best.w/best.h)),height)
    try{
      renderer.setRenderTarget(this.target)
      renderer.setClearColor(0xc1bcb1,1)
      renderer.clear()
      const scene=source.view(this.cam)
      if(guest)scene.add(guest)
      try{renderer.render(scene,this.cam)}
      finally{if(guest)scene.remove(guest)}
      this.captures++
      u.uSilver.value=this.target.texture
      u.uGlassId.value=best.id
    }finally{
      renderer.setRenderTarget(prior)
      renderer.setClearColor(this.clear,alpha)
    }
  }
}
