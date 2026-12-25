import assert from 'node:assert/strict'
import {realpath,mkdtemp,writeFile,rm,symlink} from 'node:fs/promises'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import test from 'node:test'
import {serve} from '../desktop/serve.cjs'

test('The desktop protocol serves only the local game and its asset types',async t=>{
  const dir=await realpath(await mkdtemp(join(tmpdir(),'mirage-serve-')))
  t.after(()=>rm(dir,{recursive:true,force:true}))
  await writeFile(join(dir,'index.html'),'<title>City</title>')
  await writeFile(join(dir,'block.bin.gz'),Buffer.from([31,139,5]))
  const get=(path:string)=>serve(dir,new Request('mirage://city/'+path))
  assert.equal((await get('')).status,200)
  await writeFile(join(dir,'letters.ktx'),Buffer.from([0xab,0x4b,0x54,0x58]))
  assert.equal((await get('letters.ktx')).headers.get('content-type'),'image/ktx')
  const valid=await get('block.bin.gz')
  assert.equal(valid.headers.get('content-type'),'application/octet-stream')
  assert.ok(valid.headers.get('content-security-policy')?.includes("default-src 'self'"))
  assert.equal((await get('not-found.jpg')).status,404)
  assert.equal((await get('example.cjs')).status,403)
  assert.equal((await get('..%2foutside.html')).status,403)
  assert.equal((await serve(dir,new Request('mirage://other/'))).status,403)
  assert.equal((await serve(dir,new Request('mirage://city/',{method:'POST'}))).status,405)
  if(process.platform!=='win32'){
    await symlink(process.cwd(),join(dir,'other'))
    assert.equal((await get('other/index.html')).status,403)
  }
})
