import {inspect} from './view.mjs'
import {views,move} from './survey.mjs'
import {writeFile} from 'node:fs/promises'

const all=[]
const {LABEL='geometry',WAIT=2800}=process.env
await inspect(async (page,shot)=>{
  if(process.env.HIDE)await page.keyboard.press('h')
  for(const key of process.argv.slice(2)){
    await move(page,views[key])
    await page.waitForTimeout(+WAIT)
    const report=await page.evaluate(async ()=>{
      const {scene,renderer,budget}=window.mirage
      const groups={}
      const group=o=>o.parent?.name==='Architecture'?'Landmarks':o.name||o.parent?.name||'Surface'
      const bytes=new Set()
      scene.traverse(o=>{
        if(!o.geometry)return
        const g=o.geometry
        const bucket=groups[group(o)]??={stored:0,count:0,vertices:0,visible:0,triangles:0,instances:0}
        bucket.count++
        bucket.vertices+=g.attributes.position?.count??0
        for(const attribute of [g.index,...Object.values(g.attributes)]){
          const data=attribute?.array?.buffer
          if(!data||bytes.has(data))continue
          bytes.add(data)
          bucket.stored+=data.byteLength
        }
      })
      const base=renderer.renderBufferDirect
      const details=[]
      renderer.renderBufferDirect=function(cam,sc,g,m,o,p){
        if(cam.isPerspectiveCamera&&sc===scene){
          const obj=groups[group(o)]
          if(obj){
            const count=g.isInstancedBufferGeometry?g.instanceCount:1
            const triangles=o.isPoints?0:Math.floor(Math.min(g.drawRange.count,g.index?.count??g.attributes.position?.count??0)/3)*count
            obj.visible++;obj.triangles+=triangles
            if(count>1)obj.instances+=count
            details.push([o.name,triangles])
          }
        }
        return base.call(this,cam,sc,g,m,o,p)
      }
      const serial=budget.submissions.serial
      await new Promise(resolve=>{
        const f=()=>{
          if(budget.submissions.serial!==serial)resolve()
          else requestAnimationFrame(f)
        }
        requestAnimationFrame(f)
      })
      renderer.renderBufferDirect=base
      return {groups,details,triangles:budget.triangles,draws:budget.calls}
    })
    const {groups,triangles,draws}=report
    console.log(key,triangles,draws,(Object.values(groups).reduce((a,v)=>a+v.stored,0)/1048576).toFixed(1)+'MiB')
    console.log(Object.entries(groups).sort(([,a],[,b])=>b.triangles-a.triangles).slice(0,11).map(([k,v])=>k+' '+v.visible+'× '+Math.round(v.triangles/1000)+'k').join(' | '))
    all.push({key,...report})
    if(process.env.CAPTURE)await shot(LABEL+'-'+key,100)
    await writeFile('.cache/'+LABEL+'.json',JSON.stringify(all,null,2))
  }
})

