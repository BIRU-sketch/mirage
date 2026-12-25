import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {sheetSize} from '../src/world/sheetIndex.ts'
import {decodeSheet} from '../src/world/gpuSheets.ts'
import {RepeatWrapping,ClampToEdgeWrapping} from 'three'

test('Local BC7 sheets retain their complete mip chains and sampling modes',()=>{
  for(const [id,[w,h]] of Object.entries(sheetSize)){
    const repeat=['residence','homes','asphalt_01'].includes(id)
    const src=readFileSync('public/gpu/'+id+'.ktx')
    const buf=src.buffer.slice(src.byteOffset,src.byteOffset+src.byteLength)
    const t=decodeSheet(buf,repeat,2,id)
    assert.equal(t.image.width,w)
    assert.equal(t.image.height,h)
    assert.equal(t.flipY,false)
    assert.equal(t.anisotropy,2)
    assert.equal(t.wrapS,repeat?RepeatWrapping:ClampToEdgeWrapping)
    assert.equal(t.wrapS,t.wrapT)
    assert.equal(t.mipmaps!.length,1+Math.floor(Math.log2(Math.max(w,h))))
    assert.equal(t.generateMipmaps,false)
    const bytes=t.mipmaps.reduce((n,m)=>n+m.data.byteLength,0)
    assert.ok(bytes>0)
    assert.equal(t.userData.gpuBytes,bytes)
    t.onUpdate!(t)
    assert.equal(t.mipmaps.reduce((n,m)=>n+m.data.byteLength,0),0)
    assert.equal(t.mipmaps[0].width,w)
    assert.throws(()=>decodeSheet(buf.slice(0,7),repeat,2,id))
    assert.throws(()=>decodeSheet(buf.slice(0,-3),repeat,2,id))
  }
})
