import {inspect} from './view.mjs'
import {views,move} from './survey.mjs'
import {sampleColor} from './sample-color.mjs'
import {writeFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
const {MS=1240,ORDER='012210',LOCK=854,DETAIL=.92,CAPTURE,LABEL='planes',WAIT=285,SETTLE=1510}=process.env
const rows=[]
await inspect(async(page,shot)=>{
  await page.keyboard.press('h')
  await page.evaluate(async ([lock,detail,order])=>{
    const {budget,settings,climate,architecture,drone,renderer,optics,scene}=window.mirage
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
    settings.detail=detail
    budget.resize(true)
    budget.ratio=lock/innerWidth
    budget.cooldown=1e6
    budget.detailFactor=1
    budget.apply()
    const {arrange,compact,classify,stride}=await import('/scripts/experiments/planes.ts')
    const T=await import('/scripts/experiments/three.ts')
    const view=new T.Frustum(),matrix=new T.Matrix4()
    const configurations=[[54,false,1.425],[82,true,1.36],[41,true,1.63],[94,false,1.18],[58,false,1.68]]
    const sets=architecture.layers.filter(({mesh})=>mesh.geometry.index.count>=450).map(({mesh,prepass})=>{
      const g=mesh.geometry,original=g.index
      const options=configurations.map((cfg,k)=>{
        if(!order.includes(String(k+1)))return
        const batch=arrange(g.attributes.position.data.array,original.array,...cfg)
        const geometry=new T.BufferGeometry()
        geometry.attributes={...g.attributes}
        geometry.boundingSphere=g.boundingSphere
        geometry.setIndex(new T.BufferAttribute(batch.sorted.slice(),1).setUsage(T.DynamicDrawUsage))
        geometry.setDrawRange(0,0)
        return {...batch,geometry,mask:new Uint8Array(batch.ranges.length/stride)}
      })
      const eye=new T.Mesh(g,mesh.material)
      eye.renderOrder=mesh.renderOrder
      eye.visible=false
      mesh.add(eye)
      return {mesh,g,options,prepass,eye}
    })
    const cam=drone.camera
    window.setFace=(mode)=>{
      let dropped=0,total=0,bins=0
      const f=budget.sampleHeight*.5*cam.projectionMatrix.elements[5]
      view.setFromProjectionMatrix(matrix.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse),cam.coordinateSystem,cam.reversedDepth)
      for(const {mesh,g,options,prepass,eye} of sets){
        mesh.layers.set(mode?1:0)
        eye.visible=!!mode
        if(!mode){
          if(prepass)prepass.geometry=g
          continue
        }
        const {geometry,ranges,sorted,mask}=options[mode-1]
        eye.geometry=geometry
        if(prepass)prepass.geometry=geometry
        if(!mesh.visible||!view.intersectsSphere(g.boundingSphere))continue
        const limit=mode===2||mode===3?(mesh.userData.plan?.3:.68):0
        if(classify(ranges,mask,cam.position,view.planes,(limit/f)**2,2.1,.028)){
          const n=compact(geometry.index.array,sorted,ranges,mask)
          geometry.index.clearUpdateRanges()
          if(n){geometry.index.addUpdateRange(0,n);geometry.index.needsUpdate=true}
          geometry.setDrawRange(0,n)
        }
        dropped+=(g.index.count-geometry.drawRange.count)/3
        total+=g.index.count/3
        bins+=mask.length
      }
      return {dropped,total,bins}
    }
    window.comparePlanes=(modes)=>{
      const prior=renderer.getRenderTarget()
      const dest=optics.color.clone()
      const {width:w,height:h}=dest
      function render(mode){
        window.setFace(mode)
        renderer.setRenderTarget(dest)
        renderer.render(scene,cam)
        const data=new Uint8Array(w*h*4)
        renderer.readRenderTargetPixels(dest,0,0,w,h,data)
        return data
      }
      const errors={}
      try{
        const base=render(0)
        for(const key of modes){
          if(+key===0||errors[key])continue
          const sample=render(+key)
          let aboveOne=0,above32=0,max=0,sum=0
          for(let i=0;i<sample.length;i++){
            const e=Math.abs(sample[i]-base[i])
            sum+=e;max=Math.max(max,e)
            if(e>1)aboveOne++
            if(e>32)above32++
          }
          errors[key]={mean:+(sum/sample.length).toFixed(6),max,aboveOne,above32}
        }
      }finally{window.setFace(0);renderer.setRenderTarget(prior);dest.dispose()}
      return errors
    }
  },[+LOCK,+DETAIL,ORDER])
  for(const pose of process.argv.slice(2)){
    await page.evaluate(()=>window.setFace(0))
    await move(page,views[pose])
    await page.waitForTimeout(+SETTLE)
    await page.waitForFunction(()=>window.mirage.city.ready&&!window.mirage.city.streaming,null,{timeout:16700})
    const errors=await page.evaluate(order=>window.comparePlanes(order),ORDER)
    console.log(pose,JSON.stringify(errors))
    for(const [j,key] of [...ORDER].entries()){
      const mode=+key
      const counts=await page.evaluate(m=>window.setFace(m),mode)
      await page.waitForTimeout(+WAIT)
      if(CAPTURE&&ORDER.indexOf(key)===j)await shot(LABEL+'-'+pose+mode,125)
      const stats=+MS?await page.evaluate(sampleColor,+MS):{}
      assert.equal(await page.evaluate(()=>window.mirage.renderer.getContext().getError()),0)
      rows.push({pose,mode,...counts,...stats,error:errors[key]})
      console.log(pose,mode,counts.dropped,counts.total,counts.bins,stats.tris,stats.fps,stats.gpu50,stats.gpu90)
      await writeFile('.cache/'+LABEL+'.json',JSON.stringify(rows)+'\n')
    }
  }
})
