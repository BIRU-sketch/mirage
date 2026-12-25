import {readFileSync,existsSync,createReadStream} from 'node:fs'
import {resolve,dirname} from 'node:path'
import {createHash} from 'node:crypto'

/** Include every local source which contributes triangles, surfaces,
 * access, light volumes, transforms or precomputed geometry layout. */
export function galleryVersion(){
  const digest=createHash('sha256')
  const seen=new Set()
  const add=path=>{
    path=resolve(path)
    if(seen.has(path))return
    seen.add(path)
    const body=readFileSync(path,'utf8')
    digest.update(body)
    for(const [,target] of body.matchAll(/from\s*['"](\.[^'"]+\.(?:ts|json))['"]/g))add(resolve(dirname(path),target))
  }
  for(const source of ['src/world/galleryFile.ts','src/world/walkable.ts','package-lock.json'])add(source)
  return digest.digest('hex').slice(0,24)
}
export function galleryFolder(version){return '.cache/rooms/'+version}

export function galleries(){
  return {name:'mirage-gallery-preview',configureServer(server){
    let version=''
    server.watcher.on('all',(_,file)=>{
      if(file.endsWith('.ts')||file.endsWith('.json'))version=''
    })
    server.middlewares.use('/galleries/',(req,res)=>{
      const name=req.url?.slice(1)
      if(!/^[a-z0-9-]+\.bin\.gz$/.test(name||'')){res.writeHead(404).end();return}
      version||=galleryVersion()
      const path=galleryFolder(version)+'/'+name
      if(!existsSync(path)){res.writeHead(204).end();return}
      res.setHeader('Cache-Control','no-store')
      res.setHeader('Content-Type','application/octet-stream')
      createReadStream(path).on('error',()=>res.destroy()).pipe(res)
    })
  }}
}
