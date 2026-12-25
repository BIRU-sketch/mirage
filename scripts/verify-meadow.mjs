import {inspect} from './view.mjs'
import {views,move} from './survey.mjs'
import {sampleColor} from './sample-color.mjs'
import assert from 'node:assert/strict'

const {MS=0,ORDER='0110',SCALE=64}=process.env
await inspect(async(page,shot)=>{
  await page.keyboard.press('h')
  await page.evaluate(scale=>{
    const {budget,settings,climate}=window.mirage
    Object.assign(settings,{adaptive:false,resolution:scale,upscale:0,contacts:0})
    budget.resize(true)
    const hold=climate.update.bind(climate)
    climate.update=(_,snap)=>hold(0,snap)
    climate.elapsed=53.4
    hold(0,true)
  },+SCALE)
  for(const name of ['ghionLow','pasture','quayFoot','dawn']){
    await move(page,views[name])
    await page.waitForTimeout(1277)
    await page.waitForFunction(()=>{
      const {city,paving,drone}=window.mirage
      const m=paving.meadow
      return !city.streaming && !m.pending && (drone.altitude>46||m.last===paving.revision)
    },null,{timeout:24000})
    const model=await page.evaluate(()=>{
      const {paving:{meadow:m},renderer,climate}=window.mirage
      const {mesh,points}=m
      const bed=climate.uniforms.uBed.value
      return {visible:mesh.visible,total:points.length/6,drawn:mesh.geometry.instanceCount,contact:bed.w,error:renderer.getContext().getError()}
    })
    console.log(name,model)
    assert.equal(model.error,0)
    if(name==='dawn'){
      assert.equal(model.visible,false)
      assert.equal(model.contact,0)
      continue
    }
    assert.equal(model.visible,true)
    assert.ok(model.drawn>0&&model.drawn<model.total*.667)
    assert.ok(model.contact>0)
    await shot('grass-'+name)
    for(const key of +MS?ORDER:''){
      await page.evaluate(on=>{
        const {paving}=window.mirage
        paving.meadow.update=function(pos,alt,revision,density,camera){
          Object.getPrototypeOf(this).update.call(this,pos,alt,revision,on?density:0,camera)
        }
      },+key)
      await page.waitForTimeout(342)
      const stats=await page.evaluate(sampleColor,+MS)
      console.log(name,key,stats.fps,stats.gpu,stats.gpu50,stats.gpu90,stats.tris)
    }
    await page.evaluate(()=>{delete window.mirage.paving.meadow.update})
  }
})
