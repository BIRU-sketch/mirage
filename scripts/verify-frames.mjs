import {inspect} from './view.mjs'
import {views,move} from './survey.mjs'
import assert from 'node:assert/strict'

export async function verifyFrames(page,shot){
  const press=key=>page.keyboard.press(key)
  const click=sel=>page.locator(sel).first().click({timeout:9000})
  const state=()=>page.evaluate(()=>{
    const {deck,drone:d,climate:c}=window.mirage
    const s=JSON.parse(localStorage.getItem('mirage.atlas.v1')||'{}')
    return {screen:deck.screen,x:d.position.x,z:d.position.z,alt:d.altitude,heading:d.heading,pitch:d.pitch,fov:d.fov,
      hour:c.hour,day:c.day,rate:c.rate,preset:c.preset,name:s.saved?.[0]?.name,n:s.saved?.length}
  })
  await move(page,[...views.banks.slice(0,5),7.125,'after'])
  await page.evaluate(()=>{
    const {drone,climate}=window.mirage
    drone.setFov(48);climate.day=174
  })
  await page.waitForTimeout(2500)
  await press('b')
  await page.waitForFunction(()=>!!JSON.parse(localStorage.getItem('mirage.atlas.v1')||'{}').saved?.[0]?.frame)
  const original=await state()
  console.log('Saved',original)
  await press('m')
  await click('[data-filter=saved]')
  await click('.destination:has(.frame-tile)')
  await page.waitForFunction(()=>document.querySelector('.target-preview img')?.naturalWidth===400)
  await shot('saved-view',720)
  await click('[data-act=edit]')
  const title='Bole light · የጠዋት ፀሐይ'
  await page.locator('.frame-title').fill(title)
  await press('Enter')
  assert.equal((await state()).name,title)
  await shot('view-title',270)
  await page.setViewportSize({width:925,height:566})
  await shot('saved-narrow',500)
  await page.setViewportSize({width:412,height:844})
  await shot('saved-phone',490)
  await page.setViewportSize({width:1280,height:720})
  await page.reload()
  await page.waitForSelector('#boot.done',{state:'attached',timeout:85000})
  await press('m')
  await click('.atlas-search input')
  await page.keyboard.type('Bole light')
  await press('Enter')
  assert.equal(await page.locator('.map-target h2').innerText(),title)
  await press('g')
  await page.waitForTimeout(700)
  const recalled=await state()
  console.log('Recalled',recalled)
  assert.equal(recalled.screen,'flight')
  for(const k of ['x','z','hour','day','rate','preset','pitch','fov'])assert.equal(recalled[k],original[k],k)
  assert.ok(Math.abs(recalled.alt-original.alt)<.001)
  assert.ok(Math.abs(Math.sin((recalled.heading-original.heading)*Math.PI/360))<.00001)
  await press('m')
  await click('[data-filter=saved]')
  await click('[data-act=capture]')
  await page.waitForFunction(()=>document.querySelectorAll('.frame-tile').length===2)
  await click('[data-act=forget]')
  await click('[data-act=cancel]')
  assert.equal((await state()).n,2)
  await click('[data-act=forget]')
  await click('[data-act=delete]')
  assert.equal((await state()).n,1)
  assert.equal((await state()).name,title)
  await press('m')
}
if(import.meta.main)await inspect(verifyFrames)

