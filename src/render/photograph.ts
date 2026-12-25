import * as T from 'three'
import {printSize,subpixels} from '../flight/photo.ts'
import type {Climate} from './climate.ts'
import type {Settings} from '../flight/settings.ts'
import type {FrameBudget} from './performance.ts'
import {screenTriangle,skyVertex,type Clouds} from './clouds.ts'
import occlusion from './occlusion.glsl?raw'
import contacts from './contacts.glsl?raw'
import combine from './exposure.glsl?raw'
import bloom from './bloom.glsl?raw'
import lens from './lens.glsl?raw'

const nextFrame=()=>new Promise(requestAnimationFrame)
const upsideDown=`
  varying vec2 vScreen;
  void main(){
    gl_Position=vec4(position.xy,0.,1.);
    vScreen=.5+vec2(position.x,-position.y)*.5;
  }`
const copy=`
  varying vec2 vScreen;
  uniform sampler2D uResolved;
  void main(){gl_FragColor=vec4(texture2D(uResolved,vScreen).rgb,1.);}`

async function complete(gl:WebGL2RenderingContext,signal:AbortSignal){
  const fence=gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0)
  if(!fence)return
  gl.flush()
  try{
    do{
      await nextFrame()
      signal.throwIfAborted()
      if(gl.isContextLost())throw Error('The graphics context was lost')
    }while(gl.clientWaitSync(fence,0,0)===gl.TIMEOUT_EXPIRED)
  }finally{gl.deleteSync(fence)}
}

/** Sample a single frozen moment at a fixed print resolution. Use one
 * colour / depth pair throughout. The final pass flips WebGL's lower-left
 * origin before asynchronous readback. Keep the live target and the
 * temporal reconstruction history separate throughout the exposure. */
