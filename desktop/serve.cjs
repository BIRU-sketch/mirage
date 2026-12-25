'use strict'
const {readFile,realpath}=require('node:fs/promises')
const {resolve,relative,isAbsolute,extname,sep}=require('node:path')

const formats={
  '.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8',
  '.css':'text/css; charset=utf-8','.svg':'image/svg+xml',
  '.json':'application/json','.webp':'image/webp','.jpg':'image/jpeg',
  '.png':'image/png','.woff2':'font/woff2','.woff':'font/woff',
  '.txt':'text/plain; charset=utf-8','.pdf':'application/pdf',
  '.ogg':'audio/ogg','.ktx':'image/ktx',
  '.gz':'application/octet-stream','.bin':'application/octet-stream',
}
const headers={
  'X-Content-Type-Options':'nosniff',
  'Content-Security-Policy':"default-src 'self'; object-src 'none'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; worker-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'",
}
function contains(root,file){
  const p=relative(root,file)
  return p!==''&&p!=='..'&&!p.startsWith('..'+sep)&&!isAbsolute(p)
}
async function serve(root,request){
  if(!['GET','HEAD'].includes(request.method))return new Response(null,{status:405})
  try{
    const url=new URL(request.url)
    if(url.protocol!=='mirage:'||url.host!=='city'||url.username||url.password)return new Response(null,{status:403})
    const name=decodeURIComponent(url.pathname)
    const file=resolve(root,name==='/'?'index.html':'.'+name)
    const mime=formats[extname(file)]
    if(!mime||!contains(root,file))return new Response(null,{status:403})
    const actual=await realpath(file)
    if(!contains(root,actual))return new Response(null,{status:403})
    const payload=request.method==='HEAD'?null:await readFile(actual)
    return new Response(payload,{headers:{...headers,'Content-Type':mime}})
  }catch{return new Response(null,{status:404})}
}
module.exports={serve,contains}
