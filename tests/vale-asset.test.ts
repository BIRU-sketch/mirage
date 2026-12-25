import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import test from 'node:test'
import {gunzipSync} from 'node:zlib'
import {regions,PlaybackDetail} from '../src/vale/crop.ts'
import {Box3,Group,Mesh} from 'three'
import {readParts} from '../src/vale/asset.ts'
import {standingHeight} from '../src/vale/ground.ts'
import {boneCount} from '../src/vale/pose.ts'

function mesh(id:string){
  const data=gunzipSync(readFileSync('public/vale/'+id+'.bin.gz'))
  return readParts(data.buffer.slice(data.byteOffset,data.byteOffset+data.byteLength))
}
test('all distances share six materials, valid skinning and a full-height unclipped body',()=>{
  let previous=0
  for(const tier of ['street','study0','study1']){
    const parts=mesh(tier)
    assert.deepEqual(parts.map(p=>p.name),['skin','eyes','lashes','hair','locks','suit'])
    const bounds=new Box3()
    let tris=0
    for(const {geometry:g} of parts){
      const {position,detail,weights,joints}=g.attributes
      const n=position.count
      g.computeBoundingBox()
      bounds.union(g.boundingBox!)
      const indices=g.getIndex()!
      assert.equal(indices.count%3,0)
      tris+=indices.count/3
      assert(indices.array.every(i=>i<n))
      assert(detail.array.every(x=>Number.isFinite(x)))
      for(let i=0;i<n;i++){
        const sum=weights.getX(i)+weights.getY(i)+weights.getZ(i)+weights.getW(i)
        assert(Math.abs(1-sum)<.008)
        for(let k=0;k<4;k++)assert(joints.array[4*i+k]<boneCount)
      }
    }
    assert(tris>previous*1.55)
    assert(tris>=23000&&tris<=560000)
    if(tier==='street')assert(tris<44000)
    // Body height excludes the groom. Collision must clear the tallest
    // lock, and all three release meshes must carry the same new cut.
    const top=parts[0].geometry.boundingBox!.max.y
    assert(Math.abs(top-1.90)<.003,tier+' stature '+top)
    assert(bounds.max.y>1.925&&bounds.max.y<standingHeight)
    const {position,detail}=parts[5].geometry.attributes
    const span=(kind:number,height:number)=>{
      let min=Infinity,max=-Infinity
      for(let i=0;i<position.count;i++){
        if(Math.abs(position.getY(i)-height)>.03||detail.getX(i)!==kind)continue
        min=Math.min(min,position.getX(i))
        max=Math.max(max,position.getX(i))
      }
      return max-min
    }
    assert(span(6,1.48)>.635&&span(6,1.48)<.675)
    assert(span(0,1.45)>1.30*span(0,1.18))
    assert(span(5,.745)>.363)
    assert(Math.abs(bounds.min.y)<.015)
    previous=tris
  }
})
test('a truncated or incompatible mesh fails before it can be attached',()=>{
  const data=gunzipSync(readFileSync('public/vale/street.bin.gz'))
  assert.throws(()=>readParts(data.buffer.slice(data.byteOffset,data.byteOffset+data.byteLength-10)))
  const wrong=new TextEncoder().encode('{"version":2,"parts":[]}')
  const block=new ArrayBuffer(4+wrong.length)
  new DataView(block).setUint32(0,wrong.length,true)
  new Uint8Array(block,4).set(wrong)
  assert.throws(()=>readParts(block),/revision/)
})

test('full-length playback switches all regions together and always restores the original close-up',async()=>{
  const group=new Group()
  const close=regions(mesh('study1')).map(({geometry})=>geometry)
  for(const geometry of close)group.add(new Mesh(geometry))
  let requests=0
  const detail=new PlaybackDetail(group,async()=>{
    requests++
    return mesh('study0')
  })
  // A portrait or a held frame must not trigger a second download.
  assert(!detail.update(true,880))
  assert(!detail.update(false,280))
  assert.equal(requests,0)
  assert(!detail.update(true,280))
  await Promise.resolve()
  assert(detail.update(true,280))
  const count=()=>group.children.reduce((total,o)=>total+(o as Mesh).geometry.index!.count/3,0)
  assert(count()<140000)
  assert(!detail.update(true,501))
  assert(detail.update(true,560))
  assert(count()>370000)
  assert(!detail.update(true,501))
  assert(detail.update(true,299))
  assert(detail.update(false,299))
  assert.equal(requests,1)
  for(const [i,item] of group.children.entries())assert.equal((item as Mesh).geometry,close[i])
})
