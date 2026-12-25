import {sampleColor} from './sample-color.mjs'
// Compare depth-only draws before expensive shading with an identical
// colour pass. Everything in this experiment lives in a test tab.
import {writeFile} from 'node:fs/promises'
import {inspect} from './view.mjs'
import {move,views} from './survey.mjs'
const {MS=1900,ORDER='0123',LABEL='early',CFG='{}'}=process.env
const readings=[]
await inspect(async(page,shot)=>{
  await page.keyboard.press('h')
  await page.evaluate(settings=>{
    const {architecture,budget,city,renderer}=window.mirage
    const shared=architecture.material
    const clean=shared.fragmentShader.replace('if(art.a<.38)discard;','')
    const original=clean.replace('base=art.rgb;','if(art.a<.38)discard; base=art.rgb;')
    // Disable normal distance selection for the duration of the study.
    for(const layer of architecture.layers)layer.prepass=undefined
    const cache=new WeakMap()
    const assigned=new WeakSet()
    const pairs=[]
    const add=(obj,threshold)=>{
      if(assigned.has(obj))return
      assigned.add(obj)
      for(const child of [...obj.children])if(child.userData.early)obj.remove(child)
      const s=obj.material
      if(!cache.has(s))cache.set(s,new shared.constructor({
        defines:s.defines,uniforms:s.uniforms,colorWrite:false,side:s.side,
        vertexShader:s.vertexShader,fragmentShader:'void main(){gl_FragColor=vec4(0.);}',
      }))
      const z=new obj.constructor(obj.geometry,cache.get(s))
      z.userData.early=true
      z.renderOrder=-14
      z.matrixAutoUpdate=false
      z.name='Depth shell'
      obj.add(z)
      pairs.push({z,threshold})
    }
    Object.assign(budget.settings,settings)
    budget.resize(true)
    window.variant=level=>{
      budget.reset(150)
      shared.fragmentShader=level===0?original:clean
      shared.needsUpdate=true
      for(const obj of architecture.group.children)add(obj,obj.userData.plan?2:3)
      for(const obj of city.group.children){
        if(obj.name==='Footprints')add(obj,2)
        if(obj.name==='District')add(obj,4)
      }
      for(const {z,threshold} of pairs)z.visible=level>=threshold
    }
  },JSON.parse(CFG))
  for(const key of process.argv.slice(2)){
    await move(page,views[key])
    await page.evaluate(()=>window.mirage.budget.reset(180))
    await page.waitForTimeout(2860)
    for(const level of ORDER.split('').map(Number)){
      await page.evaluate(level=>window.variant(level),level)
      await page.waitForTimeout(987)
      const frame=await page.evaluate(sampleColor,+MS)
      readings.push({key,level,...frame})
      console.log(JSON.stringify(readings.at(-1)))
      if(process.env.CAPTURE)await shot(LABEL+level+key,80)
      await writeFile('.cache/'+LABEL+'.json',JSON.stringify(readings,null,2))
    }
  }
})

