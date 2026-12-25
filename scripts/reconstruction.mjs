// Render the same poses at fixed sample counts. Compare the presented
// frame at the same screen size, including any upsampling by Chromium.
import {inspect} from './view.mjs'
import {views,move} from './survey.mjs'
import {writeFile} from 'node:fs/promises'
import {sampleColor} from './sample-color.mjs'
const {MS=1580,ORDER='0214',LABEL='sample',SCALE=62,MOTION,CAPTURE=1,WAIT=1160}=process.env
const rows=[]
await inspect(async(page,shot)=>{
  await page.keyboard.press('h')
  await page.evaluate(live=>{
    const w=window.mirage
    const b=w.budget,c=w.climate
    // Freeze world traffic between shots while inspecting the pixel filter.
    if(!live){
      const update=c.update.bind(c)
      c.update=(_,snap)=>update(0,snap)
      c.elapsed=9.012
      update(0,true)
    }
    Object.defineProperty(b,'fastLens',{get(){return window.quick}})
    const spatial=w.optics.present.material,temporal=w.optics.reconstruct.material
    const base=spatial.fragmentShader,original=temporal.fragmentShader
    window.variant=mode=>{
      spatial.fragmentShader=mode===3?base.replace(/vec2 v=uOutputPixel[^]*?float luma=/,'float luma='):base
      temporal.fragmentShader=mode===3?original.replace('vec3 sampleColor=mix',`
        vec3 band=c-.25*(l+r+t+b);
        c+=.244*band*inversesqrt(1.+band*band*64.);
        vec3 sampleColor=mix`):original
      spatial.needsUpdate=temporal.needsUpdate=true
    }
  },!!process.env.LIVE)
  for(const pose of process.argv.slice(2)){
    await move(page,views[pose])
    await page.waitForTimeout(2700)
    for(const step of ORDER){
      const mode=Number(step)
      const state=await page.evaluate(([mode,scale])=>{
        const {budget:b,settings:s,optics:o,renderer:r}=window.mirage
        window.variant(mode)
        window.quick=mode!==1&&mode!==4
        Object.assign(s,{adaptive:false,resolution:mode===4?145:scale,contacts:0,upscale:(mode===2||mode===3)?2:0})
        b.resize(true);b.reset(1000)
        o.count=0
        return [b.sampleWidth??r.domElement.width,b.sampleHeight??r.domElement.height,r.domElement.width,r.domElement.height]
      },[mode,+SCALE])
      await page.waitForTimeout(+WAIT)
      if(+CAPTURE)await shot(LABEL+'-'+pose+mode,175)
      if(MOTION)await page.keyboard.down('w')
      if(+MS>0&&(mode!==4||MOTION)){
        const pro=await page.evaluate(sampleColor,{full:true,ms:+MS})
        const row={pose,mode,state,...pro}
        console.log(row.pose,mode,state.join(' / '),row.gpu,row.fps,row.p95)
        rows.push(row)
        await writeFile('.cache/'+LABEL+'.json',JSON.stringify(rows,null,2)+'\n')
      }
      if(MOTION){
        await page.keyboard.up('w')
        if(+CAPTURE)await shot(LABEL+'-moving-'+pose+mode,0)
        await move(page,views[pose])
        await page.waitForTimeout(600)
      }
    }
  }
})

