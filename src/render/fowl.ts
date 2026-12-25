import * as T from 'three'
import {waveHeight,type Basins} from '../world/basins.ts'
import {families,emptyFlight,orbit,type Flight} from '../world/fowl.ts'
import {goose} from '../world/design/goose.ts'
import type {Climate} from './climate.ts'
import {surfaceGeometry} from './geometry.ts'
import vertexShader from './fowl.vert.glsl?raw'
import atmosphere from './atmosphere.glsl?raw'
import surface from './fowl.glsl?raw'

class Flock{
  mesh:T.Mesh<T.InstancedBufferGeometry,T.ShaderMaterial>
  count=0
  private buffer=new T.InstancedInterleavedBuffer(new Float32Array(8*80),8).setUsage(T.DynamicDrawUsage)
  constructor(climate:Climate,air:boolean,fine:boolean){
    const g=new T.InstancedBufferGeometry()
    const parts=surfaceGeometry(goose(air,fine))
    g.setIndex(parts.index)
    for(const [key,a] of Object.entries(parts.attributes))g.setAttribute(key,a)
    g.setAttribute('origin',new T.InterleavedBufferAttribute(this.buffer,4,0))
    g.setAttribute('pose',new T.InterleavedBufferAttribute(this.buffer,4,4))
    g.instanceCount=0
    const m=new T.ShaderMaterial({
      uniforms:climate.uniforms,
      side:T.DoubleSide,vertexShader,fragmentShader:atmosphere+surface,
      defines:air?{}:{WADING:1},
    })
    this.mesh=new T.Mesh(g,m)
    this.mesh.visible=false
    this.mesh.frustumCulled=false
    this.mesh.renderOrder=5
    this.mesh.userData.movingShadow=true
  }
  add(state:Flight){
    const a=this.buffer.array,i=this.count++*8
    a[i]=state.x;a[i+1]=state.y;a[i+2]=state.z;a[i+3]=state.yaw
    a[i+4]=state.bank;a[i+5]=state.seed;a[i+6]=state.cruise;a[i+7]=.872+.182*state.seed
  }
  finish(){
    this.mesh.visible=this.count>0
    this.mesh.geometry.instanceCount=this.count
    if(this.count){
      this.buffer.clearUpdateRanges()
      this.buffer.addUpdateRange(0,this.count*8)
      this.buffer.needsUpdate=true
    }
  }
}

export class Waterfowl{
  readonly group=new T.Group()
  private batches:Flock[]
  private path=emptyFlight()
  readonly families
  count=0
  readonly wakes={
    uWake:{value:new Float32Array(8*4)},uWakeCount:{value:0},
    uRippleArea:{value:new T.Vector4()},
  }
  constructor(private basins:Basins,private climate:Climate){
    this.families=families(basins)
    this.group.name='Blue-winged geese'
    this.batches=[new Flock(climate,false,true),new Flock(climate,false,false),
      new Flock(climate,true,true),new Flock(climate,true,false)]
    for(const batch of this.batches)this.group.add(batch.mesh)
  }
  update(p:T.Vector3,population:number,detail:number){
    this.count=0
    const {uWake,uWakeCount,uRippleArea}=this.wakes
    uWakeCount.value=0
    let left=1e6,top=1e6,right=-1e6,bottom=-1e6
    for(const b of this.batches)b.count=0
    if(population>.01&&this.basins.overlap(p.x,p.z,390)){
      for(const group of this.families){
        const dist=group.air?260+159*detail:96+96*detail
        const dy=group.y-p.y
        if(Math.abs(dy)>dist||Math.abs(group.x-p.x)>group.r+dist+16||Math.abs(group.z-p.z)>group.r+dist+16)continue
        for(let i=0;i<group.count;i++){
          const s=orbit(group,i,this.climate.elapsed,this.path)
          const range=(s.x-p.x)**2+(s.z-p.z)**2+(s.y-p.y)**2
          if(range>dist*dist)continue
          const batch=(group.air?2:0)+(range>(30+16*detail)**2?1:0)
          if(!group.air&&range<48**2){
            const {uRain,uCloud}=this.climate.uniforms
            s.y+=waveHeight(s.x,s.z,p,this.climate.elapsed,uCloud.value,uRain.value)
          }
          this.batches[batch].add(s)
          if(!group.air&&range<46**2&&uWakeCount.value<8){
            const n=uWakeCount.value++*4,a=uWake.value
            a[n]=s.x;a[n+1]=s.z;a[n+2]=Math.cos(s.yaw);a[n+3]=Math.sin(s.yaw)
            left=Math.min(left,s.x);right=Math.max(right,s.x)
            top=Math.min(top,s.z);bottom=Math.max(bottom,s.z)
          }
          this.count++
        }
      }
    }
    uRippleArea.value.set(left-3,top-3,right+3,bottom+3)
    for(const batch of this.batches)batch.finish()
  }
}
