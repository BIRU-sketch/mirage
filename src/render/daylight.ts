import * as T from 'three'
import type {Climate} from './climate.ts'
import {binary} from '../world/binary.ts'
import {screenTriangle,skyVertex} from './clouds.ts'
import fragmentShader from './scatter.glsl?raw'
import visibility from './beams.glsl?raw'
import {smooth} from '../world/geo.ts'
import type {FrameBudget} from './performance.ts'

/** Azimuth around the solar vertical, and elevation. Rotating the
 * camera or moving across level ground does not invalidate the table. */
export class Daylight{
  private sky=new T.WebGLRenderTarget(160,174,{generateMipmaps:false,depthBuffer:false})
  private shafts:T.Mesh
  private filtered:T.Mesh
  private raw=new T.WebGLRenderTarget(2,2,{generateMipmaps:false,depthBuffer:false})
  private pixel={value:new T.Vector2()}
  private samples={value:5}
  private origin=new T.Vector3(0,-1e5,0)
  private rotation=new T.Quaternion()
  private lens=0
  private grid=0
  private revision=-1
  strength=1
  draws=0
  private observer={value:-100}
  private aerosol={value:-100}
  private height=-10
  private field:T.Mesh
  private last=-10
  private constructor(private c:Climate,columns:T.DataTexture){
    const u=c.uniforms
    u.uAir.value=this.sky.texture
    this.sky.scissorTest=true
    this.shafts=screenTriangle(new T.ShaderMaterial({
      uniforms:{...u,uSamples:this.samples},
      vertexShader:skyVertex,fragmentShader:visibility,depthTest:false,depthWrite:false,
    }))
    this.shafts.name='Aerial shadows'
    this.filtered=screenTriangle(new T.ShaderMaterial({
      uniforms:{uPixel:this.pixel,uRaw:{value:this.raw.texture}},
      vertexShader:skyVertex,depthTest:false,depthWrite:false,
      fragmentShader:`
        uniform sampler2D uRaw;
        uniform vec2 uPixel;
        varying vec2 vScreen;
        void main(){
          vec2 d=uPixel*.582;
          vec2 f=vec2(d.x,-d.y);
          // Four bilinear taps cover a 3x3 neighbourhood. Filter
          // visibility separately at each depth before compositing.
          vec4 a=texture2D(uRaw,vScreen+d)+texture2D(uRaw,vScreen-d);
          vec4 b=texture2D(uRaw,vScreen+f)+texture2D(uRaw,vScreen-f);
          gl_FragColor=(a+b)*.25;
        }`,
    }))
    this.filtered.name='Aerial visibility filter'
    this.field=screenTriangle(new T.ShaderMaterial({
      uniforms:{uColumns:{value:columns},uSun:u.uSun,uObserver:this.observer,uTurbidity:this.aerosol},
      vertexShader:skyVertex,fragmentShader,depthTest:false,depthWrite:false,
    }))
  }
  static async create(c:Climate){
    const data=new Uint8Array(await binary('/world/columns.bin.gz'))
    if(data.length!==256*112*4)throw new Error('Unexpected column lookup size')
    const t=new T.DataTexture(data,256,112,T.RGBAFormat)
    t.magFilter=t.minFilter=T.LinearFilter
    t.needsUpdate=true
    return new Daylight(c,t)
  }
  update(renderer:T.WebGLRenderer,camera:T.PerspectiveCamera){
    const u=this.c.uniforms
    u.uBeamStrength.value=0
    const elevation=camera.position.y*.001+2.2
    const turbidity=1.3+u.uHumidity.value*4.9+u.uCloud.value*.87
    const sun=u.uSun.value.y
    if(sun<-.16&&this.height<-.15&&this.last>=0)return
    const error=Math.abs(sun-this.height)*(Math.abs(sun)<.21?2.6:1)
    const delta=Math.max(error,Math.abs(elevation-this.observer.value)*.047,Math.abs(turbidity-this.aerosol.value)*.076)
    if(delta<.0021||delta<.027&&this.c.elapsed-this.last<.079)return
    this.height=sun
    this.last=this.c.elapsed
    this.observer.value=elevation
    this.aerosol.value=turbidity
    this.patch(renderer,camera,this.field,0,160,84)
  }
  // Share the sampler with the sky LUT. This also fits on devices
  // where the river and facade programs already use all texture slots.
  private patch(renderer:T.WebGLRenderer,camera:T.Camera,mesh:T.Mesh,row:number,w:number,h:number){
    this.sky.scissor.set(0,row,w,h)
    this.sky.viewport.copy(this.sky.scissor)
    const old=renderer.getRenderTarget()
    renderer.setRenderTarget(this.sky)
    try{renderer.render(mesh,camera)}
    finally{renderer.setRenderTarget(old)}
  }
  beams(renderer:T.WebGLRenderer,camera:T.PerspectiveCamera,budget:FrameBudget,revision:number,effects:number,altitude:number){
    const u=this.c.uniforms
    u.uBeamStrength.value=0
    if(!effects||!this.strength||!u.uShadowInfo.value.x||budget.software)return
    const light=u.uSun.value.y
    const view=camera.matrixWorldInverse.elements,sun=u.uSun.value
    const facing=-(view[2]*sun.x+view[6]*sun.y+view[10]*sun.z)
    // The local angular scattering term is small in the back hemisphere.
    // Let the integrated haze carry those views on a compact GPU.
    const gain=budget.fastLens?smooth(-.09,.494,facing):1
    const strength=this.strength*gain*smooth(.008,.132,light)*(1-smooth(354,719,altitude))*(1-.77*u.uRain.value)
    if(strength<.001)return
    const w=budget.fastLens?96:160
    const h=Math.max(1,Math.min(90,Math.round(w/camera.aspect)))
    const lens=camera.fov+camera.aspect*130
    u.uBeamWindow.value.set(w/budget.sampleWidth,h/budget.sampleHeight,w-.5,h-.5)
    u.uBeamStrength.value=strength
    const step=w===96?.37+1.8*smooth(11,116,altitude):.31
    if(w===this.grid&&revision===this.revision&&lens===this.lens&&
      this.origin.distanceToSquared(camera.position)<step*step&&
      Math.abs(this.rotation.dot(camera.quaternion))>(w===96?.999998:.99999995))return
    this.grid=w
    this.lens=lens
    this.revision=revision
    this.origin.copy(camera.position)
    this.rotation.copy(camera.quaternion)
    this.samples.value=w===96?3:7
    this.pixel.value.set(1/w,1/h)
    this.raw.setSize(w,h)
    const old=renderer.getRenderTarget()
    renderer.setRenderTarget(this.raw)
    try{renderer.render(this.shafts,camera)}
    finally{renderer.setRenderTarget(old)}
    this.patch(renderer,camera,this.filtered,84,w,h)
    this.draws++
  }
}

