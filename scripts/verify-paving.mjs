// Byte-for-byte check of the staged mask at three distant points. This
// test alone reads a framebuffer synchronously. The game never does.
import {inspect} from './view.mjs'
import {views,move} from './survey.mjs'
import assert from 'node:assert/strict'

await inspect(async(page,shot)=>{
  await page.evaluate(()=>{
    const {renderer,climate}=window.mirage
    const old=renderer.copyTextureToTexture
    const samples=new WeakMap()
    window.testMasks=samples
    renderer.copyTextureToTexture=function(src,dest,cut,origin,...args){
      if(dest.image.width===1024&&src.image.height===128&&origin){
        if(!origin.y)samples.set(dest,{ref:new Uint8Array(1024*1024*4),rows:0,visible:false})
        const s=samples.get(dest)
        if(s){
          s.ref.set(src.image.data,origin.y*1024*4)
          s.rows+=src.image.height
          s.visible||=dest===climate.uniforms.uStreetscape.value
        }
      }
      return old.call(this,src,dest,cut,origin,...args)
    }
  })
  await page.keyboard.press('h')
  for(const name of ['gardenArts','market','foyer']){
    await move(page,views[name])
    await page.waitForFunction(()=>{
      const {climate,city,drone}=window.mirage
      const u=climate.uniforms
      const sample=window.testMasks.get(u.uStreetscape.value)
      const center=u.uPatch.value
      return !city.streaming&&sample?.rows===1024&&Math.hypot(center.x-drone.position.x,center.y-drone.position.z)<69
    },null,{timeout:25000})
    await shot('paved-'+name,504)
    const result=await page.evaluate(()=>{
      const {climate,renderer}=window.mirage
      const mask=climate.uniforms.uStreetscape.value
      const {ref,visible,rows}=window.testMasks.get(mask)
      const gl=renderer.getContext(),data=new Uint8Array(ref.length)
      const fb=gl.createFramebuffer()
      const old=gl.getParameter(gl.READ_FRAMEBUFFER_BINDING)
      gl.bindFramebuffer(gl.READ_FRAMEBUFFER,fb)
      try{
        gl.framebufferTexture2D(gl.READ_FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,renderer.properties.get(mask).__webglTexture,0)
        gl.readPixels(0,0,1024,1024,gl.RGBA,gl.UNSIGNED_BYTE,data)
      }finally{
        gl.bindFramebuffer(gl.READ_FRAMEBUFFER,old)
        gl.deleteFramebuffer(fb)
      }
      let altered=0,covered=0
      for(let j=0;j<ref.length;j++){
        if(ref[j]!==data[j])altered++
        if(data[j]>0)covered++
      }
      return {altered,covered,visible,rows,error:gl.getError()}
    })
    console.log(name,result)
    assert.equal(result.altered,0)
    assert.equal(result.visible,false)
    assert.equal(result.rows,1024)
    assert.equal(result.error,0)
    assert.ok(result.covered>10000)
  }
})
