// Compare a repeating temporal sequence against the same scene supersampled
// in a single draw. Pixel readbacks belong to this script only.
import {inspect} from './view.mjs'
import {views,move} from './survey.mjs'
import {writeFile} from 'node:fs/promises'
import {variant,sourcesFor} from './filter-variants.mjs'
import assert from 'node:assert/strict'
const {LABEL='temporal',ORDER='0',FRAMES=16,WARM=33,RASTER=.604,CAPTURE=1,SHIFT=0,STEPS=0,PHASE=0,TIME=0,STEP=0,BIAS,QUALITY}=process.env
const results=[]
const sources=await sourcesFor(BIAS?'':ORDER)
await inspect(async(page)=>{
  await page.keyboard.press('h')
  const setup=await page.evaluate(([raster,sources,phase,bias,quality])=>{
    const {renderer,budget,climate,scene,optics,drone,settings}=window.mirage
    const update=climate.update.bind(climate)
    climate.update=(_,snap)=>update(0,snap)
    climate.elapsed=61.86
    update(0,true)
    settings.upscale=2
    settings.contacts=0
    settings.effects=1
    budget.resize(true)
    budget.ratio=raster
    budget.cooldown=1e6
    budget.apply()
    const gl=renderer.getContext(),canvas=renderer.domElement
    const {width:w,height:h}=canvas
    const footprint=climate.uniforms.uFacadePitch
    let testPitch=1
    const filter=optics.reconstruct.material
    const grade=optics.present.material
    const base=filter.fragmentShader
    const baseGrade=grade.fragmentShader
    const noSharp=baseGrade.replace(/vec2 v=uOutputPixel[^]*?float luma=/,'float luma=')
    const snap=canvas.toDataURL.bind(canvas)
    const pixels=new Uint8Array(w*h*4)
    function read(){
      gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,pixels)
      const luma=new Float32Array(w*h)
      let sum=0
      for(let i=0,k=0;i<luma.length;i++,k+=4){
        luma[i]=pixels[k]*.2126+pixels[k+1]*.7152+pixels[k+2]*.0722
        sum+=luma[i]
      }
      if(sum<luma.length)throw new Error('Empty capture')
      return luma
    }
    let ground
    const redraw=optics.draw
    let legacy=false,work
    const camera=drone.camera
    const sample=(f)=>new Promise((resolve,reject)=>{
      work=()=>{work=null;try{resolve(f())}catch(e){reject(e)}}
    })
    optics.draw=function(...args){
      if(legacy||bias){
        const draw=renderer.render
        renderer.render=function(...a){
          if(a[0]===scene){
            if(legacy)climate.uniforms.uFlow.value=0
            if(bias)footprint.value=testPitch
          }
          return draw.apply(this,a)
        }
        try{redraw.apply(this,args)}finally{renderer.render=draw}
      }else redraw.apply(this,args)
      if(work)work()
    }
    const rt=optics.color.clone()
    rt.setSize(w*2,h*2)
    const quad=optics.present.clone()
    quad.material=new grade.constructor({
      vertexShader:grade.vertexShader,fragmentShader:noSharp,uniforms:grade.uniforms,
      depthWrite:false,depthTest:false,
    })
    const poses=[]
    function supersample(){
      const ratio=footprint.value
      footprint.value=1
      renderer.setRenderTarget(rt)
      renderer.render(scene,camera)
      renderer.setRenderTarget(null)
      const tex=optics.u.uResolved.value
      optics.u.uResolved.value=rt.texture
      renderer.render(quad,camera)
      optics.u.uResolved.value=tex
      footprint.value=ratio
      return read()
    }
    window.reference=()=>sample(()=>{
      poses.length=0
      ground=supersample()
      return snap()
    })
    window.test=async([mode,warm,frames,capture,shift,steps,time,step])=>{
      legacy=!bias&&'z123456789ab'.includes(mode)
      const cfg=quality||sources[mode]
      if(bias)testPitch=+bias[mode]||1
      const raw=base.slice(0,base.indexOf('// Reconstruct on the presentation grid.'))
      filter.fragmentShader=cfg?raw+cfg:base
      filter.needsUpdate=true
      optics.count=0
      optics.tick=phase
      const mean=new Float32Array(w*h),sq=new Float32Array(w*h),ref=new Float32Array(w*h)
      const data=[]
      let previous,total=0,temporal=0,motion=0
      const pose=drone.pose
      for(let i=-warm;i<frames;i++){
        if(time)climate.elapsed=61.86+i*time
        if((shift||step)&&i>=0&&i<(steps||frames)){
          motion+=shift
          drone.set({...pose,heading:pose.heading+motion,x:pose.x+step*(i+1)*Math.cos(pose.heading*Math.PI/180),z:pose.z+step*(i+1)*Math.sin(pose.heading*Math.PI/180)})
        }
        const l=await sample(()=>{
          if(i<0)return
          if(capture&&(i===0||i===frames-1))data.push(snap())
          const frame=read()
          if((shift||step||time)&&(!poses[i]||time))poses[i]=supersample()
          return frame
        })
        if(!l)continue
        const target=shift||time||step?poses[i]:ground
        for(let k=0;k<l.length;k++){
          const v=l[k]
          mean[k]+=v;sq[k]+=v*v
          ref[k]+=target[k]/frames
          total+=(v-target[k])**2
          if(previous)temporal+=((v-target[k])-previous[k])**2
          l[k]-=target[k]
        }
        previous=l
      }
      if(shift||step)drone.set(pose)
      if(time)climate.elapsed=61.86
      let error=0,sigma=0,sharpness=0,trueEdges=0,edgeNoise=0,detail=0,source=0,light=0
      for(let i=0;i<mean.length;i++){
        mean[i]/=frames
        error+=(mean[i]-ref[i])**2
        sigma+=Math.max(0,sq[i]/frames-mean[i]**2)
        if(i>w){
          const dx=ref[i]-ref[i-1],dy=ref[i]-ref[i-w]
          const a=mean[i]-mean[i-1],b=mean[i]-mean[i-w]
          trueEdges+=dx*dx+dy*dy
          sharpness+=a*a+b*b
          edgeNoise+=(a-dx)**2+(b-dy)**2
          detail+=a*dx+b*dy
          source+=mean[i]
          light+=ref[i]
        }
      }
      const log=x=>10*Math.log10(255*255*w*h/x)
      return {mode,psnr:log(total/frames),mean:log(error),variance:Math.sqrt(sigma/(w*h)),
        shimmer:Math.sqrt(temporal/Math.max(1,frames-1)/(w*h)),edges:Math.sqrt(sharpness/trueEdges),
        correlation:detail/Math.sqrt(sharpness*trueEdges),edgeError:Math.sqrt(edgeNoise/trueEdges),balance:source/light,
        gl:gl.getError(),data}
    }
    return {w,h,height:budget.sampleHeight,width:budget.sampleWidth,quick:budget.fastLens,taa:budget.reconstruct}
  },[+RASTER,sources,+PHASE,BIAS?.split(','),await variant(QUALITY)])
  console.log(setup)
  assert.ok(setup.quick&&setup.taa)
  async function save(pose,key,url){
    if(+CAPTURE)await writeFile('.cache/shots/'+LABEL+'-'+pose+key+'.png',Buffer.from(url.split(',')[1],'base64'))
  }
  for(const pose of process.argv.slice(2)){
    await move(page,views[pose])
    await page.waitForTimeout(2150)
    await page.waitForFunction(()=>window.mirage.city.ready&&!window.mirage.city.streaming,null,{timeout:30000})
    await save(pose,'ref',await page.evaluate(()=>window.reference()))
    for(const mode of ORDER){
      const {data,...result}=await page.evaluate(params=>window.test(params),[mode,+WARM,+FRAMES,+CAPTURE,+SHIFT,+STEPS,+TIME,+STEP])
      for(const [i,url] of data.entries())await save(pose,mode+(i?'':'a'),url)
      assert.equal(result.gl,0)
      console.log(pose,mode,...['psnr','mean','variance','shimmer','edges','correlation','edgeError','balance'].map(k=>result[k].toFixed(3)))
      results.push({pose,...result})
      await writeFile('.cache/'+LABEL+'.json',JSON.stringify({setup,results}))
    }
  }
})
