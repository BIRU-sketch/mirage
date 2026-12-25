/** Derive the game-distance mesh from the medium master. Keep all UV,
 * blink and rig attributes on the surviving vertices byte for byte.
 * No simplify library or worker is needed in the runtime. */
import {readFileSync,writeFileSync} from 'node:fs'
import {gzipSync,gunzipSync} from 'node:zlib'
import {MeshoptSimplifier as simplify} from 'meshoptimizer'
import {readParts} from '../../src/vale/asset.ts'
import assert from 'node:assert/strict'

await simplify.ready
const root='public/vale/'
const bytes=gunzipSync(readFileSync(root+'study0.bin.gz'))
const parts=readParts(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.length))
const blocks=[],index=[]
function align(b){blocks.push(b,Buffer.alloc(-b.length&3))}

// Strands are individual ribbons with coincident pairs of vertices. Their
// width is added by the shader so a triangle decimator would erase them.
// Reduce their count, retaining complete tapers from roots to tips.
function ribbons(g,every) {
  const src=g.index.array
  const out=[]
  let last=-1,strip=-1
  for(let k=0;k<src.length;k+=3){
    const a=src[k],b=src[k+1],c=src[k+2]
    if(Math.min(a,b,c)>last)strip++
    last=Math.max(last,a,b,c)
    if(strip%every===0)out.push(a,b,c)
  }
  return Uint32Array.from(out)
}
function simplifyMesh(g,name){
  if(name==='lashes'||name==='locks')return ribbons(g,name==='lashes'?4:3)
  const {position:p,normal:n,dye,detail,delta,weights}=g.attributes
  const scale=name==='suit'?.0027:.0012
  const w=[scale,scale,scale,.001,.002,.0018,.004,.002,.003,.002,.002]
  const attrs=new Float32Array(p.count*w.length)
  for(let k=0;k<p.count;k++){
    // Preserve lighting creases, start/end of blink and skinning gradients.
    const cloth=name==='suit'
    attrs.set([n.getX(k),n.getY(k),n.getZ(k),dye.getX(k),delta.getY(k)/2560,weights.getX(k),
      cloth?dye.getW(k):0,cloth?weights.getZ(k):0,cloth?weights.getW(k):0,
      cloth?detail.getY(k):0,cloth&&detail.getX(k)===0?detail.getZ(k)*.25:0],k*w.length)
  }
  // The two rear panels share a narrow seam, easily lost to the
  // simplifier. Retain the seam and the hems of the opening vents.
  const seam=name==='suit'?Uint8Array.from({length:p.count},(_,i)=>
    +(detail.getX(i)===0&&p.getZ(i)<-.01&&(Math.abs(p.getX(i))<.004||p.getY(i)<.867))):null
  const batches=new Map()
  const src=g.index.array
  for(let k=0;k<src.length;k+=3){
    const tag=name==='suit'?detail.getX(src[k]):0
    if(!batches.has(tag))batches.set(tag,[])
    batches.get(tag).push(src[k],src[k+1],src[k+2])
  }
  const reduced=[]
  for(const [tag,tri] of batches){
    const ratio=name==='skin'?.269:name==='eyes'?.218:name==='hair'?.40:
      tag===17?.16:tag===0?.54:tag===6?.51:tag===5?.44:tag<5?.424:.245
    const want=3*Math.ceil(tri.length*ratio/3)
    const [result,error]=simplify.simplifyWithAttributes(Uint32Array.from(tri),p.array,3,attrs,w.length,w,tag===0?seam:null,
      want,name==='suit'?.0062:.00275,['ErrorAbsolute'])
    if(process.env.VERBOSE)console.log(name,tag,tri.length/3,'->',result.length/3,(error*1000).toFixed(2))
    reduced.push(...result)
  }
  return Uint32Array.from(reduced)
}
for(const {name,geometry:g} of parts){
  const mesh=simplifyMesh(g,name)
  const [map,count]=simplify.compactMesh(mesh)
  const attr=g.attributes
  const stride=[12,6,8,8,4,6,4,4]
  const skip=attr.position.array.byteOffset
  let at=skip
  for(const size of stride){
    const block=Buffer.alloc(count*size)
    for(let k=0;k<map.length;k++){
      if(map[k]<count)bytes.copy(block,map[k]*size,at+k*size,at+(k+1)*size)
    }
    at+=(attr.position.count*size+3)&~3
    align(block)
  }
  assert.equal(at,g.index.array.byteOffset)
  const Index=count<65536?Uint16Array:Uint32Array
  align(Buffer.from(new Index(mesh).buffer))
  console.log(name,count,'vertices',mesh.length/3,'triangles')
  index.push([name,count,mesh.length])
}
const meta=Buffer.from(JSON.stringify({version:1,parts:index}))
const first=Buffer.alloc(4+((meta.length+3)&~3))
first.writeUInt32LE(meta.length)
meta.copy(first,4)
const file=Buffer.concat([first,...blocks])
assert.equal(readParts(file.buffer.slice(file.byteOffset,file.byteOffset+file.length)).length,parts.length)
const gz=gzipSync(file,{level:9})
writeFileSync(root+'street.bin.gz',gz)
console.log(index.reduce((n,x)=>n+x[2]/3,0),'triangles',gz.length,'bytes')
