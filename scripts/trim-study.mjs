import {inspect} from './view.mjs'
import {views,move} from './survey.mjs'
import {sampleColor} from './sample-color.mjs'
import {writeFile} from 'node:fs/promises'
const {MS=1430,ORDER='012210',LOCK=864,FX=0,CAPTURE,LABEL='trim',WAIT=280}=process.env
const rows=[]
await inspect(async(page,shot)=>{
  await page.keyboard.press('h')
  await page.evaluate(async ([lock,fx])=>{
    const {budget,settings,climate,architecture,drone}=window.mirage
    Object.assign(settings,{adaptive:false,resolution:100*lock/innerWidth,effects:fx,contacts:0,upscale:0,detail:1})
    budget.resize(true)
    // Restore the complete source draw for the reference camera.
    if(architecture.faces){
      architecture.faces.update=()=>{}
      for(const {source,face} of architecture.faces.entries){
        source.layers.set(0)
        face.visible=false
        for(const shell of [...face.children]){
          shell.geometry=source.geometry
          source.add(shell)
        }
      }
    }
    const update=climate.update.bind(climate)
    climate.update=(_,snap)=>update(0,snap)
    climate.elapsed=157.4
    update(0,true)
    const {rank,count}=await import('/scripts/experiments/trim.ts')
    const sets=architecture.layers.filter(({mesh})=>mesh.geometry.index.count>=450).map(({mesh})=>{
      const g=mesh.geometry,original=g.index
      const r=rank(g.attributes.position.data.array,original.array)
      return {mesh,g,original,r,ranked:new original.constructor(r.indices,1)}
    })
    window.setTrim=(mode)=>{
      let dropped=0,total=0
      const f=lock*.5*innerHeight/innerWidth*drone.camera.projectionMatrix.elements[5]
      for(const {mesh,g,original,r,ranked} of sets){
        const base=mesh.userData.plan
        const limit=base?[0,0,0,0,.44,.8,1.6][mode]:[0,.5,1,1.65,1,1.65,2.25][mode]
        const n=limit?count(r,drone.position,limit/f):original.count
        g.setIndex(limit?ranked:original)
        g.setDrawRange(0,n)
        if(mesh.visible){dropped+=(original.count-n)/3;total+=original.count/3}
      }
      return {dropped,total}
    }
  },[+LOCK,+FX])
  for(const pose of process.argv.slice(2)){
    await move(page,views[pose])
    await page.waitForTimeout(1420)
    await page.waitForFunction(()=>window.mirage.city.ready&&!window.mirage.city.streaming,null,{timeout:16700})
    for(const [j,key] of [...ORDER].entries()){
      const mode=+key
      const counts=await page.evaluate(m=>window.setTrim(m),mode)
      await page.waitForTimeout(+WAIT)
      if(CAPTURE&&ORDER.indexOf(key)===j)await shot(LABEL+'-'+pose+mode,125)
      const stats=+MS?await page.evaluate(sampleColor,+MS):{}
      rows.push({pose,mode,...counts,...stats})
      console.log(pose,mode,counts.dropped,counts.total,stats.tris,stats.fps,stats.gpu,stats.gpu50,stats.gpu90)
      await writeFile('.cache/'+LABEL+'.json',JSON.stringify(rows)+'\n')
    }
  }
})
