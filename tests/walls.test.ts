import test from 'node:test'
import assert from 'node:assert/strict'
import {InstancedBufferGeometry} from 'three'
import {walls} from '../src/render/geometry.ts'

// Project the visible CPU prototype faces using the same half-turn as
// the shader. A camera inside a wall pair can see neither outward face.
function visible(view:boolean,x:number,z:number){
  const model=new InstancedBufferGeometry()
  walls(model,view)
  const {position:p,normal:n,uv}=model.attributes
  const triangles:string[]=[]
  const ids=model.getIndex()!.array
  assert.equal(ids.length,3*(view?9:14))
  for(let i=0;i<ids.length;i+=3){
    const j=ids[i]
    const dot=x*n.getX(j)+z*n.getZ(j)
    const turn=uv.getY(j)<0&&dot<0?-1:1
    if(n.getY(j)===0&&turn*dot<=.5)continue
    const face=[]
    for(const k of ids.slice(i,i+3)){
      face.push([p.getX(k)*turn,p.getY(k),p.getZ(k)*turn,n.getX(k)*turn,n.getY(k),n.getZ(k)*turn,uv.getX(k)])
    }
    triangles.push(JSON.stringify(face))
  }
  return triangles.sort()
}

test('nine-triangle low-detail shells preserve all visible faces and UV windings',()=>{
  for(const x of [-4,-.5,-.01,0,.5,2])for(const z of [-4,-.5,-.01,0,.5,2])
    assert.deepEqual(visible(true,x,z),visible(false,x,z))
})
