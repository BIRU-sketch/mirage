/** Compare output strategies on the same route, including skipped frames.
 * The Linux counters cover the whole test browser, including presentation. */
import {inspect} from './view.mjs'
import {views,move} from './survey.mjs'
import {clocks,elapsed,gpuCounters} from './hardware.mjs'
import {writeFile} from 'node:fs/promises'
const {MS=2460,WAIT=790,ORDER='012210',LOCK=710,FACTOR=.7,DESYNC,STUDY,COMPARE,LABEL='dispatch',FLY,CAPTURE,CFG='{}'}=process.env
const rows=[],comparison=[]
await inspect(async(page,shot)=>{
  const state=await page.evaluate(([lock,factor,config])=>{
    const {renderer,settings,budget,climate,optics}=window.mirage
    const gl=renderer.getContext()
    Object.assign(settings,config)
    budget.resize(true)
    budget.ratio=lock/innerWidth;budget.detailFactor=factor
    budget.apply()
    budget.cooldown=1e5
    const width=renderer.domElement.width
    const update=climate.update.bind(climate)
    climate.update=(_,snap)=>update(0,snap)
    climate.elapsed=83.7;update(0,true)
    const render=renderer.render
    renderer.render=function(o,c){
      if(window.mode===1&&o===optics.present){
        const rt=optics.result
        this.setRenderTarget(rt)
        gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,null)
        gl.blitFramebuffer(0,0,rt.width,rt.height,0,0,rt.width,rt.height,gl.COLOR_BUFFER_BIT,gl.NEAREST)
        this.setRenderTarget(null)
        return
      }
      if(window.mode===3&&(o===optics.present||o===optics.reconstruct)){
        const old=this.autoClear
        this.autoClear=false
        try{return render.call(this,o,c)}finally{this.autoClear=old}
      }
      return render.call(this,o,c)
    }
    window.variant=mode=>{
      window.mode=mode
      const out=mode===2?lock*1.34:mode===4?lock*1.5:width
      if(renderer.domElement.width!==Math.floor(out))renderer.setDrawingBufferSize(innerWidth,innerHeight,out/innerWidth)
    }
    return {attributes:gl.getContextAttributes(),width,detail:budget.detail,input:budget.sampleWidth,fast:budget.fastLens}
  },[+LOCK,+FACTOR,JSON.parse(CFG)])
  console.log('state',JSON.stringify(state))
  if(STUDY){
    await page.keyboard.press('h')
    if(!/^[a-z0-9-]+$/i.test(STUDY))throw new Error('Invalid study')
    await page.evaluate(async name=>{
      const fresh='?rev='+Date.now()
      const {stage}=await import('/scripts/experiments/'+name+'.ts'+fresh)
      window.variant=await stage(window.mirage)
      window.difference=(await import('/scripts/experiments/difference.ts'+fresh)).difference
    },STUDY)
  }
  const data=()=>page.evaluate(()=>{
    const {budget,renderer}=window.mirage
    const {serial,deferred}=budget.submissions
    return {serial,deferred,now:performance.now(),width:renderer.domElement.width,calls:budget.calls,triangles:budget.triangles}
  })
  for(const name of process.argv.slice(2)){
    const pose=views[name]
    if(!pose)throw new Error(name)
    for(const [j,variant] of [...ORDER].entries()){
      await move(page,pose)
      const mode=+variant
      await page.evaluate(x=>window.variant(x),mode)
      await page.waitForTimeout(j?+WAIT:2730)
      await page.waitForFunction(()=>window.mirage.city.ready&&!window.mirage.city.streaming,null,{timeout:18000})
      if(STUDY&&COMPARE&&!j){
        const result=await page.evaluate(modes=>window.difference(window.mirage,window.variant,modes),[...ORDER].map(Number))
        comparison.push({name,...result})
        console.log(name,JSON.stringify(result.errors))
        await writeFile('.cache/'+LABEL+'-pairs.json',JSON.stringify(comparison,null,2))
        if(COMPARE==='only')break
        await page.evaluate(x=>window.variant(x),mode)
        await page.waitForTimeout(+WAIT)
      }
      if(CAPTURE&&ORDER.indexOf(variant)===j)await shot(LABEL+'-'+name+variant,280)
      const values=[]
      const t=setInterval(async()=>values.push(await clocks()),240)
      if(FLY)await page.keyboard.down('w')
      const left=await gpuCounters()
      const start=await data()
      await page.waitForTimeout(+MS)
      const end=await data()
      const right=await gpuCounters()
      if(FLY)await page.keyboard.up('w')
      clearInterval(t)
      const frames=end.serial-start.serial,ms=end.now-start.now
      const duration=ms/frames
      const counts=elapsed(left,right,frames)
      const avg=j=>Math.round(values.reduce((sum,v)=>sum+v[j],0)/values.length)
      const row={name,mode,frames,ms:Math.round(ms),fps:+(1000/duration).toFixed(1),gpu:counts.render,share:Math.round(counts.render/duration*100),
        draw:end.width,triangles:end.triangles,deferred:end.deferred-start.deferred,clock:avg(0),cpu:avg(1),temp:avg(2)}
      console.log(name,mode,row.fps,row.gpu,row.share,row.draw,row.triangles,row.clock,row.temp)
      rows.push(row)
      await writeFile('.cache/'+LABEL+'.json',JSON.stringify({state,rows},null,2))
      if(await page.evaluate(()=>window.mirage.renderer.getContext().getError()))throw Error('WebGL issue')
    }
  }
},{},async page=>{
  if(DESYNC)await page.addInitScript(()=>{
    const old=HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext=function(k,conf,...extra){
      return old.call(this,k,k==='webgl2'?{...conf,desynchronized:true}:conf,...extra)
    }
  })
})
