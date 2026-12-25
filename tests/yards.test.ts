import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {layer} from '../scripts/world/layer.mjs'
import {gatheringUse} from '../src/world/atHome.ts'
import {buna,berbere} from '../src/world/design/buna.ts'
import {fromCell,cellId} from '../src/world/packets.ts'
import {Relief} from '../src/world/geo.ts'
import {Yards,threshold,opening,point,stride,header,Form} from '../src/world/yards.ts'
import {housePattern,thresholdAt,bays} from '../src/world/house.ts'
import {compound} from '../src/world/design/homes.ts'
import {Fabric} from '../src/world/design/fabric.ts'
import {readBuilding} from '../src/world/building.ts'
import {rectangle} from '../src/world/mesh.ts'

function file(id:string){
  const b=gunzipSync(readFileSync(layer(id+'.bin.gz')))
  return b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength) as ArrayBuffer
}
const bytes=file('yards')
const layout=new Yards(bytes)
const terrain=new Relief(file('relief'))

test('home directory addresses only real low-rise footprint edges across all 6400 cells',()=>{
  const index=new Uint32Array(bytes,0,6401)
  const parts:number[]=JSON.parse(readFileSync(layer('structure.json'),'utf8')).parts
  const seen=new Array(6).fill(0)
  let n=0
  for(const id of parts){
    const blocks=file('blocks/'+id)
    const offsets=new Uint32Array(blocks,0,17)
    const view=new DataView(blocks)
    for(let k=0;k<16;k++){
      const cell=cellId(id,k)
      for(let j=offsets[k];j<offsets[k+1];j+=16+view.getUint8(j+15)*4){
        const q=layout.find(cell,j-offsets[k])
        if(!q)continue
        if(view.getUint8(j+12)>3||q.edge>=(view.getUint8(j+15)||4))assert.fail('invalid yard target')
        if(q.width<4.375||q.depth<1.749||q.form>5)assert.fail('invalid clearance')
        seen[q.form]++
        n++
      }
    }
  }
  assert.equal(header+n*stride,bytes.byteLength)
  assert.equal(index[6400],bytes.byteLength)
  assert.ok(n>500000&&seen.every(c=>c>7000))
})

test('local wall axes, treads, cut sheet UVs and opened leaves fit the actual slope',()=>{
  const examples=new Set<number>()
  let count=0
  for(const id of [89,108,129,153,167,169,174,188,224]){
    const blocks=file('blocks/'+id)
    const offsets=new Uint32Array(blocks,0,17)
    const view=new DataView(blocks)
    for(let k=0;k<16;k++){
      const cell=cellId(id,k)
      let accepted=0
      for(let j=offsets[k];j<offsets[k+1];j+=16+view.getUint8(j+15)*4){
        const q=layout.find(cell,j-offsets[k])
        if(!q)continue
        const b=readBuilding(terrain,view,j,...fromCell(cell),true)
        const face=threshold(b,q)
        const ring=b.ring.length?b.ring:rectangle(b.x,b.z,b.w,b.d,b.a)
        const [x,z]=point(face,face.facade*.5-q.offset,0)
        assert.ok(Math.hypot(x-ring[q.edge][0],z-ring[q.edge][1])<1e-4)
        assert.ok(Math.abs(q.offset)+q.width*.5<face.facade*.5)
        if(q.form!==Form.Shared&&q.form!==Form.Veranda){
          const gate=opening(face)
          assert.ok(Math.abs(gate.u)+gate.size*.5<q.width*.5-.48)
          if(gate.open)assert.ok(gate.size*.5<q.depth-.9)
        }
        if(accepted>=4&&examples.has(q.form))continue
        const m=new Fabric()
        compound(m,b,terrain,q)
        examples.add(q.form)
        assert.ok(m.data.every(Number.isFinite))
        assert.ok(m.indices.every(i=>i>=0&&i*12<m.data.length))
        const pattern=housePattern(b)
        assert.ok(pattern>=0&&pattern<12)
        const door=thresholdAt(face.facade,q.offset,q.width,pattern)
        if(door!==undefined)assert.ok(Math.abs(door)<q.width*.5)
        const map=bays(face.facade,pattern)
        assert.ok(map.span>0&&map.count>0)
        count++;accepted++
      }
    }
  }
  assert.equal(examples.size,6)
  assert.ok(count>150)
})

test('the courtyard activities respond to weather, time and population',()=>{
  const tally=[0,0,0]
  for(let j=0;j<500;j++){
    for(const [t,rain,pop] of [[4,0,1],[21,0,1],[9.5,1,1],[16,0,0]])assert.equal(gatheringUse(j,t,rain,pop),0)
    assert.notEqual(gatheringUse(j,11,.345,1),2)
    tally[gatheringUse(j,9.4,0,.92)]++
  }
  assert.ok(tally.every(q=>q>35))
  for(const build of [buna,berbere]){
    const front=build(true),back=build(false)
    assert.ok(front.data.every(Number.isFinite)&&back.data.every(Number.isFinite))
    assert.ok(back.indices.length<.33*front.indices.length)
    assert.ok(front.indices.length>360)
  }
})
