import assert from 'node:assert/strict'
import {inspect} from './view.mjs'
import {views,move} from './survey.mjs'

await inspect(async(page,shot)=>{
  const state=()=>page.evaluate(()=>{
    const {drone,streets,people}=window.mirage
    const q=streets.rivers,{x,y,z}=drone.position
    return {x,y,z,clearance:drone.altitude,cut:drone.terrain.at(x,z)-drone.ground,
      active:q.mesh.visible,herbs:q.herbs.geometry.instanceCount,people:people.residents}
  })
  const live=()=>page.waitForFunction(()=>{
    const {drone,streets}=window.mirage
    const {x,z}=drone.position
    return streets.rivers.mesh.visible&&streets.rivers.floor(x,z)<drone.terrain.at(x,z)-1
  })
  const search=page.locator('.atlas-search input')
  for(const [name,site] of [['Bantyiketu River','Bantyiketu River Walk'],['ቀበና ወንዝ','Kebena River']]){
    await page.keyboard.press('m')
    await search.fill(name)
    await page.keyboard.press('Enter')
    const selected=await page.evaluate(()=>window.mirage.deck.atlas.selected?.name)
    assert.equal(selected,site)
    await page.keyboard.press('g')
    await live()
    await shot(name==='Bantyiketu River'?'riverWalk':'riverKebena',1450)
    console.log(site,await state())
    await page.keyboard.down('q')
    await page.waitForFunction(()=>window.mirage.drone.altitude<1.39)
    await page.keyboard.up('q')
    await page.waitForTimeout(230)
    const close=await state()
    assert.ok(close.active&&close.cut>1&&close.herbs>20)
    assert.ok(close.clearance>=1.349&&close.clearance<1.38)
    await shot(site[0]==='B'?'walkLow':'kebenaLow')
  }
  await move(page,views.cloud)
  await page.waitForFunction(()=>!window.mirage.streets.rivers.mesh.visible)
  const high=await state()
  assert.equal(high.cut,0)
  await move(page,views.quayNight)
  await live()
  await shot('walkNight',1600)
  const low=await state()
  assert.ok(low.people>2)
  console.log('Back at night',low)
})
