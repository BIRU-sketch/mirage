import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import * as T from 'three'
import {Relief,radians} from '../src/world/geo.ts'
import {grade} from '../src/world/gardens.ts'
import {Network,keyAt} from '../src/world/network.ts'
import {streets} from '../src/world/streets.ts'
import {Clipmap} from '../src/render/clipmap.ts'
import {Skyline} from '../src/render/skyline.ts'

const read=(name:string)=>{
  const data=gunzipSync(readFileSync('public/world/'+name+'.bin.gz'))
  return data.buffer.slice(data.byteOffset,data.byteOffset+data.byteLength)
}
const height=new Relief(read('relief'))
grade(height)
const mirror=(value:number)=>1536-Math.abs(((value%3072)+3072)%3072-1536)
test('Visible terrain vertices survive clipping at extreme flight angles, altitudes and boundaries',()=>{
  const geometry=new Clipmap()
  const count=geometry.index!.count
  const original=geometry.index!.array.slice()
  const p=geometry.attributes.position
  const c=new T.PerspectiveCamera(59,16/9,.2,90000)
  const frustum=new T.Frustum(),tmp=new T.Vector3()
  let checked=0
  for(const [x,z,y,heading,pitch,angle] of [
    [-187,-3610,310,-72,-11,59],[-20480,-20480,425,234,-3,78],[20480,20480,523,130,-2,86],
    [0,0,166,0,80,69],[66,-4622,550,-18,-89,41],[91,-1920,9430,179,-88,65],
    [-16249,18000,1667,-76,-10,27],[18723,-19662,2050,-160,-38,83],
  ]){
    c.fov=angle
    c.position.set(x,y,z);c.rotation.set(pitch*radians,-heading*radians,0,'YXZ')
    c.updateMatrixWorld();c.updateProjectionMatrix()
    geometry.select(c)
    const drawn=geometry.drawRange.count
    assert.ok(drawn>0&&drawn<count)
    let end=0
    for(const batch of geometry.groups){
      assert.equal(batch.start,end)
      end+=batch.count
      // Only the 32 m core can approach the soil and lamp ranges.
      const indices=geometry.index!.array
      for(let j=batch.start;j<end;j+=3){
        const level=p.getY(indices[j])
        assert.equal(batch.materialIndex,level>32||y>2510?1:0)
      }
    }
    assert.equal(end,drawn)
    const visible=new Set(geometry.index!.array.subarray(0,drawn))
    frustum.setFromProjectionMatrix(new T.Matrix4().multiplyMatrices(c.projectionMatrix,c.matrixWorldInverse))
    const cx=Math.round(x/32)*32,cz=Math.round(z/32)*32
    for(let i=0;i<original.length;i+=4){
      const id=original[i]
      const a=cx+p.getX(id)*p.getY(id),b=cz+p.getZ(id)*p.getY(id)
      const h=height.samples[mirror(b/32+768)*1537+mirror(a/32+768)]
      if(!frustum.containsPoint(tmp.set(a,h,b)))continue
      checked++
      assert.ok(visible.has(id),'Missing visible terrain vertex '+id)
    }
  }
  assert.ok(checked>35000)
})

test('Crossing the high-altitude material band reselects rings without opening seams',()=>{
  const g=new Clipmap()
  const c=new T.PerspectiveCamera(58,16/9,.2,90000)
  c.rotation.x=-Math.PI/2
  const sample=(y:number)=>{
    c.position.y=y
    c.updateMatrixWorld()
    g.select(c)
    return g.groups.map(b=>b.materialIndex)
  }
  assert.deepEqual(sample(2509),[0,1])
  assert.deepEqual(sample(2511),[1])
  assert.deepEqual(sample(2509),[0,1])
  g.replace(0,0,768)
  assert.deepEqual(sample(2498),[0,1])
  assert.equal(g.groups[0].count,(80*80-48*48)*6)
  assert.equal(g.groups.at(-1)!.start+g.groups.at(-1)!.count,g.drawRange.count)
})

