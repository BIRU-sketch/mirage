import {inspect} from './view.mjs'
import {move,views} from './survey.mjs'
import {sampleColor} from './sample-color.mjs'
import assert from 'node:assert/strict'
const {LABEL='shoreline',MS=1750,WAIT=940,LOCK=713,DETAIL=.72,FORCE=1}=process.env
await inspect(async(page,shot)=>{
  await page.keyboard.press('h')
  await page.evaluate(([lock,detail])=>{
    const {settings,budget}=window.mirage
    Object.assign(settings,{detail,density:.72,reflections:2,shadows:1,contacts:0,resolution:100,upscale:1,adaptive:true})
    budget.resize(true)
    budget.ratio=lock/innerWidth
    budget.detailFactor=1
    budget.cooldown=1e5
    budget.apply()
    console.info('Adapter',budget.adapter,budget.sampleWidth,budget.sampleHeight,'lens',budget.fastLens)
  },[+LOCK,+DETAIL])
  for(const name of process.argv.slice(2)){
    assert.ok(views[name],name)
    await move(page,views[name])
    await page.waitForTimeout(+WAIT)
    await page.waitForFunction(()=>window.mirage.city.ready&&!window.mirage.city.streaming)
    await shot(LABEL+name,660)
    const see=()=>page.evaluate(()=>{
      const {lakes,shore,renderer,budget}=window.mirage
      const m=lakes.mirror
      const shoreline=shore.group.children.reduce((s,m)=>s+m.geometry.instanceCount,0)
      return {reflections:m.captures,banks:shoreline,alive:shore.group.children.length,tiles:shore.tiles.size,
        error:renderer.getContext().getError(),calls:budget.calls,triangles:budget.triangles}
    })
    const before=await see()
    assert.equal(before.error,0)
    console.log(name,'live',JSON.stringify(before))
    if(!+MS)continue
    // Intentionally invalidate the mirror each submission to measure the
    // cost of a moving view without changing the geometry between cases.
    if(+FORCE)await page.evaluate(()=>{
      const m=window.mirage.lakes.mirror
      if(!m.saved){
        m.saved=m.update
        m.update=function(...args){this.valid=false;this.saved(...args)}
      }
    })
    const mirror=await page.evaluate(sampleColor,{mirror:true,ms:+MS})
    const after=await see()
    console.log(name,'mirror',JSON.stringify(mirror),'captures',after.reflections-before.reflections)
    assert.equal(after.error,0)
    if(name==='dawn'||name==='gefTop')assert.equal(after.reflections,before.reflections)
    if(+FORCE&&(name==='waterBush'||name==='reedBird'))assert.ok(after.reflections>before.reflections)
    await page.evaluate(()=>{
      const m=window.mirage.lakes.mirror
      if(m.saved){m.update=m.saved;delete m.saved}
    })
    const calm=await page.evaluate(sampleColor,+MS)
    console.log(name,'scene',JSON.stringify(calm))
  }
})
