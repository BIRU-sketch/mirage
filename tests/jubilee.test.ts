import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {Relief} from '../src/world/geo.ts'
import {grade} from '../src/world/gardens.ts'
import {Fabric,stone} from '../src/world/design/fabric.ts'
import {palace} from '../src/world/design/jubilee.ts'
import {imperialGarden} from '../src/world/design/imperialGarden.ts'
import {onSite,clearPalace,plinth,pools,palaceWalks,gardenRise,publicVisit,palaceFloor} from '../src/world/jubilee.ts'
import {replaced} from '../src/world/parcels.ts'
import {Way,positionAlong} from '../src/world/network.ts'
import {routeFromPoints} from '../src/world/movement.ts'

const bytes=gunzipSync(readFileSync('public/world/relief.bin.gz'))
const h=new Relief(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength))
const avenue=h.at(393,-4004)
grade(h)
const a=onSite(1,0),o=onSite(0,0),c=a[0]-o[0],s=a[1]-o[1]
test('Palace axis, forecourt and stepping pools follow the western slope',()=>{
  assert.ok(c>0&&s<-.99)
  for(const u of [-25.74,25.74]){
    const rise=plinth-h.at(...onSite(u,24))
    assert.ok(rise>1.04&&rise<2)
  }
  assert.ok(h.at(...onSite(42,-56))<plinth-6.7)
  assert.equal(avenue,h.at(393,-4004))
  for(const p of pools)assert.equal(palaceFloor(...onSite(p.u,p.v),h),p.y+.09)
  assert.equal(palaceFloor(...onSite(28,57),h),h.at(...onSite(28,57))+.557)
  assert.equal(palaceFloor(...onSite(-25.74,17),h),plinth+.273)
  assert.equal(palaceFloor(360,-3840,h),-Infinity)
  for(const {u,v,w,d,y} of pools)for(const sign of [-1,1])for(const edge of [-1,1]){
    const delta=y-h.at(...onSite(u+w*.5*sign,v+d*.5*edge))
    assert.ok(delta>.3&&delta<1.4)
  }
  for(const [x,z] of [[35,-4044],[78,-4068],[115.06,-4010.97],[94.34,-4005.69],[109.16,-4054.16],[36.31,-3954.25]]){
    assert.ok(replaced(x,z),[x,z].join(','))
    assert.ok(clearPalace(x,z),[x,z].join(','))
  }
  assert.ok(!replaced(-5,-3994))
  assert.ok(!clearPalace(308,-4020))
})
test('Palace visitors clear pool rims and the two entrance stairs',()=>{
  for(const path of palaceWalks){
    const route=routeFromPoints(path,Way.Path)
    for(let j=0;j<=route.length;j+=.19)for(const side of [-.376,0,.376]){
      const {x,z}=positionAlong(route,j,side)
      const u=(x-o[0])*c+(z-o[1])*s,v=(z-o[1])*c-(x-o[0])*s
      assert.ok(v>23.56)
      assert.ok(gardenRise(x,z)<.216)
      for(const p of pools){
        const dx=Math.abs(u-p.u)-p.w*.5,dz=Math.abs(v-p.v)-p.d*.5
        assert.ok(Math.max(dx,dz)>.73,[u,v,p.v].join(','))
      }
    }
  }
  assert.ok(publicVisit(9.43))
  assert.ok(!publicVisit(3.33))
})
test('Garden root coordinates follow copies, rotations and scale with the draft',()=>{
  const src=new Fabric(),dst=new Fabric()
  src.tree(1,3,-2,12,3)
  src.box(2,0,1,4,3,2,stone(0xffffff))
  dst.tree(0,0,0,7,1)
  dst.copy(src,10,2,-1,Math.PI/2,1.5)
  assert.deepEqual([...dst.planting()!],[0,0,0,57,13,6.5,.5,147])
  assert.deepEqual([...src.planting()!],[1,3,-2,99])
})
test('Palace and grounds have bounded tiers and twenty instanced date palms',()=>{
  let palms=0
  for(const draw of [palace(h),imperialGarden(h)]){
    const layers:[Fabric,Fabric,Fabric]=[new Fabric(),new Fabric(),new Fabric()]
    draw(...layers)
    for(const [i,f] of layers.entries()){
      assert.ok(f.data.every(Number.isFinite))
      assert.ok(f.indices.length/3<(i===0?1500:15000))
      assert.ok(f.indices.every(k=>k>=0&&k*12<f.data.length))
      palms+=f.roots?.filter(r=>r.kind===3).length??0
    }
  }
  assert.equal(palms,20)
})
