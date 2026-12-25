import * as T from 'three'
import type {Climate} from './climate.ts'
import {cloudFloor} from '../world/weather.ts'
import {binary} from '../world/assets.ts'
import atmosphere from './atmosphere.glsl?raw'
import march from './clouds.glsl?raw'
import ray from './cloudRay.glsl?raw'
import history from './cloudHistory.glsl?raw'

export const skyVertex=/* glsl */`
  varying vec3 vRay;
  varying vec2 vScreen;
  void main(){
    #ifdef USE_REVERSED_DEPTH_BUFFER
      gl_Position=vec4(position.xy,0.,1.);
    #else
      gl_Position=vec4(position.xy,1.,1.);
    #endif
    vScreen=position.xy*.5+.5;
    vec2 p=position.xy+projectionMatrix[2].xy;
    vec3 local=vec3(p.x/projectionMatrix[0][0],p.y/projectionMatrix[1][1],-1.);
    vRay=local*mat3(viewMatrix);
  }`

export function screenTriangle(material:T.ShaderMaterial){
  const geom=new T.BufferGeometry()
  geom.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,3,-1,0,-1,3,0],3))
  const mesh=new T.Mesh(geom,material)
  mesh.frustumCulled=false
  return mesh
}

/** A radiance layer shared by the sky below and the mist composite above
 * cloud base. Recompute when the sky changes appreciably. Below the deck,
 * small translations on the street have negligible angular parallax. */
