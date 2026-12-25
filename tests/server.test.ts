import assert from 'node:assert/strict'
import {mkdtemp,writeFile,rm,symlink} from 'node:fs/promises'
import {get as httpGet} from 'node:http'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import test from 'node:test'
import {listen} from '../scripts/local-server.mjs'

test('The web ZIP serves the game, workers and original compressed bytes on loopback',async t=>{
  const dir=await mkdtemp(join(tmpdir(),'mirage local '))
  t.after(()=>rm(dir,{recursive:true,force:true}))
  await writeFile(join(dir,'index.html'),'<title>City</title>')
  await writeFile(join(dir,'worker.js'),'self.onmessage=()=>{}')
  await writeFile(join(dir,'letters.ktx'),Buffer.from([0xab,0x4b,0x54,0x58]))
  await writeFile(join(dir,'block.bin.gz'),Buffer.from([31,139,5]))
  const {server,url}=await listen(dir,0)
  t.after(()=>server.close())
  assert.equal(server.address().address,'127.0.0.1')
  const get=(path:string)=>fetch(url+path)
  assert.equal(await (await get('?demo')).text(),'<title>City</title>')
  assert.match((await get('worker.js')).headers.get('content-type')!,/javascript/)
  assert.equal((await get('letters.ktx')).headers.get('content-type'),'image/ktx')
  const valid=await get('block.bin.gz')
  assert.equal(valid.headers.get('content-type'),'application/octet-stream')
  assert.equal(valid.headers.get('content-encoding'),null)
  assert.ok(valid.headers.get('content-security-policy')?.includes("default-src 'self'"))
  assert.deepEqual([...new Uint8Array(await valid.arrayBuffer())],[31,139,5])
  const head=await fetch(url+'block.bin.gz',{method:'HEAD'})
  assert.equal(head.headers.get('content-length'),'3')
  assert.equal(await head.text(),'')
  const cached=await fetch(url+'block.bin.gz',{headers:{'If-None-Match':valid.headers.get('etag')!}})
  assert.equal(cached.status,304)
})

test('Unknown paths, unsafe requests and symlinks cannot expose files outside the game',async t=>{
  const dir=await mkdtemp(join(tmpdir(),'mirage-serve-'))
  t.after(()=>rm(dir,{recursive:true,force:true}))
  const {server,url}=await listen(dir,0)
  t.after(()=>server.close())
  const get=(path:string)=>fetch(url+path)
  assert.equal((await get('missing.jpg')).status,404)
  assert.equal((await get('example.cjs')).status,403)
  assert.equal((await get('..%2foutside.html')).status,403)
  assert.equal((await get('%ZZ.html')).status,400)
  assert.equal((await get('..%5Coutside.html')).status,400)
  assert.equal((await fetch(url,{method:'POST'})).status,405)
  const status=await new Promise((resolve,reject)=>{
    httpGet(url,{headers:{Host:'other.invalid'}},r=>{r.resume();resolve(r.statusCode)}).on('error',reject)
  })
  assert.equal(status,403)
  if(process.platform!=='win32'){
    await symlink(process.cwd(),join(dir,'other'))
    assert.equal((await get('other/index.html')).status,403)
  }
})

test('A busy port leaves the existing game alone and prints a usable alternative',async t=>{
  const first=await listen('public',0)
  t.after(()=>first.server.close())
  const second=await listen('public',first.server.address().port)
  t.after(()=>second.server.close())
  assert.notEqual(second.url,first.url)
  for(const {url} of [first,second])assert.equal((await fetch(url+'mark.svg')).status,200)
})
