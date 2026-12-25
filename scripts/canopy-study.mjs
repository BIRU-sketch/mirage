import {inspect} from './view.mjs'
import {views,move} from './survey.mjs'

const prefix=process.env.PREFIX??'profile'
await inspect(async(page,shot)=>{
  await page.evaluate(()=>{
    const {settings,budget}=window.mirage
    Object.assign(settings,{adaptive:false,resolution:96,upscale:0,contacts:0})
    budget.resize(true)
  })
  await page.keyboard.press('h')
  await move(page,views.hills)
  await page.waitForTimeout(2800)
  await page.waitForFunction(()=>window.mirage.city.ready&&!window.mirage.city.streaming)
  await shot(prefix+'Low',1200)
  await page.evaluate(()=>{
    const {groves,shadows,city,climate}=window.mirage
    const update=shadows.update.bind(shadows)
    // Model a jump midway through the normal quarter-second tree timer.
    groves.timer=.22
    let last=''
    shadows.update=(...args)=>{
      const version=shadows.revision
      update(...args)
      const casters=[...groves.tiles.values()].filter(o=>o.mesh.visible&&o.mesh.castShadow)
      const eye=climate.uniforms.uGroveEye.value
      const sample=[city.version,groves.version,args[2],shadows.outer.version,shadows.revision,casters.length,eye.z].join(' ')
      if(sample!==last||version!==shadows.revision)console.info('scene, stand, request, drawn, rev, casting cells, altitude',sample)
      last=sample
    }
  })
  await move(page,views.pineAbove)
  await shot(prefix+'Climb',230)
  await shot(prefix+'Jump',1310)
  await shot(prefix+'High',2740)
  await page.evaluate(()=>window.mirage.settings.shadows=0)
  await shot(prefix+'Disabled',460)
  await page.evaluate(()=>{
    const {groves,settings}=window.mirage
    settings.shadows=2
    groves.version++
  })
  await shot(prefix+'Forced',980)
  for(const height of [615,870,1115,1260,1290]){
    await move(page,[...views.pineAbove.slice(0,2),height,...views.pineAbove.slice(3)])
    await shot(prefix+height,1020)
  }
})
