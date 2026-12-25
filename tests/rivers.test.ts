import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {gunzipSync} from 'node:zlib'
import {readFileSync} from 'node:fs'
import {layer} from '../scripts/world/layer.mjs'
import {Relief} from '../src/world/geo.ts'
import {Network} from '../src/world/network.ts'
import {riverMesh,floodplain,waterProfile} from '../src/world/rivers.ts'
import {Clipmap} from '../src/render/clipmap.ts'

function load(name:string){
  const b=gunzipSync(readFileSync(layer(name+'.bin.gz')))
  return b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength)
}
const net=new Network(load('streets')),relief=new Relief(load('relief'))

test('Adaptive river triangles have upward winding and share every internal edge',()=>{
  for(const [x,z] of [[-128,-3584],[2048,-4352],[-1920,-3968],[384,-7680]]){
    const {vertices:v,indices,regions}=riverMesh(net,relief,x,z)
    if(!indices.length)continue
    const edges=new Set<number>(),n=v.length/7
    let area=0
    function edge(a:number,b:number){
      if(!edges.delete(b*n+a)){
        const k=a*n+b
        assert.ok(!edges.has(k))
        edges.add(k)
      }
    }
    for(let j=0;j<indices.length;j+=3){
      const a=indices[j],b=indices[j+1],c=indices[j+2]
      const u=a*7,t=b*7,w=c*7
      const face=(v[t+2]-v[u+2])*(v[w]-v[u])-(v[t]-v[u])*(v[w+2]-v[u+2])
      assert.ok(face>0,'Invisible back-facing ground triangle')
      area+=face*.5
      edge(a,b);edge(b,c);edge(c,a)
    }
    assert.equal(area,(floodplain*2)**2)
    for(const k of edges){
      const a=Math.floor(k/n)*7,b=(k%n)*7
      assert.ok((v[a]===v[b]&&Math.abs(v[a]-x)===floodplain)||
        (v[a+2]===v[b+2]&&Math.abs(v[a+2]-z)===floodplain),'Unpaired internal edge')
    }
    assert.equal(regions.at(-2)!+regions.at(-1)!,indices.length)
    for(let i=0;i<v.length;i+=7){
      assert.ok(Math.abs(relief.at(v[i],v[i+2])-v[i+1])<.00008)
      assert.ok(v[i+6]<=0)
      if(v[i+5]>4)assert.equal(Math.abs(v[i+6]),0)
    }
  }
  assert.ok(waterProfile(0,-3600,4.5).width<waterProfile(3000,-1000,4.5).width)
})
test('The near clipmap exchanges only the terrain square covered by a complete riverbed',()=>{
  const cam=new T.PerspectiveCamera(88,1,.2,90000)
  cam.rotation.set(-Math.PI*.5,0,0)
  const c=new Clipmap(),p=c.attributes.position
  for(const [x,z,r] of [[0,0,384],[0,0,384],[128,0,384],[128,128,384],[0,0,0]]){
    cam.position.set(x+15,1260,z+16)
    cam.updateMatrixWorld()
    c.replace(x,z,r)
    c.select(cam)
    const check=(ox:number,oz:number)=>{
      let faceCount=0
      for(let j=0;j<c.drawRange.count;j+=6){
        const id=c.index!.getX(j)
        if(p.getY(id)!==32)continue
        const a=ox+32*p.getX(id),b=oz+32*p.getZ(id)
        if(Math.abs(a+16-x)<384&&Math.abs(b+16-z)<384)faceCount++
      }
      assert.equal(faceCount,r?0:576)
    }
    check(x,z+32)
    cam.position.x+=2
    cam.updateMatrixWorld()
    c.select(cam)
    check(x+32,z+32)
  }
})

import {grove,herbs,roots,plantCode} from '../src/world/flora.ts'
import {shorePoint,railOpenings,walkStops} from '../src/world/promenade.ts'

test('Bank planting and floor queries use the render triangles on both sides of the surface',()=>{
  const data=new Uint32Array(load('banks'))
  assert.equal(data[0],12801)
  assert.equal(data[12800],data.length)
  let herbsCount=0,treesCount=0
  for(let i=0;i<12800;i++){
    assert.ok(data[i]<=data[i+1])
    for(const plant of grove(data,i)){
      const kind=(plant>>>24)&7
      assert.ok(plant>>>27)
      if(kind>=4)herbsCount++
      else treesCount++
    }
  }
  assert.ok(herbsCount>200000&&treesCount>65000)
  assert.equal(plantCode(-.125,-512.25,2,5),plantCode(511.875,511.75,2,5))
  const m=riverMesh(net,relief,-128,-3584)
  assert.equal(roots(m,-800,-3871),undefined)
  const plants=herbs(m,data)
  assert.ok(plants.length>50)
  for(let i=0;i<plants.length;i+=4){
    const anchor=roots(m,plants[i],plants[i+2])
    assert.ok(anchor!==undefined&&Math.abs(anchor-plants[i+1]-.09)<.01)
  }
  for(let d=370;d<=760;d+=3.17){
    const [x,z]=shorePoint(d,0)
    const level=roots(m,x,z)!
    assert.ok(relief.at(x,z)-level>2&&relief.at(x,z)-level<3.4)
    const [a,b]=shorePoint(d,-7.71)
    assert.ok(Math.abs(roots(m,a,b)!-relief.at(a,b))<.1)
  }
})
test('The promenade follows the mapped Bantyiketu and leaves crossings open',()=>{
  for(const [a,b] of railOpenings){
    assert.equal(walkStops.indexOf(b),walkStops.indexOf(a)+1)
  }
  for(const d of walkStops){
    const [x,z]=shorePoint(d,0)
    const r=net.closest(x,z,5,8,8)
    assert.ok(r&&Math.hypot(x-r.x,z-r.z)<.035)
  }
})
