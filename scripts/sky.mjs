import {inspect} from './view.mjs'
import {views,move} from './survey.mjs'
import assert from 'node:assert/strict'

const {PREFIX='solar',WAIT=1190}=process.env
const shots=process.argv.slice(2)
await inspect(async (page,shot)=>{
  await page.keyboard.press('t')
  await page.locator('[data-knob=date]').fill('136')
  await page.locator('[data-hour="20.6"]').click()
  const date=page.locator('[data-value=date]')
  assert.match(await date.innerText(),/May 2057/)
  await shot(PREFIX+'calendar',680)
  await page.keyboard.press('t')
  await page.keyboard.press('h')
  const all=shots.length?shots:['full','cresc','lunar','dawn','noon','light','sunset','hills','horizon','night']
  for(const key of all){
    const orbit=await page.evaluate(name=>{
      const {drone,climate:c}=window.mirage
      c.day=name==='cresc'?324:315
      c.rate=0
      c.hour=name==='cresc'?1:20.6
      c.preset='clear';c.update(0,true)
      const moon=c.uniforms.uMoon.value
      const azimuth=Math.atan2(moon.x,-moon.z)*180/Math.PI
      const pitch=Math.asin(moon.y)*180/Math.PI
      drone.setFov(['full','cresc'].includes(name)?24:59)
      return {azimuth,pitch,hour:c.hour}
    },key)
    let pose=views[key]
    if(['full','cresc','lunar'].includes(key))pose=[-770,-11780,2410,orbit.azimuth,orbit.pitch,orbit.hour,'clear']
    if(key==='horizon')pose=[-1807,-6520,1100,108,1,6.32,'broken']
    if(key==='twilight')pose=[-953,-6333,134,138,-5,18.424,'broken']
    if(key==='stars')pose=[-500,-12280,2430,154,35,22.1,'clear']
    await move(page,pose)
    await page.waitForTimeout(765)
    await shot(PREFIX+key,+WAIT)
    console.log(key,await page.evaluate(()=>{
      const {climate:c,budget:b}=window.mirage
      return [c.day,c.timeLabel,Math.round(c.uniforms.uSun.value.y*100)/100,Math.round(c.uniforms.uMoon.value.y*100)/100,b.calls]
    }))
  }
})

