import assert from 'node:assert/strict'
import test from 'node:test'
import {silhouettes,wardrobe,figure,garment} from '../src/world/outfits.ts'
import {umbrella,carries,panels} from '../src/world/design/umbrella.ts'

test('A shower changes the number of open umbrellas without flicker or uniform colour',()=>{
  const colours=new Set<number>()
  let open=0
  for(let n=0;n<2500;n++){
    assert.ok(!carries(n,0))
    assert.ok(!carries(n,.44)||carries(n,.94))
    if(carries(n,1)){
      open++
      const [primary]=panels(n)
      colours.add(primary)
      assert.equal(panels(n)[0],primary)
    }
  }
  assert.ok(colours.size>=12)
  assert.ok(open>1370&&open<1810)
})
test('All three canopy meshes follow the grip and the crown stays at the same height',()=>{
  const totals=[]
  for(const lod of [0,1,2]){
    const mesh=umbrella(lod)
    let height=-Infinity,span=0
    assert.ok(mesh.indices.every(i=>i>=0&&i*12<mesh.data.length))
    assert.ok(mesh.data.every(Number.isFinite))
    for(let j=0;j<mesh.data.length;j+=12){
      assert.equal(mesh.data[j+11],8)
      if(mesh.data[j+8]===5)continue
      height=Math.max(height,mesh.data[j+1])
      span=Math.max(span,Math.hypot(mesh.data[j]+.217,mesh.data[j+2]+.154))
      assert.ok(mesh.data[j+1]>.523)
    }
    assert.equal(height,.781)
    assert.ok(span>.56&&span<.58)
    totals.push(mesh.indices.length/3)
  }
  assert.ok(totals[0]>totals[1]&&totals[1]>totals[2])
  assert.ok(totals[2]<=20)
})

test('Packed clothing, grip and portrait survive 32-bit GPU attributes independently',()=>{
  for(let type=0;type<silhouettes;type++){
    const variants=new Set<number>()
    for(let id=100;id<1200;id++){
      const v=wardrobe(id,type)
      assert.equal(wardrobe(id,type),v)
      variants.add(v)
      const tone=id%18
      for(const rain of [false,true]){
        const packed=Math.fround(figure(id,tone,v,rain))
        assert.equal(Math.floor(packed)%32,tone)
        assert.equal(Math.floor(packed/32)%2,+rain)
        assert.equal(Math.floor(packed/64),v)
      }
      assert.ok(Number.isInteger(garment(v,id,type,0x5174f2)))
    }
    assert.equal(variants.size,[15,15,24,56,15,15][type])
  }
})
