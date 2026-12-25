import {inspect} from './view.mjs'
import {move,views} from './survey.mjs'
import {sampleColor} from './sample-color.mjs'
const {MS=2400,ORDER='1001'}=process.env
await inspect(async (page,shot)=>{
  await move(page,views.bankWelcome)
  await page.waitForFunction(()=>window.mirage.venues.active.has('headquarters@0')&&!window.mirage.city.streaming,null,{timeout:22400})
  await page.evaluate(()=>{
    const {drone,polish,settings,budget}=window.mirage
    const turn=drone.update.bind(drone)
    Object.assign(settings,{adaptive:false,resolution:62,upscale:0})
    budget.resize(true)
    drone.update=dt=>{
      drone.targetHeading=20+24*Math.sin(performance.now()*.00164)
      turn(dt)
    }
    const intensity=polish.reflectance.bind(polish)
    polish.reflectance=(...args)=>window.on?intensity(...args):0
  })
  for(const mode of ORDER){
    await page.evaluate(n=>window.on=n,Number(mode))
    await page.waitForTimeout(839)
    const n=await page.evaluate(()=>window.mirage.polish.captures)
    const stats=await page.evaluate(sampleColor,{ms:+MS,mirror:'floor'})
    console.log(mode,'captures',await page.evaluate(()=>window.mirage.polish.captures)-n,JSON.stringify(stats))
  }
})