test('Distant buildings rotate into view and retire exactly when local models take over',()=>{
  const make=(id:number,x:number,z:number)=>({id,counts:[1,1,1,1],data:new Float32Array([x,177,z,50,32,18,1,0,4,2,5,16])})
  const front=keyAt(0,-4200),back=keyAt(0,4210)
  const skyline=new Skyline([make(front,0,-4200),make(back,0,4210)],new T.ShaderMaterial())
  const c=new T.PerspectiveCamera(61,1.6,.2,90000)
  c.position.y=255;c.updateMatrixWorld()
  skyline.enable(front,true);skyline.enable(back,true)
  skyline.update(c)
  const geom=skyline.mesh.geometry
  assert.equal(geom.instanceCount,1)
  assert.equal(geom.attributes.center.getZ(0),-4200)
  c.rotation.y=Math.PI
  c.updateMatrixWorld()
  skyline.update(c)
  assert.equal(geom.instanceCount,1)
  assert.equal(geom.attributes.center.getZ(0),4210)
  skyline.enable(back,false)
  skyline.update(c)
  assert.equal(skyline.mesh.visible,false)
  skyline.enable(back,true);skyline.update(c)
  assert.equal(skyline.mesh.visible,true)
})

test('Road LOD ranges remain disjoint, bounded and use the same vertex data',()=>{
  const net=new Network(read('streets'))
  for(const [x,z] of [[-743,-3430],[74,-3361],[-838,-6174],[4134,-67]]){
    const {surface,ranges}=streets(net,keyAt(x,z),height)
    assert.ok(ranges[0]>=ranges[1]&&ranges[1]>=ranges[2])
    assert.equal(ranges.reduce((s,n)=>s+n,0),surface.indices.length)
    assert.ok(ranges.every(n=>n%6===0))
    assert.ok(surface.indices.every(i=>i>=0&&i<surface.data.length/12))
  }
})


import {cluster} from '../src/world/clusters.ts'
import {Geometry,bounded} from '../src/world/mesh.ts'
import {DetailGroups} from '../src/render/detail.ts'
import {surfaceGeometry} from '../src/render/geometry.ts'

test('Spatial patches keep every triangle and restore geometry on turnaround',()=>{
  const model=new Geometry()
  for(let z=-450;z<=450;z+=18){
    model.box(z*.027,11,z,6,5,1.4,[1,0x775544,1,0])
  }
  const packet=model.packet()
  const original=packet.indices.slice()
  const tri=(data:Uint16Array|Uint32Array)=>Array.from({length:data.length/3},(_,i)=>
    data[i*3]+','+data[i*3+1]+','+data[i*3+2]).sort()
  cluster(packet,36)
  assert.deepEqual(tri(original),tri(packet.indices))
  const geometry=surfaceGeometry(packet)
  const mesh=new T.Mesh(geometry)
  const stream=new DetailGroups()
  stream.connect(mesh,packet)
  const c=new T.PerspectiveCamera(60,1.6,.2,90000)
  c.position.y=13
  const look=(angle:number)=>{
    c.rotation.y=angle
    c.updateMatrixWorld()
    stream.update(c,550)
    return geometry.index!.array.slice(0,geometry.drawRange.count)
  }
  const forward=look(0),back=look(Math.PI),again=look(0)
  assert.ok(forward.length<original.length&&forward.length>0)
  assert.deepEqual(forward,again)
  const stored=new Set([...forward,...back])
  assert.ok(original.every(k=>stored.has(k)))
  assert.ok(forward.every(i=>packet.data[i*12+2]<155))
  assert.ok(back.every(i=>packet.data[i*12+2]>-155))
  geometry.dispose()
  look(Math.PI)
  assert.deepEqual(geometry.index!.array.slice(0,geometry.drawRange.count),again)
})


test('Transferred bounds contain every packed vertex including off-axis spans',()=>{
  const model=new Geometry()
  assert.equal(bounded(model.packet()).sphere,undefined)
  for(let i=0;i<220;i++){
    model.box(-14232.7+Math.sin(i)*113,-5+i*.456,-8701.77+Math.cos(i)*182,1+i%42,6+i%18,2+i%25,[1,0,0,0],i*.188)
  }
  const packed=bounded(model.packet())
  const g=surfaceGeometry(packed)
  const c=g.boundingSphere!.clone()
  assert.ok(c&&Number.isFinite(c.radius))
  const p=new T.Vector3()
  for(let i=0;i<packed.data.length;i+=12)assert.ok(c.containsPoint(p.fromArray(packed.data,i)))
  g.computeBoundingSphere()
  assert.ok(Math.abs(c.radius-g.boundingSphere!.radius-.03)<.0001)
  g.dispose()
})
