import test from 'node:test'
import {strict as assert} from 'node:assert'
import {decode,encode,chunks,galleryPath,precomputed} from '../src/world/galleryFile.ts'
import {prepare} from '../src/world/walkable.ts'
import {gzipSync,gunzipSync} from 'node:zlib'

test('A baked museum floor preserves every surface, collision, exposure and visibility buffer',()=>{
  const req={key:'national-museum',index:1}
  const room=prepare(req),bytes=gunzipSync(gzipSync(encode(room)))
  const buffer=bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength)
  const restored=decode(buffer,req)
  assert.ok(room.panels.length>0)
  assert.ok(room.compass)
  assert.deepEqual({...restored,elapsed:room.elapsed},room)
  assert.ok(chunks(restored).every(a=>a.buffer===buffer))
  assert.throws(()=>decode(buffer.slice(4),req))
  assert.throws(()=>decode(buffer.slice(0,-12),req))
  assert.throws(()=>decode(buffer,{...req,index:0}))
  assert.equal(galleryPath(req),'/galleries/national-museum-1.bin.gz')
  assert.ok(precomputed(req))
  assert.ok(!precomputed({key:'headquarters',index:27}))
})
