import {inspect} from './view.mjs'
import {views,move} from './survey.mjs'
import {sampleColor} from './sample-color.mjs'
import {writeFile,readFile} from 'node:fs/promises'
import assert from 'node:assert/strict'

// Compare the full surface program across all rings (0) with the
// specialized clipmap (1). Optionally supply a GLSL body in .cache.
const {MS=1340,LABEL='highlands',CAPTURE,LOCK=712,ORDER='0110',DETAIL=.74,SETTLE=1740}=process.env
const rows=[],source={}
for(const id of ORDER)if(!'01'.includes(id))source[id]=await readFile('.cache/terrain'+id+'.glsl','utf8')
await inspect(async(page,shot)=>{
  await page.keyboard.press('h')
  await page.evaluate(([lock,detail,source])=>{
    const {budget,settings,climate,scene,renderer,drone,optics}=window.mirage
    const update=climate.update.bind(climate)
    climate.update=(_,snap)=>update(0,snap)
    climate.elapsed=23.04
    update(0,true)
    settings.detail=detail
    budget.resize(true)
    budget.ratio=lock/innerWidth
    budget.cooldown=1e6
    budget.detailFactor=1
    budget.apply()
    const land=scene.getObjectByName('Highlands')
    const materials=land.material,mat=materials[0]
    const bank={0:mat,1:materials}
    for(const [id,body] of Object.entries(source)){
      const other=new mat.constructor({uniforms:mat.uniforms,vertexShader:mat.vertexShader})
      other.fragmentShader=mat.fragmentShader.slice(0,mat.fragmentShader.indexOf('varying vec3 vWorld,vNormal'))+body
      bank[id]=other
    }
    window.landTest=mode=>{
      land.material=bank[mode]
      return land.geometry.groups.map(b=>[b.materialIndex,b.count/3])
    }
    // Both submissions reuse exactly the same actor buffers, projection,
    // shadows and cloud history. This check runs outside timed sections.
    window.compareBands=()=>{
      const old=land.material,prior=renderer.getRenderTarget()
      const dest=optics.color.clone()
      const {width:w,height:h}=dest
      const render=material=>{
        land.material=material
        renderer.setRenderTarget(dest)
        renderer.render(scene,drone.camera)
        const bytes=new Uint8Array(w*h*4)
        renderer.readRenderTargetPixels(dest,0,0,w,h,bytes)
        return bytes
      }
      let a,b
      try{a=render(mat);b=render(materials)}
      finally{land.material=old;renderer.setRenderTarget(prior);dest.dispose()}
      let max=0,avg=0,n=0
      for(let i=0;i<a.length;i++){
        const diff=Math.abs(a[i]-b[i])
        max=Math.max(max,diff)
        avg+=diff
        if(diff>1)n++
      }
      return {max,mean:+(avg/a.length).toFixed(6),aboveOne:n}
    }
  },[+LOCK,+DETAIL,source])
  for(const name of process.argv.slice(2)){
    assert.ok(views[name],name)
    await move(page,views[name])
    await page.waitForTimeout(+SETTLE)
    await page.waitForFunction(()=>window.mirage.city.ready&&!window.mirage.city.streaming,null,{timeout:28000})
    const delta=await page.evaluate(()=>window.compareBands())
    console.log(name,delta)
    assert.ok(delta.mean<.01,JSON.stringify(delta))
    for(const [index,mode] of [...ORDER].entries()){
      const groups=await page.evaluate(mode=>window.landTest(mode),mode)
      await page.waitForTimeout(index?403:660)
      if(CAPTURE&&index===ORDER.indexOf(mode))await shot(LABEL+'-'+name+mode,390)
      const stats=+MS?await page.evaluate(sampleColor,+MS):{}
      assert.equal(await page.evaluate(()=>window.mirage.renderer.getContext().getError()),0)
      console.log(name,mode,groups,stats.fps,stats.gpu50,stats.gpu90)
      rows.push({name,mode,groups,delta,...stats})
      await writeFile('.cache/'+LABEL+'.json',JSON.stringify(rows))
    }
  }
})
