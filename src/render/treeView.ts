import * as T from 'three'
import {specimen,type TreeKind} from '../world/design/canopy.ts'
import {primeDepth} from './shadows.ts'
import {surfaceGeometry} from './geometry.ts'
import type {Climate} from './climate.ts'
import atmosphere from './atmosphere.glsl?raw'
import trunk from './canopy.glsl?raw'
import vertexShader from './canopy.vert.glsl?raw'

type Tile={x:number,z:number,mesh:T.Mesh<T.InstancedBufferGeometry>}

// The distant vegetation shader in groves.vert.glsl uses these same limits.
export function branchLevel(height:number,d2:number,scale:number){
  if(d2>=Math.min(74,Math.max(28,5.1*height))**2*scale*scale)return 0
  return d2<Math.min(26,Math.max(11,height*1.71))**2*scale*scale?2:1
}

class TreeBatch {
  readonly mesh:T.Mesh<T.InstancedBufferGeometry,T.ShaderMaterial>
  readonly instance:T.InstancedBufferAttribute
  count=0
  constructor(kind:TreeKind,fine:boolean,mat:T.ShaderMaterial){
    const base=surfaceGeometry(specimen(kind,fine))
    const geometry=new T.InstancedBufferGeometry()
    geometry.setIndex(base.index)
    for(const key in base.attributes)geometry.setAttribute(key,base.attributes[key])
    // A full density 8 m lattice contributes at most 760 trees to the
    // largest radius. Keep extra space for the denser hand-planted gardens.
    this.instance=new T.InstancedBufferAttribute(new Float32Array((fine?384:1536)*4),4)
    this.instance.setUsage(T.DynamicDrawUsage)
    geometry.setAttribute('tree',this.instance)
    geometry.instanceCount=0
    const mesh=this.mesh=new T.Mesh(geometry,mat)
    mesh.name=(fine?'Near boughs ':'Crown ')+['Eucalyptus','Fig','Jacaranda','Date palm'][kind]
    mesh.frustumCulled=false
    mesh.castShadow=true
    mesh.visible=false
    mesh.renderOrder=1
    // Alpha testing runs once, before lighting. Both draws must share the
    // same world-space visibility decision, including off-centre tiles.
    const depth=primeDepth(mesh)
    depth.renderOrder=0
    depth.frustumCulled=false
    depth.name='Leaf coverage'
  }
  add(x:number,y:number,z:number,code:number){
    this.instance.setXYZW(this.count++,x,y,z,code)
  }
  upload(){
    this.mesh.geometry.instanceCount=this.count
    this.mesh.visible=this.count>0
    if(this.count){
      this.instance.clearUpdateRanges()
      this.instance.addUpdateRange(0,this.count*4)
      this.instance.needsUpdate=true
      this.count=0
    }
  }
}

export class TreeView{
  readonly eye={value:new T.Vector4(0,-1e6,0,0)}
  readonly group=new T.Group()
  private batches:TreeBatch[]=[]
  private enabled=true
  constructor(climate:Climate,sprays:T.Texture,cortex:T.Texture){
    const mat=new T.ShaderMaterial({
      uniforms:{...climate.uniforms,uSprays:{value:sprays},uCortex:{value:cortex}},
      vertexShader,fragmentShader:atmosphere+trunk,side:T.DoubleSide,
      depthWrite:false,depthFunc:T.EqualDepth,
    })
    mat.userData.shadowFragment='#define TREE_DEPTH\n'+trunk
    for(let j=0;j<8;j++){
      const batch=new TreeBatch((j%4) as TreeKind,j>=4,mat)
      this.group.add(batch.mesh)
      this.batches.push(batch)
    }
    this.group.name='Branch models'
  }
  select(tiles:Iterable<Tile>,p:T.Vector3,alt:number,scale:number,refresh:boolean){
    const e=this.eye.value
    if(!this.enabled||alt>179)scale=0
    if(!refresh&&e.w===scale&&(!scale||(p.x-e.x)**2+(p.y-e.y)**2+(p.z-e.z)**2<1.6))return
    if(!scale&&e.w===0)return
    e.set(p.x,p.y,p.z,scale)
    if(scale)for(const g of tiles){
      const mesh=g.mesh
      // Hand-planted tiles have their own origin, all other tiles are 512 m cells.
      if(!mesh.visible||Math.abs(g.x-p.x)>396||Math.abs(g.z-p.z)>396)continue
      const data=mesh.geometry.getAttribute('tree').array
      const count=mesh.geometry.instanceCount
      for(let j=0;j<count*4;j+=4){
        const x=data[j],dx=x-e.x
        if(Math.abs(dx)>106)continue
        const z=data[j+2],dz=z-e.z
        if(Math.abs(dz)>106)continue
        const code=Math.floor(data[j+3]),h=(code>>2)*.5,y=data[j+1]
        const dy=y+h*.49-e.y
        const level=branchLevel(h,dx*dx+dy*dy+dz*dz,scale)
        if(level)this.batches[(level-1)*4+(code&3)].add(x,y,z,code)
      }
    }
    for(const batch of this.batches)batch.upload()
  }
}
