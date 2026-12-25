import type {WebGLRenderer} from 'three'
import {clamp} from '../world/geo.ts'
import type {Settings} from '../flight/settings.ts'
import {Submissions} from './submissions.ts'

// The DOM overlay is always native pitch. Limit the number of shaded 3D
// pixels on first contact and adjust in discrete, hysteretic steps.
export class FrameBudget{
  readonly submissions:Submissions
  readonly history=new Float32Array(144)
  readonly adapter:string
  readonly software:boolean
  readonly compact:boolean
  cursor=0
  fps=0
  p95=0
  frameMs=0
  ratio=1
  sampleWidth=1
  sampleHeight=1
  reconstruct=false
  triangles=0
  calls=0
  private desired=1
  private floor=.5
  private slow=0
  private fast=0
  private cooldown=2.6
  private samples:number[]=[]
  private span=0
  private size=''
  private detailFactor=1
  private last=0
  private start=true
  private lighter=false
  private narrowOutput=false
  get fastLens(){return this.lighter&&this.settings.adaptive&&this.settings.effects===1}
  // Wet ground can use a few samples of the previous scene even when
  // pressure has retired the much larger static reflection probes.
  get wetReflections(){return this.settings.reflections>0&&!this.software}
  get ambientOcclusion(){
    const requested=this.settings.contacts
    if(requested!==1)return requested
    if(!this.fastLens)return 2
    return this.compact&&this.settings.target>=60?0:1
  }
  private renderer:WebGLRenderer
  private settings:Settings
  constructor(renderer:WebGLRenderer,settings:Settings){
    this.renderer=renderer
    this.settings=settings
    const gl=renderer.getContext(),info=gl.getExtension('WEBGL_debug_renderer_info')
    this.submissions=new Submissions(gl as WebGL2RenderingContext)
    this.adapter=info?gl.getParameter(info.UNMASKED_RENDERER_WEBGL):'WebGL 2'
    this.compact=/Intel.*(?:U?HD Graphics (?:5|6)\d\d\b|KBL GT2|SKL GT2)/i.test(this.adapter)
    this.software=/llvmpipe|swiftshader|software rasterizer/i.test(this.adapter)
    this.resize()
    document.addEventListener('visibilitychange',()=>this.reset(1.4))
  }
  get detail(){return this.settings.detail*this.detailFactor}
  get shadows(){
    return this.software?0:Math.min(this.detailFactor<.78?1:2,this.settings.shadows)
  }
  get density(){return this.settings.density*this.detailFactor}
  get population(){return this.settings.population*this.detailFactor}
  reset(delay=1.55){
    this.submissions.clear()
    this.cooldown=delay
    this.samples.length=this.slow=this.fast=this.span=0
    this.last=0
  }
  resize(force=false){
    const s=this.settings
    const width=Math.max(1,innerWidth),height=Math.max(1,innerHeight)
    this.desired=Math.min(2,devicePixelRatio*s.resolution*.01,4096/width,4096/height)
    const temporal=!!s.effects&&s.upscale>0
    const compact=temporal&&s.target>=60?416000:680000
    const budget=this.software?300000:this.compact&&s.preset==='balanced'?compact:s.pixels
    const guess=Math.sqrt(budget/(width*height))
    const minArea=this.software?150000:temporal?284000:420000
    this.floor=Math.min(this.desired,Math.max(.28,Math.min(temporal?.52:.62,Math.sqrt(minArea/(width*height)))))
    if(this.start||force){
      this.narrowOutput=false
      this.ratio=s.adaptive?clamp(guess,this.floor,this.desired):this.desired
      this.lighter=this.compact&&s.preset==='balanced'&&s.target>=45
      this.detailFactor=!s.adaptive?1:this.software?.7:this.lighter?.92:1
      this.start=false
    }else this.ratio=clamp(this.ratio,this.floor,this.desired)
    this.apply()
    this.reset(2.3)
  }
  private apply(){
    const w=Math.max(1,innerWidth),h=Math.max(1,innerHeight)
    const s=this.settings
    this.sampleWidth=Math.max(1,Math.floor(w*this.ratio))
    this.sampleHeight=Math.max(1,Math.floor(h*this.ratio))
    const magnification=this.compact&&s.upscale===1&&s.target>=60?(this.narrowOutput?1.50:1.66):2
    const limit=Math.min(devicePixelRatio,Math.sqrt((this.compact?1440000:4480000)/(w*h)),magnification*this.ratio,4096/w,4096/h)
    const upscale=s.upscale===2||(s.upscale===1&&s.adaptive)
    this.reconstruct=!!s.effects&&!this.software&&upscale&&limit>this.ratio*1.018
    this.renderer.setDrawingBufferSize(w,h,this.reconstruct?limit:this.ratio)
    this.size=this.key()
  }
  private key(){
    const s=this.settings
    return [s.preset,s.adaptive,s.resolution,s.upscale,s.effects,s.target,devicePixelRatio].join(':')
  }
  private tune(dt:number){
    const s=this.settings
    if(!s.adaptive||this.cooldown>0)return
    const target=Math.min(s.target,120)
    const poor=this.fps<target*.905
    const good=this.fps>=target*.97&&this.p95<1250/target
    this.slow=poor?this.slow+dt:Math.max(0,this.slow-dt)
    this.fast=good?this.fast+dt:0
    if(this.slow>1.15){
      if(s.effects===1&&!this.lighter){
        this.lighter=true
      }else{
        const before=this.ratio,previous=this.narrowOutput
        if(before>this.floor+.018)this.ratio=Math.max(this.floor,before*(this.fps<target*.7?.81:.91))
        else this.detailFactor=Math.max(.70,this.detailFactor-.1)
        // A crowded desktop on the UHD 620 can spend a third of a
        // frame on reconstruction and presentation. Keep scene samples,
        // UI resolution and manual settings intact. Resize both grids
        // together so a trip to the floor incurs one history reset.
        if(this.compact&&s.preset==='balanced'&&s.upscale===1&&target>=60&&
          this.ratio<=this.floor+.018&&this.fps<target*.67)this.narrowOutput=true
        if(this.ratio!==before||this.narrowOutput!==previous)this.apply()
      }
      this.fast=this.slow=0
      this.cooldown=1.16
    }else if(this.fast>7.4){
      if(this.detailFactor<1)this.detailFactor=Math.min(1,this.detailFactor+.1)
      else if(this.narrowOutput){
        this.narrowOutput=false
        this.apply()
      }else if(this.lighter&&this.ratio>=this.desired-.02)this.lighter=false
      else if(this.ratio<this.desired-.012&&!this.software){
        this.ratio=Math.min(this.desired,this.ratio+.046)
        this.apply()
      }
      this.fast=this.slow=0
      this.cooldown=1.8
    }
  }
  begin(now:number){
    if(this.size!==this.key())this.resize(true)
    const ms=now-this.last
    this.last=now
    if(ms<=0||ms>850)return
    this.history[this.cursor]=ms
    this.cursor=(this.cursor+1)%this.history.length
    this.samples.push(ms)
    this.span+=ms
    this.cooldown-=ms*.001
    if(this.span>=540){
      this.frameMs=this.span/this.samples.length
      this.fps=1000/this.frameMs
      this.p95=this.samples.sort((a,b)=>a-b)[Math.floor(.95*this.samples.length)]
      this.tune(this.span*.001)
      this.samples.length=this.span=0
    }
  }
  capture(){
    const stats=this.renderer.info.render
    this.triangles=stats.triangles
    this.calls=stats.calls
  }
}
