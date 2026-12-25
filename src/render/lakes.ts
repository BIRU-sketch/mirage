import * as T from 'three'
import {lakeGrid,waveGrid,waveRadius,distanceAt,type Basins} from '../world/basins.ts'
import type {Waterfowl} from './fowl.ts'
import type {LakeMirror} from './lakeMirror.ts'
import type {Climate} from './climate.ts'
import vertexShader from './lakes.vert.glsl?raw'
import atmosphere from './atmosphere.glsl?raw'
import gravity from './gravity.glsl?raw'
import waves from './waves.glsl?raw'
import water from './lakes.glsl?raw'

const colors=[
  [.108,.233,.194,1.086,.99,.837],
  [.275,.241,.156,1.24,1.03,.756],
  [.107,.242,.227,1.01,.963,.879],
]

export class Lakes{
  readonly group=new T.Group()
  readonly surfaces:T.Mesh[]=[]
  readonly patches:T.Mesh[]=[]
  private readonly patch=new T.Vector4(0,-1e6,0,waveRadius)
  constructor(readonly basins:Basins,climate:Climate,stones:T.Texture,readonly mirror:LakeMirror,wildlife:Waterfowl){
    this.group.name='Reservoirs'
    const small=waveGrid(),detail=new T.BufferGeometry()
    detail.setAttribute('position',new T.BufferAttribute(small.positions,3))
    detail.setIndex(new T.BufferAttribute(small.indices,1))
    for(const b of basins.all){
      const grid=lakeGrid(b)
      const g=new T.BufferGeometry()
      g.setAttribute('position',new T.BufferAttribute(grid.positions,3))
      g.setIndex(new T.BufferAttribute(grid.indices,1))
      const edge=new T.DataTexture(b.distance,b.width,b.height,T.RedFormat)
      edge.minFilter=edge.magFilter=T.LinearFilter
      edge.needsUpdate=true
      const rgb=colors[b.kind]
      const material=new T.ShaderMaterial({
        uniforms:{uPatchCenter:{value:this.patch},uLocalGrid:{value:0},...climate.uniforms,...mirror.uniforms,...wildlife.wakes,uEdge:{value:edge},uStones:{value:stones},
          uSuspension:{value:new T.Vector3(...rgb.slice(0,3))},
          uAlluvium:{value:new T.Vector3(...rgb.slice(3))},
          uRegion:{value:new T.Vector4(b.x,b.z,1/(b.right-b.x),1/(b.bottom-b.z))},
        },
        vertexShader:gravity+vertexShader,fragmentShader:atmosphere+gravity+waves+water,
      })
      const mesh=new T.Mesh(g,material)
      // At long range two surfaces can occupy the same 24-bit depth
      // value. Resolve ties with the water, including in Direct mode.
      mesh.renderOrder=11
      this.surfaces.push(mesh)
      const surface=new T.Mesh(detail,new T.ShaderMaterial({
        uniforms:{...material.uniforms,uLocalGrid:{value:1}},
        vertexShader:material.vertexShader,fragmentShader:material.fragmentShader,
      }))
      surface.name='Wind waves'
      surface.frustumCulled=false
      surface.visible=false
      surface.renderOrder=10
      this.patches.push(surface)
      this.group.add(mesh,surface)
    }
  }
  update(p:T.Vector3){
    this.patch.y=-1e6
    for(let i=0;i<this.patches.length;i++){
      const b=this.basins.all[i],dy=p.y-b.y
      const near=dy>=-.08&&dy<62&&distanceAt(b,p.x,p.z)>-waveRadius
      this.patches[i].visible=near
      if(near)this.patch.set(Math.round(p.x),b.y,Math.round(p.z),waveRadius)
    }
  }
}
