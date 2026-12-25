import natural from './natural.glsl?raw'
import * as T from 'three'
import {screenTriangle,skyVertex} from './clouds.ts'
import type {FrameBudget} from './performance.ts'
import type {Climate} from './climate.ts'
import resolve from './resolve.glsl?raw'
import reconstruct from './reconstruct.glsl?raw'
import present from './present.glsl?raw'
import bloom from './bloom.glsl?raw'
import lens from './lens.glsl?raw'
import occlusion from './occlusion.glsl?raw'
import contacts from './contacts.glsl?raw'

const sequence=[
  [0,-.167],[-.25,.167],[.25,-.389],[-.375,-.056],
  [.125,.278],[-.125,-.278],[.375,.056],[-.438,.389],
]
// Centre a 16-point, low-discrepancy pattern. Offsets are expressed in
// shaded texels independently of the presentation resolution.
const phases=Array.from({length:16},(_,i)=>[(.5+(i*7)%16)/16-.5,(.5+(i*11)%16)/16-.5])

/** Depth-based obscurance is integrated into reconstruction. Veiling
 * glare and bloom stay separate from the temporal colour history. */
export class Optics {
  private color=new T.WebGLRenderTarget(2,2,{
    depthTexture:new T.DepthTexture(2,2,T.UnsignedIntType),generateMipmaps:false,
  })
  private spare?:T.WebGLRenderTarget
  private lastWet=false
  private rayQuality=1
  private glow=new T.WebGLRenderTarget(2,2,{depthBuffer:false,generateMipmaps:false})
  private visibility=new T.WebGLRenderTarget(2,2,{
    depthBuffer:false,generateMipmaps:false,minFilter:T.NearestFilter,magFilter:T.NearestFilter,
  })
  private contact:T.Mesh
  private coarse:T.Mesh
  private quality=0
  private result=this.glow.clone()
  private last=this.glow.clone()
  private resolve:T.Mesh
  private natural:T.Mesh
  private reconstruct:T.Mesh
  private follow:T.Mesh
  private present:T.Mesh
  private lens:T.Mesh
  private bloom:T.Mesh
  private previous=new T.Matrix4()
  private inverse=new T.Matrix4()
  private projected=new T.Vector3()
  private previousEye=new T.Vector3(0,-1e5,0)
  private previousSun=new T.Vector3()
  private previousRotation=new T.Quaternion()
  private count=0
  private tick=0
  private u={
    uScene:{value:this.color.texture},uDepth:{value:this.color.depthTexture},
    uHistory:{value:this.last.texture},uHistoryWeight:{value:0},uHover:{value:0},
    uResolved:{value:this.result.texture},uBloom:{value:this.glow.texture},
    uDelta:{value:new T.Matrix4()},uPixel:{value:new T.Vector2()},
    uClip:{value:new T.Vector2()},uCinema:{value:0},uAspect:{value:1},
    uSolar:{value:new T.Vector3()},
    uOutputPixel:{value:new T.Vector2()},uSourceSize:{value:new T.Vector2()},uPhase:{value:new T.Vector2()},
    uContact:{value:this.visibility.texture},uContactSize:{value:new T.Vector2()},
    uField:{value:new T.Vector2()},uJitter:{value:0},uDensity:{value:1.92},uContactGain:{value:0},
  }
  constructor(private climate:Climate){
    const uniforms={...climate.uniforms,...this.u}
    const pass=(fragmentShader:string)=>screenTriangle(new T.ShaderMaterial({
      vertexShader:skyVertex,fragmentShader,uniforms,depthWrite:false,depthTest:false,
    }))
    this.resolve=pass(contacts+resolve)
    this.reconstruct=pass(contacts+reconstruct)
    // First used on foot. The drone retains its original shader.
    this.follow=pass('#define ON_FOOT\n'+contacts+reconstruct)
    this.present=pass(present)
    this.contact=pass(occlusion)
    this.coarse=pass('#define QUICK_CONTACTS\n'+occlusion)
    this.bloom=pass(bloom)
    this.natural=pass(contacts+natural)
    this.lens=pass(lens)
  }
  /** Compile against the same target color space as the first draw. */
  compile(renderer:T.WebGLRenderer,camera:T.Camera,scene:T.Object3D,effects:number){
    const target=renderer.getRenderTarget()
    if(effects)renderer.setRenderTarget(this.color)
    try{return renderer.compileAsync(scene,camera)}
    finally{if(effects)renderer.setRenderTarget(target)}
  }
  private shade(renderer:T.WebGLRenderer,camera:T.PerspectiveCamera,fast:boolean){
    const u=this.u,projection=camera.projectionMatrix.elements
    u.uClip.value.set(projection[10],projection[14])
    u.uField.value.set(2/projection[0],2/projection[5])
    const mode=this.quality
    u.uContactGain.value=mode?(fast?.84:1):0
    if(!mode)return
    const split=mode===1?3:2
    const w=Math.ceil(this.color.width/split),h=Math.ceil(this.color.height/split)
    this.visibility.setSize(w,h)
    u.uContactSize.value.set(w,h)
    u.uJitter.value=fast?0:(this.tick%8)*.371
    renderer.setRenderTarget(this.visibility)
    renderer.render(mode===1?this.coarse:this.contact,camera)
  }
  draw(renderer:T.WebGLRenderer,scene:T.Scene,camera:T.PerspectiveCamera,budget:FrameBudget,effects:number,onFoot=false){
    const state=this.climate.uniforms
    state.uFlow.value=effects&&budget.reconstruct&&!budget.software?1:0
    // The jitter sequence resolves features finer than a single shaded
    // pixel. Use the output footprint when integrating facade patterns.
    state.uFacadePitch.value=state.uFlow.value?Math.max(.32,.57*budget.sampleWidth/renderer.domElement.width):1
    const recent=this.lastWet
    this.lastWet=false
    state.uRoadLens.value.x=0
    state.uRoadFrame.value=null
    state.uRoadDepth.value=null
    if(!effects||budget.software){
      this.count=0
      renderer.render(scene,camera)
      budget.capture()
      return
    }
    const u=this.u,w=budget.sampleWidth,h=budget.sampleHeight
    const output=renderer.domElement,up=budget.reconstruct
    this.quality=budget.ambientOcclusion
    if(this.color.width!==w||this.color.height!==h||this.last.width!==output.width||this.last.height!==output.height){
      this.color.setSize(w,h)
      this.glow.setSize(Math.ceil(w/4),Math.ceil(h/4))
      this.result.setSize(output.width,output.height)
      this.last.setSize(output.width,output.height)
      this.count=0
    }
    if(budget.fastLens&&!up){
      this.count=0
      u.uPixel.value.set(1/w,1/h)
      renderer.setRenderTarget(this.color)
      renderer.render(scene,camera)
      budget.capture()
      this.shade(renderer,camera,true)
      renderer.setRenderTarget(null)
      renderer.render(this.natural,camera)
      return
    }
    const old=this.last
    this.last=this.result;this.result=old
    u.uResolved.value=this.result.texture
    u.uHistory.value=this.last.texture
    u.uClip.value.set(camera.projectionMatrix.elements[10],camera.projectionMatrix.elements[14])
    u.uPixel.value.set(1/w,1/h)
    u.uSourceSize.value.set(w,h)
    u.uOutputPixel.value.set(1/output.width,1/output.height)
    u.uCinema.value=effects===2?1:0
    u.uAspect.value=camera.aspect
    const source=this.climate.uniforms.uSun.value
    if(this.previousEye.distanceToSquared(camera.position)>66**2||
      this.previousSun.distanceToSquared(source)>.012||
      Math.abs(this.previousRotation.dot(camera.quaternion))<.973)this.count=0
    this.previousEye.copy(camera.position)
    this.previousSun.copy(source)
    this.previousRotation.copy(camera.quaternion)
    u.uHistoryWeight.value=Math.min(up?.94:.841,this.count/(this.count+1))
    this.count++
    this.inverse.multiplyMatrices(camera.matrixWorld,camera.projectionMatrixInverse)
    u.uDelta.value.multiplyMatrices(this.previous,this.inverse)
    const delta=u.uDelta.value.elements
    let error=0
    for(let i=0;i<16;i++)error+=Math.abs(delta[i]-(i%5===0?1:0))
    u.uHover.value=error<.000003?1:0
    this.previous.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)
    const sun=this.projected.copy(camera.position).addScaledVector(source,8000).project(camera)
    u.uSolar.value.set(.5+sun.x*.5,.5+sun.y*.5,Math.max(0,Math.min(1,(source.y+.036)*14)))
    if(Math.abs(sun.x)>1.01||Math.abs(sun.y)>1.01||source.dot(camera.getWorldDirection(this.projected))<0)u.uSolar.value.z=0
    const [x,y]=up?phases[this.tick++&15]:sequence[this.tick++&7]
    u.uPhase.value.set(x,y)
    const projection=camera.projectionMatrix.elements
    const m=projection[8],n=projection[9]
    projection[8]=m+2*x/w;projection[9]=n+2*y/h
    // Keep the previous scene depth in video memory only while wet
    // surfaces need it. There is no framebuffer readback or extra pass.
    if(this.rayQuality>0&&state.uPuddle.value>0&&state.uWet.value>.33&&budget.wetReflections){
      if(recent&&this.count>1){
        const last=this.color
        this.color=this.spare??new T.WebGLRenderTarget(w,h,{
          depthTexture:new T.DepthTexture(w,h,T.UnsignedIntType),generateMipmaps:false
        })
        this.spare=last
        this.color.setSize(w,h)
        u.uScene.value=this.color.texture
        u.uDepth.value=this.color.depthTexture
        state.uRoadFrame.value=last.texture
        state.uRoadDepth.value=last.depthTexture
        state.uRoadLens.value.set(this.rayQuality*(budget.fastLens?.56:1),projection[10],projection[14],1/h)
      }
      this.lastWet=true
    }
    renderer.setRenderTarget(this.color)
    renderer.render(scene,camera)
    if(this.lastWet)state.uRoadMatrix.value.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)
    budget.capture()
    projection[8]=m;projection[9]=n
    this.shade(renderer,camera,false)
    renderer.setRenderTarget(this.result)
    const temporal=onFoot?this.follow:this.reconstruct
    renderer.render(up?temporal:this.resolve,camera)
    if(up&&budget.fastLens){
      renderer.setRenderTarget(null)
      renderer.render(this.present,camera)
      return
    }
    u.uPixel.value.copy(u.uOutputPixel.value)
    renderer.setRenderTarget(this.glow)
    renderer.render(this.bloom,camera)
    renderer.setRenderTarget(null)
    renderer.render(this.lens,camera)
  }
}