export class Photograph{
  private u={
    uDepth:{value:null as T.Texture|null},uScene:{value:null as T.Texture|null},
    uContact:{value:null as T.Texture|null},uResolved:{value:null as T.Texture|null},
    uBloom:{value:null as T.Texture|null},uDensity:{value:1.92},
    uContactSize:{value:new T.Vector2()},uField:{value:new T.Vector2()},
    uClip:{value:new T.Vector2()},uPixel:{value:new T.Vector2()},
    uJitter:{value:0},uContactGain:{value:0},uWeight:{value:1},
    uSolar:{value:new T.Vector3()},uAspect:{value:1},uCinema:{value:0},
  }
  private ao:T.Mesh
  private average:T.Mesh
  private glow:T.Mesh
  private grade:T.Mesh
  private plain:T.Mesh
  constructor(private renderer:T.WebGLRenderer,private scene:T.Scene,private climate:Climate,private clouds:Clouds){
    const uniforms={...climate.uniforms,...this.u}
    const pass=(fragmentShader:string,flip=false,transparent=false)=>screenTriangle(new T.ShaderMaterial({
      vertexShader:flip?upsideDown:skyVertex,fragmentShader,uniforms,transparent,depthTest:false,depthWrite:false,
    }))
    this.ao=pass(occlusion)
    this.average=pass(contacts+combine,false,true)
    this.glow=pass(bloom)
    this.grade=pass(lens,true)
    this.plain=pass(copy,true)
  }
  async expose(camera:T.PerspectiveCamera,budget:FrameBudget,s:Settings,signal:AbortSignal,tick:(text:string)=>void){
    const {renderer,scene,u}=this
    const gl=renderer.getContext() as WebGL2RenderingContext
    const {width:w,height:h}=printSize(s.photo,camera.aspect,renderer.capabilities.maxTextureSize)
    const target=new T.WebGLRenderTarget(w,h,{
      depthTexture:new T.DepthTexture(w,h,T.UnsignedIntType),generateMipmaps:false,
    })
    const average=new T.WebGLRenderTarget(w,h,{generateMipmaps:false,depthBuffer:false})
    const visibility=new T.WebGLRenderTarget(Math.ceil(w/2),Math.ceil(h/2),{
      generateMipmaps:false,depthBuffer:false,minFilter:T.NearestFilter,magFilter:T.NearestFilter,
    })
    const glow=new T.WebGLRenderTarget(Math.ceil(w/4),Math.ceil(h/4),{generateMipmaps:false,depthBuffer:false})
    const state=this.climate.uniforms
    const air=state.uCloudLayer.value
    const skyRatio=Math.min(.5,1440/Math.max(w,h))
    const sky=new T.WebGLRenderTarget(Math.ceil(w*skyRatio),Math.ceil(h*skyRatio),{generateMipmaps:false,depthBuffer:false})
    const wet=s.reflections&&state.uWet.value>.33&&state.uPuddle.value>0
    const bounce=wet?new T.WebGLRenderTarget(visibility.width,visibility.height,{
      depthTexture:new T.DepthTexture(visibility.width,visibility.height,T.UnsignedIntType),generateMipmaps:false,
    }):null
    const saved={
      frame:state.uRoadFrame.value,depth:state.uRoadDepth.value,matrix:state.uRoadMatrix.value.clone(),
      lens:state.uRoadLens.value.clone(),reflection:state.uReflection.value,
    }
    const old=renderer.getRenderTarget(),clear=renderer.autoClear
    const p=camera.projectionMatrix.elements,ox=p[8],oy=p[9]
    const beam=state.uBeamWindow.value.clone(),pitch=state.uFacadePitch.value
    const flow=state.uFlow.value,lamps=state.uLampPixels.value
    const name=w+' × '+h
    try{
      const sun=state.uSun.value
      const center=camera.position.clone().addScaledVector(sun,8000).project(camera)
      const visible=Math.abs(center.x)<=1&&Math.abs(center.y)<=1&&sun.dot(camera.getWorldDirection(new T.Vector3()))>0
      u.uSolar.value.set(.5+center.x*.5,.5+center.y*.5,visible?T.MathUtils.clamp((sun.y+.036)*14,0,1):0)
      u.uAspect.value=camera.aspect
      u.uCinema.value=s.effects===2?1:0
      u.uContactGain.value=s.contacts&&s.effects?1:0
      u.uPixel.value.set(1/w,1/h)
      u.uContactSize.value.set(visibility.width,visibility.height)
      u.uField.value.set(2/p[0],2/p[5])
      u.uClip.value.set(p[10],p[14])
      u.uContact.value=visibility.texture
      u.uScene.value=target.texture
      u.uDepth.value=target.depthTexture
      u.uResolved.value=average.texture
      u.uBloom.value=glow.texture
      const scale=(w:number,h:number)=>{
        state.uBeamWindow.value.set(beam.x*budget.sampleWidth/w,beam.y*budget.sampleHeight/h,beam.z,beam.w)
        state.uLampPixels.value=h*.5*p[5]
      }
      state.uFacadePitch.value=.54
      state.uFlow.value=0
      state.uReflection.value=s.reflections?Math.max(.89,saved.reflection):0
      if(bounce){
        // Regenerate the wet street's ray source from this exact pose.
        // The live history can have a different pitch or be disabled
        // after a camera jump or an adaptive quality reduction.
        state.uRoadLens.value.x=0
        scale(bounce.width,bounce.height)
        renderer.setRenderTarget(bounce)
        renderer.render(scene,camera)
        state.uRoadFrame.value=bounce.texture
        state.uRoadDepth.value=bounce.depthTexture
        state.uRoadMatrix.value.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)
        state.uRoadLens.value.set(1,p[10],p[14],1/bounce.height)
      }
      scale(w,h)
      for(const [i,[x,y]] of subpixels.entries()){
        signal.throwIfAborted()
        tick('Photo  ·  '+name+'  ·  '+(i+1)+' / '+subpixels.length)
        p[8]=ox+2*x/w;p[9]=oy+2*y/h
        this.clouds.expose(renderer,camera,sky,i)
        state.uCloudLayer.value=sky.texture
        renderer.setRenderTarget(target)
        renderer.render(scene,camera)
        p[8]=ox;p[9]=oy
        if(u.uContactGain.value){
          u.uJitter.value=i*.381966
          renderer.setRenderTarget(visibility)
          renderer.render(this.ao,camera)
        }
        u.uWeight.value=1/(i+1)
        renderer.setRenderTarget(average)
        renderer.autoClear=i===0
        renderer.render(this.average,camera)
        renderer.autoClear=clear
        renderer.setRenderTarget(old)
        // Bound the in-flight GPU memory and allow Escape to interrupt.
        if(i+1<subpixels.length)await complete(gl,signal)
      }
      tick('Developing photo  ·  '+name)
      if(s.effects){
        renderer.setRenderTarget(glow)
        renderer.render(this.glow,camera)
      }
      renderer.setRenderTarget(target)
      renderer.render(s.effects?this.grade:this.plain,camera)
      renderer.setRenderTarget(old)
      signal.throwIfAborted()
      const bytes=new Uint8Array(w*h*4)
      await renderer.readRenderTargetPixelsAsync(target,0,0,w,h,bytes)
      signal.throwIfAborted()
      if(gl.isContextLost()||bytes[3]!==255)throw Error('Photo readback failed')
      return {pixels:new ImageData(new Uint8ClampedArray(bytes.buffer),w,h),name}
    }finally{
      p[8]=ox;p[9]=oy
      renderer.autoClear=clear
      renderer.setRenderTarget(old)
      state.uBeamWindow.value.copy(beam)
      state.uLampPixels.value=lamps
      state.uFacadePitch.value=pitch
      state.uFlow.value=flow
      state.uCloudLayer.value=air
      state.uRoadFrame.value=saved.frame
      state.uRoadDepth.value=saved.depth
      state.uRoadMatrix.value.copy(saved.matrix)
      state.uRoadLens.value.copy(saved.lens)
      state.uReflection.value=saved.reflection
      bounce?.dispose()
      u.uContact.value=u.uBloom.value=u.uDepth.value=u.uScene.value=u.uResolved.value=null
      for(const v of [visibility,glow,target,average,sky])v.dispose()
    }
  }
}
