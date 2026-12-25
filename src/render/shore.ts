import * as T from 'three'
import {bankStep,foreshore,type Foreshore} from '../world/littoral.ts'
import type {Assets} from '../world/assets.ts'
import type {Artwork} from '../world/art.ts'
import type {Climate} from './climate.ts'
import {clumps,undergrowth} from './flora.ts'
import atmosphere from './atmosphere.glsl?raw'
import stone from './shoreStone.glsl?raw'
import vertexShader from './shoreStone.vert.glsl?raw'

type Tile={data:Foreshore,meshes:T.Mesh[]}
const pebble=new T.DodecahedronGeometry(1,0)
function stones(data:Float32Array){
  const g=new T.InstancedBufferGeometry()
  g.setAttribute('position',pebble.getAttribute('position'))
  g.setAttribute('normal',pebble.getAttribute('normal'))
  g.setAttribute('pebble',new T.InstancedBufferAttribute(data,4))
  g.instanceCount=data.length/4
  return g
}

/** Only retain the handful of 96 m sections beside the drone. The
 * frame after crossing a tile needs to build at most one new row. */
export class Shore{
  readonly group=new T.Group()
  private plants:T.ShaderMaterial
  private stone:T.ShaderMaterial
  private tiles=new Map<number,Tile>()
  private lastX=Infinity
  private lastZ=Infinity
  version=0
  constructor(private assets:Assets,climate:Climate,art:Artwork){
    this.group.name='Gravel and sedges'
    this.plants=undergrowth(climate,art.plants).material
    this.stone=new T.ShaderMaterial({
      uniforms:{...climate.uniforms,uStone:{value:art.wall}},
      vertexShader,fragmentShader:atmosphere+stone,
    })
  }
  private make(i:number,j:number){
    const x=i*bankStep,z=j*bankStep
    const data=foreshore(this.assets.basins,this.assets.terrain,x,z)
    const meshes:T.Mesh[]=[]
    const add=(g:T.InstancedBufferGeometry,m:T.ShaderMaterial,arr:Float32Array)=>{
      let lo=1e6,hi=-1e6
      for(let k=1;k<arr.length;k+=4){
        lo=Math.min(lo,arr[k]);hi=Math.max(hi,arr[k])
      }
      g.boundingSphere=new T.Sphere(
        new T.Vector3(x+bankStep/2,(hi+lo)/2,z+bankStep/2),
        Math.hypot(.708*bankStep,(hi-lo)/2)+4,
      )
      const mesh=new T.Mesh(g,m)
      mesh.renderOrder=4
      mesh.castShadow=true
      meshes.push(mesh)
      this.group.add(mesh)
      this.version++
    }
    if(data.plants.length)add(clumps(data.plants),this.plants,data.plants)
    if(data.stones.length)add(stones(data.stones),this.stone,data.stones)
    return {data,meshes}
  }
  update(p:T.Vector3,alt:number){
    const x=Math.floor(p.x/bankStep),z=Math.floor(p.z/bankStep)
    const active=alt<207&&this.assets.basins.overlap(p.x,p.z,280)
    if(active&&x===this.lastX&&z===this.lastZ)return
    this.lastX=active?x:Infinity;this.lastZ=z
    if(!active&&!this.tiles.size)return
    const range=3
    for(const [id,tile] of this.tiles){
      const far=Math.max(Math.abs(tile.data.x/bankStep-x),Math.abs(tile.data.z/bankStep-z))>range
      if(!far&&active)continue
      for(const m of tile.meshes){
        m.geometry.dispose()
        this.group.remove(m)
        this.version++
      }
      this.tiles.delete(id)
    }
    if(!active)return
    for(let j=z-range;j<=z+range;j++)for(let i=x-range;i<=x+range;i++){
      const id=i+j*1024
      if(!this.tiles.has(id))this.tiles.set(id,this.make(i,j))
    }
  }
}
