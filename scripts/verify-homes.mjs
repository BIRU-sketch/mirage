import {inspect} from './view.mjs'
import {views,move} from './survey.mjs'
import assert from 'node:assert/strict'
await inspect(async(page,shot)=>{
  await page.keyboard.press('h')
  const sample=async (pose,delay=440)=>{
    await move(page,pose)
    await page.waitForTimeout(442)
    await page.waitForFunction(()=>window.mirage.city.streaming===0,null,{timeout:21000})
    await page.waitForTimeout(delay)
    return page.evaluate(()=>{
      const {renderer,city,people,drone}=window.mirage
      const active=people.yards.map(b=>people.group.visible&&b.mesh.visible?b.mesh.geometry.instanceCount:0)
      const pages=city.housing.loaded
      const overlap=people.places.filter(p=>p.model<7&&city.insideYard(p.x,p.z,1.52)).length
      const plots=[...pages.values()].reduce((n,p)=>n+p.plots.length/6,0)
      return {active,overlap,pages:pages.size,plots,visits:people.atHome,error:renderer.getContext().getError()}
    })
  }
  const home=await sample(views.bunaA,1090)
  console.log('Afternoon',home)
  assert.ok(home.plots>0&&home.visits>=2&&home.active[0]>=1)
  assert.equal(home.error,0)
  await shot('afternoon-buna')
  const wet=[...views.bunaA];wet[6]='shower'
  const rain=await sample(wet)
  console.log('Shower',rain)
  assert.deepEqual(rain.active,[0,0,0,0])
  assert.equal(rain.visits,0)
  const late=[...views.bunaA];late[5]=21
  const night=await sample(late)
  assert.equal(night.visits,0)
  const sun=await sample(views.yardPepper,1308)
  console.log('Drying peppers',sun)
  assert.ok(sun.active[2]>0)
  assert.equal(sun.error,0)
  await shot('courtyard-spices')
  const side=await sample(views.seasoning)
  console.log('Side',side)
  await shot('courtyard-side')
  const high=await sample(views.pineAbove)
  console.log('Cloud deck',high)
  assert.deepEqual(high.active,[0,0,0,0])
  assert.equal(high.pages,0)
  assert.equal(high.visits,0)
})
