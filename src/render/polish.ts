import * as T from 'three'
import {DressingMirror} from './silver.ts'
import type {Venue} from '../world/venues.ts'
import {landingOf} from '../world/venues.ts'
import type {Venues} from './venues.ts'
import type {Settings} from '../flight/settings.ts'
import type {Climate} from './climate.ts'

/** Only the occupied polished floor is mirrored. There is no second city
 * render. A low-resolution capture of the visitor hall is reprojected as
 * the drone moves. A pose that has settled incurs no additional draws. */
export class FloorMirror{
  private wall=new DressingMirror()
  private camera=new T.PerspectiveCamera(60,1,.08,1800)
  private target=new T.WebGLRenderTarget(1,1,{generateMipmaps:false,depthBuffer:true})
  private previous=new T.Vector3(0,1e8,0)
  private angle=new T.Quaternion()
  private temp=new T.Matrix4()
  private clear=new T.Color()
  private lens=0
  private last=0
  private day=-1
  private lamp=-1
  private selected?:T.Mesh
  private guest?:T.Group
  captures=0
  private release(){
    this.wall.release()
    if(!this.selected)return
    const u=(this.selected.material as T.ShaderMaterial).uniforms
    u.uMirrorImage.value=null
    u.uMirrorPlane.value.set(0,0,0,0)
    this.selected=undefined
  }
  update(renderer:T.WebGLRenderer,eye:T.PerspectiveCamera,climate:Climate,venues:Venues,settings:Settings,guest?:T.Group){
    const site=venues.current
    const p=eye.position
    if(!site||!settings.reflections){this.release();return}
    const i=site.hall?0:landingOf(site,p.y)
    const level=site.levels[site.window?landingOf(site,p.y):i]+site.base+.019
    const amount=this.reflectance(site,i)
    const active=venues.active.get(site.key+'@'+i)
    const mesh=active?.mesh
    if(!amount||!mesh||!active||p.y-level>16){this.release();return}
    const compact=settings.preset==='economy'||settings.reflections===1
    const width=compact?264:settings.preset==='high'?536:settings.preset==='ultra'?688:378
    const height=Math.max(140,Math.round(width/eye.aspect))
    const now=performance.now(),since=now-this.last
    const day=climate.uniforms.uDay.value,lamp=climate.uniforms.uLighting.value
    const movement=p.distanceToSquared(this.previous)
    const rotation=1-Math.abs(this.angle.dot(eye.quaternion))
    const imminent=this.guest!==guest||this.selected!==mesh||movement>1||rotation>.005||height!==this.target.height||width!==this.target.width
    if(this.selected!==mesh){this.release();this.selected=mesh}
    const surface=(mesh.material as T.ShaderMaterial).uniforms
    this.wall.update(renderer,eye,active.capture,surface,compact?144:Math.min(width,432),day-lamp,guest)
    if(!imminent&&(since<(compact?92:42)||(!guest||since<164)&&movement<.0036&&rotation<.000018&&Math.abs(this.lens-eye.fov)<.4&&Math.abs(this.day-day)<.028&&Math.abs(this.lamp-lamp)<.024))return
    this.guest=guest
    this.previous.copy(p);this.angle.copy(eye.quaternion)
    this.lens=eye.fov;this.last=now;this.day=day;this.lamp=lamp
    const reflected=this.temp.copy(eye.matrixWorld).elements
    reflected[1]*=-1;reflected[9]*=-1;reflected[4]*=-1;reflected[6]*=-1
    const camera=this.camera
    camera.position.set(p.x,2*level-p.y,p.z)
    camera.quaternion.setFromRotationMatrix(this.temp)
    camera.aspect=eye.aspect;camera.fov=Math.min(110,eye.fov*1.174+4)
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld()
    const u=(mesh.material as T.ShaderMaterial).uniforms
    const target=renderer.getRenderTarget(),alpha=renderer.getClearAlpha()
    renderer.getClearColor(this.clear)
    this.target.setSize(width,height)
    // Never sample the current framebuffer. Reject all surfaces below
    // the mirror including steps on the previous storey.
    u.uMirrorImage.value=null
    u.uMirrorPlane.value.set(level,-1,0,0)
    try{
      renderer.setRenderTarget(this.target)
      renderer.setClearColor(0,0)
      renderer.clear()
      const view=active.capture.view(camera,level)
      const next=site.key==='science'&&i===0?venues.active.get('science@1')?.reflection:undefined
      const here=active.reflection
      if(guest)view.add(guest)
      if(here)view.add(here)
      if(next)view.add(next)
      try{renderer.render(view,camera)}
      finally{
        if(guest)view.remove(guest)
        if(here)view.remove(here)
        if(next)view.remove(next)
      }
      this.captures++
      u.uMirrorView.value.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)
      u.uMirrorPlane.value.set(level,amount,1/width,1/height)
      u.uMirrorImage.value=this.target.texture
    }finally{
      renderer.setRenderTarget(target)
      renderer.setClearColor(this.clear,alpha)
    }
  }
  private reflectance(site:Venue,i:number){
    if(site.tower)return i===0?.478:i===site.levels.length-1?.24:0
    if(site.key==='science')return i===0?.44:.23
    if(site.key==='au-lobby')return .52
    if(site.key==='union-tower')return i===0?.347:i===19?.177:0
    if(site.key==='au-archives'||site.key==='summit-wing')return i===0?.245:0
    if(site.key==='giorgis')return .131
    if(site.key==='arada')return i===0?.299:i===14?.173:0
    if(site.key==='negari')return .358
    if(site.key==='municipal')return !i?.493:i===3?.245:0
    if(site.key==='civic-library'||site.key==='civic-studio')return !i?.271:.167
    if(site.key==='assembly')return .287
    if(site.key==='palace')return i===1?.31:i===2?.185:.239
    if(site.key==='secretariat')return i===0?.359:0
    if(site.key==='legehar')return .172
    if(site.key==='terminal-2')return i?.492:.274
    if(site.key==='beherawi')return .187
    if(site.key==='national-museum')return i===1?.143:i===2||i===3?.093:0
    if(site.key==='headquarters')return i===0?.378:i===48?.112:0
    return 0
  }
}
