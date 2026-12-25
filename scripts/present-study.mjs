// Test the cost of the final draw separately from the scene being filtered.
import {inspect} from './view.mjs'
import {views,move} from './survey.mjs'
import {sampleColor} from './sample-color.mjs'
import {writeFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
const {MS=1710,ORDER='0123443210',LABEL='present',LOCK=712,CAPTURE,FULL,WAIT=485}=process.env
const rows=[]
await inspect(async(page,shot)=>{
  await page.keyboard.press('h')
  await page.evaluate(lock=>{
    const {climate,budget,renderer,optics}=window.mirage
    const update=climate.update.bind(climate)
    climate.update=(_,snap)=>update(0,snap)
    climate.elapsed=41.914
    update(0,true)
    budget.ratio=lock/innerWidth
    budget.cooldown=1e4
    budget.apply()
    const spatial=optics.present.material,base=spatial.fragmentShader
    const draw=renderer.render
    renderer.render=function(...args){
      if(window.clean&&[optics.present,optics.reconstruct].includes(args[0])){
        const state=this.autoClear
        this.autoClear=false
        try{return draw.apply(this,args)}
        finally{this.autoClear=state}
      }
      return draw.apply(this,args)
    }
    window.style=mode=>{
      const low=`
        ivec2 at=ivec2(gl_FragCoord.xy);
        vec3 c=texelFetch(uResolved,at,0).rgb;
        vec3 low=texelFetchOffset(uResolved,at,0,ivec2(-1,-1)).rgb+
          texelFetchOffset(uResolved,at,0,ivec2(1,1)).rgb+
          texelFetchOffset(uResolved,at,0,ivec2(-1,1)).rgb+
          texelFetchOffset(uResolved,at,0,ivec2(1,-1)).rgb;
        vec3 band=`
      const reduced=`
        vec2 v=uOutputPixel*.578;
        vec3 low=texture2D(uResolved,p+v).rgb+texture2D(uResolved,p-v).rgb;
        low+=texture2D(uResolved,p+vec2(v.x,-v.y)).rgb+texture2D(uResolved,p+vec2(-v.x,v.y)).rgb;
        vec3 band=c-.25*low;
        c+=.63*band*inversesqrt(1.+band*band*50.);
        float luma=`
      window.clean=mode!==0
      spatial.fragmentShader=mode===4?base.replace(/vec2 v=uOutputPixel[^]*?float luma=/,'float luma='):
        mode===3?base.replace(/vec2 v=uOutputPixel[^]*?float luma=/,reduced):
        mode===2?base.replace(/vec3 c=texture2D[^]*?vec3 band=/,low).replace('.465*band','.442*band'):base
      spatial.needsUpdate=true
    }
  },+LOCK)
  for(const pose of process.argv.slice(2)){
    await move(page,views[pose])
    await page.waitForTimeout(2490)
    await page.waitForFunction(()=>window.mirage.city.ready&&!window.mirage.city.streaming,null,{timeout:17000})
    for(const [j,letter] of [...ORDER].entries()){
      const mode=+letter
      await page.evaluate(mode=>window.style(mode),mode)
      await page.waitForTimeout(+WAIT)
      const state=await page.evaluate(()=>{
        const {budget,renderer}=window.mirage
        return [budget.sampleWidth,budget.fastLens,budget.reconstruct,renderer.getContext().getError()]
      })
      assert.ok(state[1]&&state[2]&&!state[3],JSON.stringify(state))
      if(CAPTURE&&j===ORDER.indexOf(letter))await shot(LABEL+'-'+pose+mode,157)
      const stats=await page.evaluate(sampleColor,FULL?{full:true,ms:+MS}:{pass:'present',ms:+MS})
      rows.push({pose,mode,...stats})
      console.log(pose,mode,stats.width,stats.fps,stats.gpu,stats.gpu50,stats.gpu90)
      await writeFile('.cache/'+LABEL+'.json',JSON.stringify(rows))
    }
  }
})
