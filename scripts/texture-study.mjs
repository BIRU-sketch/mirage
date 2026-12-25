import {inspect} from './view.mjs'
import {views,move} from './survey.mjs'
import {sampleColor} from './sample-color.mjs'
import {writeFile} from 'node:fs/promises'
import assert from 'node:assert/strict'

const {LOCK=1080,WAIT=275,MS=0,ORDER='017',LABEL='colors',CAPTURE,SETTLE=1290}=process.env
const rows=[]
await inspect(async(page,shot)=>{
  await page.keyboard.press('h')
  const sizes=await page.evaluate(async ([lock,order])=>{
    const {budget,settings,climate,drone,city,renderer,optics,scene}=window.mirage
    const update=climate.update.bind(climate)
    climate.update=(_,snap)=>update(0,snap)
    climate.elapsed=153.31;update(0,true)
    settings.adaptive=false;settings.resolution=100*lock/innerWidth;settings.upscale=0;settings.detail=.985
    budget.resize(true)
    const {decode}=await import('/scripts/experiments/ktx.ts')
    const {texture}=await import('/src/world/assets.ts')
    const slots={ortho:climate.uniforms.uOrtho,residence:city.materials.outline.uniforms.uLow,thresholds:city.housing.material.uniforms.uLetters}
    const raw={ortho:'/world/ortho.jpg',residence:'/art/residence.webp',thresholds:'/art/thresholds.webp'}
    const costs={}
    const sets={}
    for(const mode of new Set(order)){
      const list={}
      for(const [key,u] of Object.entries(slots)){
        const at=performance.now()
        const t=mode==='0'?u.value.isCompressedTexture?await texture(raw[key],key==='residence',u.value.anisotropy):u.value:
          decode(await fetch('/__study__/'+key+'-'+mode+'.ktx').then(r=>r.arrayBuffer()),u.value)
        renderer.initTexture(t)
        list[key]=t
        costs[key+mode]=[t.image.width,t.image.height,t.format,Math.round(performance.now()-at)]
      }
      sets[mode]=list
    }
    window.swapTextures=mode=>{
      for(const [key,u] of Object.entries(slots))u.value=sets[mode][key]
    }
    window.compareTextures=()=>{
      const prior=renderer.getRenderTarget()
      const dest=optics.color.clone()
      const {width:w,height:h}=dest
      function render(mode){
        window.swapTextures(mode)
        renderer.setRenderTarget(dest)
        renderer.render(scene,drone.camera)
        const data=new Uint8Array(w*h*4)
        renderer.readRenderTargetPixels(dest,0,0,w,h,data)
        return data
      }
      const errors={}
      try{
        const base=render('0')
        for(const id of new Set(order)){
          const sample=render(id)
          let peak=0,above=0,large=0,abs=0,sq=0
          for(let i=0;i<sample.length;i++){
            if(i%4===3)continue
            const e=Math.abs(sample[i]-base[i])
            peak=Math.max(e,peak);abs+=e;sq+=e*e
            if(e>8)above++
            if(e>24)large++
          }
          const n=w*h*3
          errors[id]={w,h,peak,mean:+(abs/n).toFixed(4),psnr:+(10*Math.log10(255**2*n/Math.max(1,sq))).toFixed(2),above,large}
        }
      }finally{window.swapTextures('0');renderer.setRenderTarget(prior);dest.dispose()}
      return errors
    }
    return costs
  },[+LOCK,ORDER])
  console.log('texture setup',JSON.stringify(sizes))
  for(const pose of process.argv.slice(2)){
    await page.evaluate(()=>window.swapTextures('0'))
    await move(page,views[pose])
    await page.waitForTimeout(+SETTLE)
    await page.waitForFunction(()=>window.mirage.city.ready&&!window.mirage.city.streaming,null,{timeout:20200})
    const errors=await page.evaluate(()=>window.compareTextures())
    console.log(pose,JSON.stringify(errors))
    for(const [j,key] of [...ORDER].entries()){
      await page.evaluate(id=>window.swapTextures(id),key)
      await page.waitForTimeout(+WAIT)
      if(CAPTURE&&ORDER.indexOf(key)===j)await shot(LABEL+'-'+pose+key,155)
      const stats=+MS?await page.evaluate(sampleColor,+MS):{}
      assert.equal(await page.evaluate(()=>window.mirage.renderer.getContext().getError()),0)
      if(+MS)console.log(pose,key,stats.gpu50,stats.gpu90)
      rows.push({pose,key,...errors[key],...stats})
    }
    await writeFile('.cache/'+LABEL+'.json',JSON.stringify(rows,null,2)+'\n')
  }
},{},page=>page.route('**/__study__/*',route=>{
  const filename=route.request().url().split('/').at(-1)
  if(!/^(ortho|residence|thresholds)-[17]\.ktx$/.test(filename))return route.abort()
  return route.fulfill({path:'.cache/ktx/'+filename,contentType:'image/ktx'})
}))
