import assert from 'node:assert/strict'
import {inspect} from './view.mjs'

export async function verifyKinf(page,shot){
  const press=key=>page.keyboard.press(key)
  const click=sel=>page.locator(sel).first().click({timeout:4600})
  const state=()=>page.evaluate(()=>{
    const {traffic:{kinf:k},chart,climate,deck,drone,sound}=window.mirage
    const id=deck.atlas.selected?.kinf??deck.atlas.nav?.kinf??0
    const info=chart.service.info(id)
    const {x,y,z}=info.stop
    return {screen:deck.screen,alt:drone.position.y-y,dx:drone.position.x-x,dz:drone.position.z-z,
      gate:id,clock:climate.elapsed,time:chart.service.time,status:info.status,lamps:k.lamps[id],
      count:k.count,active:chart.service.enabled,audio:sound.mix?.wash.gain.value,range:k.closest.range,
      expected:Math.round(y+2200).toLocaleString('en')+' m ASL',
      overlay:deck.atlas.overlays.kinf,arrivals:chart.hits.filter(h=>h.p.kinf!==undefined).length}
  })
  await page.evaluate(()=>{
    const {climate}=window.mirage
    climate.elapsed=5
    climate.hour=9.6
    climate.update(0,true)
  })
  await page.waitForTimeout(233)
  await press('m')
  const search=page.locator('.atlas-search input')
  await search.fill('ክንፍ')
  assert.equal(await page.locator('.destination').count(),10)
  await search.fill('Kinf')
  await press('Enter')
  await shot('kinf-atlas',670)
  const a=await state()
  console.log('Gate',a)
  assert.ok(a.gate===0&&a.clock===a.time&&a.active&&a.overlay&&a.lamps===2)
  assert.ok(a.status.startsWith('Departs'))
  assert.ok((await page.locator('.target-info').innerText()).includes(a.expected))
  assert.equal(await page.locator('.service-board span').innerText(),a.status)
  await click('.service-board')
  assert.equal((await state()).gate,1)
  await page.setViewportSize({width:940,height:612})
  await shot('kinf-narrow',520)
  await page.setViewportSize({width:412,height:846})
  await shot('kinf-phone',520)
  await page.setViewportSize({width:1328,height:747})
  await click('[data-act=unpick]')
  await click('[data-act=layers]')
  await click('[data-act=loop]')
  await shot('kinf-loop',810)
  assert.equal((await state()).arrivals,10)
  await click('[data-act=layers]')
  await click('[data-toggle=kinf]')
  assert.equal((await state()).overlay,false)
  await click('[data-act=layers]')
  await click('[data-result="0"]')
  await click('.map-target [data-act=save]')
  await click('.map-target [data-act=pin]')
  assert.equal((await state()).time,a.time)
  await press('g')
  await shot('kinf-arrived',1620)
  const z=await state()
  console.log('Arrival',z)
  assert.ok(z.screen==='flight'&&z.time>a.time&&z.alt>8&&z.alt<9&&z.range<26&&z.count>0)
  assert.ok(z.audio>0&&z.lamps===2)
  assert.match(await page.locator('#remaining').innerText(),/Departs/)
  await page.evaluate(()=>{window.mirage.climate.elapsed=19.15})
  await page.waitForTimeout(398)
  assert.equal((await state()).lamps,1)
  assert.match(await page.locator('#remaining').innerText(),/Arrives/)
  await page.evaluate(()=>{window.mirage.settings.population=0})
  await page.waitForTimeout(260)
  assert.equal((await state()).lamps,0)
  assert.equal(await page.locator('#remaining').innerText(),'Traffic off')
  await page.reload()
  await page.waitForSelector('#boot.done',{state:'attached',timeout:65000})
  await press('m')
  await click('[data-filter=saved]')
  await click('[data-result="0"]')
  assert.ok((await state()).gate===0)
  assert.equal(await page.locator('.map-target h2').innerText(),'Kinf · The Weavers')
  assert.equal(await page.locator('.map-target [data-act=pin]').innerText(),'Clear')
  await click('[data-arrive=overhead]')
  await press('g')
  await page.waitForTimeout(443)
  assert.ok(Math.abs((await state()).alt-96)<.05)
  console.log('Kinf map, audio, clock, light and saved roof passed')
}
if(import.meta.main)await inspect(verifyKinf)

