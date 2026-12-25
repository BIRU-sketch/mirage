import {mkdirSync,writeFileSync,copyFileSync,existsSync,renameSync,statSync} from 'node:fs'
import {gzipSync} from 'node:zlib'
import {basename} from 'node:path'
import {galleryVersion,galleryFolder} from './galleryCache.mjs'
import {encode,precomputed,galleryPath} from '../../src/world/galleryFile.ts'
import {prepare} from '../../src/world/walkable.ts'
import {publicSites} from '../../src/world/venues.ts'

const version=galleryVersion(),folder=galleryFolder(version)
const distribution=process.argv.includes('--dist')
const keys=process.argv.slice(2).filter(k=>!k.startsWith('--'))
const now=performance.now()
mkdirSync(folder,{recursive:true})
if(distribution)mkdirSync('dist/galleries',{recursive:true})
let count=0,size=0
for(const site of publicSites){
  const key=site.key
  if(keys.length&&!keys.includes(key))continue
  for(let index=0;index<(site.hall?1:site.levels.length);index++){
    const req={key,index}
    if(!precomputed(req))continue
    const file=basename(galleryPath(req)),out=folder+'/'+file
    if(!existsSync(out)){
      const t=performance.now(),room=prepare(req)
      const bytes=encode(room)
      const compressed=gzipSync(bytes,{level:3})
      const tmp=out+'.'+process.pid+'.tmp'
      writeFileSync(tmp,compressed)
      renameSync(tmp,out)
      console.log(key,index,room.packet.indices.length/3,'triangles',Math.round(room.elapsed),'ms draft',Math.round(compressed.byteLength/1024),'KiB',Math.round(performance.now()-t),'ms total')
    }
    size+=statSync(out).size
    if(distribution)copyFileSync(out,'dist/galleries/'+file)
    count++
  }
}
console.log(count,'galleries,',(size/1048576).toFixed(1),'MiB,',Math.round(performance.now()-now),'ms')
