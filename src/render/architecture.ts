import type {Transit} from '../world/transit.ts'
import * as T from 'three'
import {surfaceGeometry} from './geometry.ts'
import {CameraFaces} from './cameraFaces.ts'
import {primeDepth} from './shadows.ts'
import type {Relief} from '../world/geo.ts'
import type {Climate} from './climate.ts'
import {lettering} from './lettering.ts'
import {gpuSheet} from '../world/gpuSheets.ts'

import type {SiteLayer} from '../world/sites.ts'

export async function surfaceMaterial(climate:Climate,transit:Transit,material:T.ShaderMaterial,compressed=false){
  const draw=()=>lettering(transit.stops)
  const letters=await (compressed?gpuSheet('letters',false,4).catch(error=>{
    console.warn('Drawing city signs locally',String(error))
    return draw()
  }):draw())
  Object.assign(material.uniforms,climate.uniforms,{uLetters:{value:letters},uBoarding:{value:new Float32Array(10)}})
  return material
}

// Three additive distance bands. Major silhouettes, facade detailing, then
// nearby elements. Each band for each site is a single indexed draw.
type Layer={mesh:T.Mesh,prepass?:T.Mesh,lo:number,hi:number,range:number,x:number,z:number}
export class Architecture{
  readonly group=new T.Group()
  private layers:Layer[]=[]
  private clock=-1
  private faces=new CameraFaces()
  version=0
  static prepare(terrain:Relief,transit:Transit){
    const worker=new Worker(new URL('../world/architecture.worker.ts',import.meta.url),{type:'module'})
    return new Promise<SiteLayer[]>((resolve,reject)=>{
      worker.onmessage=e=>resolve(e.data)
      worker.onerror=e=>{
        worker.terminate()
        reject(new Error('Landmark preparation failed. '+e.message))
      }
      worker.postMessage({samples:terrain.samples,transit})
    })
  }
  constructor(readonly material:T.ShaderMaterial,layers:SiteLayer[]){
    this.group.name='Architecture'
    for(const {packet,compass,name,x,y,z,tier:i,height,range} of layers){
      const geom=surfaceGeometry(packet)
      const mesh=new T.Mesh(geom,this.material)
      mesh.name=name+['',' · detail',' · close'][i]
      mesh.userData.reflect=i===0
      mesh.userData.plan=i===0
      mesh.visible=false
      mesh.castShadow=true
      mesh.renderOrder=-2
      this.group.add(mesh)
      const colour=compass?this.faces.attach(mesh,compass):mesh
      const prepass=i===0||i===1&&height>=16?primeDepth(colour):undefined
      this.layers.push({mesh,prepass,lo:y,hi:y+height,range,x,z})
    }
  }
  update(camera:T.PerspectiveCamera,dt:number,scale=1){
    this.select(camera.position,dt,scale)
    this.faces.update(camera,this.version)
  }
  private select(pos:T.Vector3,dt:number,scale:number){
    this.clock-=dt
    if(this.clock>0)return
    this.clock=.085
    for(const {mesh,prepass,lo,hi,range,x,z} of this.layers){
      const d=Math.hypot(x-pos.x,z-pos.z,Math.max(0,lo-pos.y,pos.y-hi))
      const visible=d<range*(range>10000?1:scale)
      if(prepass)prepass.visible=mesh.userData.plan||d<192
      if(visible!==mesh.visible){mesh.visible=visible;this.version++}
    }
  }
}