export class Clouds{
  readonly overlay:T.Mesh
  private scene=new T.Scene()
  private target=new T.WebGLRenderTarget(2,2,{depthBuffer:false,generateMipmaps:false})
  private history=this.target.clone()
  private previousMatrix={value:new T.Matrix4()}
  private displacement={value:new T.Vector3()}
  private frame={value:0}
  private partial={value:false}
  private response={value:0}
  private patch=this.target.clone()
  private gather:T.Mesh
  sparse=true
  private valid={value:0}
  private previous={value:this.history.texture}
  private convergence=0
  private rotation=new T.Quaternion()
  private position=new T.Vector3()
  private sun=new T.Vector3()
  private last=-1
  private cover=-1
  private fov=0
  private steps={value:16}
  static async create(climate:Climate){
    const [noise,offsets]=await Promise.all([binary('/art/vapor.rg.gz'),binary('/art/offsets.bin')])
    if(noise.byteLength!==64**3*2||offsets.byteLength!==32**2*16)throw Error('Unexpected cloud field size')
    const sequence=new T.DataTexture(new Uint8Array(offsets),32,32*16,T.RedFormat)
    sequence.needsUpdate=true
    const texture=new T.Data3DTexture(new Uint8Array(noise),64,64,64)
    texture.format=T.RGFormat
    texture.minFilter=texture.magFilter=T.LinearFilter
    texture.wrapR=texture.wrapS=texture.wrapT=T.RepeatWrapping
    texture.needsUpdate=true
    return new Clouds(climate,texture,sequence)
  }
  private constructor(private climate:Climate,volume:T.Data3DTexture,offsets:T.DataTexture){
    const u=climate.uniforms
    u.uCloudLayer.value=this.target.texture
    const uniforms={...u,uVapor:{value:volume},uOffsets:{value:offsets},uSteps:this.steps,uBase:{value:cloudFloor},
        uSparse:this.partial,uPatch:{value:this.patch.texture},uResponse:this.response,
        uPreviousPV:this.previousMatrix,uDisplacement:this.displacement,uFrame:this.frame,
        uHistory:this.previous,uAccumulation:this.valid}
    const clouds=screenTriangle(new T.ShaderMaterial({
      vertexShader:skyVertex,fragmentShader:atmosphere+ray+march,uniforms,
      depthTest:false,depthWrite:false,
    }))
    this.gather=screenTriangle(new T.ShaderMaterial({
      vertexShader:skyVertex,fragmentShader:ray+history,uniforms,depthTest:false,depthWrite:false,
    }))
    this.gather.name='Cloud reprojection'
    this.scene.add(clouds)
    this.overlay=screenTriangle(new T.ShaderMaterial({
      vertexShader:skyVertex,
      fragmentShader:`
        uniform sampler2D uCloudLayer;
        varying vec2 vScreen;
        void main(){gl_FragColor=texture2D(uCloudLayer,vScreen);}`,
      uniforms:{uCloudLayer:u.uCloudLayer},
      transparent:true,premultipliedAlpha:true,depthTest:false,depthWrite:false,
    }))
    this.overlay.renderOrder=150
    this.overlay.name='Cumulus · high altitude'
  }
  /** One full integration per print sample, with independent offsets.
   * Keep flight's two interleaved history surfaces untouched. */
  expose(renderer:T.WebGLRenderer,camera:T.PerspectiveCamera,target:T.WebGLRenderTarget,pass:number){
    const active=renderer.getRenderTarget(),phase=this.frame.value
    const steps=this.steps.value,partial=this.partial.value,valid=this.valid.value
    this.frame.value=phase+pass*4
    this.steps.value=36
    this.valid.value=0
    this.partial.value=false
    renderer.setRenderTarget(target)
    try{renderer.render(this.scene,camera)}
    finally{
      renderer.setRenderTarget(active)
      this.partial.value=partial;this.valid.value=valid
      this.steps.value=steps;this.frame.value=phase
    }
  }
  update(renderer:T.WebGLRenderer,camera:T.PerspectiveCamera,detail:number,force=false){
    const u=this.climate.uniforms,now=this.climate.elapsed
    const above=camera.position.y>=cloudFloor
    this.overlay.visible=above
    u.uAloft.value=above?1:0
    const turn=1-Math.abs(this.rotation.dot(camera.quaternion))
    const height=Math.ceil(Math.max(164,Math.min(544,renderer.domElement.height*.459*detail))*.25)*4
    const width=Math.min(1152,Math.ceil(height*camera.aspect*.5)*2)
    const shift=this.position.distanceToSquared(camera.position)
    const resize=width!==this.target.width || height!==this.target.height
    const change=this.sun.distanceToSquared(u.uSun.value)*158+Math.abs(this.cover-u.uCloud.value)*4.8
    const rapid=resize||now-this.last>2||shift>(above?22500:120000)||turn>.061||change>.57
    if(rapid)this.convergence=0
    // Frozen photo mode still needs multiple interleaved samples.
    const settling=now===this.last && this.convergence<15
    if(!force && !rapid && !settling && turn<1e-7 && now-this.last<(this.convergence<15?.032:.117)
      && Math.abs(this.fov-camera.fov)<.05 && shift<(camera.position.y>1150?1.75:27) && change<.034)return
    const wind=now-this.last
    this.last=now;this.cover=u.uCloud.value
    this.valid.value=rapid?0:Math.max(0,Math.min(.89,this.convergence/(this.convergence+1))-.32*change-Math.sqrt(shift)*(above?.002:.00025))
    this.convergence++
    // A fast climb and a new look direction can move the near cloud
    // edge many pixels between the four interleaved integrations.
    this.response.value=Math.min(1,Math.max(Math.sqrt(Math.max(0,turn))*123,Math.sqrt(shift)*.15))
    this.frame.value=(this.frame.value+1)%256
    this.displacement.value.subVectors(camera.position,this.position)
    if(!rapid){
      this.displacement.value.x+=5.152*wind
      this.displacement.value.z+=1.4784*wind
    }
    this.rotation.copy(camera.quaternion)
    this.position.copy(camera.position)
    this.sun.copy(u.uSun.value)
    this.fov=camera.fov
    this.steps.value=detail>=1.02?25:detail<.72?14:19
    const next=this.history
    this.history=this.target
    this.target=next
    this.previous.value=this.history.texture
    this.target.setSize(width,height)
    const old=renderer.getRenderTarget()
    // Keep neighbouring pixels on the same GPU work group active.
    // A per-fragment skip before the long loop still ran a full group
    // on machines where every fourth sample occupied the same wave.
    this.partial.value=this.sparse&&this.valid.value>.59
    if(this.partial.value){
      this.patch.setSize(width/2,height/2)
      renderer.setRenderTarget(this.patch)
      renderer.render(this.scene,camera)
    }
    renderer.setRenderTarget(this.target)
    renderer.render(this.partial.value?this.gather:this.scene,camera)
    renderer.setRenderTarget(old)
    u.uCloudLayer.value=this.target.texture
    this.previousMatrix.value.copy(camera.matrixWorldInverse).setPosition(0,0,0).premultiply(camera.projectionMatrix)
  }
}
