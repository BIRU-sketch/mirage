import {inspect} from './view.mjs'
import {views,move} from './survey.mjs'
import {sampleColor} from './sample-color.mjs'
import assert from 'node:assert/strict'

const {ORDER='0123',WAIT=596,SETTLE=1670,LOCK=842,LABEL='sun',HOUR,PRESET,MS,DETAIL=.94}=process.env
const cameras=process.argv.slice(2)
for(const key of cameras)assert.ok(views[key],key)
await inspect(async(page,shot)=>{
  await page.keyboard.press('h')
  await page.evaluate(([lock,detail])=>{
    const {climate,budget,settings}=window.mirage
    const update=climate.update.bind(climate)
    settings.detail=detail
    budget.resize(true)
    budget.ratio=lock/innerWidth
    budget.cooldown=1e6
    budget.detailFactor=1
    budget.apply()
    let mode='0'
    climate.elapsed=6.22
    climate.update=(_,snap)=>{
      update(0,snap)
      const u=climate.uniforms
      const light=u.uLight.value,ambient=u.uAmbient.value
      const [intensity,red,green,blue]=({
        0:[1,1,1,1],1:[.63,1.6,1.28,.91],2:[.46,2.07,1.59,1.11],3:[.351,2.45,1.67,.96],
        4:[.4,1.83,1.38,.87],5:[.52,1.65,1.3,1.04],
      })[mode]
      ambient.multiplyScalar(intensity)
      light.set(light.x*red,light.y*green,light.z*blue)
    }
    window.lightingTest=value=>{
      mode=value
      climate.update(0,true)
      const u=climate.uniforms
      return [u.uSun.value.y,u.uLight.value.x,u.uLight.value.y,u.uLight.value.z,u.uAmbient.value.x,u.uHaze.value].map(v=>+v.toFixed(5))
    }
  },[+LOCK,+DETAIL])
  for(const key of cameras){
    const pose=[...views[key]]
    if(HOUR)pose[5]=+HOUR
    if(PRESET)pose[6]=PRESET
    await move(page,pose)
    await page.waitForTimeout(+SETTLE)
    await page.waitForFunction(()=>window.mirage.city.ready&&!window.mirage.city.streaming,null,{timeout:27000})
    for(const m of ORDER){
      const state=await page.evaluate(m=>window.lightingTest(m),m)
      await shot(LABEL+'-'+key+m,+WAIT)
      const {fps,gpu50}=MS?await page.evaluate(sampleColor,+MS):{}
      console.log(key,m,...state,fps||'',gpu50||'')
    }
  }
})
