import {inspect} from './view.mjs'
import {views,move} from './survey.mjs'
import {sampleColor} from './sample-color.mjs'

const {ORDER='0123',LABEL='lakeAB',MS=0,LOCK=918}=process.env
await inspect(async(page,shot)=>{
  await page.keyboard.press('h')
  await page.evaluate(lock=>{
    const {settings,budget,renderer,drone,climate}=window.mirage
    Object.assign(settings,{adaptive:false,upscale:0,resolution:lock*100/innerWidth,contacts:0,reflections:0})
    budget.resize(true)
    const update=climate.update.bind(climate)
    climate.update=(_,snap)=>update(0,snap)
    console.info('Z',renderer.capabilities.reversedDepthBuffer,drone.camera.near,drone.camera.far)
  },+LOCK)
  for(const key of process.argv.slice(2)){
    await move(page,views[key])
    await page.waitForTimeout(1040)
    await page.waitForFunction(()=>window.mirage.city.ready&&!window.mirage.city.streaming)
    for(const [pass,k] of [...ORDER].entries()){
      await page.evaluate(k=>{
        const {lakes,settings,optics}=window.mirage
        settings.effects=k==='4'?0:1
        for(const mesh of lakes.group.children){
          mesh.renderOrder='12'.includes(k)?7:11
          mesh.material.polygonOffset=k==='2'
          mesh.material.polygonOffsetFactor=0
          mesh.material.polygonOffsetUnits=-1
        }
        const target=optics.color
        // Native WebGL type constants are wrapped by the renderer.
        // Use the existing float and integer texture types of this scene.
        const floatType=window.mirage.climate.uniforms.uRelief.value.type
        window.oldDepth??=target.depthTexture.type
        const mode=k==='1'||k==='3'?floatType:window.oldDepth
        if(target.depthTexture.type!==mode){
          target.dispose()
          target.depthTexture.type=mode
          target.depthTexture.needsUpdate=true
        }
        optics.count=0
      },k)
      if(ORDER.indexOf(k)===pass)await shot(LABEL+key+k,465)
      const stats=+MS?await page.evaluate(sampleColor,+MS):{}
      console.log(key,k,JSON.stringify(stats))
    }
  }
})
