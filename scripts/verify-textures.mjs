/** Check both hardware and bitmap paths in an isolated development window. */
import assert from 'node:assert/strict'
import {inspect} from './view.mjs'

const invalid=process.env.INVALID
const requests=[]
await inspect(async(page,shot)=>{
  const {supports,compressed,textures}=await page.evaluate(()=>{
    const {renderer,city:{materials:m}}=window.mirage
    const supports=renderer.extensions.has('EXT_texture_compression_bptc')
    const compressed=supports&&renderer.capabilities.maxTextureSize>=4096&&new URLSearchParams(location.search).get('textures')!=='source'
    const uniforms=m.simple.uniforms
    const textures=[uniforms.uOrtho.value,uniforms.uLow.value,m.thresholds,window.mirage.architecture.material.uniforms.uLetters.value].map(t=>[
      t.name,t.image.width,t.image.height,!!t.isCompressedTexture,t.mipmaps.length,
    ])
    return {supports,compressed,textures}
  })
  console.log({supports,compressed,textures})
  const bc=compressed&&!invalid
  for(const [[,w,h,native,levels],[x,y,mips]] of textures.map((t,i)=>[t,[[4096,4096,13],[2048,2048,12],[2048,1024,12],[4096,4096,13]][i]])){
    assert.deepEqual([w,h,native,levels],[x,y,!!bc,bc?mips:0])
  }
  assert.equal(requests.includes('/world/ortho.jpg'),!bc)
  assert.equal(requests.some(p=>p.endsWith('.ktx')),compressed)
  await page.keyboard.press('m')
  const photo=page.locator('[data-style=satellite]')
  await photo.click()
  await page.waitForFunction(()=>window.mirage.chart.satellite?.width===4096)
  await shot('atlas-'+(bc?'native':invalid?'fallback':'source'),640)
  assert.equal(requests.filter(p=>p==='/world/ortho.jpg').length,1)
  await page.locator('[data-style=streets]').click()
  await photo.click()
  await page.waitForTimeout(320)
  assert.equal(requests.filter(p=>p==='/world/ortho.jpg').length,1)
  assert.equal(await page.evaluate(()=>window.mirage.renderer.getContext().getError()),0)
  console.log('Satellite available, single JPEG request and healthy graphics context.')
},{},async page=>{
  page.on('request',q=>requests.push(new URL(q.url()).pathname))
  if(invalid)await page.route('**/gpu/*.ktx',route=>route.fulfill({status:200,body:'truncated'}))
})
