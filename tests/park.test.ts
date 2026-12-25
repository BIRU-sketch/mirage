import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {Relief} from '../src/world/geo.ts'
import {grade,parkZ} from '../src/world/gardens.ts'
import {friendship,parkTrees} from '../src/world/design/friendship.ts'
import {Fabric} from '../src/world/design/fabric.ts'

// Downward raycast against the actual upstairs slabs, pots, roofs and
// paths. The design's own height estimates are deliberately excluded.
function beneath(x:number,z:number,terrain:Relief,layers:Fabric[]){
  let top=terrain.at(x,z),type=-1
  for(const {data:v,indices:a} of layers){
    for(let i=0;i<a.length;i+=3){
      const j=12*a[i],k=12*a[i+1],l=12*a[i+2]
      const u=v[k]-v[j],r=v[k+2]-v[j+2],h=v[l]-v[j],g=v[l+2]-v[j+2]
      const det=r*h-u*g
      if(det<=1e-5)continue
      const dx=x-v[j],dz=z-v[j+2]
      const p=(dz*h-dx*g)/det,q=(r*dx-u*dz)/det
      if(p<0||q<0||p+q>1)continue
      const y=v[j+1]+(v[k+1]-v[j+1])*p+(v[l+1]-v[j+1])*q
      if(y>top){top=y;type=v[j+8]}
    }
  }
  return {top,type}
}

test('Friendship Park roots meet soil and are clear of paths and pavilion roofs',()=>{
  const buf=gunzipSync(readFileSync('public/world/relief.bin.gz'))
  const terrain=new Relief(buf.buffer.slice(buf.byteOffset,buf.byteOffset+buf.byteLength))
  grade(terrain)
  const m=new Fabric(),t=new Fabric(),f=new Fabric()
  friendship(terrain)(m,t,f)
  const trees=parkTrees(terrain)
  assert.ok(trees.length/4>185)
  for(let i=0;i<trees.length;i+=4){
    const [x,y,z,n]=trees.slice(i,i+4)
    const {top,type}=beneath(x,z,terrain,[m,t,f])
    assert.ok(type===-1||type===4)
    assert.ok(Math.abs(y-top)<.041,'level at '+x+','+z)
    for(let j=0;j<i;j+=4)assert.ok(Math.hypot(x-trees[j],z-trees[j+2])>=2.18)
    const v=z-parkZ,side=Math.sign(v)
    const a=side*.53,dx=(x+149)*Math.cos(a)+(v-side*92)*Math.sin(a)
    const dz=(v-side*92)*Math.cos(a)-(x+149)*Math.sin(a)
    const roof=Math.hypot(Math.max(0,Math.abs(dx)-16),Math.max(0,Math.abs(dz)-9.5))
    assert.ok(roof>=(n>>2)*.19)
  }
})
