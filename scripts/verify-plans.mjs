import {inspect} from './view.mjs'
import assert from 'node:assert/strict'

export async function verifyPlans(page,shot){
  await page.keyboard.press('m')
  for(const [name,x,z,scale] of [['stadium',-399,-3685,2.2],['park',-70,-4929,1.66],['airport',4088,-320,1.11],['bank',-941,-3811,.72]]){
    await page.evaluate(([x,z,scale])=>{
      const a=window.mirage.deck.atlas
      a.follow=false;a.view={x,z,scale};a.goal={x,z,scale}
      a.rerender=true
    },[x,z,scale])
    await page.waitForTimeout(460)
    await page.waitForFunction(()=>{
      const {plans,dirty}=window.mirage.chart
      return !dirty&&plans.pending===0&&[...plans.visible].every(id=>plans.loaded.has(id)||!plans.parts.has(id))
    },null,{timeout:11000})
    const data=await page.evaluate(()=>{
      const {landmarks,plans}=window.mirage.chart
      return [landmarks.sites.length,landmarks.sheets.size,plans.visible.size,plans.loaded.size,plans.failures.size]
    })
    console.log(name,...data)
    assert.ok(data[0]>40&&data[1]>1&&data[3]>0&&data[4]===0)
    await shot('plan-'+name,128)
  }
  await page.locator('[data-filter=saved]').click()
  await page.locator('[data-act=capture]').click()
  await page.waitForSelector('.target-preview img')
  await page.setViewportSize({width:925,height:566})
  await shot('plan-narrow',1050)
  const rect=await page.evaluate(()=>{
    const {ox,oy}=window.mirage.deck.atlas
    const c=document.querySelector('.map-target').getBoundingClientRect()
    return [ox,oy,c.left,c.top]
  })
  assert.ok(rect[0]+84<rect[2]||rect[1]+57<rect[3])
  await page.keyboard.press('m')
}
if(import.meta.main)await inspect(verifyPlans)

