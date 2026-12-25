import assert from 'node:assert/strict'
import {inspect} from './view.mjs'
import {move,views} from './survey.mjs'
await inspect(async(page,shot)=>{
  const press=k=>page.keyboard.press(k)
  const state=()=>page.evaluate(()=>{
    const {people,drone,chart,climate,deck,traffic}=window.mirage
    const carts=people.carts.map(c=>c.mesh.visible?c.mesh.geometry.instanceCount:0)
    return {x:drone.position.x,z:drone.position.z,people:people.residents,stalls:people.stalls,lanes:traffic.marketLanes.size,carts,view:deck.screen,section:deck.atlas.selected?.name,h:climate.hour,colors:chart.canopies?.length}
  })
  await press('m')
  const search=page.locator('.atlas-search input')
  await search.fill('Merkato')
  assert.ok(await page.locator('.destination').count()>=6)
  await press('Enter')
  await shot('market-atlas',1280)
  let a=await state()
  assert.ok(a.colors===3&&a.section==='Merkato')
  await search.fill('ሸማ ተራ')
  await press('Enter')
  await shot('market-shema',1150)
  assert.equal((await state()).section,'Shema Tera')
  await press('g')
  await page.waitForFunction(()=>window.mirage.people.stalls>28&&window.mirage.deck.screen==='flight')
  await shot('market-shopping',1700)
  a=await state()
  assert.ok(Math.abs(a.x+2521.58)<.18&&Math.abs(a.z+5354.63)<.18)
  await press('h')
  await move(page,views.marketRoad)
  await page.waitForTimeout(1310)
  await page.waitForFunction(()=>window.mirage.people.carts.some(c=>c.mesh.visible),null,{timeout:5700})
  a=await state()
  console.log('Open',a)
  assert.ok(a.lanes>20&&a.people>60)
  const pose=await page.evaluate(()=>{
    const {people,drone,climate}=window.mirage
    const step=climate.update.bind(climate)
    climate.update=()=>step(0,true)
    const m=people.carts.find(c=>c.mesh.visible)
    const [x,y,z,,dx,dz]=m.array
    const px=x+dx*3.23-dz*2.42,pz=z+dz*3.23+dx*2.42
    return [px,pz,1.83,Math.atan2(x+.67*dx-px,pz-z-.67*dz)*180/Math.PI,-13,10.5]
  })
  await move(page,pose)
  await shot('market-delivery',812)
  await move(page,[...views.marketRoad.slice(0,5),20])
  await shot('market-evening',730)
  const b=await state()
  console.log('Closed',b)
  assert.deepEqual(b.carts,[0,0])
  assert.ok(b.people<a.people&&b.stalls>0)
})
