import {inspect} from './view.mjs'
import {move} from './survey.mjs'
import assert from 'node:assert/strict'
await inspect(async (page,shot)=>{
  const ready=async pose=>{
    await move(page,pose)
    await page.waitForTimeout(520)
    await page.waitForFunction(()=>window.mirage.city.ready&&!window.mirage.city.streaming,null,{timeout:21500})
  }
  await ready([-579,-4023,92,-72,0,10,'clear'])
  const metrics=async routes=>page.evaluate(routes=>{
    const {city,drone}=window.mirage
    const v=drone.velocity.clone(),origin=v.clone(),to=v.clone()
    let count=0,bytes=0
    for(const h of city.space.sites){bytes+=h.bounds.byteLength;count++}
    let close=0
    for(const h of city.space.regions.values())if(h.near)close+=h.near.bounds.byteLength
    const result={count,bytes,close}
    for(const [key,a,b] of routes){
      origin.set(...a)
      if(a[1]===null)origin.y=b[1]=drone.terrain.at(-630,-4042)+92
      const run=()=>{
        to.set(...b)
        v.subVectors(to,origin).multiplyScalar(12.5)
        city.space.move(origin,to,v)
      }
      for(let i=0;i<120;i++)run()
      const n=1200,t=performance.now()
      for(let i=0;i<n;i++)run()
      result[key]={us:Math.round((performance.now()-t)*1e3/n),contacts:city.space.contacts,tris:city.space.tested,xyz:to.toArray().map(n=>+n.toFixed(3))}
    }
    return result
  },routes)
  const tower=await metrics([
    ['broad',[-649,null,-3984],[-617,0,-4081]],
    ['edge',[-582,null,-4026],[-678,0,-4058]],
    ['clear',[-580,690,-4010],[-678,690,-4058]],
  ])
  console.log('CBE',tower)
  assert.ok(tower.broad.contacts>0&&tower.edge.contacts>0&&!tower.clear.contacts)
  await ready([308,-5567.55,6,-90,0,11,'clear'])
  const library=await metrics([
    ['entry',[307,225.19,-5567.55],[278,225.19,-5567.55]],
    ['roof',[292,273,-5562],[292,210,-5562]],
    ['floor',[277,226,-5565],[277,219,-5565]],
    ['side',[270,232,-5504],[270,232,-5570]],
    ['stairs',[271,228,-5555.5],[265,224,-5555.5]],
  ])
  console.log('Abrehot',library)
  if(process.env.FRAME){
    await page.evaluate(()=>{
      const {drone}=window.mirage
      drone.set({x:307,y:225.19,z:-5567.55,heading:-90,pitch:0})
      drone.cruise=5
    })
    await page.keyboard.down('w')
    for(let j=0;j<4;j++)await shot('impact'+j,1200)
    await page.keyboard.up('w')
    console.log(await page.evaluate(()=>window.mirage.drone.pose))
  }
  assert.ok(library.roof.contacts&&library.floor.contacts&&library.side.contacts)
  assert.ok(library.entry.xyz[0]<290,'entry reaches the atrium')
})
