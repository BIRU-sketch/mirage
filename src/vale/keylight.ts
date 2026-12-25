import * as T from 'three'
import {Crop} from './crop.ts'
import type {ValeUniforms} from './surface.ts'

/** A separate light-space crop follows the inspection lens. The city's
 * cascades are measured in kilometres and can't resolve a shirt button.
 * Depth materials share the pose and every garment corrective. */
export class KeyLight {
  private scene=new T.Scene()
  private camera=new T.OrthographicCamera(-1,1,1,-1,.1,6)
  private target?:T.WebGLRenderTarget
  private previous=new T.Vector3(10,10,10)
  private sun=new T.Vector3()
  private extent=0
  private time=-1
  private u:ValeUniforms
  private crop:Crop
  private casters:{source:T.Mesh,depth:T.Mesh}[]=[]
  constructor(group:T.Group,u:ValeUniforms){
    this.u=u
    for(const child of group.children){
      const o=child as T.Mesh<T.BufferGeometry,T.ShaderMaterial>
      const source=o.material
      const depth=new T.ShaderMaterial({
        uniforms:u,defines:{...source.defines},vertexShader:source.vertexShader,
        fragmentShader:'void main(){gl_FragColor=vec4(0.);}',
        colorWrite:false,side:source.side,
      })
      source.defines.STUDIO_LIGHT=1
      source.needsUpdate=true
      if(source.defines.EYES||source.defines.LASHES)continue
      const mesh=new T.Mesh(o.geometry,depth)
      mesh.frustumCulled=false
      this.scene.add(mesh)
      this.casters.push({source:o,depth:mesh})
    }
    this.crop=new Crop(this.scene)
  }
  refit(){
    for(const {source,depth} of this.casters)depth.geometry=source.geometry
    this.crop=new Crop(this.scene)
    this.time=-1
  }
  render(renderer:T.WebGLRenderer,point:T.Vector3,height:number,resolution=1280){
    const {u,camera:cam}=this
    const direction=u.uKey.value
    const span=T.MathUtils.clamp(height*1.92,.403,3.34)
    if(!this.target){
      const depth=new T.DepthTexture(resolution,resolution,T.UnsignedIntType)
      depth.minFilter=depth.magFilter=T.LinearFilter
      depth.compareFunction=renderer.capabilities.reversedDepthBuffer?T.GreaterEqualCompare:T.LessEqualCompare
      this.target=new T.WebGLRenderTarget(resolution,resolution,{depthTexture:depth,format:T.RedFormat,
        minFilter:T.NearestFilter,magFilter:T.NearestFilter,generateMipmaps:false})
      u.uValeDepth.value=depth
    }else if(Math.abs(this.time-u.uTimeVale.value)<(resolution<=1024?.032:1.e-6)&&this.previous.distanceToSquared(point)<.00004&&
      Math.abs(this.extent-span)<.012&&this.sun.distanceToSquared(direction)<.0001)return
    this.previous.copy(point)
    this.sun.copy(direction)
    this.time=u.uTimeVale.value
    this.extent=span
    cam.left=cam.bottom=-span*.5
    cam.right=cam.top=span*.5
    cam.position.copy(point).addScaledVector(direction,3.1)
    cam.lookAt(point)
    cam.updateProjectionMatrix()
    cam.updateMatrixWorld()
    this.crop.set(cam,u)
    const prev=renderer.getRenderTarget()
    renderer.setRenderTarget(this.target)
    try{renderer.render(this.scene,cam)}finally{renderer.setRenderTarget(prev)}
    const rev=cam.reversedDepth
    u.uValeShadow.value.set(.5,0,0,.5, 0,.5,0,.5, 0,0,rev?1:.5,rev?0:.5, 0,0,0,1)
      .multiply(cam.projectionMatrix).multiply(cam.matrixWorldInverse)
    u.uValeStep.value.set(1/resolution,span/resolution)
  }
  release(){
    this.target?.dispose()
    this.target=undefined
    this.u.uValeDepth.value=null
  }
}
