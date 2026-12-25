// A/B two shaders or rendering strategies on one loaded world, changing
// draw code only after streaming settles. Use short ABBA runs to expose
// frequency drift, with PNG=1 CAPTURE=1 for inspection of the same pose.
import {inspect} from './view.mjs'
import {views,move} from './survey.mjs'
import {readFile,writeFile} from 'node:fs/promises'
import {sampleColor} from './sample-color.mjs'
const {MS=1850,ORDER='0110',LABEL='materials',SCALE=62,CAPTURE,FILE='scripts/experiments/distant.glsl',WAIT=668,CFG='{}'}=process.env
const rows=[]
const replacement=await readFile(FILE,'utf8')
await inspect(async(page,shot)=>{
  await page.keyboard.press('h')
  await page.evaluate(([scale,conf,replacement])=>{
    const {budget,settings,climate,city}=window.mirage
    const update=climate.update.bind(climate)
    climate.update=(_,snap)=>update(0,snap)
    climate.elapsed=5.16
    update(0,true)
    Object.assign(settings,{adaptive:false,resolution:scale,contacts:0,upscale:0},conf)
    budget.resize(true)
    const shader=city.materials.simple
    const original=shader.fragmentShader
    const src=original.slice(0,original.indexOf('uniform sampler2D uHomes'))+replacement
    window.useAlternative=mode=>{
      shader.fragmentShader=mode?src:original
      shader.needsUpdate=true
    }
  },[+SCALE,JSON.parse(CFG),replacement])
  for(const pose of process.argv.slice(2)){
    await move(page,views[pose])
    await page.waitForTimeout(680)
    await page.waitForFunction(()=>window.mirage.city.ready&&!window.mirage.city.streaming,null,{timeout:13000})
    for(const [j,key] of [...ORDER].entries()){
      const mode=+key
      await page.evaluate(mode=>window.useAlternative(mode),mode)
      await page.waitForTimeout(+WAIT)
      if(CAPTURE&&ORDER.indexOf(key)===j)await shot(LABEL+'-'+pose+mode,140)
      if(!+MS)continue
      const pro=await page.evaluate(sampleColor,+MS)
      const record={pose,mode,...pro}
      rows.push(record)
      console.log(pose,mode,pro.fps,pro.gpu,pro.gpu50,pro.gpu90)
      await writeFile('.cache/'+LABEL+'.json',JSON.stringify(rows)+'\n')
    }
  }
})
