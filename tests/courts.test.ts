import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {layer} from '../scripts/world/layer.mjs'
import {benches,planted,seatUse,Courts,halfDepth,moduleWidth,parking,places,shadePlants,spot,type Row} from '../src/world/courts.ts'
import {Network,keyAt} from '../src/world/network.ts'
import {Relief,inside} from '../src/world/geo.ts'
import {forecourt,apron} from '../src/world/design/courts.ts'
import {Fabric} from '../src/world/design/fabric.ts'

function binary(name:string){
  const b=gunzipSync(readFileSync(layer(name+'.bin.gz')))
  return b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength) as ArrayBuffer
}
const layout=new Courts(binary('courts'))
const terrain=new Relief(binary('relief'))
const rows=Array.from({length:6400},(_,i)=>layout.rows(i)).flat()
function overlap(a:Row,b:Row){
  const x=b.x-a.x,z=b.z-a.z
  const w=(a.count*moduleWidth-.21)*.5,h=halfDepth(a.type)-.1
  const u=(b.count*moduleWidth-.21)*.5,v=halfDepth(b.type)-.1
  const c=Math.abs(a.c*b.c+a.s*b.s),s=Math.abs(a.c*b.s-a.s*b.c)
  return Math.abs(x*a.c+z*a.s)<w+u*c+v*s&&Math.abs(z*a.c-x*a.s)<h+v*c+u*s&&
    Math.abs(x*b.c+z*b.s)<u+w*c+h*s&&Math.abs(z*b.c-x*b.s)<v+h*c+w*s
}
test('Street gardens and parking strips exclude one another across tile boundaries',()=>{
  assert.ok(rows.length>11000)
  const count=[0,0,0,0]
  const seen=new Set<string>()
  for(let id=0;id<6400;id++)for(const r of layout.rows(id)){
    count[r.type]++
    assert.equal(keyAt(r.x,r.z),id)
    const point=r.x+','+r.z
    assert.ok(!seen.has(point))
    seen.add(point)
  }
  assert.ok(count.every(n=>n>100))
  const sorted=rows.slice().sort((a,b)=>a.x-b.x)
  const reach=(r:Row)=>.5*r.count*moduleWidth+halfDepth(r.type)
  const max=sorted.reduce((a,b)=>Math.max(a,reach(b)),0)
  for(let i=0;i<sorted.length;i++){
    const a=sorted[i],r=reach(a)
    for(let j=i+1;j<sorted.length&&sorted[j].x-a.x<=r+max;j++){
      const b=sorted[j]
      if(Math.abs(a.z-b.z)>r+reach(b))continue
      assert.ok(!overlap(a,b),JSON.stringify([a,b]))
    }
  }
})
test('Forecourt parking, garden trees and seats clear drivable lanes and remain on grade',()=>{
  const roads=new Network(binary('streets'))
  let bays=0,gardens=0
  for(const row of rows){
    const h=halfDepth(row.type),w=row.count*moduleWidth*.5
    const trees:number[][]=[]
    shadePlants(row,(x,z,k)=>{
      assert.ok(k>32&&k<256)
      assert.ok(roads.space.distance(x,z)>1.52)
      trees.push([x,z])
      gardens++
    })
    assert.ok(trees.length<=Math.ceil(row.count/3))
    for(let i=0;i<row.count;i++){
      const heights=[]
      for(const u of [i,i+1])for(const v of [-h,h]){
        const [x,z]=spot(row,u*moduleWidth-w,v)
        heights.push(terrain.at(x,z))
      }
      assert.ok(Math.max(...heights)-Math.min(...heights)<(parking(row.type)?.35:.46))
    }
    for(const {x,z,dx,dz} of places(row)){
      assert.ok(parking(row.type))
      const distance=roads.space.distance(x,z)
      assert.ok(distance>1.64,JSON.stringify({distance,row,x,z}))
      assert.ok(Math.abs(dx*dx+dz*dz-1)<.00001)
      assert.ok(trees.every(([u,v])=>(x-u)**2+(z-v)**2>2.52**2))
      bays++
    }
  }
  assert.ok(bays>13500&&gardens>22200)
})
test('Representative garden, charging and service courts produce finite draped meshes',()=>{
  for(let type=0;type<4;type++){
    const m=new Fabric()
    for(const r of rows.filter(q=>q.type===type&&q.count>6).slice(0,4))forecourt(m,terrain,r)
    assert.ok(m.indices.length>0&&m.indices.every(i=>i>=0&&i<m.data.length/12))
    assert.ok(m.data.every(Number.isFinite))
  }
})

test('Draped apron outlines, road connections and tagged parking agree',()=>{
  let count=0,links=0
  const footprints=new Set<number>()
  for(const [tile,lots] of layout.lots){
    assert.ok(layout.occupied(tile))
    for(const lot of lots){
      count++
      assert.equal(keyAt(lot.x,lot.z),tile)
      assert.ok(!footprints.has(lot.id))
      footprints.add(lot.id)
      assert.ok(lot.ring.length>=3)
      if(lot.entry){
        const [a,b]=lot.entry
        assert.ok(Math.hypot(b[0]-a[0],b[1]-a[1])>2.5)
        links++
      }
      const mesh=new Fabric()
      apron(mesh,terrain,lot)
      assert.ok(mesh.data.every(Number.isFinite)&&mesh.indices.length>=3)
    }
  }
  assert.ok(count>=70&&links>=1)
  const rings=Array.from(layout.lots.values()).flat()
  for(const row of rows.filter(q=>q.type===0)){
    assert.ok(rings.some(lot=>inside(row.x,row.z,lot.ring)))
  }
})

test('Garden visitors sit on unplanted modules, pair up at lunch and seek shelter in rain',()=>{
  let lunch=0,dark=0,rain=0,pairs=0
  for(const row of rows)for(const {x,z,dx,dz,id} of benches(row)){
    assert.ok(!parking(row.type))
    const u=(x-row.x)*row.c+(z-row.z)*row.s
    const i=Math.round(u/moduleWidth-.5+.5*row.count)
    assert.ok(!planted(row,i)&&i!==Math.floor(row.count*.5))
    assert.ok(Math.abs(dx*dx+dz*dz-1)<1e-5)
    const count=seatUse(id,13,0,0,1)
    assert.equal(seatUse(id,13,0,0,0),0)
    lunch+=count
    pairs+=+(count===2)
    dark+=seatUse(id,23,1,0,1)
    rain+=seatUse(id,13,0,1,1)
  }
  assert.ok(lunch>5000&&pairs>1000&&dark<lunch*.1&&rain<lunch*.05)
})
