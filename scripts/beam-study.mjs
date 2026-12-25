import {inspect} from './view.mjs'
import {views,move} from './survey.mjs'
import {sampleColor} from './sample-color.mjs'
import {writeFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
const rows=[]
const {LABEL='beam',MS,LOCK=820,ORDER='01',SETTLE=1820,WAIT=672,PROFILE,DETAIL=.89,FORCE,QUALITY,SHOTS='1'}=process.env
const poses=process.argv.slice(2)
for(const name of poses)assert.ok(views[name],name)
await inspect(async(page,shot)=>{
  await page.keyboard.press('h')
  await page.evaluate(([lock,detail,force,quality])=>{
    const {budget,climate,settings,daylight}=window.mirage
    const update=climate.update.bind(climate)
    climate.update=(_,snap)=>update(0,snap)
    climate.elapsed=15.32
    update(0,true)
    settings.detail=detail
    if(quality)settings.preset='high'
    budget.resize(true)
    budget.ratio=lock/innerWidth
    budget.cooldown=1e5
    budget.detailFactor=1
    budget.apply()
    if(force){
      const render=daylight.beams.bind(daylight)
      daylight.beams=(...args)=>{daylight.revision=-1;render(...args)}
    }
  },[+LOCK,+DETAIL,!!FORCE,!!QUALITY])
  for(const name of poses){
    await move(page,views[name])
    await page.waitForTimeout(+SETTLE)
    await page.waitForFunction(()=>window.mirage.city.ready&&!window.mirage.city.streaming,null,{timeout:26000})
    for (const [i,mode] of [...ORDER].entries()){
      await page.evaluate(strength=>{
        const {daylight,optics,lighting,probe}=window.mirage
        lighting.last=-1e5
        daylight.strength=strength
        optics.count=0
        probe.last=-1e5
      },+mode)
      await page.waitForTimeout(+WAIT)
      if(+SHOTS&&i===ORDER.indexOf(mode))await shot(LABEL+'-'+name+mode,270)
      const check=await page.evaluate(()=>{
        const {climate,renderer,lighting,daylight}=window.mirage
        const u=climate.uniforms
        return {strength:+u.uBeamStrength.value.toFixed(3),draws:daylight.draws,grid:daylight.grid,
          lights:lighting.active,dropped:lighting.grid.dropped,error:renderer.getContext().getError()}
      })
      assert.equal(check.error,0)
      const stats=+MS?await page.evaluate(sampleColor,PROFILE==='scene'?+MS:{ms:+MS,full:PROFILE!=='beams',beams:PROFILE==='beams'}):{}
      console.log(name,mode,check.strength,check.draws,check.grid,check.lights,check.dropped,stats.fps||'',stats.gpu50||'',stats.gpu90||'')
      rows.push({name,mode,...check,...stats})
      await writeFile('.cache/'+LABEL+'.json',JSON.stringify(rows))
    }
  }
})
