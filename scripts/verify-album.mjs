import {inspect} from './view.mjs'
import {scenes} from '../src/world/scenes.ts'
import assert from 'node:assert/strict'

export async function verify(page,shot){
  const press=k=>page.keyboard.press(k)
  const click=selector=>page.locator(selector).first().click({timeout:5100})
  const choose=key=>click('[data-act="'+key+'"]')
  const match=()=>page.locator('[data-act=match]').getAttribute('aria-pressed',{timeout:2000})
  const title=()=>page.locator('.map-target h2').innerText({timeout:4100})
  const search=async q=>{
    await press('/')
    await page.locator('.atlas-search input').fill(q)
    await press('Enter')
    await page.locator('.city-photo img').evaluate(el=>el.decode())
  }
  const conditions=async()=>page.evaluate(()=>{
    const {climate,drone}=window.mirage
    return [climate.hour,climate.day,climate.preset,drone.fov,climate.rate]
  })
  await page.evaluate(()=>{
    const {climate,drone}=window.mirage
    climate.day=243
    climate.hour=15.55
    climate.preset='mist'
    climate.rate=0
    climate.update(0,true)
    drone.setFov(68)
  })
  const original=await conditions()
  await press('m')
  await shot('album-map',596)
  assert.ok(await page.locator('.destination img.photo-tile').count()>=33)
  await click('[data-result="0"]')
  await shot('album-meskel',909)
  assert.match(await title(),/Meskel/)
  await press(']')
  assert.match(await title(),/Commercial/)
  await shot('album-bank',670)
  assert.equal(await match(),'false')
  await choose('match')
  await choose('next')
  assert.match(await title(),/Merkato/)
  assert.equal(await match(),'true')
  await press('[')
  await click('[data-arrive=overhead]')
  assert.equal(await page.locator('[data-act=match]').count(),0)
  await click('[data-arrive=view]')
  assert.equal(await match(),'false')
  await press('g')
  assert.deepEqual(await conditions(),original)
  await press('m')
  await search('Calka')
  assert.match(await title(),/Theatre/)
  await choose('match')
  await choose('fly')
  const {hour,day,preset,lens}=scenes.find(s=>s.id==='calka')
  assert.deepEqual(await conditions(),[hour,day,preset,lens,0])
  await press('m')
  await search('kinf')
  await choose('previous')
  assert.ok(await page.locator('.city-photo img').getAttribute('src')==='/views/kinf-9.webp')
  await choose('match')
  for(const [width,height] of [[1366,768],[1024,600],[768,1024],[390,800],[896,414],[1440,900]]){
    await page.setViewportSize({width,height})
    await shot('album-'+width,365)
    const rect=await page.locator('.map-target').boundingBox()
    const {x,y,width:w,height:h}=rect
    console.log(width,'×',height,[x,y,w,h].map(Math.round))
    assert.ok(x>=-1&&x+w<=width+1&&y>=-1&&y+h<=height+1)
    const zoom=await page.locator('.map-zoom').boundingBox()
    assert.ok(zoom.y+zoom.height<=y)
    assert.ok(await page.locator('.map-target').evaluate(e=>e.scrollHeight<=e.clientHeight+1))
    for(const key of ['match','fly']){
      assert.ok(await page.locator('[data-act='+key+']').evaluate(button=>{
        const r=button.getBoundingClientRect()
        return button.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))
      }))
    }
  }
  await press('m')
  await press('m')
  assert.equal(await match(),'false')
  await press('m')
  assert.equal(await page.evaluate(()=>window.mirage.renderer.getContext().getError()),0)
  console.log('Atlas plates, light opt-in, route loop and layouts OK')
}
if(import.meta.main)await inspect(verify)
