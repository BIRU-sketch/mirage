// Compare a flat cutout and a depth-corrected one on identical geometry.
// A and B share the same atlas, weather, shadow cache and fixed lens.
import {inspect} from './view.mjs'
import {move,views} from './survey.mjs'
import {sampleColor} from './sample-color.mjs'
import {writeFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
const {LABEL='wood',MS=1100,LOCK=820,DETAIL=.83,ORDER='0110',WAIT=310,SETTLE=2060,FLIGHT,CAPTURE}=process.env
const rows=[]
await inspect(async(page,shot)=>{
  await page.keyboard.press('h')
  await page.evaluate(([lock,detail])=>{
    const {settings,budget,climate,groves}=window.mirage
    const update=climate.update.bind(climate)
    climate.update=(_,snap)=>update(0,snap)
    climate.elapsed=189.43
    update(0,true)
    settings.detail=detail
    budget.resize(true)
    budget.ratio=lock/innerWidth
    budget.detailFactor=1
    budget.cooldown=1e6
    budget.apply()
    const shader=groves.material
    const original=shader.fragmentShader
    window.crowns=mode=>{
      shader.fragmentShader=(mode?'#define BRANCH_DEPTH 1\n':'')+original
      shader.needsUpdate=true
    }
  },[+LOCK,+DETAIL])
  for(const pose of process.argv.slice(2)){
    assert.ok(views[pose])
    await move(page,views[pose])
    await page.waitForTimeout(+SETTLE)
    await page.waitForFunction(()=>!window.mirage.city.streaming&&!window.mirage.groves.loading.size,null,{timeout:21330})
    for(const [i,k] of [...ORDER].entries()){
      const mode=+k
      if(FLIGHT&&i)await move(page,views[pose])
      await page.evaluate(k=>window.crowns(k),mode)
      await page.waitForTimeout(+WAIT)
      if(CAPTURE&&ORDER.indexOf(k)===i)await shot(LABEL+'-'+pose+mode,330)
      if(FLIGHT)await page.keyboard.down('w')
      const stats=+MS?await page.evaluate(sampleColor,+MS):{}
      if(FLIGHT)await page.keyboard.up('w')
      assert.equal(await page.evaluate(()=>window.mirage.renderer.getContext().getError()),0)
      rows.push({pose,mode,...stats})
      console.log(pose,mode,stats.fps,stats.p95,stats.tris,stats.gpu50,stats.gpu90)
      await writeFile('.cache/'+LABEL+'.json',JSON.stringify(rows)+'\n')
    }
  }
})
