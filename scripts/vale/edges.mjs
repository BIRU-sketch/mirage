/** Dev-only browser module for compare-edges.mjs. Replay an identical
 * animation through both temporal passes, and sample a 4x MSAA reference
 * at display resolution. No readback happens in the game itself. */
import * as T from 'three'
import {Optics} from '../../src/render/optics.ts'
import {PoseFlow} from '../../src/vale/flow.ts'
import {Performance} from '../../src/vale/pose.ts'
import {rest} from '../../src/vale/stride.ts'
import {dress} from '../../src/vale/surface.ts'
const {renderer,scene,camera,man,u}=window.study
const w=innerWidth,h=innerHeight
const flow=new PoseFlow(1024)
flow.enable(man)
for(const m of man.children)m.material.needsUpdate=true
renderer.setClearColor(new T.Color(.81,.699,.54))
camera.near=.065;camera.far=6400
camera.fov=45
camera.updateProjectionMatrix()
const v=(value=0)=>({value})
const optics=new Optics({uniforms:{uFlow:v(),uFacadePitch:v(),uRoadLens:v(new T.Vector4()),uRoadDepth:v(null),uRoadFrame:v(null),uPuddle:v(),uWet:v(),uSun:v(new T.Vector3(.3,.89,.2)),uDusk:v(),uNight:v()}})
const ground=new T.WebGLRenderTarget(w,h,{samples:4})
const budget={reconstruct:true,fastLens:true,capture(){},ambientOcclusion:0,sampleWidth:Math.round(.625*w),sampleHeight:Math.round(.625*h)}
const buffer=()=>new Uint8Array(w*h*4)
const truth=buffer(),sample=buffer()
export async function check({onFoot,rate=60,speed=1.34,angle=173,N=36}){
  const a=new Performance(),f=rest()
  f.vz=speed
  const frame=1/rate,dir=new T.Vector3().setFromSphericalCoords(3.022,1.5,angle*Math.PI/180)
  const metrics={edge:0,inside:0,outside:0,mse:0,hits:0,inner:0,trails:0,halo:0}
  optics.count=0;optics.tick=0;flow.reset()
  for(let i=0;i<rate*1.53;i++){f.z+=speed*frame;a.update(f,frame)}
  for(let i=0;i<N+8;i++){
    f.z+=speed*frame
    a.update(f,frame)
    dress(u,a)
    man.position.z=f.z;man.updateMatrixWorld()
    const at=man.position.clone();at.y=1.01
    camera.position.copy(at).add(dir)
    camera.lookAt(at);camera.updateMatrixWorld()
    flow.update(u,man,camera,true)
    optics.draw(renderer,scene,camera,budget,1,onFoot)
    if(i<8)continue
    renderer.setRenderTarget(ground)
    renderer.render(scene,camera)
    renderer.setRenderTarget(null)
    await renderer.readRenderTargetPixelsAsync(ground,0,0,w,h,truth)
    await renderer.readRenderTargetPixelsAsync(optics.result,0,0,w,h,sample)
    // Raw red-channel code values, before presentation sharpening. Ignore
    // the frame border. A difference over 18/255 from an adjacent
    // sample in the reference identifies a high-contrast edge.
    const bg=truth[0]
    for(let y=2;y<h-2;y++)for(let x=2;x<w-2;x++){
      const j=(y*w+x)*4
      const v=truth[j],diff=Math.abs(sample[j]-v)
      const wide=Math.max(Math.abs(truth[j-4]-v),Math.abs(truth[j+4]-v),Math.abs(truth[j-w*4]-v),Math.abs(truth[j+w*4]-v))
      if(wide>18){
        metrics.hits++
        metrics.edge+=diff
        metrics.mse+=diff*diff
      }else if(v===bg){
        metrics.outside+=diff
        if(diff>22)metrics.halo++
        if(diff>40)metrics.trails++
      }else{
        metrics.inner++
        metrics.inside+=diff
      }
    }
  }
  const m=metrics
  return {pixels:m.hits/N,mean:m.edge/m.hits,rms:Math.sqrt(m.mse/m.hits),
    interior:m.inside/m.inner,outside:m.outside/m.hits,halo:m.halo/N,trails:m.trails/N}
}
